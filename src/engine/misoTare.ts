import { TareType } from '../data/constants';
import { IngredientForm, ingredientForm } from '../data/tareIngredients';

/**
 * Owner, 2026-11-29: a miso tare is a blend. Miso alone hardly dissolves in water, so liquid seasonings (or
 * water-soluble ones) are blended in; solids that do not dissolve are ground first. These are cooking hints,
 * never a judgment that an ingredient is wrong (brief 6.5).
 */
export interface MisoDissolveHints {
  /** Miso or another paste is on the circle, and nothing liquid or water-soluble is there to loosen it. */
  needsLiquid: boolean;
  /** Indexes of placed solids that do not dissolve. In a miso tare they are ground before they go in. */
  grindIndexes: number[];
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
    grindIndexes: forms.flatMap((form, index) => (form === 'insoluble' ? [index] : [])),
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
