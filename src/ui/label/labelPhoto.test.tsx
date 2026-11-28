import { afterEach, describe, expect, it, vi } from 'vitest';
import { renderToString } from 'react-dom/server';
import { analyzeLabel } from '../../api/labelClient';
import { FULL_CROP } from '../../engine/image';
import { draftFromAnalysis, LabelDraft, LabelPhotoPatch } from '../../engine/labelAnalysis';
import { validAnalysis } from '../../engine/labelAnalysis.fixture';
import { HEALTH_WORDS } from '../../i18n/healthWords';
import { LABEL_STRINGS } from '../../i18n/labelStrings';
import { STRINGS } from '../../i18n/strings';
import { LabelCalculator, LabelPhotoSlot, LabelPhotoSlotApi } from '../LabelCalculator';
import { createPhotoFlow, FlowStep, PhotoFlowDeps } from './flow';
import { LabelPhotoEntry, LabelPhotoView } from './LabelPhotoEntry';

const BASE = 'https://abc.execute-api.ap-northeast-1.amazonaws.com';
const JPEG = () => new Blob([new Uint8Array([0xff, 0xd8, 0xff, 0xd9])], { type: 'image/jpeg' });
const json = (status: number, body: unknown) => new Response(JSON.stringify(body), { status });

afterEach(() => { vi.unstubAllGlobals(); vi.unstubAllEnvs(); });

/** Any touch of browser storage during the flow is recorded. */
function trapStorage(): string[] {
  const touched: string[] = [];
  const trap = (name: string) => new Proxy({}, {
    get(_t, prop) { touched.push(`${name}.${String(prop)}`); return () => undefined; },
    set(_t, prop) { touched.push(`${name}.${String(prop)}=`); return true; },
  });
  for (const name of ['localStorage', 'sessionStorage', 'indexedDB', 'caches']) vi.stubGlobal(name, trap(name));
  return touched;
}

function harness(fetchImpl: (url: string, init?: RequestInit) => Promise<Response>, opts: { timeoutMs?: number } = {}) {
  const steps: FlowStep[] = [];
  const close = vi.fn();
  const revoke = vi.fn();
  const fetch = vi.fn(fetchImpl);
  const sent: Uint8Array[] = [];
  const deps: PhotoFlowDeps = {
    decode: vi.fn(async () => ({ image: {} as CanvasImageSource, width: 400, height: 300, orientation: 6, close })),
    preview: vi.fn(async () => 'blob:preview-1'),
    revoke,
    encode: vi.fn(async () => ({ bytes: new Uint8Array([0xff, 0xd8, 1, 2, 3, 0xff, 0xd9]) })),
    analyze: (image) => { sent.push(image.bytes.slice()); return analyzeLabel(BASE, image, { fetch: fetch as unknown as typeof globalThis.fetch, online: () => true, timeoutMs: opts.timeoutMs }); },
  };
  const onApply = vi.fn<(patch: LabelPhotoPatch) => void>();
  const onManualFallback = vi.fn();
  const flow = createPhotoFlow({ deps, onStep: (s) => steps.push(s), onPreview: () => {}, onApply, onManualFallback });
  const last = () => steps[steps.length - 1];
  return { flow, steps, last, deps, close, revoke, fetch, sent, onApply, onManualFallback };
}

async function toConfirm(h: ReturnType<typeof harness>): Promise<LabelDraft> {
  await h.flow.pick(JPEG());
  h.flow.next(FULL_CROP);
  await h.flow.send(FULL_CROP);
  const step = h.last();
  if (step.kind !== 'confirm') throw new Error(`expected confirm, got ${step.kind}`);
  return step.draft;
}

