import { INGREDIENT_L_PER_KG, BoneSoup, DASHI_G_PER_L, DASHI_YIELD, Richness, SHELLFISH_KG_PER_L, Witch } from '../data/constants';
import { boneKgPerL, startWaterL } from './batch';
import { Range, soupSalinityRange } from './salinity';

export type SoupKey = BoneSoup | 'katsuobushi' | 'niboshi' | 'kombu' | 'shellfish';

export const SOUP_KEYS: SoupKey[] = ['chicken_chintan', 'chicken_paitan', 'pork', 'katsuobushi', 'niboshi', 'kombu', 'shellfish'];

export const hasRichness = (s: SoupKey) => s === 'chicken_paitan' || s === 'pork';

export type Ingredient = { kind: 'bones'; kg: number } | { kind: 'dashi'; g: number } | { kind: 'shellfish'; kg: number };

export interface Plan {
  finishedL: number;
  ingredient: Ingredient;
  /** Amount per finished liter: kg/L for bones and shellfish, g/L for dashi ingredients. */
  perL: number;
  /** True when the amount comes from what the user typed, not from the level's starting value. */
  typed: boolean;
  /** Starting water in L. For bone soups, add more until the ingredients are just covered. */
  waterL: number;
  /**
   * Blended niboshi (owner, 2026-12-01): the water is whatever just covers the niboshi, so `waterL` is 0 and the plan
   * names no water volume.
   */
  waterToCover?: true;
  soupSalinity: Range;
}

export const witchOfSoup = (s: SoupKey): Witch => (s === 'chicken_chintan' || s === 'chicken_paitan' ? 'chicken' : (s as Witch));

/** Owner-approved replacements for initial values. Keys: `bone:<soup>:<richness>` (kg/L), `dashi:<soup>` (g/L). */
export type Overrides = Record<string, number>;

export function planBatch(soup: SoupKey, richness: Richness, bowls: number, bowlMl: number, ov?: Overrides): Plan {
  // Finished volume covers the bowl broth. Slightly generous, because tare takes part of the bowl.
  return planBatchL(soup, richness, (bowls * bowlMl) / 1000, { overrides: ov });
}

/** Key for a dashi override. Kombu differs solo (20 g/L) and in a combo (10 g/L), so it has two keys. */
export const dashiOverrideKey = (soup: SoupKey, isCombo: boolean) =>
  soup === 'kombu' ? `dashi:kombu:${isCombo ? 'combo' : 'solo'}` : `dashi:${soup}`;

/** An override or a proposal must stay within these factors of the initial value (not in brief, owner review). */
export const PROPOSAL_MIN_FACTOR = 0.5;
export const PROPOSAL_MAX_FACTOR = 2;

/** The initial value that the override with this key replaces, or null for an unknown key. */
export function initialValueForKey(key: string): number | null {
  const bone = /^bone:(chicken_chintan|chicken_paitan|pork):(light|standard|rich)$/.exec(key);
  if (bone) return boneKgPerL(bone[1] as BoneSoup, bone[2] as Richness);
  if (key === 'dashi:kombu:solo') return DASHI_G_PER_L.kombuSolo;
  if (key === 'dashi:kombu:combo') return DASHI_G_PER_L.kombuCombo;
  if (key === 'dashi:katsuobushi') return DASHI_G_PER_L.katsuobushi;
  if (key === 'dashi:niboshi') return DASHI_G_PER_L.niboshi;
  return null;
}

/**
 * The one check for every source of an override (an approval, a backup file, a value already in storage):
 * a known key, a finite number, within 0.5x-2x of the initial value.
 */
export function overrideInRange(key: string, value: unknown): value is number {
  const initial = initialValueForKey(key);
  return (
    initial !== null && typeof value === 'number' && Number.isFinite(value) && value > 0 &&
    value >= initial * PROPOSAL_MIN_FACTOR && value <= initial * PROPOSAL_MAX_FACTOR
  );
}

const validOverride = (ov: Overrides, key: string): number | undefined => (overrideInRange(key, ov[key]) ? ov[key] : undefined);

/** The initial value that an override for this soup would replace (kg/L for bones, g/L for dashi). Null for shellfish. */
export function initialOverrideValue(soup: SoupKey, richness: Richness, isCombo: boolean): number | null {
  if (soup === 'chicken_chintan' || soup === 'chicken_paitan' || soup === 'pork') return boneKgPerL(soup, richness);
  if (soup === 'shellfish') return null;
  if (soup === 'kombu') return isCombo ? DASHI_G_PER_L.kombuCombo : DASHI_G_PER_L.kombuSolo;
  return DASHI_G_PER_L[soup];
}

export interface PlanOpts {
  isCombo?: boolean;
  overrides?: Overrides;
  /** User-set kombu amount (g per finished liter). */
  kombuGPerL?: number;
  /**
   * Total amount the user typed, in g (brief 7.4: "The user can always add more, and the app never caps the amount of
   * bones, niboshi, katsuobushi, or shellfish"). Used for bones, shellfish, niboshi and katsuobushi. Kombu uses
   * `kombuGPerL`. Not capped: only finite and > 0 is required; anything else falls back to the starting value.
   */
  amountG?: number;
  /** Niboshi only: blended with its soaking water and not strained (owner, 2026-12-01). */
  niboshiBlend?: boolean;
}

