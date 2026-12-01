import { describe, expect, it } from 'vitest';
import { ScanCommand } from '@aws-sdk/lib-dynamodb';
import seed from '../seed/catalog.v1.json';
import { TARE_INGREDIENTS } from '../../src/data/tareIngredients';
import type { CatalogItemV1 } from '../../schema/ingredient-catalog.v1';
import { isCatalogDocument, isPublishableItem, stringsOf } from '../src/catalog/catalogSchema';
import { catalogResponse, createCatalogHandler, createDynamoCatalogStore } from '../src/catalog/handler';
import { buildSeed } from '../src/catalog/seedFromApp';
import { BRAND_WORDS, hasBrandWords, hasHealthWords } from '../src/domain/contentRules';
import { CONTEXT, ORIGIN, OTHER_ORIGIN, eventFor, fakeNow, parseBody } from './helpers';

const items = seed.items as CatalogItemV1[];

describe('the brand and product word list (the idea of the health-word list, for R3.2)', () => {
  it('catches brand, product, maker and shop names', () => {
    for (const s of [
      'Kikkoman soy sauce', 'KIKKOMAN', 'ｋｉｋｋｏｍａｎ', 'Yamasa', 'Ajinomoto', 'Hon-dashi', 'S&B curry', 'Lee Kum Kee oyster sauce',
      'Maggi seasoning', 'Knorr stock', 'Red Boat fish sauce', 'Maldon salt',
      'キッコーマン しょうゆ', 'ヤマサ醤油', 'ミツカン酢', '味の素', 'ほんだし', 'マルコメ味噌', '伯方の塩', '茅乃舎だし', 'ヒガシマル',
      'Umami King®', 'Dashi Master™', 'Example Foods Co., Ltd.', 'Example Inc.', 'example brand', '株式会社サンプル', '㈱サンプル',
      '製造者：サンプル食品', '販売者 サンプル',
    ]) expect(hasBrandWords(s), s).toBe(true);
  });

  it('allows generic food names, including every alias already in the app', () => {
    const generic = [
      'soy sauce', 'light soy sauce', 'dark soy sauce', 'tamari', 'white miso', 'red miso', 'fish sauce', 'oyster sauce',
      'kombu', 'katsuobushi', 'niboshi', 'dried shiitake', 'rice vinegar', 'mirin', 'cooking sake', 'sea salt', 'rock salt',
      'house special', 'chicken stock', 'pork bone broth', 'yeast extract', 'sesame oil', 'ginger', 'garlic', 'yuzu',
      'しょうゆ', '濃口醤油', '薄口醤油', 'たまり醤油', '白味噌', '赤味噌', '米酢', '黒酢', '昆布', '鰹節', '本みりん', '料理酒',
      '酵母エキス', 'ごま油', '生姜', 'にんにく', '柚子', 'しょっつる', 'ナンプラー', '光', 'ひかり',
      ...TARE_INGREDIENTS.flatMap((d) => d.aliases),
    ];
    for (const s of generic) expect(hasBrandWords(s), s).toBe(false);
  });
});

describe('catalog seed (backend/seed/catalog.v1.json)', () => {
  it('is up to date with src/data/tareIngredients.ts (run `npm run seed:build` if not)', () => {
    expect(seed).toEqual(buildSeed());
  });

  it('matches the ingredient-catalog.v1 schema', () => {
    expect(isCatalogDocument(seed)).toBe(true);
    expect(items).toHaveLength(TARE_INGREDIENTS.length);
  });

  it('every item can be served: schema, brand and health checks', () => {
    for (const item of items) expect(isPublishableItem(item), item.canonicalId).toBe(true);
  });

  it('no key or value anywhere in the seed matches the brand and product list', () => {
    const strings = stringsOf(seed);
    expect(strings.length).toBeGreaterThan(300);
    expect(strings.filter((s) => BRAND_WORDS.test(s) || hasBrandWords(s))).toEqual([]);
  });

  it('no item makes a health claim', () => {
    for (const item of items) {
      const { source: _source, ...rest } = item;
      expect(stringsOf(rest).filter(hasHealthWords), item.canonicalId).toEqual([]);
    }
  });

  it('has unique IDs and keeps the app roles and crests', () => {
    expect(new Set(items.map((i) => i.canonicalId)).size).toBe(items.length);
    for (const d of TARE_INGREDIENTS) {
      const item = items.find((i) => i.canonicalId === d.key)!;
      expect(item.roles).toEqual(d.roles);
      expect(item.crest).toBe(d.roles.includes('extract') ? (d.crest ?? 'unknown') : null);
    }
  });

  it('carries no density or salt value the brief does not give', () => {
    for (const item of items) {
      expect(item.density).toBeNull();
      expect(item.saltFallbackPct).toBeNull();
    }
  });
});

describe('item checks reject what must never be served', () => {
  const base = items[2];
  const cases: [string, unknown][] = [
    ['brand in an alias', { ...base, aliases: { en: ['Kikkoman soy sauce'], ja: [] } }],
    ['brand as a key', { ...base, names: { en: 'soy sauce', ja: '醤油', kikkoman: 'x' } }],
    ['shop name in a name', { ...base, names: { en: 'soy sauce', ja: '株式会社サンプル醤油' } }],
    ['product field', { ...base, productName: 'Super Shoyu' }],
    ['health claim', { ...base, aliases: { en: ['low-sodium soy sauce'], ja: [] } }],
    ['unknown role', { ...base, roles: ['salt', 'umami'] }],
    ['bad color', { ...base, defaultColor: 'green' }],
  ];
  for (const [name, item] of cases) it(name, () => expect(isPublishableItem(item)).toBe(false));
});

