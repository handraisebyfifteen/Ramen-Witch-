// Browser client for POST /v1/labels/analyze (bedrock-label-reader R2.1-R2.3, R5.4).
// Sends one compressed label image after explicit consent. Holds the bytes only for the call; logs nothing.
// The response is untrusted: it is checked against label-analysis.v1 before anything sees it.

import type { LabelAnalysisV1, LabelMediaType } from '../../schema/label-analysis.v1';
import { LABEL_IMAGE_MAX_BYTES, LABEL_MEDIA_TYPES } from '../../schema/label-analysis.v1';
import { checkLabelAnalysis } from '../engine/labelAnalysis';

export const LABEL_TIMEOUT_MS = 30_000;

/**
 * The API base URL from VITE_LABEL_API_URL (no trailing slash), or null when unset.
 * Only https, or http on localhost for development, so a typo can never send a photo in clear text.
 */
export function labelApiBase(raw: unknown = import.meta.env.VITE_LABEL_API_URL): string | null {
  if (typeof raw !== 'string' || raw.trim() === '') return null;
  let url: URL;
  try { url = new URL(raw.trim()); } catch { return null; }
  const local = url.hostname === 'localhost' || url.hostname === '127.0.0.1';
  if (url.protocol !== 'https:' && !(url.protocol === 'http:' && local)) return null;
  if (url.search || url.hash || url.username || url.password) return null;
  return url.href.replace(/\/+$/, '');
}

export type LabelFailure =
  /** The device is offline, or the request never reached the API (network or CORS failure, after one retry). */
  | 'offline'
  /** No answer within 30 s. */
  | 'timeout'
  /** The model could not give a valid result (422, or 504 from API Gateway's own timeout). */
  | 'manual-fallback'
  /** Throttling or the WAF limit (429). */
  | 'rate-limited'
  /** The answer was not a valid label-analysis.v1 result. */
  | 'invalid-response'
  /** The image is over the API's limit or not an accepted type; nothing was sent. */
  | 'bad-image'
  /** Any other HTTP status. */
  | 'http-error';

export type LabelClientResult = { ok: true; analysis: LabelAnalysisV1 } | { ok: false; reason: LabelFailure };

export interface LabelClientDeps {
  fetch?: typeof fetch;
  timeoutMs?: number;
  /** navigator.onLine by default. */
  online?: () => boolean;
}

export function toBase64(bytes: Uint8Array): string {
  let binary = '';
  for (let i = 0; i < bytes.length; i += 0x8000) binary += String.fromCharCode(...bytes.subarray(i, i + 0x8000));
  return btoa(binary);
}

const isAbort = (error: unknown) => error instanceof DOMException && (error.name === 'AbortError' || error.name === 'TimeoutError');

/** Analyse one label image. Never throws; every failure is a reason the caller turns into manual entry. */
export async function analyzeLabel(base: string, image: { bytes: Uint8Array; mediaType: LabelMediaType }, deps: LabelClientDeps = {}): Promise<LabelClientResult> {
  const doFetch = deps.fetch ?? globalThis.fetch.bind(globalThis);
  const online = deps.online ?? (() => typeof navigator === 'undefined' || navigator.onLine !== false);
  if (!LABEL_MEDIA_TYPES.includes(image.mediaType) || image.bytes.length === 0 || image.bytes.length > LABEL_IMAGE_MAX_BYTES) {
    return { ok: false, reason: 'bad-image' };
  }
  if (!online()) return { ok: false, reason: 'offline' };

  const body = JSON.stringify({ imageBase64: toBase64(image.bytes), mediaType: image.mediaType, consent: true });
  // The timer covers the whole exchange, body included, so a stalled answer still ends at 30 s.
  const send = async (): Promise<{ status: number; text: string }> => {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), deps.timeoutMs ?? LABEL_TIMEOUT_MS);
    try {
      const res = await doFetch(`${base}/v1/labels/analyze`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body,
        credentials: 'omit',
        cache: 'no-store',
        signal: controller.signal,
      });
      return { status: res.status, text: res.status === 200 ? await res.text() : '' };
    } finally {
      clearTimeout(timer);
    }
  };

  let response: { status: number; text: string };
  try {
    try {
      response = await send();
    } catch (error) {
      if (isAbort(error)) throw error;
      response = await send(); // one retry, for a network error only
    }
  } catch (error) {
    return { ok: false, reason: isAbort(error) ? 'timeout' : 'offline' };
  }

  if (response.status === 422 || response.status === 504) return { ok: false, reason: 'manual-fallback' };
  if (response.status === 429) return { ok: false, reason: 'rate-limited' };
  if (response.status !== 200) return { ok: false, reason: 'http-error' };
  let json: unknown;
  try { json = JSON.parse(response.text); } catch { return { ok: false, reason: 'invalid-response' }; }
  const checked = checkLabelAnalysis(json);
  return checked.ok ? { ok: true, analysis: checked.value } : { ok: false, reason: 'invalid-response' };
}
