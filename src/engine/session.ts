import { SoupKey } from './plan';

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

/** A proposed new initial value for the owner to approve. Null when there is nothing to propose. */
export function proposeOverride(
  soup: SoupKey,
  richness: string,
  r: SessionResult,
): { key: string; value: number } | null {
  if (r.actualKgPerL) return { key: `bone:${soup}:${richness}`, value: Math.round(r.actualKgPerL * 1000) / 1000 };
  if (r.actualGPerL) return { key: `dashi:${soup}`, value: Math.round(r.actualGPerL * 10) / 10 };
  return null;
}
