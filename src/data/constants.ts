// Initial values from the product brief. Marked items are for owner review.

export const WAVE_ML = 5; // 1 teaspoon
export const TBSP_ML = 15;
export const HALF_WAVE_ML = 2.5;

export type TareType = 'shoyu' | 'shio' | 'miso';

/** g/ml. OWNER REVIEW (brief v3.0 section 15: tare densities): tare densities. */
export const TARE_DENSITY: Record<TareType, number> = { shoyu: 1.15, shio: 1.1, miso: 1.2 };
export const SOUP_DENSITY = 1.0;

// Strength bands and the seven-level taste scale moved to data/strength.ts in brief v3.0.
// Re-export the type so existing imports stay source-compatible during the v3 migration.
export type { SaltLevel } from './strength';
export type Witch = 'katsuobushi' | 'chicken' | 'pork' | 'kombu' | 'shellfish' | 'niboshi';

/** Yield: finished soup volume / water used, for dashi ingredients. Owner review. */
export const DASHI_YIELD: Partial<Record<Witch, number>> = {
  katsuobushi: 0.86,
  niboshi: 0.9,
  kombu: 0.88,
  shellfish: 1.0,
};

export type Richness = 'light' | 'standard' | 'rich';

/** kg of bones per 1 L of finished soup. OWNER REVIEW (brief v3.0 section 15: chicken paitan standard): chicken paitan standard (0.8 kg/L) is a midpoint, not a measured value. */
export const BONE_KG_PER_L = {
  chicken_chintan: { light: 0.71, standard: 0.71, rich: 0.71 },
  chicken_paitan: { light: 0.55, standard: 0.8, rich: 1.0 },
  pork: { light: 0.55, standard: 0.7, rich: 1.0 },
} as const;
export type BoneSoup = keyof typeof BONE_KG_PER_L;

/** Dashi ingredient per 1 L of finished soup, in g. Shellfish is shell-on kg handled separately. */
/**
 * niboshiBlend: blended, unstrained niboshi, g per liter of blended broth (owner, 2026-12-01: 「任せる。文献調べて」).
 * Claude's starting value from published home recipes: a blender niboshi ramen uses 60 g with 500 ml water and ends
 * at about 300 ml (haru067.hatenablog.com, 2021-10-21), and a shop owner's home recipe puts 100 g in 500 ml
 * (note.com/satoshiikuta). Both are about 200 g per liter.
 */
export const DASHI_G_PER_L = { niboshi: 50, niboshiBlend: 200, katsuobushi: 40, kombuCombo: 10, kombuSolo: 20 } as const;
export const SHELLFISH_KG_PER_L = { standard: 0.5, light: 0.3 } as const;

export const KOMBU_WARN_G_PER_L = { combo: 20, solo: 30 } as const;

export const BONE_WATER_FACTOR = 2; // starting water = 2 x bones

/**
 * Max fill fraction of capacity. Not in brief; owner review.
 * Pressure cooker: 0.66 is only a default. The user enters or confirms the maker's maximum line.
 */
export const POT_MAX_FILL = { stock: 0.8, regular: 0.7, pressure: 0.66 } as const;
export type PotType = keyof typeof POT_MAX_FILL;

/** Litres of pot space taken per kg of solid ingredient (bones, shells, dashi material). Not in brief; owner review. */
export const INGREDIENT_L_PER_KG = 1;
