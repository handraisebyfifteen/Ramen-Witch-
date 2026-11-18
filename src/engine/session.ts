import { dashiOverrideKey, initialOverrideValue, SoupKey } from './plan';

export interface SessionResult {
  /** actual / planned finished volume. 1.0 means as planned. */
  volumeRatio: number;
  /** Bone soups: kg of bones per finished liter actually achieved. */
  actualKgPerL: number | null;
  /** Dashi: g of ingredient per finished liter actually achieved. */
  actualGPerL: number | null;
  /** Kg per liter implied by Brix (Brix x 0.12). For comparison only. */
  brixKgPerL: number | null;
}

export const isBoneSoup = (s: SoupKey) => s === 'chicken_chintan' || s === 'chicken_paitan' || s === 'pork';

export function evaluateSession(input: {
  soup: SoupKey;
  plannedL: number;
  actualL: number;
  ingredientAmount: number; // kg for bones and shellfish, g for dashi
  brix?: number;
}): SessionResult {
  const bone = isBoneSoup(input.soup);
  return {
    volumeRatio: input.plannedL > 0 ? input.actualL / input.plannedL : 0,
    actualKgPerL: bone && input.actualL > 0 ? input.ingredientAmount / input.actualL : null,
    actualGPerL: !bone && input.soup !== 'shellfish' && input.actualL > 0 ? input.ingredientAmount / input.actualL : null,
    brixKgPerL: bone && input.brix ? input.brix * 0.12 : null,
  };
}

/** A proposal must stay within this factor of the initial value (not in brief, owner review). */
export const PROPOSAL_MIN_FACTOR = 0.5;
export const PROPOSAL_MAX_FACTOR = 2;

/**
 * A proposed new initial value for the owner to approve. Null when there is nothing to propose,
 * or when the value is outside 0.5x-2x of the initial value (probably a typing mistake).
 */
export function proposeOverride(
  soup: SoupKey,
  richness: string,
  r: SessionResult,
  isCombo = false,
): { key: string; value: number } | null {
  let key: string;
  let value: number;
  if (r.actualKgPerL) {
    key = `bone:${soup}:${richness}`;
    value = Math.round(r.actualKgPerL * 1000) / 1000;
  } else if (r.actualGPerL) {
    key = dashiOverrideKey(soup, isCombo);
    value = Math.round(r.actualGPerL * 10) / 10;
  } else return null;
  const initial = initialOverrideValue(soup, richness as 'light' | 'standard' | 'rich', isCombo);
  if (initial === null || !Number.isFinite(value) || value <= 0) return null;
  if (value < initial * PROPOSAL_MIN_FACTOR || value > initial * PROPOSAL_MAX_FACTOR) return null;
  return { key, value };
}
