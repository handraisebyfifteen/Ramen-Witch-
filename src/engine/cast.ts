import { STRENGTH_BANDS, Strength, TASTE_BANDS, SaltLevel, WARNING_SALINITY } from '../data/strength';
import { TARE_DENSITY, TareType } from '../data/constants';
import { floorToHalfWaveMl, mlToWaves, roundToHalfWaveMl } from './units';
import { finishedSalinity, Range } from './salinity';

export type NotCalculated = { ok: false; reason: 'not-calculated' | 'tare-too-weak' | 'no-room-for-tare' };
const fail = (reason: NotCalculated['reason'] = 'not-calculated'): NotCalculated => ({ ok: false, reason });
export interface Cast { grams: number; ml: number; waves: number }
function castFromMl(ml: number, density: number): Cast {
  return { ml, grams: ml * density, waves: mlToWaves(ml) };
}
/**
 * g/ml for this cast: the tare page's calibrated density when the caller passes one (bedrock-label-reader R4.3),
 * otherwise the fallback for the tare type. A density that is not finite and above 0 is "not calculated".
 */
function densityOf(i: { tare: TareType; density?: number }): number | null {
  const d = i.density ?? TARE_DENSITY[i.tare];
  return Number.isFinite(d) && d > 0 ? d : null;
}
/** Largest half-wave amount strictly below a limit. */
function floorStrictHalfWaveMl(limitMl: number): number {
  if (!Number.isFinite(limitMl) || limitMl <= 0) return 0;
  return Math.max(0, Math.ceil(limitMl / 2.5 - 1e-12) - 1) * 2.5;
}

export interface FirstCastInput {
  bowlG: number; // tare + broth; oil excluded (brief 7.1)
  tarePct: number;
  soupLowPct?: number; // internal legacy name: this is broth salinity
  soupHighPct: number;
  tare: TareType;
  strength?: Strength;
  /** g/ml from `densityInUse` (engine/density.ts). Omitted: the fallback for `tare`. */
  density?: number;
}
export type FirstCastResult = ({ ok: true; exactGrams: number; expected: Range; insideBand: boolean } & Cast) | NotCalculated;

const amountFor = (target: number, bowlG: number, tarePct: number, brothPct: number) =>
  (bowlG * (target - brothPct)) / (tarePct - brothPct);

/**
 * Plan tare so its displayed, half-wave amount keeps the expected range inside the chosen band when possible.
 * The target before clamping is the center of the band at the average broth salinity. If the broth range is wider
 * than the band, or no half-wave fits, the upper estimate is kept at the band's upper edge (brief 7.1).
 */
export function firstCast(i: FirstCastInput): FirstCastResult {
  const strength = i.strength ?? 'regular';
  const band = STRENGTH_BANDS[strength];
  const low = i.soupLowPct ?? 0;
  const high = i.soupHighPct;
  if (![i.bowlG, i.tarePct, low, high].every(Number.isFinite) || i.bowlG <= 0 || low < 0 || high < low) return fail();
  // Owner decision 2026-11-24: a tare at or below the band lower edge is almost certainly a salt-entry mistake.
  if (i.tarePct <= band.low) return fail('tare-too-weak');
  const xMin = low >= band.low ? 0 : amountFor(band.low, i.bowlG, i.tarePct, low);
  const safeHigh = band.highExclusive ? band.high - 1e-9 : band.high;
  if (high >= safeHigh) return fail('no-room-for-tare');
  const byBand = amountFor(safeHigh, i.bowlG, i.tarePct, high);
  const density = densityOf(i);
  if (density === null) return fail();
  // Tare is a seasoning completed by broth. Never plan more tare than the whole bowl (review of item 27).
  const byBowlMl = floorStrictHalfWaveMl(i.bowlG / density);
  const xMax = Math.min(Math.max(0, byBand), byBowlMl * density);
  if (!Number.isFinite(xMin) || xMin >= i.bowlG || xMin > xMax + 1e-9) {
    // A broad broth range may make xMin > xMax. In that documented case prioritize the upper edge rather than fail.
    if (Number.isFinite(xMax) && xMax >= 0 && xMin > xMax) {
      const cast = castFromMl(floorToHalfWaveMl(xMax / density), density);
      if (cast.ml <= 0) return fail('no-room-for-tare');
      const brothG = i.bowlG - cast.grams;
      const expected = { low: finishedSalinity(cast.grams, i.tarePct, brothG, low), high: finishedSalinity(cast.grams, i.tarePct, brothG, high) };
      return { ok: true, exactGrams: xMax, expected, insideBand: false, ...cast };
    }
    return fail();
  }
  const avgBroth = (low + high) / 2;
  const midpoint = (band.low + band.high) / 2;
  const centered = avgBroth >= midpoint ? 0 : amountFor(midpoint, i.bowlG, i.tarePct, avgBroth);
  const exactGrams = Math.max(0, Math.min(xMax, Math.max(xMin, centered)));

  const minMl = Math.ceil((Math.max(0, xMin) / density) / 2.5 - 1e-9) * 2.5;
  const maxMl = floorToHalfWaveMl(xMax / density);
  const nearestMl = roundToHalfWaveMl(exactGrams / density);
  const ml = minMl <= maxMl ? Math.min(maxMl, Math.max(minMl, nearestMl)) : maxMl;
  if (ml <= 0) return fail('no-room-for-tare');
  const cast = castFromMl(ml, density);
  const brothG = i.bowlG - cast.grams;
  const expected = {
    low: finishedSalinity(cast.grams, i.tarePct, brothG, low),
    high: finishedSalinity(cast.grams, i.tarePct, brothG, high),
  };
  return { ok: true, exactGrams, expected, insideBand: expected.low >= band.low - 1e-9 && (band.highExclusive ? expected.high < band.high : expected.high <= band.high + 1e-9), ...cast };
}

