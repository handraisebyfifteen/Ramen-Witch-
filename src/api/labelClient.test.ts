import { describe, expect, it, vi } from 'vitest';
import { analyzeLabel, LABEL_TIMEOUT_MS, labelApiBase, toBase64 } from './labelClient';
import { validAnalysis } from '../engine/labelAnalysis.fixture';
import { LABEL_IMAGE_MAX_BYTES } from '../../schema/label-analysis.v1';

const BASE = 'https://abc.execute-api.ap-northeast-1.amazonaws.com';
const IMAGE = { bytes: new Uint8Array([0xff, 0xd8, 0xff, 0xd9]), mediaType: 'image/jpeg' as const };
const json = (status: number, body: unknown) => new Response(JSON.stringify(body), { status, headers: { 'content-type': 'application/json' } });
const online = () => true;

describe('API base from VITE_LABEL_API_URL', () => {
  it('is null when unset or empty, so the photo button is hidden', () => {
    expect(labelApiBase(undefined)).toBeNull();
    expect(labelApiBase('')).toBeNull();
    expect(labelApiBase('   ')).toBeNull();
    expect(labelApiBase()).toBeNull(); // the test build sets no VITE_LABEL_API_URL
  });
  it('takes https (or http on localhost) without a trailing slash, query or credentials', () => {
    expect(labelApiBase(`${BASE}/`)).toBe(BASE);
    expect(labelApiBase('http://localhost:8787')).toBe('http://localhost:8787');
    expect(labelApiBase('http://abc.example.com')).toBeNull();
    expect(labelApiBase('ftp://abc.example.com')).toBeNull();
    expect(labelApiBase(`${BASE}?x=1`)).toBeNull();
    expect(labelApiBase('https://user:pw@abc.example.com')).toBeNull();
    expect(labelApiBase('not a url')).toBeNull();
  });
});

describe('POST /v1/labels/analyze', () => {
  it('sends only the image, its type and consent, with no cookies', async () => {
    const fetch = vi.fn(async () => json(200, validAnalysis()));
    const r = await analyzeLabel(BASE, IMAGE, { fetch, online });
    expect(r).toEqual({ ok: true, analysis: validAnalysis() });
    expect(fetch).toHaveBeenCalledTimes(1);
    const [url, init] = fetch.mock.calls[0] as unknown as [string, RequestInit];
    expect(url).toBe(`${BASE}/v1/labels/analyze`);
    expect(init).toMatchObject({ method: 'POST', credentials: 'omit', cache: 'no-store', headers: { 'Content-Type': 'application/json' } });
    expect(JSON.parse(init.body as string)).toEqual({ imageBase64: toBase64(IMAGE.bytes), mediaType: 'image/jpeg', consent: true });
  });

  it('turns 422 and the API Gateway 504 into manual fallback, 429 into rate-limited, others into http-error', async () => {
    for (const [status, reason] of [[422, 'manual-fallback'], [504, 'manual-fallback'], [429, 'rate-limited'], [400, 'http-error'], [413, 'http-error'], [500, 'http-error']] as const) {
      const fetch = vi.fn(async () => json(status, { error: 'x', requestId: 'r' }));
      expect(await analyzeLabel(BASE, IMAGE, { fetch, online })).toEqual({ ok: false, reason });
      expect(fetch).toHaveBeenCalledTimes(1); // HTTP answers are never retried
    }
  });

  it('retries once on a network error, then gives up as offline', async () => {
    const fail = vi.fn(async () => { throw new TypeError('Failed to fetch'); });
    expect(await analyzeLabel(BASE, IMAGE, { fetch: fail, online })).toEqual({ ok: false, reason: 'offline' });
    expect(fail).toHaveBeenCalledTimes(2);

    let n = 0;
    const flaky = vi.fn(async () => { n += 1; if (n === 1) throw new TypeError('network'); return json(200, validAnalysis()); });
    expect((await analyzeLabel(BASE, IMAGE, { fetch: flaky, online })).ok).toBe(true);
    expect(flaky).toHaveBeenCalledTimes(2);
  });

  it('times out at 30 s and does not retry a timeout', async () => {
    expect(LABEL_TIMEOUT_MS).toBe(30_000);
    const hang = vi.fn((_url: string, init?: RequestInit) => new Promise<Response>((_resolve, reject) => {
      init?.signal?.addEventListener('abort', () => reject(new DOMException('aborted', 'AbortError')));
    }));
    expect(await analyzeLabel(BASE, IMAGE, { fetch: hang as unknown as typeof fetch, online, timeoutMs: 20 })).toEqual({ ok: false, reason: 'timeout' });
    expect(hang).toHaveBeenCalledTimes(1);
  });

  it('sends nothing while offline, or for an image the API would refuse', async () => {
    const fetch = vi.fn(async () => json(200, validAnalysis()));
    expect(await analyzeLabel(BASE, IMAGE, { fetch, online: () => false })).toEqual({ ok: false, reason: 'offline' });
    expect(await analyzeLabel(BASE, { bytes: new Uint8Array(LABEL_IMAGE_MAX_BYTES + 1), mediaType: 'image/jpeg' }, { fetch, online })).toEqual({ ok: false, reason: 'bad-image' });
    expect(await analyzeLabel(BASE, { bytes: new Uint8Array(0), mediaType: 'image/jpeg' }, { fetch, online })).toEqual({ ok: false, reason: 'bad-image' });
    expect(await analyzeLabel(BASE, { bytes: IMAGE.bytes, mediaType: 'image/gif' as 'image/jpeg' }, { fetch, online })).toEqual({ ok: false, reason: 'bad-image' });
    expect(fetch).not.toHaveBeenCalled();
  });

  it('treats an answer that is not valid label-analysis.v1 as invalid', async () => {
    const bad = { ...validAnalysis(), requiresManualReview: false };
    for (const res of [json(200, bad), new Response('not json', { status: 200 }), json(200, null)]) {
      expect(await analyzeLabel(BASE, IMAGE, { fetch: async () => res, online })).toEqual({ ok: false, reason: 'invalid-response' });
    }
  });

  it('base64-encodes large images without overflowing the call stack', () => {
    const bytes = new Uint8Array(200_000).map((_, i) => i % 256);
    expect(atob(toBase64(bytes)).length).toBe(bytes.length);
  });
});
