// Local cache of the shared generic ingredient catalog (bedrock-label-reader task 8, design "Local-first").
// The versioned catalog JSON is kept in IndexedDB for offline use. Without an API, offline before the first sync, or
// with a broken cache, the app uses the built-in table in tareIngredients.ts. Only server catalog data is ever written
// here: no photo, no label text, no user ingredient or product name.

import type { CatalogItemV1, CatalogResponseV1 } from '../../schema/ingredient-catalog.v1';
import { INGREDIENT_CATALOG_SCHEMA_VERSION } from '../../schema/ingredient-catalog.v1';
import { CatalogClientDeps, fetchCatalog, isValidCatalogItem } from '../api/catalogClient';
import { Crest, IngredientRole, SweetIcon, TARE_INGREDIENTS } from './tareIngredients';

export interface CatalogSnapshot {
  schemaVersion: typeof INGREDIENT_CATALOG_SCHEMA_VERSION;
  latestVersion: number;
  items: CatalogItemV1[];
}

/** What the app reads, from either source. */
export interface IngredientEntry {
  canonicalId: string;
  names: { en: string; ja: string };
  aliases: { en: string[]; ja: string[] };
  roles: IngredientRole[];
  crest: Crest | null;
  color: string;
  icon: SweetIcon | null;
  density: { candidateGPerMl: number; minGPerMl: number; maxGPerMl: number } | null;
  saltFallbackPct: number | null;
}

export interface CatalogStore {
  read: () => Promise<unknown>;
  write: (snapshot: CatalogSnapshot) => Promise<void>;
}

const DB_NAME = 'ramen-witch-catalog';
const STORE = 'catalog';
const KEY = 'generic';

function openDb(idb: IDBFactory): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    const req = idb.open(DB_NAME, 1);
    req.onupgradeneeded = () => { if (!req.result.objectStoreNames.contains(STORE)) req.result.createObjectStore(STORE); };
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error);
  });
}

/** The IndexedDB store. Holds one record: the catalog snapshot. */
export function indexedDbCatalogStore(idb: IDBFactory | undefined = globalThis.indexedDB): CatalogStore {
  const withStore = async <T>(mode: IDBTransactionMode, fn: (store: IDBObjectStore) => IDBRequest<T>): Promise<T> => {
    if (!idb) throw new Error('IndexedDB is not available');
    const db = await openDb(idb);
    try {
      return await new Promise<T>((resolve, reject) => {
        const tx = db.transaction(STORE, mode);
        const req = fn(tx.objectStore(STORE));
        tx.oncomplete = () => resolve(req.result);
        tx.onerror = () => reject(tx.error);
        tx.onabort = () => reject(tx.error);
      });
    } finally {
      db.close();
    }
  };
  return {
    read: () => withStore('readonly', (store) => store.get(KEY)),
    write: async (snapshot) => { await withStore('readwrite', (store) => store.put(snapshot, KEY)); },
  };
}

/** A stored snapshot, re-checked item by item. Null when it is missing or not this schema version. */
export function checkSnapshot(value: unknown): CatalogSnapshot | null {
  if (value === null || typeof value !== 'object') return null;
  const v = value as Partial<CatalogSnapshot>;
  if (v.schemaVersion !== INGREDIENT_CATALOG_SCHEMA_VERSION || !Number.isSafeInteger(v.latestVersion) || (v.latestVersion as number) < 0 || !Array.isArray(v.items)) return null;
  return { schemaVersion: v.schemaVersion, latestVersion: v.latestVersion as number, items: v.items.filter(isValidCatalogItem) };
}

/** Apply a checked server answer to the cache: upsert changed items, drop withdrawn ones. */
export function mergeCatalog(previous: CatalogSnapshot | null, response: CatalogResponseV1): CatalogSnapshot {
  const byId = new Map((previous?.items ?? []).map((item) => [item.canonicalId, item] as const));
  for (const item of response.items) if (isValidCatalogItem(item)) byId.set(item.canonicalId, item);
  for (const id of response.removed) byId.delete(id);
  return {
    schemaVersion: INGREDIENT_CATALOG_SCHEMA_VERSION,
    latestVersion: Math.max(previous?.latestVersion ?? 0, response.latestVersion),
    items: [...byId.values()].sort((a, b) => a.canonicalId.localeCompare(b.canonicalId)),
  };
}

/** Hiragana, katakana or kanji: a Japanese alias. Romanized names such as "shōyu" stay English-side. */
const isJapanese = (text: string) => /[\u3040-\u30ff\u3400-\u9fff\uff66-\uff9f]/u.test(text);

/** The built-in table in the catalog's shape. */
export function builtInEntries(): IngredientEntry[] {
  return TARE_INGREDIENTS.map((item) => {
    const ja = item.aliases.filter(isJapanese);
    const en = item.aliases.filter((alias) => !isJapanese(alias));
    return {
      canonicalId: item.key,
      names: { en: en[0] ?? item.key, ja: ja[0] ?? en[0] ?? item.key },
      aliases: { en, ja },
      roles: [...item.roles],
      crest: item.crest ?? null,
      color: item.color,
      icon: item.sweetIcon ?? null,
      density: null,
      saltFallbackPct: null,
    };
  });
}

export function entryFromCatalog(item: CatalogItemV1): IngredientEntry {
  return {
    canonicalId: item.canonicalId,
    names: { ...item.names },
    aliases: { en: [...item.aliases.en], ja: [...item.aliases.ja] },
    roles: [...item.roles],
    crest: item.crest,
    color: item.defaultColor,
    icon: item.icon,
    density: item.density ? { ...item.density } : null,
    saltFallbackPct: item.saltFallbackPct,
  };
}

export interface LoadedCatalog {
  entries: IngredientEntry[];
  source: 'catalog' | 'built-in';
  latestVersion: number;
}

/**
 * The catalog to use now. With an API and a connection, it first syncs the changes since the cached version.
 * Never throws: every failure leaves the cache or, failing that, the built-in table.
 */
export async function loadCatalog(opts: {
  base: string | null;
  store?: CatalogStore;
  online?: () => boolean;
  client?: CatalogClientDeps;
}): Promise<LoadedCatalog> {
  const store = opts.store ?? indexedDbCatalogStore();
  const online = opts.online ?? (() => typeof navigator === 'undefined' || navigator.onLine !== false);
  let snapshot: CatalogSnapshot | null = null;
  try { snapshot = checkSnapshot(await store.read()); } catch { snapshot = null; }

  if (opts.base && online()) {
    const result = await fetchCatalog(opts.base, snapshot?.latestVersion ?? 0, opts.client);
    if (result.ok) {
      snapshot = mergeCatalog(snapshot, result.response);
      try { await store.write(snapshot); } catch { /* storage blocked: use it for this visit only */ }
    }
  }

  return snapshot && snapshot.items.length > 0
    ? { entries: snapshot.items.map(entryFromCatalog), source: 'catalog', latestVersion: snapshot.latestVersion }
    : { entries: builtInEntries(), source: 'built-in', latestVersion: 0 };
}
