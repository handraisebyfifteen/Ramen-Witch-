import { TareType } from '../data/constants';
import { IngredientForm, ingredientForm } from '../data/tareIngredients';

/**
 * Owner, 2026-11-29: a miso tare is a blend. Miso alone does not make a tare: it is the base, and sweetener and extract
 * (liquid or water-soluble) are blended in. Owner, 2026-11-30: whole dried goods are blended in as a concentrated
 * extract, or as powder; a powder (fish powder, a dashi pack) does not dissolve but goes in as it is, and small bits end
 * up in the bowl anyway. These are cooking hints, never a judgment that an ingredient is wrong (brief 6.5).
 */
export interface MisoDissolveHints {
  /** Miso or another paste is on the circle, and nothing liquid or water-soluble is there to loosen it. Powder does not count. */
  needsLiquid: boolean;
  /** Indexes of placed whole solids that do not dissolve. They go in as a concentrated extract or as powder. */
  wholeIndexes: number[];
}

/** Null unless the circle's core is miso. Ingredients whose form is unknown count as neither kind. */
export function misoDissolveHints(
  coreType: TareType,
  ingredients: readonly { name: string; form?: IngredientForm }[],
): MisoDissolveHints | null {
  if (coreType !== 'miso') return null;
  const forms = ingredients.map(ingredientForm);
  const hasPaste = forms.includes('paste');
  const hasDissolver = forms.some((form) => form === 'liquid' || form === 'soluble');
  return {
    needsLiquid: hasPaste && !hasDissolver,
    wholeIndexes: forms.flatMap((form, index) => (form === 'insoluble' ? [index] : [])),
  };
}

/**
 * Grams of one liquid to add so the tare comes down to `targetPct` salt. Owner, 2026-11-29: the amount is worked
 * back from the finished bowl, so `targetPct` is the tare salinity the bowl asks for.
 * `liquidSaltPct` is the added liquid's own salt: 0 for sake or water, the label value for soy sauce.
 * Returns 0 when the tare is already at or below the target, and null when that liquid cannot bring it down
 * (its own salt is at or above the target) or an input is not usable.
 */
export function dilutionToTargetG(saltG: number, tareG: number, targetPct: number, liquidSaltPct = 0): number | null {
  if (![saltG, tareG, targetPct, liquidSaltPct].every(Number.isFinite)) return null;
  if (saltG < 0 || tareG <= 0 || targetPct <= 0 || liquidSaltPct < 0) return null;
  const target = targetPct / 100;
  const excessSaltG = saltG - target * tareG;
  if (excessSaltG <= 0) return 0;
  const liquid = liquidSaltPct / 100;
  if (liquid >= target) return null;
  return excessSaltG / (target - liquid);
}
