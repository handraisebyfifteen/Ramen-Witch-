import { HALF_WAVE_ML, WAVE_ML } from '../data/constants';
import { roundToHalfWaveMl } from './units';
import { parseDecimal } from './parseNumber';

export interface OilGuide { minMl: number; maxMl: number; minWaves: number; maxWaves: number }
/** Brief 7.6: 1 wave (5 ml) up to about half the tare amount. If half the tare is below 5 ml, show 1 wave. Guide only. */
export function oilGuide(tareMl: number): OilGuide {
  const half = Number.isFinite(tareMl) && tareMl > 0 ? tareMl / 2 : 0;
  const maxMl = Math.max(WAVE_ML, roundToHalfWaveMl(half));
  return { minMl: WAVE_ML, maxMl, minWaves: 1, maxWaves: maxMl / WAVE_ML };
}
/** Oil is displayed in half waves. Input must be finite and at least half a wave; no pass/fail judgment. */
export const validOilMl = (ml: unknown): ml is number =>
  typeof ml === 'number' && Number.isFinite(ml) && ml >= HALF_WAVE_ML && Math.abs(ml / HALF_WAVE_ML - Math.round(ml / HALF_WAVE_ML)) < 1e-9;
/** Brief 7.1 and 7.6: oil carries no salt and is excluded; changing it cannot change soup salinity. */
export const salinityWithOil = (salinityPct: number, _oilMl: number) => salinityPct;

/** Waves typed by the user, stored as ml and rounded to half waves. */
export function parseOilWaves(text: string): number | null {
  const waves = parseDecimal(text);
  if (waves === null || waves < 0.5) return null;
  const ml = roundToHalfWaveMl(waves * WAVE_ML);
  return validOilMl(ml) ? ml : null;
}

/** Oil typed in ml (owner, 2026-11-29: amounts in ml, not waves), stored rounded to 2.5 ml steps. */
export function parseOilMl(text: string): number | null {
  const ml = parseDecimal(text);
  if (ml === null || ml < HALF_WAVE_ML) return null;
  const rounded = roundToHalfWaveMl(ml);
  return validOilMl(rounded) ? rounded : null;
}
