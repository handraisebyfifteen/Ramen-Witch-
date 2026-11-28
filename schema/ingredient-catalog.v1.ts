/**
 * Hand-written TypeScript view of `ingredient-catalog.v1.json` (the source of truth).
 * Response of GET /v1/catalog?since=<latestVersion>.
 */

export const INGREDIENT_CATALOG_SCHEMA_VERSION = 'ingredient-catalog.v1' as const;

export type CatalogRole = 'salt' | 'sweet' | 'extract';
export type CatalogCrest = 'glutamate' | 'inosinate' | 'guanylate' | 'succinate' | 'acid' | 'unknown';
export type CatalogIcon = 'rice-ear' | 'bee' | 'sugar-pot' | 'plain';

export interface CatalogItemV1 {
  /** Lowercase, hyphenated; the DynamoDB partition key. */
  canonicalId: string;
  schemaVersion: typeof INGREDIENT_CATALOG_SCHEMA_VERSION;
  /** Catalog version in which this item last changed, ≥ 1. */
  catalogVersion: number;
  names: { en: string; ja: string };
  aliases: { en: string[]; ja: string[] };
  roles: CatalogRole[];
  /** Null when the item has no extract role. */
  crest: CatalogCrest | null;
  /** #rrggbb, lowercase. */
  defaultColor: string;
  icon: CatalogIcon | null;
  /** g/ml. Null when no owner-checked value exists. */
  density: { candidateGPerMl: number; minGPerMl: number; maxGPerMl: number } | null;
  /** Null when no owner-checked value exists. */
  saltFallbackPct: number | null;
  source: string;
  /** YYYY-MM-DD. */
  checkedDate: string;
  ownerApproved: boolean;
}

export interface CatalogResponseV1 {
  schemaVersion: typeof INGREDIENT_CATALOG_SCHEMA_VERSION;
  /** Highest catalogVersion of any item, approved or withdrawn. Send back as ?since= to get only later changes. */
  latestVersion: number;
  /** Approved items changed after ?since= (all approved items when since is 0 or absent). */
  items: CatalogItemV1[];
  /** canonicalIds withdrawn after ?since=. Drop them from the local cache. */
  removed: string[];
}
