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
  /** Starting water in L. For bone soups, add more until the ingredients are just covered. */
  waterL: number;
  soupSalinity: Range;
}

const witchOf = (s: SoupKey): Witch => (s === 'chicken_chintan' || s === 'chicken_paitan' ? 'chicken' : (s as Witch));

/** Owner-approved replacements for initial values. Keys: `bone:<soup>:<richness>` (kg/L), `dashi:<soup>` (g/L). */
export type Overrides = Record<string, number>;

export function planBatch(soup: SoupKey, richness: Richness, bowls: number, bowlMl: number, ov?: Overrides): Plan {
  // Finished volume covers the bowl broth. Slightly generous, because tare takes part of the bowl.
  return planBatchL(soup, richness, (bowls * bowlMl) / 1000, { overrides: ov });
}

export interface PlanOpts {
  isCombo?: boolean;
  overrides?: Overrides;
  /** User-set kombu amount (g per finished liter). */
  kombuGPerL?: number;
}

export function planBatchL(soup: SoupKey, richness: Richness, finishedL: number, opts: PlanOpts = {}): Plan {
  const ov = opts.overrides ?? {};
  switch (soup) {
    case 'chicken_chintan':
    case 'chicken_paitan':
    case 'pork': {
      const perL = ov[`bone:${soup}:${richness}`] ?? boneKgPerL(soup, richness);
      const kg = perL * finishedL;
      return { finishedL, ingredient: { kind: 'bones', kg }, waterL: startWaterL(kg), soupSalinity: soupSalinityRange({ kind: 'zero' }) };
    }
    case 'shellfish': {
      const perL = richness === 'light' ? SHELLFISH_KG_PER_L.light : SHELLFISH_KG_PER_L.standard;
      return {
        finishedL,
        ingredient: { kind: 'shellfish', kg: perL * finishedL },
        waterL: finishedL / (DASHI_YIELD.shellfish as number),
        soupSalinity: soupSalinityRange({ kind: 'shellfish', shellKgPerL: perL }),
      };
    }
    case 'kombu':
    case 'katsuobushi':
    case 'niboshi': {
      const base = soup === 'kombu' ? (opts.kombuGPerL ?? (opts.isCombo ? DASHI_G_PER_L.kombuCombo : DASHI_G_PER_L.kombuSolo)) : DASHI_G_PER_L[soup];
      const gPerL = ov[`dashi:${soup}`] ?? base;
      const salinity =
        soup === 'katsuobushi' ? soupSalinityRange({ kind: 'katsuobushi' })
        : soup === 'niboshi' ? soupSalinityRange({ kind: 'niboshi', gPerL })
        : soupSalinityRange({ kind: 'zero' });
      return {
        finishedL,
        ingredient: { kind: 'dashi', g: gPerL * finishedL },
        waterL: finishedL / (DASHI_YIELD[witchOf(soup)] as number),
        soupSalinity: salinity,
      };
    }
  }
}

/** Pot volume needed in L: water plus the space the ingredients take (INGREDIENT_L_PER_KG, owner review). */
export function requiredPotVolumeL(plan: Plan): number {
  const kg = plan.ingredient.kind === 'dashi' ? plan.ingredient.g / 1000 : plan.ingredient.kg;
  return plan.waterL + kg * INGREDIENT_L_PER_KG;
}