describe('GET /v1/catalog', () => {
  // The seed's own version moves as the seed grows; the edits below come after it.
  const base = Math.max(...items.map((i) => i.catalogVersion));
  const v2: CatalogItemV1 = { ...items[0], catalogVersion: base + 1, aliases: { ...items[0].aliases, en: [...items[0].aliases.en, 'fine salt'] } };
  const withdrawn: CatalogItemV1 = { ...items[1], catalogVersion: base + 2, ownerApproved: false };
  const stored = [v2, withdrawn, ...items.slice(2)];

  it('returns every approved item for since=0, and nothing withdrawn', () => {
    const body = catalogResponse(stored, 0);
    expect(isCatalogDocument(body)).toBe(true);
    expect(body.latestVersion).toBe(base + 2);
    expect(body.items).toHaveLength(items.length - 1);
    expect(body.items.some((i) => i.canonicalId === 'mineral-salt')).toBe(false);
    expect(body.removed).toEqual(['mineral-salt']);
  });

  it('returns only later changes for since=<version>', () => {
    expect(catalogResponse(stored, base)).toMatchObject({ latestVersion: base + 2, items: [v2], removed: ['mineral-salt'] });
    expect(catalogResponse(stored, base + 1)).toMatchObject({ items: [], removed: ['mineral-salt'] });
    expect(catalogResponse(stored, base + 2)).toMatchObject({ items: [], removed: [] });
  });

  it('never serves a stored item that fails the checks; it is reported as removed', () => {
    const tampered = { ...items[3], catalogVersion: 4, aliases: { en: ['Kikkoman'], ja: [] } };
    const body = catalogResponse([...items.slice(0, 3), tampered], 0);
    expect(body.items.map((i) => i.canonicalId)).not.toContain(items[3].canonicalId);
    expect(body.removed).toEqual([items[3].canonicalId]);
    expect(catalogResponse([{ junk: true }, null, 'x'], 0)).toEqual({ schemaVersion: 'ingredient-catalog.v1', latestVersion: 0, items: [], removed: [] });
  });

  const handler = createCatalogHandler({ store: { listAll: async () => stored }, allowedOrigins: [ORIGIN], log: () => {}, now: fakeNow() });

  it('serves the response with CORS and a short public cache', async () => {
    const res = await handler(eventFor(undefined, { method: 'GET', query: { since: String(base) } }), CONTEXT);
    expect(res.statusCode).toBe(200);
    expect(res.headers).toMatchObject({ 'Access-Control-Allow-Origin': ORIGIN, 'Cache-Control': 'public, max-age=300' });
    expect(parseBody(res)).toMatchObject({ latestVersion: base + 2, removed: ['mineral-salt'] });
    expect((await handler(eventFor(undefined, { method: 'GET' }), CONTEXT)).statusCode).toBe(200);
  });

  it('refuses bad since values, unknown parameters and foreign origins', async () => {
    const queries: Record<string, string>[] = [{ since: '-1' }, { since: '1.5' }, { since: 'abc' }, { since: '9999999999' }, { since: '1', brand: 'x' }];
    for (const query of queries) {
      expect((await handler(eventFor(undefined, { method: 'GET', query }), CONTEXT)).statusCode, JSON.stringify(query)).toBe(400);
    }
    expect((await handler(eventFor(undefined, { method: 'GET', origin: OTHER_ORIGIN }), CONTEXT)).statusCode).toBe(403);
  });

  it('a store failure is a 500 with no detail', async () => {
    const failing = createCatalogHandler({
      store: { listAll: async () => Promise.reject(new Error('table IngredientCatalog missing')) },
      allowedOrigins: [ORIGIN],
      log: () => {},
    });
    const res = await failing(eventFor(undefined, { method: 'GET' }), CONTEXT);
    expect(res.statusCode).toBe(500);
    expect(parseBody(res)).toEqual({ error: 'internal_error', requestId: 'req-0001-test' });
  });

  it('the DynamoDB store reads every page with Scan and only the schema fields', async () => {
    const sent: ScanCommand[] = [];
    const pages = [
      { Items: items.slice(0, 2), LastEvaluatedKey: { canonicalId: 'b' } },
      { Items: items.slice(2) },
    ];
    const store = createDynamoCatalogStore({ send: (async (c: ScanCommand) => (sent.push(c), pages[sent.length - 1])) as any }, 'IngredientCatalogTable');
    expect(await store.listAll()).toEqual(items);
    expect(sent).toHaveLength(2);
    expect(sent.every((c) => c instanceof ScanCommand && c.input.TableName === 'IngredientCatalogTable')).toBe(true);
    expect(sent[1].input.ExclusiveStartKey).toEqual({ canonicalId: 'b' });
    expect(Object.values(sent[0].input.ExpressionAttributeNames ?? {})).toEqual(Object.keys(items[0]));
  });
});