/** A typed amount is used when it is a finite number above zero. There is no upper cap (brief 7.4). */
export const validTypedAmount = (v: unknown): v is number => typeof v === 'number' && Number.isFinite(v) && v > 0;

/** Soups whose amount the user can type on the plan screen. */
export const TYPEABLE: SoupKey[] = ['chicken_chintan', 'chicken_paitan', 'pork', 'shellfish', 'niboshi', 'katsuobushi'];

export function planBatchL(soup: SoupKey, richness: Richness, finishedL: number, opts: PlanOpts = {}): Plan {
  const ov = opts.overrides ?? {};
  const typedG = validTypedAmount(opts.amountG) && TYPEABLE.includes(soup) && finishedL > 0 ? opts.amountG : undefined;
  const typed = typedG !== undefined;
  switch (soup) {
    case 'chicken_chintan':
    case 'chicken_paitan':
    case 'pork': {
      const start = validOverride(ov, `bone:${soup}:${richness}`) ?? boneKgPerL(soup, richness);
      const kg = typed ? typedG / 1000 : start * finishedL;
      return {
        finishedL, ingredient: { kind: 'bones', kg }, perL: kg / finishedL, typed,
        waterL: startWaterL(kg), soupSalinity: soupSalinityRange({ kind: 'land' }),
      };
    }
    case 'shellfish': {
      const start = richness === 'light' ? SHELLFISH_KG_PER_L.light : SHELLFISH_KG_PER_L.standard;
      const kg = typed ? typedG / 1000 : start * finishedL;
      const perL = kg / finishedL;
      return {
        finishedL, perL, typed,
        ingredient: { kind: 'shellfish', kg },
        waterL: finishedL / (DASHI_YIELD.shellfish as number),
        soupSalinity: soupSalinityRange({ kind: 'shellfish', shellKgPerL: perL }),
      };
    }
    case 'kombu':
    case 'katsuobushi':
    case 'niboshi': {
      if (soup === 'niboshi' && opts.niboshiBlend) {
        // Owner, 2026-12-01: blended niboshi is not strained, so its own salt stays in the broth; count it like the
        // shellfish broth at its standard amount. Water just covers the niboshi; the amount starts at
        // DASHI_G_PER_L.niboshiBlend per liter of blended broth, and the cook can type their own.
        const g = typed ? typedG : DASHI_G_PER_L.niboshiBlend * finishedL;
        return {
          finishedL, perL: g / finishedL, typed, ingredient: { kind: 'dashi', g }, waterL: 0, waterToCover: true,
          soupSalinity: soupSalinityRange({ kind: 'shellfish', shellKgPerL: SHELLFISH_KG_PER_L.standard }),
        };
      }
      const isCombo = !!opts.isCombo;
      const own = validOverride(ov, dashiOverrideKey(soup, isCombo));
      const initial = soup === 'kombu' ? (isCombo ? DASHI_G_PER_L.kombuCombo : DASHI_G_PER_L.kombuSolo) : DASHI_G_PER_L[soup];
      // A kombu amount the user typed wins over an approved override.
      const userKombu = soup === 'kombu' && validTypedAmount(opts.kombuGPerL) ? opts.kombuGPerL : undefined; // finite and > 0, no cap (only the warning)
      const gPerL = typed ? typedG / finishedL : (userKombu ?? own ?? initial);
      const salinity =
        soup === 'katsuobushi' ? soupSalinityRange({ kind: 'katsuobushi', gPerL })
        : soup === 'niboshi' ? soupSalinityRange({ kind: 'niboshi', gPerL })
        : soupSalinityRange({ kind: 'kombu' });
      return {
        finishedL, perL: gPerL, typed,
        ingredient: { kind: 'dashi', g: gPerL * finishedL },
        waterL: finishedL / (DASHI_YIELD[witchOfSoup(soup)] as number),
        soupSalinity: salinity,
      };
    }
  }
}

/**
 * The recommended amount per finished liter: the level's starting value or the approved override, as the plan uses
 * it when nothing is typed (kg/L for bones and shellfish, g/L for dashi).
 */
export function recommendedPerL(soup: SoupKey, richness: Richness, overrides?: Overrides, isCombo = false): number {
  return planBatchL(soup, richness, 1, { overrides, isCombo }).perL;
}

/** Pot volume needed in L: water plus the space the ingredients take (INGREDIENT_L_PER_KG, owner review). */
export function requiredPotVolumeL(plan: Plan): number {
  const kg = plan.ingredient.kind === 'dashi' ? plan.ingredient.g / 1000 : plan.ingredient.kg;
  return plan.waterL + kg * INGREDIENT_L_PER_KG;
}
