// Initial values from the product brief. Marked items are for owner review.

export const WAVE_ML = 5; // 1 teaspoon
export const TBSP_ML = 15;
export const HALF_WAVE_ML = 2.5;

export type TareType = 'shoyu' | 'shio' | 'miso';

/** g/ml. OWNER REVIEW (brief 15, item 2): tare densities. */
export const TARE_DENSITY: Record<TareType, number> = { shoyu: 1.15, shio: 1.1, miso: 1.2 };
export const SOUP_DENSITY = 1.0;

/**
 * Fixed rule: finished salinity range (%).
 * OWNER REVIEW (brief 15, item 1): the upper limit 1.2% was kept when the lower edge moved to 0.8%.
 */
export const SALINITY_MIN = 0.8;
export const SALINITY_MAX = 1.2;
export const FIRST_CAST_TARGET = 1.0;

export type SaltLevel = 1 | 2 | 3 | 4 | 5;

/** Salt scale. `lowerEdge` and `d` are used by the top-up formula. */
export const SALT_SCALE: Record<SaltLevel, { en: string; ja: string; lowerEdge: number; d: number }> = {
  1: { en: 'No salt', ja: '無塩', lowerEdge: 0, d: 0.8 },
  2: { en: 'Mineral', ja: 'ミネラル感', lowerEdge: 0, d: 0.8 },
  3: { en: 'Salty but thin', ja: '塩は感じるけど薄い', lowerEdge: 0.2, d: 0.6 },
  4: { en: 'Light', ja: '薄味', lowerEdge: 0.5, d: 0.3 },
  5: { en: 'Right', ja: '適した', lowerEdge: 0.8, d: 0 },
};

export type Witch = 'katsuobushi' | 'chicken' | 'pork' | 'kombu' | 'shellfish' | 'niboshi';

/** Yield: finished soup volume / water used, for dashi ingredients. Owner review. */
export const DASHI_YIELD: Partial<Record<Witch, number>> = {
  katsuobushi: 0.86,
  niboshi: 0.9,
  kombu: 0.88,
  shellfish: 1.0,
};

export type Richness = 'light' | 'standard' | 'rich';

/** kg of bones per 1 L of finished soup. OWNER REVIEW (brief 15, item 3): chicken paitan standard (0.8 kg/L) is a midpoint, not a measured value. */
export const BONE_KG_PER_L = {
  chicken_chintan: { light: 0.71, standard: 0.71, rich: 0.71 },
  chicken_paitan: { light: 0.55, standard: 0.8, rich: 1.0 },
  pork: { light: 0.55, standard: 0.7, rich: 1.0 },
} as const;
export type BoneSoup = keyof typeof BONE_KG_PER_L;

/** Dashi ingredient per 1 L of finished soup, in g. Shellfish is shell-on kg handled separately. */
export const DASHI_G_PER_L = { niboshi: 50, katsuobushi: 40, kombuCombo: 10, kombuSolo: 20 } as const;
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
