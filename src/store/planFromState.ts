import { porkReverseSchedule } from '../engine/advancedBatch';
import { planCombo } from '../engine/combo';
import { AppState } from './types';

/** Bowl volume used for planning (brief 7.1: 300-400 ml per bowl). */
export const clampBowlMl = (ml: number) => Math.min(400, Math.max(300, ml));

/** The pork's rolling boil from the advanced pork schedule, when it calculates one. The cooking guide uses the same. */
export function porkBoilMinFromState(s: AppState): number | undefined {
  const advanced = s.plan.advanced;
  if (!advanced) return undefined;
  const schedule = porkReverseSchedule({ parts: advanced.porkParts, finishAtMin: advanced.porkFinishAtMin, legHeadHours: advanced.legHeadHours, handBlenderFinish: advanced.handBlenderFinish });
  return schedule.calculated ? schedule.totalDurationMin : undefined;
}

/**
 * The one plan for the current state. Plan, Cook and Bowl all use it, so the broth salinity on the bowl screen
 * comes from the amounts the user actually typed (brief 7.2: "the first cast gets smaller").
 */
export function planFromState(s: AppState) {
  const { plan, book } = s;
  const finishedL = (Math.max(1, Math.round(plan.bowls)) * clampBowlMl(plan.bowlMl)) / 1000;
  const options = {
    overrides: book.overrides, kombuGPerL: plan.kombuGPerL ?? undefined, amountsG: plan.amountsG ?? {},
    sharePot: plan.sharePot === true, porkBoilMin: porkBoilMinFromState(s),
    niboshiBlend: plan.advanced?.niboshiMethod === 'blend',
  };
  const base = planCombo(plan.parts, plan.richness, finishedL, options);
  // Replacement kombu belongs to the heated method; a cold soak has none (owner, 2026-12-01).
  const replacements = plan.advanced?.kombuMethod === 'cold' ? [] : plan.advanced?.kombuReplacementAmountsG ?? [];
  const kombu = base.parts.find((part) => part.soup === 'kombu');
  if (!kombu || replacements.length === 0) return base;
  const replacementPerL = replacements.reduce((sum, amount) => sum + amount, 0) / kombu.finishedL;
  return planCombo(plan.parts, plan.richness, finishedL, { ...options, kombuGPerL: kombu.plan.perL + replacementPerL });
}
