import { describe, expect, it } from 'vitest';
import swSource from '../public/sw.js?raw';
import { buildIdFrom, injectBuildId } from './swBuildId';

type Handler = (e: any) => void;

/** Run sw.js against a small fake of the service worker environment. */
function boot(opts: { online: boolean; id: string; origin?: string }) {
  const handlers: Record<string, Handler> = {};
  const stores = new Map<string, Map<string, any>>();
  const origin = opts.origin ?? 'https://example.test';
  const open = (name: string) => {
    if (!stores.has(name)) stores.set(name, new Map());
    const m = stores.get(name)!;
    return Promise.resolve({
      addAll: async (urls: string[]) => urls.forEach((u) => m.set(new URL(u, `${origin}/`).href, { fromCache: u })),
      put: async (req: any, res: any) => { m.set(req.url, res); },
    });
  };
  const caches = {
    open,
    keys: async () => [...stores.keys()],
    delete: async (k: string) => stores.delete(k),
    match: async (req: any) => {
      const url = typeof req === 'string' ? new URL(req, `${origin}/`).href : req.url;
      for (const m of stores.values()) if (m.has(url)) return m.get(url);
      return undefined;
    },
  };
  const net = { calls: [] as string[] };
  const fetchFn = async (req: any) => {
    net.calls.push(req.url);
    if (!opts.online) throw new Error('offline');
    return { ok: true, fromNetwork: req.url, clone() { return this; } };
  };
  const self = {
    location: { origin },
    clients: { claim: async () => {} },
    skipWaiting: () => {},
    addEventListener: (type: string, h: Handler) => { handlers[type] = h; },
  };
  const code = injectBuildId(swSource, opts.id);
  new Function('self', 'caches', 'fetch', 'Response', 'URL', code)(self, caches, fetchFn, { error: () => ({ error: true }) }, URL);
  const request = async (url: string, mode = 'cors') => {
    let result: any;
    handlers.fetch({ request: { method: 'GET', url: `${origin}${url}`, mode }, respondWith: (p: any) => { result = p; } });
    return result === undefined ? undefined : await result;
  };
  return { handlers, stores, net, request, origin };
}

describe('service worker', () => {
  it('index.html and navigations go to the network first, so a deploy reaches installed apps', async () => {
    const sw = boot({ online: true, id: 'aaa' });
    await sw.handlers.install({ waitUntil: (p: Promise<unknown>) => p });
    // The old cached index.html must lose to the network.
    const res = await sw.request('/index.html', 'navigate');
    expect(res.fromNetwork).toContain('/index.html');
    const nav = await sw.request('/', 'navigate');
    expect(nav.fromNetwork).toBeDefined();
  });
  it('falls back to the cache when offline', async () => {
    const online = boot({ online: true, id: 'aaa' });
    await online.handlers.install({ waitUntil: (p: Promise<unknown>) => p });
    await online.request('/index.html', 'navigate'); // remembered
    const offline = boot({ online: false, id: 'aaa' });
    offline.stores.set('ramen-witch-aaa', online.stores.get('ramen-witch-aaa')!);
    const res = await offline.request('/some/page', 'navigate');
    expect(res.fromCache ?? res.fromNetwork).toBeDefined();
  });
  it('hashed assets are cache first', async () => {
    const sw = boot({ online: true, id: 'aaa' });
    const first = await sw.request('/assets/index-abc.js');
    expect(first.fromNetwork).toBeDefined();
    const before = sw.net.calls.length;
    await new Promise((r) => setTimeout(r, 0));
    await sw.request('/assets/index-abc.js');
    expect(sw.net.calls.length).toBe(before); // served from the cache
  });
  it('the cache name carries the build id and activation removes the old caches', async () => {
    const sw = boot({ online: true, id: 'new1' });
    sw.stores.set('ramen-witch-v1', new Map());
    sw.stores.set('ramen-witch-old', new Map());
    await sw.handlers.install({ waitUntil: (p: Promise<unknown>) => p });
    await sw.handlers.activate({ waitUntil: (p: Promise<unknown>) => p });
    expect([...sw.stores.keys()]).toEqual(['ramen-witch-new1']);
  });
  it('ignores cross-origin and non-GET requests', async () => {
    const sw = boot({ online: true, id: 'aaa' });
    let called = false;
    sw.handlers.fetch({ request: { method: 'POST', url: `${sw.origin}/x`, mode: 'cors' }, respondWith: () => { called = true; } });
    sw.handlers.fetch({ request: { method: 'GET', url: 'https://other.test/x', mode: 'cors' }, respondWith: () => { called = true; } });
    expect(called).toBe(false);
  });
});

describe('build id', () => {
  it('changes when any file name changes and does not depend on order', () => {
    const a = buildIdFrom(['index-abc.js', 'index-1.css']);
    expect(buildIdFrom(['index-1.css', 'index-abc.js'])).toBe(a);
    expect(buildIdFrom(['index-abd.js', 'index-1.css'])).not.toBe(a);
  });
  it('is written into the service worker, and a missing placeholder fails', () => {
    expect(injectBuildId(swSource, 'zzz')).not.toContain('__BUILD_ID__');
    expect(injectBuildId(swSource, 'zzz')).toContain("const BUILD_ID = 'zzz'");
    expect(() => injectBuildId('nothing', 'zzz')).toThrow();
  });
});