/** Brief 7.3: raise the chosen taste level's lower edge to the selected strength band's lower edge. */
export function rawTopUpGrams(bowlG: number, tarePct: number, level: SaltLevel, strength: Strength = 'regular'):
  { ok: true; grams: number } | NotCalculated {
  if (![bowlG, tarePct].every(Number.isFinite) || bowlG <= 0) return fail();
  const levelLow = TASTE_BANDS[level].low;
  const bandLow = STRENGTH_BANDS[strength].low;
  const d = bandLow - levelLow;
  if (d <= 0) return { ok: true, grams: 0 };
  const denom = tarePct - levelLow - d;
  if (denom <= 1e-9) return fail();
  return { ok: true, grams: (bowlG * d) / denom };
}

export interface TopUpInput {
  bowlG: number; // tare + broth after the planned cast
  firstTareG: number;
  tarePct: number;
  soupHighPct: number; // internal legacy name: broth upper salinity
  level: SaltLevel;
  tare: TareType;
  strength?: Strength;
  /** g/ml, as for the first cast. */
  density?: number;
}
export type TopUpResult =
  | { ok: true; cast: Cast; capped: boolean; checkTarePage: boolean; secondTopUpAllowed: false }
  | NotCalculated;

/**
 * One top-up, rounded to half waves. It is cut so the upper estimate stays strictly below 2.0% (brief 7.3).
 * If the broth is already at 2.0% or more, the top-up is zero; the existing warning is not "fixed" or blocked.
 */
export function topUp(i: TopUpInput): TopUpResult {
  const strength = i.strength ?? 'regular';
  if (![i.bowlG, i.firstTareG, i.tarePct, i.soupHighPct].every(Number.isFinite)) return fail();
  if (i.firstTareG < 0 || i.firstTareG > i.bowlG || i.soupHighPct < 0) return fail();
  const raw = rawTopUpGrams(i.bowlG, i.tarePct, i.level, strength);
  if (!raw.ok) return raw;
  if (i.tarePct <= STRENGTH_BANDS[strength].low) return fail('tare-too-weak');
  const density = densityOf(i);
  if (density === null) return fail();
  const wantedMl = roundToHalfWaveMl(raw.grams / density);
  let capMl = wantedMl;
  if (i.soupHighPct >= WARNING_SALINITY) capMl = 0;
  else if (i.tarePct > WARNING_SALINITY) {
    // Use the largest planned first cast (a zero-salt broth) as a conservative reference broth weight. This makes
    // the maximum TOTAL tare independent of first-cast rounding: when broth gets saltier, total tare never grows.
    const maxFirst = firstCast({ bowlG: i.bowlG, tarePct: i.tarePct, soupLowPct: 0, soupHighPct: 0, tare: i.tare, strength, density });
    const referenceFirstG = maxFirst.ok ? Math.max(i.firstTareG, maxFirst.grams) : i.firstTareG;
    const referenceBrothG = i.bowlG - referenceFirstG;
    const maxTotalG = Math.max(0, referenceBrothG * (WARNING_SALINITY - i.soupHighPct) / (i.tarePct - WARNING_SALINITY));
    const maxTotalMl = floorStrictHalfWaveMl(maxTotalG / density); // strict: 2.0% itself is warning
    capMl = floorToHalfWaveMl(Math.max(0, maxTotalMl - i.firstTareG / density));
  }
  const ml = Math.min(wantedMl, capMl);
  return {
    ok: true,
    cast: castFromMl(ml, density),
    capped: wantedMl > capMl,
    checkTarePage: i.level === 1 || i.level === 2,
    secondTopUpAllowed: false,
  };
}
