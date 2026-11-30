import { SaltLevel } from '../data/constants';
import { AppState, BowlSnapshot, BowlState, TarePage } from './types';
import { effectiveTareType } from '../engine/circle';

// Fixed rule 3: one taste, one top-up. These are the only functions that change the bowl.
// Once a level is set, inputs and level changes are ignored. Only newBowl clears it.

export function setBowlInputs(
  s: AppState,
  patch: Partial<Pick<BowlState, 'tareId' | 'tareMode' | 'tareShare' | 'tareType' | 'tarePct' | 'bowlG' | 'oilId' | 'oilKind' | 'oilMethod' | 'oilName' | 'oilMl' | 'oilFinish' | 'coldSoup'>>,
): AppState {
  if (s.bowl.level !== null) return s;
  return { ...s, bowl: { ...s.bowl, ...patch } };
}

export function pickLevel(s: AppState, level: SaltLevel, snapshot: BowlSnapshot): AppState {
  if (s.bowl.level !== null) return s;
  return { ...s, bowl: { ...s.bowl, level, snapshot } };
}

/** The only way to start again: a new bowl from the first cast. */
export function newBowl(s: AppState): AppState {
  return { ...s, bowl: { ...s.bowl, level: null, snapshot: null } };
}

/** Same state change used by both Use in Bowl and the completed Summon. Respects the locked-bowl rule. */
export function selectTareForBowl(s: AppState, page: TarePage): AppState {
  return setBowlInputs(s, { tareId: page.id, tareType: effectiveTareType(page.type, page.ingredients) });
}
