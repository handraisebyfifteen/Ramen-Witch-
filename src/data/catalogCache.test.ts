import { describe, expect, it, vi } from 'vitest';
import type { CatalogItemV1, CatalogResponseV1 } from '../../schema/ingredient-catalog.v1';
import { checkCatalogResponse, fetchCatalog, forbiddenCatalogKey } from '../api/catalogClient';
import { builtInEntries, CatalogSnapshot, CatalogStore, checkSnapshot, loadCatalog, mergeCatalog } from './catalogCache';
import { TARE_INGREDIENTS } from './tareIngredients';

const BASE = 'https://abc.execute-api.ap-northeast-1.amazonaws.com';
const item = (id: string, patch: Partial<CatalogItemV1> = {}): CatalogItemV1 => ({
  canonicalId: id, schemaVersion: 'ingredient-catalog.v1', catalogVersion: 1,
  names: { en: id, ja: id }, aliases: { en: [id], ja: [] }, roles: ['extract'], crest: 'glutamate', defaultColor: '#75a7c8',
  icon: null, density: null, saltFallbackPct: null, source: 'owner', checkedDate: '2026-11-27', ownerApproved: true, ...patch,
});
const response = (items: CatalogItemV1[], latestVersion = 3, removed: string[] = []): CatalogResponseV1 =>
  ({ schemaVersion: 'ingredient-catalog.v1', latestVersion, items, removed });
const ok = (body: unknown) => async () => new Response(JSON.stringify(body), { status: 200 });

function memoryStore(initial?: unknown): CatalogStore & { saved: CatalogSnapshot[] } {
  let value = initial;
  const saved: CatalogSnapshot[] = [];
  return { saved, read: async () => value, write: async (s) => { saved.push(s); value = s; } };
}

describe('catalog client', () => {
  it('sends only the cached version, as an integer', async () => {
    const fetch = vi.fn(ok(response([item('kombu')])));
    await fetchCatalog(BASE, 7, { fetch });
    await fetchCatalog(BASE, -1, { fetch });
    await fetchCatalog(BASE, 1.5, { fetch });
    expect(fetch.mock.calls.map((c) => (c as unknown as [string])[0])).toEqual([`${BASE}/v1/catalog?since=7`, `${BASE}/v1/catalog?since=0`, `${BASE}/v1/catalog?since=0`]);
    const init = (fetch.mock.calls[0] as unknown as [string, RequestInit])[1];
    expect(init).toMatchObject({ method: 'GET', credentials: 'omit' });
    expect(init.body).toBeUndefined();
  });

  it('rejects brand, product and shop fields anywhere', () => {
    for (const key of ['brand', 'productName', 'shop_name', 'Manufacturer', 'store']) {
      const bad = response([{ ...item('kombu'), [key]: 'Acme' } as CatalogItemV1]);
      expect(checkCatalogResponse(bad).ok).toBe(false);
      expect(forbiddenCatalogKey({ a: [{ [key]: 1 }] })).not.toBeNull();
    }
    expect(forbiddenCatalogKey(response([item('kombu')]))).toBeNull();
  });

  it('keeps only owner-approved items and rejects schema violations', async () => {
    const r = checkCatalogResponse(response([item('kombu'), item('niboshi', { ownerApproved: false })]));
    expect(r.ok && r.value.items.map((i) => i.canonicalId)).toEqual(['kombu']);
    expect(checkCatalogResponse(response([item('Kombu Brand')])).ok).toBe(false);
    expect(checkCatalogResponse(response([item('kombu', { defaultColor: 'green' })])).ok).toBe(false);
    expect(checkCatalogResponse({ ...response([]), latestVersion: -1 }).ok).toBe(false);
    expect(await fetchCatalog(BASE, 0, { fetch: ok({ nope: true }) })).toEqual({ ok: false, reason: 'invalid-response' });
    expect(await fetchCatalog(BASE, 0, { fetch: async () => new Response('', { status: 500 }) })).toEqual({ ok: false, reason: 'http-error' });
    expect(await fetchCatalog(BASE, 0, { fetch: async () => { throw new TypeError('offline'); } })).toEqual({ ok: false, reason: 'offline' });
  });
});

