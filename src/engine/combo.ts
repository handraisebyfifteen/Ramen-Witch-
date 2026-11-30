import { Richness } from '../data/constants';
import { kombuWarning } from './batch';
import { Overrides, Plan, planBatchL, SoupKey } from './plan';
import { combineSoupRanges, Range } from './salinity';
import { canSharePot, SharedPot, sharedPot } from './sharedPot';

export interface ComboPart {
  soup: SoupKey;
  /** Relative share of the finished volume. Equal by default. */
  share: number;
}

export type ComboName = 'solo' | 'double' | 'coven';
export type Synergy = 'strong' | 'light' | null;

export const comboName = (witchCount: number): ComboName => (witchCount <= 1 ? 'solo' : witchCount === 2 ? 'double' : 'coven');

/** Kombu + any other witch = strong (glutamate synergy). Other combos = light. Solo = none. */
export function comboSynergy(parts: ComboPart[]): Synergy {
  if (parts.length < 2) return null;
  return parts.some((p) => p.soup === 'kombu') ? 'strong' : 'light';
}

export interface ComboPlan {
  name: ComboName;
  synergy: Synergy;
  finishedL: number;
  parts: { soup: SoupKey; finishedL: number; plan: Plan; kombuTooStrong: boolean }[];
  soupSalinity: Range;
  /** Pork and chicken paitan in one pot, when asked for and allowed (owner, 2026-11-29). Null otherwise. */
  sharedPot: SharedPot | null;
}

export function planCombo(
  parts: ComboPart[],
  richness: Richness,
  finishedL: number,
  opts: {
    overrides?: Overrides;
    kombuGPerL?: number;
    amountsG?: Partial<Record<SoupKey, number>>;
    /** Blended, unstrained niboshi (owner, 2026-12-01). */
    niboshiBlend?: boolean;
    /** Cook pork and chicken paitan in one pot. Ignored for combos that cannot share a pot. */
    sharePot?: boolean;
    /** The pork's rolling boil in minutes, when the schedule changes it; decides when the chicken goes in. */
    porkBoilMin?: number;
  } = {},
): ComboPlan {
  const total = parts.reduce((s, p) => s + p.share, 0) || 1;
  const isCombo = parts.length > 1;
  const out = parts.map((p) => {
    const l = (finishedL * p.share) / total;
    const { amountsG, sharePot: _sharePot, porkBoilMin: _porkBoilMin, ...rest } = opts;
    const plan = planBatchL(p.soup, richness, l, { isCombo, ...rest, amountG: amountsG?.[p.soup] });
    const kombuTooStrong =
      p.soup === 'kombu' && plan.ingredient.kind === 'dashi' && kombuWarning(plan.ingredient.g / l, isCombo);
    return { soup: p.soup, finishedL: l, plan, kombuTooStrong };
  });
  return {
    name: comboName(parts.length),
    synergy: comboSynergy(parts),
    finishedL,
    parts: out,
    soupSalinity: combineSoupRanges(out.map((o) => ({ volume: o.finishedL, range: o.plan.soupSalinity }))),
    sharedPot: opts.sharePot && canSharePot(parts.map((p) => p.soup)) ? sharedPot(out, opts.porkBoilMin) : null,
  };
}
