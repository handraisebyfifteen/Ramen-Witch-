import { HALF_WAVE_ML, WAVE_ML } from '../data/constants';
import type { SoupKey } from './plan';
import { roundToHalfWaveMl } from './units';
import { parseDecimal } from './parseNumber';

/**
 * Owner, 2026-11-30: oil normally goes in, a cold bowl too, but how much is up to the cook (some treat fat as umami,
 * and a shop without MSG may use a lot), and zero is fine too. So 5-15 ml (1-3 teaspoons) per bowl is a
 * recommendation, never a rule. Amounts are shown in ml with the teaspoons next to them (1 teaspoon = 5 ml).
 */
export const OIL_GUIDE_ML = { low: 5, high: 15 } as const;
export const oilTeaspoons = (ml: number) => ml / WAVE_ML;
export type OilGuideState = 'none' | 'below' | 'inside' | 'above';
export const oilGuideState = (ml: number): OilGuideState =>
  (ml <= 0 ? 'none' : ml < OIL_GUIDE_ML.low ? 'below' : ml > OIL_GUIDE_ML.high ? 'above' : 'inside');

/** A stored oil amount: finite, zero or more, in 2.5 ml steps. */
export const validOilMl = (ml: unknown): ml is number =>
  typeof ml === 'number' && Number.isFinite(ml) && ml >= 0 && Math.abs(ml / HALF_WAVE_ML - Math.round(ml / HALF_WAVE_ML)) < 1e-9;
/** Brief 7.1 and 7.6: oil carries no salt and is excluded; changing it cannot change soup salinity. */
export const salinityWithOil = (salinityPct: number, _oilMl: number) => salinityPct;

/** Oil typed in ml (owner, 2026-11-29: amounts in ml), stored rounded to 2.5 ml steps. Zero is allowed. */
export function parseOilMl(text: string): number | null {
  const ml = parseDecimal(text);
  if (ml === null || ml < 0) return null;
  const rounded = roundToHalfWaveMl(ml);
  return validOilMl(rounded) ? rounded : null;
}

/**
 * Owner, 2026-11-30: an animal broth with its fat taken off can be served cold, but a rich one sets like a brick when
 * chilled, so cold ramen more often pairs a seafood broth with the tare. These are the rich animal broths.
 */
export const SETS_WHEN_CHILLED: readonly SoupKey[] = ['pork', 'chicken_paitan'];
