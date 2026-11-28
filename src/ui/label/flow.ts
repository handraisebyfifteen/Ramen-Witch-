// The photo flow's steps and its one async action, without React, so tests can run the whole flow with fakes.

import type { LabelMediaType } from '../../../schema/label-analysis.v1';
import type { LabelClientResult, LabelFailure } from '../../api/labelClient';
import type { Crest, IngredientRole } from '../../data/tareIngredients';
import { clampCrop, Crop, FULL_CROP, isImageType } from '../../engine/image';
import { draftFromAnalysis, LabelDraft, LabelPhotoPatch, patchFromDraft, suggestedRowCrest } from '../../engine/labelAnalysis';
import type { DecodedPhoto } from './encode';

export type FlowFailure = LabelFailure | 'not-image' | 'unreadable-image';

export type FlowStep =
  | { kind: 'idle'; failure?: FlowFailure }
  | { kind: 'preparing' }
  | { kind: 'crop'; crop: Crop }
  | { kind: 'consent'; crop: Crop }
  | { kind: 'sending' }
  | { kind: 'confirm'; draft: LabelDraft; error?: 'salt-not-calculated' | 'nothing-selected' };

export interface SendDeps {
  encode: (photo: DecodedPhoto, crop: Crop) => Promise<{ bytes: Uint8Array } | null>;
  analyze: (image: { bytes: Uint8Array; mediaType: LabelMediaType }) => Promise<LabelClientResult>;
}

/** Encode the cropped photo, send it once, and turn a valid answer into the confirmation draft. Never throws. */
export async function sendPhoto(photo: DecodedPhoto, crop: Crop, deps: SendDeps): Promise<{ ok: true; draft: LabelDraft } | { ok: false; reason: LabelFailure }> {
  let encoded: { bytes: Uint8Array } | null = null;
  try {
    encoded = await deps.encode(photo, crop);
    if (!encoded) return { ok: false, reason: 'bad-image' };
    const result = await deps.analyze({ bytes: encoded.bytes, mediaType: 'image/jpeg' });
    return result.ok ? { ok: true, draft: draftFromAnalysis(result.analysis) } : result;
  } catch {
    return { ok: false, reason: 'http-error' };
  } finally {
    encoded?.bytes.fill(0); // the sent bytes are not kept around
  }
}

/** Apply only what the user confirmed. Returns the next step; `onApply` is called at most once, and only here. */
export function confirmApply(draft: LabelDraft, onApply: (patch: LabelPhotoPatch) => void): FlowStep {
  const result = patchFromDraft(draft);
  if (!result.ok) return { kind: 'confirm', draft, error: result.reason };
  onApply(result.patch);
  return { kind: 'idle' };
}

// Draft edits. Each returns a new draft; the row crest suggestion follows the ticked ingredients unless the user chose it.

export function toggleIngredient(draft: LabelDraft, index: number, include: boolean): LabelDraft {
  const ingredients = draft.ingredients.map((item, i) => (i === index ? { ...item, include } : item));
  return { ...draft, ingredients, rowCrest: suggestedRowCrest(ingredients) };
}

export function setIngredientRoles(draft: LabelDraft, index: number, roles: IngredientRole[]): LabelDraft {
  const ingredients = draft.ingredients.map((item, i) => (i === index
    ? { ...item, roles, crest: roles.includes('extract') ? (item.crest ?? 'unknown') : undefined }
    : item));
  return { ...draft, ingredients, rowCrest: suggestedRowCrest(ingredients) };
}

export function setIngredientCrest(draft: LabelDraft, index: number, crest: Crest): LabelDraft {
  const ingredients = draft.ingredients.map((item, i) => (i === index ? { ...item, crest } : item));
  return { ...draft, ingredients, rowCrest: suggestedRowCrest(ingredients) };
}

export interface PhotoFlowDeps extends SendDeps {
  decode: (file: Blob) => Promise<DecodedPhoto | null>;
  preview: (photo: DecodedPhoto) => Promise<string | null>;
  /** URL.revokeObjectURL by default. */
  revoke?: (url: string) => void;
}

export interface PhotoFlow {
  pick: (file: Blob | undefined) => Promise<void>;
  setCrop: (crop: Crop) => void;
  next: (crop: Crop) => void;
  send: (crop: Crop) => Promise<void>;
  editDraft: (draft: LabelDraft) => void;
  apply: (draft: LabelDraft) => void;
  cancel: () => void;
  /** Unmount: drop the photo and revoke its URL. */
  dispose: () => void;
}

/**
 * The whole photo flow as plain functions. The photo is held here only, in memory, and one preview object URL;
 * both are dropped as soon as the answer comes back, on cancel, and on dispose.
 */
export function createPhotoFlow(opts: {
  deps: PhotoFlowDeps;
  onStep: (step: FlowStep) => void;
  onPreview: (url: string | null) => void;
  onApply: (patch: LabelPhotoPatch) => void;
  onManualFallback: () => void;
}): PhotoFlow {
  const { deps, onStep, onPreview } = opts;
  const revoke = deps.revoke ?? ((url: string) => URL.revokeObjectURL(url));
  let photo: DecodedPhoto | null = null;
  let previewUrl: string | null = null;
  let run = 0; // a newer action makes an older async answer stale
  let consentShown = false; // send() works only from the consent screen, and only once per consent

  const discard = () => {
    consentShown = false;
    photo?.close();
    photo = null;
    if (previewUrl) revoke(previewUrl);
    previewUrl = null;
    onPreview(null);
  };
  const fail = (failure: FlowFailure) => {
    discard();
    onStep({ kind: 'idle', failure });
    opts.onManualFallback();
  };

  return {
    async pick(file) {
      if (!file) return;
      const id = ++run;
      discard();
      if (!isImageType(file.type)) { onStep({ kind: 'idle', failure: 'not-image' }); return; }
      onStep({ kind: 'preparing' });
      const decoded = await deps.decode(file).catch(() => null);
      if (id !== run) { decoded?.close(); return; }
      if (!decoded) { fail('unreadable-image'); return; }
      photo = decoded;
      const url = await deps.preview(decoded).catch(() => null);
      if (id !== run) { if (url) revoke(url); return; }
      previewUrl = url;
      onPreview(url);
      onStep({ kind: 'crop', crop: FULL_CROP });
    },
    setCrop: (crop) => { consentShown = false; onStep({ kind: 'crop', crop: clampCrop(crop) }); },
    next: (crop) => { if (!photo) return; consentShown = true; onStep({ kind: 'consent', crop: clampCrop(crop) }); },
    async send(crop) {
      if (!consentShown) return; // nothing is sent without the consent screen's Send
      consentShown = false;
      const current = photo;
      if (!current) { fail('bad-image'); return; }
      const id = ++run;
      onStep({ kind: 'sending' });
      const result = await sendPhoto(current, clampCrop(crop), deps);
      if (id !== run) return;
      discard(); // done with the photo either way
      if (result.ok) onStep({ kind: 'confirm', draft: result.draft });
      else fail(result.reason);
    },
    editDraft: (draft) => onStep({ kind: 'confirm', draft }),
    apply: (draft) => onStep(confirmApply(draft, opts.onApply)),
    cancel() { run += 1; discard(); onStep({ kind: 'idle' }); },
    dispose() { run += 1; discard(); },
  };
}
