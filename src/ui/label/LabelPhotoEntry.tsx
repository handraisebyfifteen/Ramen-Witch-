// Optional AI label reader (bedrock-label-reader task 7). Sits inside the "Calculate from label" form through its photo
// slot. Pick → crop → consent (Send / Cancel) → send → confirm → Apply. Any failure shows manual entry.
// The photo lives only in the flow controller's memory and one object URL (flow.ts), revoked on done, cancel and unmount.

import { useEffect, useRef, useState } from 'react';
import { analyzeLabel, labelApiBase } from '../../api/labelClient';
import { clampCrop, Crop } from '../../engine/image';
import type { LabelDraft, LabelPhotoPatch } from '../../engine/labelAnalysis';
import { LABEL_STRINGS, LabelStrings } from '../../i18n/labelStrings';
import { Lang, STRINGS } from '../../i18n/strings';
import { decodeLabelPhoto, encodeLabelPhoto, previewUrl } from './encode';
import { createPhotoFlow, FlowStep, PhotoFlow, PhotoFlowDeps } from './flow';
import { LabelConfirm } from './LabelConfirm';
import './label.css';

const browserDeps = (base: string): PhotoFlowDeps => ({
  decode: decodeLabelPhoto,
  preview: previewUrl,
  encode: (photo, crop) => encodeLabelPhoto(photo, crop),
  analyze: (image) => analyzeLabel(base, image),
});

export function LabelPhotoEntry({ lang, apiUrl = labelApiBase(), onApply, onManualFallback, onActiveChange, deps }: {
  lang: Lang;
  /** API base. Without one (VITE_LABEL_API_URL unset) nothing is rendered at all. */
  apiUrl?: string | null;
  onApply: (patch: LabelPhotoPatch) => void;
  onManualFallback: () => void;
  /** True while a photo step is open, so the host form can hide its own fields and buttons. */
  onActiveChange?: (active: boolean) => void;
  deps?: PhotoFlowDeps;
}) {
  const [step, setStep] = useState<FlowStep>({ kind: 'idle' });
  const active = step.kind !== 'idle';
  const activeChange = useRef(onActiveChange);
  activeChange.current = onActiveChange;
  useEffect(() => { activeChange.current?.(active); }, [active]);
  const [preview, setPreview] = useState<string | null>(null);
  // Callbacks change on every parent render; the flow always calls the latest ones.
  const latest = useRef({ onApply, onManualFallback });
  latest.current = { onApply, onManualFallback };
  const flow = useRef<PhotoFlow | null>(null);
  if (apiUrl && !flow.current) {
    flow.current = createPhotoFlow({
      deps: deps ?? browserDeps(apiUrl),
      onStep: setStep,
      onPreview: setPreview,
      onApply: (patch) => latest.current.onApply(patch),
      onManualFallback: () => latest.current.onManualFallback(),
    });
  }
  // dispose() only resets (drops the photo, revokes the URL), so StrictMode's extra effect run is harmless.
  useEffect(() => () => flow.current?.dispose(), []);

  if (!apiUrl || !flow.current) return null;
  const f = flow.current;
  return <LabelPhotoView lang={lang} step={step} preview={preview}
    onPick={(file) => { void f.pick(file); }} onCrop={f.setCrop} onNext={f.next}
    onSend={(crop) => { void f.send(crop); }} onCancel={f.cancel} onDraft={f.editDraft} onApply={f.apply} />;
}

/** Presentation of every step. Exported for tests. */
export function LabelPhotoView({ lang, step, preview, onPick, onCrop, onNext, onSend, onCancel, onDraft, onApply }: {
  lang: Lang;
  step: FlowStep;
  preview: string | null;
  onPick: (file: File | undefined) => void;
  onCrop: (crop: Crop) => void;
  onNext: (crop: Crop) => void;
  onSend: (crop: Crop) => void;
  onCancel: () => void;
  onDraft: (draft: LabelDraft) => void;
  onApply: (draft: LabelDraft) => void;
}) {
  const s = LABEL_STRINGS[lang];
  const t = STRINGS[lang];
  switch (step.kind) {
    case 'idle':
      return <div className="label-photo">
        {step.failure === 'not-image' && <p role="alert">{s.notImage}</p>}
        {step.failure && step.failure !== 'not-image' && <p role="alert" className="label-photo-failed">{s.failed} <span className="small">{failureText(s, step.failure)}</span></p>}
        <label className="label-photo-pick">
          <span className="button-like">{s.entry}</span>
          <input type="file" accept="image/*" className="visually-hidden"
            onChange={(e) => { const file = e.target.files?.[0]; e.target.value = ''; onPick(file); }} />
        </label>
        <p className="small">{s.entryNote}</p>
      </div>;
    case 'preparing':
      return <div className="label-photo">
        <p className="small" aria-live="polite">{s.preparing}</p>
        <button type="button" onClick={onCancel}>{s.cancel}</button>
      </div>;
    case 'crop':
      return <div className="label-photo">
        <h4>{s.cropTitle}</h4>
        <p className="small">{s.cropHint}</p>
        <CropPreview url={preview} crop={step.crop} />
        {(['left', 'right', 'top', 'bottom'] as const).map((side) => (
          <label key={side}>{s.cropSides[side]}
            <input type="range" min={0} max={45} step={1} value={Math.round(step.crop[side] * 100)}
              onChange={(e) => onCrop(clampCrop({ ...step.crop, [side]: Number(e.target.value) / 100 }))} />
          </label>
        ))}
        <div className="row">
          <button type="button" onClick={() => onNext(step.crop)}>{s.next}</button>
          <button type="button" onClick={onCancel}>{s.cancel}</button>
        </div>
      </div>;
    case 'consent':
      return <div className="label-photo" role="group" aria-label={s.consentTitle}>
        <h4>{s.consentTitle}</h4>
        <CropPreview url={preview} crop={step.crop} />
        <ul className="small">
          <li>{s.consentWhat}</li>
          <li>{s.consentWhere}</li>
          <li>{s.consentStorage}</li>
          <li>{s.consentCheck}</li>
        </ul>
        <div className="row">
          <button type="button" onClick={() => onSend(step.crop)}>{s.send}</button>
          <button type="button" onClick={onCancel}>{s.cancel}</button>
        </div>
      </div>;
    case 'sending':
      return <div className="label-photo">
        <p aria-live="polite">{s.sending}</p>
        <button type="button" onClick={onCancel}>{s.cancel}</button>
      </div>;
    case 'confirm':
      return <LabelConfirm t={t} s={s} draft={step.draft} error={step.error}
        onChange={onDraft} onApply={() => onApply(step.draft)} onCancel={onCancel} />;
  }
}

function failureText(s: LabelStrings, failure: NonNullable<Extract<FlowStep, { kind: 'idle' }>['failure']>): string {
  if (failure === 'not-image') return s.notImage;
  if (failure === 'unreadable-image') return s.unreadableImage;
  return s.failedDetail[failure];
}

/** The upright preview with the parts that will be cut away dimmed. */
function CropPreview({ url, crop }: { url: string | null; crop: Crop }) {
  if (!url) return null;
  return <div className="label-crop">
    <img src={url} alt="" />
    <div className="label-crop-frame" style={{
      left: `${crop.left * 100}%`, right: `${crop.right * 100}%`, top: `${crop.top * 100}%`, bottom: `${crop.bottom * 100}%`,
    }} />
  </div>;
}
