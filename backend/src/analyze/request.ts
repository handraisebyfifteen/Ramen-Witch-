import type { APIGatewayProxyEvent } from 'aws-lambda';
import { LABEL_IMAGE_MAX_BYTES, LABEL_MEDIA_TYPES, type LabelMediaType } from '../../../schema/label-analysis.v1';
import { bodyText, isJsonContentType } from '../shared/http';

export interface LabelImage {
  bytes: Uint8Array;
  mediaType: LabelMediaType;
}

export type AnalyzeRequestError =
  | { status: 400; error: 'invalid_request' | 'consent_required' }
  | { status: 413; error: 'image_too_large' }
  | { status: 415; error: 'unsupported_media_type' };

export type ParsedAnalyzeRequest = { ok: true; image: LabelImage } | ({ ok: false } & AnalyzeRequestError);

const REQUEST_KEYS = ['imageBase64', 'mediaType', 'consent'] as const;
const BASE64 = /^[A-Za-z0-9+/]*={0,2}$/;
/** Base64 characters for the largest allowed image, plus room for the rest of the JSON body. */
const MAX_BODY_CHARS = Math.ceil(LABEL_IMAGE_MAX_BYTES / 3) * 4 + 1024;

const fail = (e: AnalyzeRequestError): ParsedAnalyzeRequest => ({ ok: false, ...e });

function decodedLength(base64: string): number {
  const padding = base64.endsWith('==') ? 2 : base64.endsWith('=') ? 1 : 0;
  return (base64.length / 4) * 3 - padding;
}

/** The first bytes of each accepted format. A body whose bytes do not match its stated type is refused. */
export function matchesMediaType(bytes: Uint8Array, mediaType: LabelMediaType): boolean {
  const starts = (sig: number[], offset = 0) => sig.every((b, i) => bytes[offset + i] === b);
  switch (mediaType) {
    case 'image/jpeg':
      return starts([0xff, 0xd8, 0xff]);
    case 'image/png':
      return starts([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]);
    case 'image/webp':
      return starts([0x52, 0x49, 0x46, 0x46]) && starts([0x57, 0x45, 0x42, 0x50], 8);
  }
}

/**
 * Body: { imageBase64, mediaType, consent: true } and nothing else.
 * The decoded image stays in memory only; this function writes nothing anywhere.
 */
export function parseAnalyzeRequest(event: APIGatewayProxyEvent): ParsedAnalyzeRequest {
  if (!isJsonContentType(event)) return fail({ status: 400, error: 'invalid_request' });
  const text = bodyText(event);
  if (text === null || text.length === 0) return fail({ status: 400, error: 'invalid_request' });
  if (text.length > MAX_BODY_CHARS) return fail({ status: 413, error: 'image_too_large' });

  let body: unknown;
  try {
    body = JSON.parse(text);
  } catch {
    return fail({ status: 400, error: 'invalid_request' });
  }
  if (body === null || typeof body !== 'object' || Array.isArray(body)) return fail({ status: 400, error: 'invalid_request' });
  const record = body as Record<string, unknown>;
  if (Object.keys(record).some((k) => !(REQUEST_KEYS as readonly string[]).includes(k))) {
    return fail({ status: 400, error: 'invalid_request' });
  }
  if (record.consent !== true) return fail({ status: 400, error: 'consent_required' });

  const mediaType = record.mediaType;
  if (typeof mediaType !== 'string' || !(LABEL_MEDIA_TYPES as readonly string[]).includes(mediaType)) {
    return fail({ status: 415, error: 'unsupported_media_type' });
  }
  const base64 = record.imageBase64;
  if (typeof base64 !== 'string' || base64.length === 0 || base64.length % 4 !== 0 || !BASE64.test(base64)) {
    return fail({ status: 400, error: 'invalid_request' });
  }
  if (decodedLength(base64) > LABEL_IMAGE_MAX_BYTES) return fail({ status: 413, error: 'image_too_large' });

  const bytes: Uint8Array = Buffer.from(base64, 'base64');
  if (!matchesMediaType(bytes, mediaType as LabelMediaType)) {
    bytes.fill(0);
    return fail({ status: 415, error: 'unsupported_media_type' });
  }
  return { ok: true, image: { bytes, mediaType: mediaType as LabelMediaType } };
}