describe('photo is never persisted', () => {
  it('touches no localStorage, sessionStorage, IndexedDB or Cache Storage during the whole flow', async () => {
    const touched = trapStorage();
    const h = harness(async () => json(200, validAnalysis()));
    const draft = await toConfirm(h);
    h.flow.apply(draft);
    expect(h.onApply).toHaveBeenCalledTimes(1);
    expect(touched).toEqual([]);
  });

  it('drops the photo and revokes its URL once the answer is back, on cancel, and on unmount', async () => {
    const done = harness(async () => json(200, validAnalysis()));
    await toConfirm(done);
    expect(done.close).toHaveBeenCalled();
    expect(done.revoke).toHaveBeenCalledWith('blob:preview-1');

    const cancelled = harness(async () => json(200, validAnalysis()));
    await cancelled.flow.pick(JPEG());
    cancelled.flow.cancel();
    expect(cancelled.close).toHaveBeenCalled();
    expect(cancelled.revoke).toHaveBeenCalledWith('blob:preview-1');
    expect(cancelled.last()).toEqual({ kind: 'idle' });

    const unmounted = harness(async () => json(200, validAnalysis()));
    await unmounted.flow.pick(JPEG());
    unmounted.flow.dispose();
    expect(unmounted.revoke).toHaveBeenCalledWith('blob:preview-1');
  });

  it('sends only the re-encoded bytes, never the picked file', async () => {
    const h = harness(async () => json(200, validAnalysis()));
    await toConfirm(h);
    expect(h.deps.encode).toHaveBeenCalledTimes(1);
    const body = JSON.parse((h.fetch.mock.calls[0][1] as RequestInit).body as string);
    expect(Object.keys(body).sort()).toEqual(['consent', 'imageBase64', 'mediaType']);
    expect(atob(body.imageBase64).split('').map((c) => c.charCodeAt(0))).toEqual([...h.sent[0]]);
  });
});

