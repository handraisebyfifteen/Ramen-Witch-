import { SaltLevel } from '../data/constants';
import { AppState, BowlSnapshot, BowlState } from './types';

// Fixed rule 3: one taste, one top-up. These are the only functions that change the bowl.
// Once a level is set, inputs and level changes are ignored. Only newBowl clears it.

export function setBowlInputs(
  s: AppState,
  patch: Partial<Pick<BowlState, 'tareId' | 'tareType' | 'tarePct' | 'bowlG' | 'oilId' | 'oilKind' | 'oilMethod' | 'oilName' | 'oilMl'>>,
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