describe('catalog cache', () => {
  it('uses the built-in table, and calls nothing, when no API is configured', async () => {
    const fetch = vi.fn(ok(response([])));
    const store = memoryStore();
    const loaded = await loadCatalog({ base: null, store, client: { fetch } });
    expect(loaded.source).toBe('built-in');
    expect(loaded.entries.map((e) => e.canonicalId)).toEqual(TARE_INGREDIENTS.map((i) => i.key));
    expect(fetch).not.toHaveBeenCalled();
    expect(store.saved).toEqual([]);
  });

  it('syncs since the cached version, upserts and removes, and stores the result', async () => {
    const store = memoryStore({ schemaVersion: 'ingredient-catalog.v1', latestVersion: 2, items: [item('kombu'), item('niboshi')] });
    const fetch = vi.fn(ok(response([item('kombu', { catalogVersion: 3, crest: 'unknown' }), item('sake')], 3, ['niboshi'])));
    const loaded = await loadCatalog({ base: BASE, store, online: () => true, client: { fetch } });
    expect((fetch.mock.calls[0] as unknown as [string])[0]).toBe(`${BASE}/v1/catalog?since=2`);
    expect(loaded.source).toBe('catalog');
    expect(loaded.latestVersion).toBe(3);
    expect(loaded.entries.map((e) => [e.canonicalId, e.crest])).toEqual([['kombu', 'unknown'], ['sake', 'glutamate']]);
    expect(store.saved).toHaveLength(1);
    expect(Object.keys(store.saved[0]).sort()).toEqual(['items', 'latestVersion', 'schemaVersion']);
  });

  it('uses the cache offline, and the built-in table offline before the first sync', async () => {
    const fetch = vi.fn(ok(response([])));
    const cached = memoryStore({ schemaVersion: 'ingredient-catalog.v1', latestVersion: 5, items: [item('kombu')] });
    expect((await loadCatalog({ base: BASE, store: cached, online: () => false, client: { fetch } })).entries.map((e) => e.canonicalId)).toEqual(['kombu']);
    expect((await loadCatalog({ base: BASE, store: memoryStore(), online: () => false, client: { fetch } })).source).toBe('built-in');
    expect(fetch).not.toHaveBeenCalled();
    const failing = await loadCatalog({ base: BASE, store: memoryStore(), online: () => true, client: { fetch: async () => { throw new TypeError('x'); } } });
    expect(failing.source).toBe('built-in');
  });

  it('ignores a damaged or foreign cache and items that no longer pass the checks', async () => {
    expect(checkSnapshot(null)).toBeNull();
    expect(checkSnapshot({ schemaVersion: 'v0', latestVersion: 1, items: [] })).toBeNull();
    expect(checkSnapshot({ schemaVersion: 'ingredient-catalog.v1', latestVersion: 1.5, items: [] })).toBeNull();
    const mixed = checkSnapshot({ schemaVersion: 'ingredient-catalog.v1', latestVersion: 1, items: [item('kombu'), { ...item('x'), brand: 'Acme' }, item('y', { ownerApproved: false })] });
    expect(mixed?.items.map((i) => i.canonicalId)).toEqual(['kombu']);
    const broken: CatalogStore = { read: async () => { throw new Error('blocked'); }, write: async () => { throw new Error('blocked'); } };
    expect((await loadCatalog({ base: BASE, store: broken, online: () => true, client: { fetch: ok(response([item('kombu')])) } })).source).toBe('catalog');
  });

  it('merges only checked server items: nothing else can enter the shared catalog', () => {
    const merged = mergeCatalog(null, response([item('kombu'), { ...item('my-miso'), productName: 'Grandma brand' } as CatalogItemV1]));
    expect(merged.items.map((i) => i.canonicalId)).toEqual(['kombu']);
  });

  it('the built-in fallback carries no brand, product or shop field and matches the built-in table', () => {
    const entries = builtInEntries();
    expect(forbiddenCatalogKey(entries)).toBeNull();
    expect(entries).toHaveLength(TARE_INGREDIENTS.length);
    const soy = entries.find((e) => e.canonicalId === 'soy-sauce')!;
    expect(soy).toMatchObject({ names: { en: 'soy sauce', ja: '醤油' }, roles: ['salt', 'extract'], crest: 'glutamate', density: null, saltFallbackPct: null });
  });
});