describe('consent', () => {
  it('nothing is sent before the consent screen, and consent is not remembered', async () => {
    const h = harness(async () => json(200, validAnalysis()));
    await h.flow.pick(JPEG());
    await h.flow.send(FULL_CROP); // from the crop screen: ignored
    expect(h.fetch).not.toHaveBeenCalled();
    h.flow.next(FULL_CROP);
    expect(h.last().kind).toBe('consent');
    await h.flow.send(FULL_CROP);
    expect(h.fetch).toHaveBeenCalledTimes(1);
    await h.flow.pick(JPEG());
    await h.flow.send(FULL_CROP); // a second photo needs consent again
    expect(h.fetch).toHaveBeenCalledTimes(1);
  });

  it.each(['en', 'ja'] as const)('%s: says what is sent, where, that it is not stored, and that results must be checked', (lang) => {
    const s = LABEL_STRINGS[lang];
    const html = renderToString(<LabelPhotoView lang={lang} step={{ kind: 'consent', crop: FULL_CROP }} preview={null}
      onPick={() => {}} onCrop={() => {}} onNext={() => {}} onSend={() => {}} onCancel={() => {}} onDraft={() => {}} onApply={() => {}} />);
    for (const text of [s.consentWhat, s.consentWhere, s.consentStorage, s.consentCheck, s.send, s.cancel]) expect(html).toContain(text.replace(/'/g, '&#x27;'));
    expect(s.consentWhere).toMatch(/AWS/);
    expect(s.consentWhere).toMatch(/Amazon Bedrock/);
  });
});

describe('confirmation gate', () => {
  it('nothing is applied before Apply; Apply goes through the form slot and its salt check', async () => {
    let api: LabelPhotoSlotApi | null = null;
    const onPhotoApply = vi.fn();
    const onApplyManual = vi.fn();
    renderToString(<LabelCalculator t={STRINGS.en} onApply={onApplyManual} onPhotoApply={onPhotoApply} onCancel={() => {}} onReadPhoto={(a) => { api = a; return null; }} />);
    const slot = api as unknown as LabelPhotoSlotApi;
    const h = harness(async () => json(200, validAnalysis()));
    const draft = await toConfirm(h);
    h.flow.editDraft({ ...draft, rowCrest: 'inosinate' });
    expect(h.onApply).not.toHaveBeenCalled();

    h.onApply.mockImplementation((patch) => slot.apply(patch));
    h.flow.apply({ ...draft, rowCrest: 'inosinate' });
    expect(onPhotoApply).toHaveBeenCalledTimes(1);
    expect(onPhotoApply).toHaveBeenCalledWith({ saltPct: 14.5, roles: ['salt', 'sweet', 'extract'], crest: 'inosinate' });
    expect(onApplyManual).not.toHaveBeenCalled();

    slot.apply({ saltPct: 101 }); // the slot's own check refuses a value no form could produce
    expect(onPhotoApply).toHaveBeenCalledTimes(1);
  });

  it('a salt % the app would refuse stays on the form with a message', async () => {
    const h = harness(async () => json(200, { ...validAnalysis(), label: { basis: 'perServing', servingG: 5, sodiumMg: null, saltEquivalentG: 10 } }));
    const draft = await toConfirm(h);
    h.flow.apply(draft);
    expect(h.onApply).not.toHaveBeenCalled();
    expect(h.last()).toMatchObject({ kind: 'confirm', error: 'salt-not-calculated' });
  });
});

describe('errors fall back to manual entry', () => {
  const cases: [string, (url: string, init?: RequestInit) => Promise<Response>, string][] = [
    ['422', async () => json(422, { error: 'manual_fallback', requestId: 'r1' }), 'manual-fallback'],
    ['504', async () => json(504, { error: 'manual_fallback' }), 'manual-fallback'],
    ['429', async () => json(429, { error: 'rate_limited', requestId: 'waf' }), 'rate-limited'],
    ['timeout', (_u, init) => new Promise((_r, reject) => init?.signal?.addEventListener('abort', () => reject(new DOMException('a', 'AbortError')))), 'timeout'],
    ['offline', async () => { throw new TypeError('Failed to fetch'); }, 'offline'],
    ['invalid answer', async () => json(200, { ...validAnalysis(), extra: true }), 'invalid-response'],
  ];
  it.each(cases)('%s: shows the message, opens manual entry empty, applies nothing', async (_name, fetchImpl, reason) => {
    const h = harness(fetchImpl, { timeoutMs: 10 });
    await h.flow.pick(JPEG());
    h.flow.next(FULL_CROP);
    await h.flow.send(FULL_CROP);
    expect(h.last()).toEqual({ kind: 'idle', failure: reason });
    expect(h.onManualFallback).toHaveBeenCalledTimes(1);
    expect(h.onApply).not.toHaveBeenCalled();
    expect(h.close).toHaveBeenCalled();
    const s = LABEL_STRINGS.en;
    const html = renderToString(<LabelPhotoView lang="en" step={h.last()} preview={null}
      onPick={() => {}} onCrop={() => {}} onNext={() => {}} onSend={() => {}} onCancel={() => {}} onDraft={() => {}} onApply={() => {}} />);
    expect(html).toContain(s.failed);
  });

  it('a file that is not an image is refused before anything is decoded or sent', async () => {
    const h = harness(async () => json(200, validAnalysis()));
    await h.flow.pick(new Blob(['<svg/>'], { type: 'text/html' }));
    expect(h.last()).toEqual({ kind: 'idle', failure: 'not-image' });
    expect(h.deps.decode).not.toHaveBeenCalled();
    expect(h.fetch).not.toHaveBeenCalled();
  });

  it('a late answer after Cancel is ignored', async () => {
    let resolve: (r: Response) => void = () => {};
    const h = harness(() => new Promise((r) => { resolve = r; }));
    await h.flow.pick(JPEG());
    h.flow.next(FULL_CROP);
    const pending = h.flow.send(FULL_CROP);
    await vi.waitFor(() => expect(h.fetch).toHaveBeenCalled());
    h.flow.cancel();
    resolve(json(200, validAnalysis()));
    await pending;
    expect(h.last()).toEqual({ kind: 'idle' });
    expect(h.onManualFallback).not.toHaveBeenCalled();
  });
});

describe('entry button', () => {
  const inForm = () => renderToString(<LabelPhotoSlot.Provider value={(api) => <LabelPhotoEntry lang="en" onApply={api.apply} onManualFallback={api.manualFallback} />}>
    <LabelCalculator t={STRINGS.en} onApply={() => {}} onCancel={() => {}} />
  </LabelPhotoSlot.Provider>);

  it('is hidden entirely when VITE_LABEL_API_URL is not set', () => {
    expect(renderToString(<LabelPhotoEntry lang="en" onApply={() => {}} onManualFallback={() => {}} />)).toBe('');
    const html = inForm();
    expect(html).not.toContain(LABEL_STRINGS.en.entry);
    expect(html).not.toContain('type="file"');
  });

  it('is a clearly labeled optional action, image files only, when the API is configured', () => {
    vi.stubEnv('VITE_LABEL_API_URL', BASE);
    const html = inForm();
    expect(html).toContain(LABEL_STRINGS.en.entry);
    expect(html).toContain(LABEL_STRINGS.en.entryNote);
    expect(html).toContain('accept="image/*"');
    expect(LABEL_STRINGS.en.entry).toMatch(/sends the photo/);
    expect(LABEL_STRINGS.ja.entry).toMatch(/写真を送ります/);
  });
});

describe('untrusted text', () => {
  it('renders model text as text, never as HTML', () => {
    const evil = '<img src=x onerror=alert(1)>';
    const analysis = validAnalysis();
    analysis.ingredients[0] = { ...analysis.ingredients[0], sourceText: evil, genericName: evil, evidence: evil };
    analysis.warnings = [evil];
    const html = renderToString(<LabelPhotoView lang="en" step={{ kind: 'confirm', draft: draftFromAnalysis(analysis) }} preview={null}
      onPick={() => {}} onCrop={() => {}} onNext={() => {}} onSend={() => {}} onCancel={() => {}} onDraft={() => {}} onApply={() => {}} />);
    expect(html).not.toContain('<img src=x');
    expect(html).toContain('&lt;img src=x onerror=alert(1)&gt;');
  });

  it.each(['en', 'ja'] as const)('%s: shows every value with its role, crest and evidence, and the salt formula', (lang) => {
    const t = STRINGS[lang];
    const html = renderToString(<LabelPhotoView lang={lang} step={{ kind: 'confirm', draft: draftFromAnalysis(validAnalysis()) }} preview={null}
      onPick={() => {}} onCrop={() => {}} onNext={() => {}} onSend={() => {}} onCancel={() => {}} onDraft={() => {}} onApply={() => {}} />);
    for (const item of validAnalysis().ingredients) {
      expect(html).toContain(item.sourceText);
      expect(html).toContain(item.genericName);
      if (item.evidence) expect(html).toContain(item.evidence);
    }
    expect(html).toContain(t.labelResult('14.5'));
    expect(html).toContain(t.crestNames.glutamate);
    expect(html).toContain(LABEL_STRINGS[lang].namelessCrest);
    expect((html.match(/type="checkbox"/g) ?? []).length).toBeGreaterThanOrEqual(4); // figures + one per ingredient
  });
});

describe('no health or nutrition words in the label reader strings (fixed rule 6)', () => {
  it.each(['en', 'ja'] as const)('%s', (lang) => {
    const texts: string[] = [];
    const walk = (v: unknown): void => {
      if (typeof v === 'string') texts.push(v);
      else if (typeof v === 'function') walk((v as (x: string) => unknown)('50'));
      else if (v && typeof v === 'object') Object.values(v).forEach(walk);
    };
    walk(LABEL_STRINGS[lang]);
    expect(texts.length).toBeGreaterThan(40);
    expect(texts.filter((x) => HEALTH_WORDS.test(x))).toEqual([]);
  });
});
