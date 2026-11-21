import { planCombo } from '../engine/combo';
import { AppState } from './types';

/** Bowl volume used for planning (brief 7.1: 300-400 ml per bowl). */
export const clampBowlMl = (ml: number) => Math.min(400, Math.max(300, ml));

/**
 * The one plan for the current state. Plan, Cook and Bowl all use it, so the broth salinity on the bowl screen
 * comes from the amounts the user actually typed (brief 7.2: "the first cast gets smaller").
 */
export function planFromState(s: AppState) {
  const { plan, book } = s;
  const finishedL = (Math.max(1, Math.round(plan.bowls)) * clampBowlMl(plan.bowlMl)) / 1000;
  return planCombo(plan.parts, plan.richness, finishedL, {
    overrides: book.overrides,
    kombuGPerL: plan.kombuGPerL ?? undefined,
    amountsG: plan.amountsG ?? {},
  });
}
