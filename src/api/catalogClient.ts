// Browser client for GET /v1/catalog?since= (bedrock-label-reader R3.1-R3.2, task 8).
// Read-only: the only thing sent is the integer catalog version. No user text, label text or product name ever leaves
// the app on this path. The answer is checked against ingredient-catalog.v1 and for brand/product/shop fields.

import schemaText from '../../schema/ingredient-catalog.v1.json?raw';
import type { CatalogItemV1, CatalogResponseV1 } from '../../schema/ingredient-catalog.v1';
import { loadSchema, Schema, schemaErrors } from '../engine/schemaCheck';

export const CATALOG_SCHEMA: Schema = loadSchema(schemaText);
const ITEM_SCHEMA = (CATALOG_SCHEMA.$defs as Record<string, Schema>).item;
export const CATALOG_TIMEOUT_MS = 10_000;

/** Field names that would carry a brand, product, maker or shop. The shared catalog is generic food knowledge only. */
const FORBIDDEN_KEY = /^(brand|brands|brandname|product|products|productname|shop|shopname|store|storename|manufacturer|maker|company|retailer)$/i;

/** Path of the first forbidden field name anywhere in the value, or null. */
export function forbiddenCatalogKey(value: unknown, path = ''): string | null {
  if (Array.isArray(value)) {
    for (let i = 0; i < value.length; i++) {
      const hit = forbiddenCatalogKey(value[i], `${path}/${i}`);
      if (hit) return hit;
    }
    return null;
  }
  if (value === null || typeof value !== 'object') return null;
  for (const [key, child] of Object.entries(value)) {
    if (FORBIDDEN_KEY.test(key.replace(/[_\s-]/g, ''))) return `${path}/${key}`;
    const hit = forbiddenCatalogKey(child, `${path}/${key}`);
    if (hit) return hit;
  }
  return null;
}

/** One catalog item as stored or received: schema-valid, owner approved, no forbidden field. */
export function isValidCatalogItem(item: unknown): item is CatalogItemV1 {
  return schemaErrors(ITEM_SCHEMA, item, CATALOG_SCHEMA).length === 0
    && forbiddenCatalogKey(item) === null
    && (item as CatalogItemV1).ownerApproved === true;
}

export type CatalogCheck = { ok: true; value: CatalogResponseV1 } | { ok: false; errors: string[] };

/** The whole response must conform; then only owner-approved items are kept. */
export function checkCatalogResponse(value: unknown): CatalogCheck {
  const errors = schemaErrors(CATALOG_SCHEMA, value);
  const forbidden = forbiddenCatalogKey(value);
  if (forbidden) errors.push(`${forbidden}: forbidden in the shared catalog`);
  if (errors.length > 0) return { ok: false, errors };
  const response = value as CatalogResponseV1;
  return { ok: true, value: { ...response, items: response.items.filter((item) => item.ownerApproved === true) } };
}

export type CatalogFetchResult = { ok: true; response: CatalogResponseV1 } | { ok: false; reason: 'offline' | 'timeout' | 'http-error' | 'invalid-response' };

export interface CatalogClientDeps {
  fetch?: typeof fetch;
  timeoutMs?: number;
}

/** Changes after `since` (everything when 0). Never throws. */
export async function fetchCatalog(base: string, since: number, deps: CatalogClientDeps = {}): Promise<CatalogFetchResult> {
  const doFetch = deps.fetch ?? globalThis.fetch.bind(globalThis);
  const version = Number.isSafeInteger(since) && since > 0 ? since : 0;
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), deps.timeoutMs ?? CATALOG_TIMEOUT_MS);
  try {
    const res = await doFetch(`${base}/v1/catalog?since=${version}`, { method: 'GET', credentials: 'omit', signal: controller.signal });
    if (res.status !== 200) return { ok: false, reason: 'http-error' };
    let json: unknown;
    try { json = JSON.parse(await res.text()); } catch { return { ok: false, reason: 'invalid-response' }; }
    const checked = checkCatalogResponse(json);
    return checked.ok ? { ok: true, response: checked.value } : { ok: false, reason: 'invalid-response' };
  } catch (error) {
    const aborted = error instanceof DOMException && (error.name === 'AbortError' || error.name === 'TimeoutError');
    return { ok: false, reason: aborted ? 'timeout' : 'offline' };
  } finally {
    clearTimeout(timer);
  }
}
