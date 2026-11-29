import { TARE_INGREDIENTS } from '../../../src/data/tareIngredients';
import type { CatalogItemV1, CatalogResponseV1 } from '../../../schema/ingredient-catalog.v1';

/** Version and date of the seed. Raise SEED_VERSION when the table changes. v2 (2026-11-30): dried-goods extracts and fish powder. */
export const SEED_VERSION = 2;
export const SEED_CHECKED_DATE = '2026-11-30';
export const SEED_SOURCE = 'brief v3.0 section 6.5, as shipped in src/data/tareIngredients.ts';

const JAPANESE = /[぀-ヿ㐀-鿿]/u;

/** Builds the seed document from the app's table. Generic names only, as the table already is. */
export function buildSeed(): CatalogResponseV1 {
  const items: CatalogItemV1[] = TARE_INGREDIENTS.map((d) => {
    const ja = d.aliases.filter((a) => JAPANESE.test(a));
    const en = d.aliases.filter((a) => !JAPANESE.test(a));
    return {
      canonicalId: d.key,
      schemaVersion: 'ingredient-catalog.v1',
      catalogVersion: SEED_VERSION,
      names: { en: d.key.replace(/-/g, ' '), ja: ja[0] ?? d.key },
      aliases: { en, ja },
      roles: [...d.roles],
      crest: d.roles.includes('extract') ? (d.crest ?? 'unknown') : null,
      defaultColor: d.color.toLowerCase(),
      icon: d.sweetIcon ?? null,
      // Not in the brief per ingredient: tare densities are per tare type (constants.ts) and salt % comes from the label.
      density: null,
      saltFallbackPct: null,
      source: SEED_SOURCE,
      checkedDate: SEED_CHECKED_DATE,
      ownerApproved: true,
    };
  });
  return { schemaVersion: 'ingredient-catalog.v1', latestVersion: SEED_VERSION, items, removed: [] };
}
