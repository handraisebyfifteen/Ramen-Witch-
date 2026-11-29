import { INGREDIENT_L_PER_KG } from '../data/constants';
import { METHOD } from '../data/methods';
import { Plan, SoupKey } from './plan';

/**
 * Owner, 2026-11-29: animal broths may share one pot when they share the heat. Only the pork witch's pot (pork,
 * beef, or both) and chicken paitan do. Chicken chintan has a gentle heat that a rolling-boil pork pot cannot give,
 * and wa-dashi never shares a pot: each is extracted on its own, stocked, and combined.
 */
export const SHARED_POT_SOUPS = ['pork', 'chicken_paitan'] as const satisfies readonly SoupKey[];

export const canSharePot = (soups: readonly SoupKey[]): boolean => SHARED_POT_SOUPS.every((soup) => soups.includes(soup));

/**
 * Minutes into the pork's rolling boil when the chicken goes in, so that both finish together. With the default
 * times (pork 8 hours, chicken paitan 6 hours) this is the owner's "about 2 hours later". A pork boil shorter than
 * the chicken's time puts the chicken in from the start.
 */
export const chickenInAfterMin = (porkBoilMin: number = METHOD.pork.minutes): number =>
  Math.max(0, porkBoilMin - METHOD.paitan.minutes);

/**
 * Bones the pork witch can take (owner, 2026-11-29). Beef uses the pork method, times and amounts per liter
 * (brief 7.2 already gives beef broth the same 0%-0.1% as chicken and pork).
 */
export type PorkBones = 'pork' | 'beef' | 'pork-beef';
export const PORK_BONES: readonly PorkBones[] = ['pork', 'beef', 'pork-beef'];

/** Share of beef in a pork-and-beef pot, by weight. Not in brief; owner review. */
export const BEEF_SHARE_IN_PORK_BEEF = 0.5;

export function porkBoneKinds(bones: PorkBones, kg: number): { porkKg: number; beefKg: number } {
  if (bones === 'beef') return { porkKg: 0, beefKg: kg };
  if (bones === 'pork-beef') return { porkKg: kg * (1 - BEEF_SHARE_IN_PORK_BEEF), beefKg: kg * BEEF_SHARE_IN_PORK_BEEF };
  return { porkKg: kg, beefKg: 0 };
}

export interface SharedPot {
  soups: readonly SoupKey[];
  /** Minutes into the pork's rolling boil when the chicken goes in. */
  chickenInAfterMin: number;
  /** Bones of the pork witch (pork, beef, or both), kg. */
  porkKg: number;
  chickenKg: number;
  /** Water at the start, for the pork witch's bones, L. */
  startWaterL: number;
  /** Water added with the chicken, L. */
  chickenWaterL: number;
  finishedL: number;
  /** Pot volume needed once everything is in: all the water plus the space the bones take (INGREDIENT_L_PER_KG). */
  requiredPotVolumeL: number;
}

const bonesKgOf = (plan: Plan): number => (plan.ingredient.kind === 'dashi' ? plan.ingredient.g / 1000 : plan.ingredient.kg);

/** The one pot for pork and chicken paitan, from their separate plans. Null when the combo cannot share a pot. */
export function sharedPot(
  parts: readonly { soup: SoupKey; finishedL: number; plan: Plan }[],
  porkBoilMin?: number,
): SharedPot | null {
  const pork = parts.find((part) => part.soup === 'pork');
  const chicken = parts.find((part) => part.soup === 'chicken_paitan');
  if (!pork || !chicken) return null;
  const porkKg = bonesKgOf(pork.plan);
  const chickenKg = bonesKgOf(chicken.plan);
  const startWaterL = pork.plan.waterL;
  const chickenWaterL = chicken.plan.waterL;
  return {
    soups: SHARED_POT_SOUPS,
    chickenInAfterMin: chickenInAfterMin(porkBoilMin),
    porkKg,
    chickenKg,
    startWaterL,
    chickenWaterL,
    finishedL: pork.finishedL + chicken.finishedL,
    requiredPotVolumeL: startWaterL + chickenWaterL + (porkKg + chickenKg) * INGREDIENT_L_PER_KG,
  };
}
