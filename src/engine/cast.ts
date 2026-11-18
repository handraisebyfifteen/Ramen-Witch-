import {
  FIRST_CAST_TARGET,
  SALINITY_MAX,
  SALT_SCALE,
  SaltLevel,
  TARE_DENSITY,
  TareType,
} from '../data/constants';
import { floorToHalfWaveMl, mlToWaves, roundToHalfWaveMl } from './units';

export type NotCalculated = { ok: false; reason: 'not-calculated' };
const NOT_CALCULATED: NotCalculated = { ok: false, reason: 'not-calculated' };

export interface Cast {
  grams: number;
  ml: number;
  waves: number;
}

function castFromMl(ml: number, tare: TareType): Cast {
  return { ml, grams: ml * TARE_DENSITY[tare], waves: mlToWaves(ml) };
}

export interface FirstCastInput {
  bowlG: number; // tare + soup
  tarePct: number;
  soupHighPct: number;
  tare: TareType;
}

export type FirstCastResult = ({ ok: true; exactGrams: number } & Cast) | NotCalculated;

/** First cast: aim at 1.0% with the soup at its upper bound; rounded down to half waves. */
export function firstCast(i: FirstCastInput): FirstCastResult {
  const { bowlG, tarePct, soupHighPct } = i;
  if (![bowlG, tarePct, soupHighPct].every(Number.isFinite)) return NOT_CALCULATED;
  if (bowlG <= 0 || soupHighPct < 0 || soupHighPct >= FIRST_CAST_TARGET || tarePct <= FIRST_CAST_TARGET) {
    return NOT_CALCULATED;
  }
  const exactGrams = (bowlG * (FIRST_CAST_TARGET - soupHighPct)) / (tarePct - soupHighPct);
  const ml = floorToHalfWaveMl(exactGrams / TARE_DENSITY[i.tare]);
  return { ok: true, exactGrams, ...castFromMl(ml, i.tare) };
}

/** Uncapped, unrounded top-up grams for a salt level (brief 7.3). Level 5 gives 0. */
export function rawTopUpGrams(bowlG: number, tarePct: number, level: SaltLevel): { ok: true; grams: number } | NotCalculated {
  if (![bowlG, tarePct].every(Number.isFinite) || bowlG <= 0) return NOT_CALCULATED;
  if (level === 5) return { ok: true, grams: 0 };
  const { lowerEdge, d } = SALT_SCALE[level];
  const denom = tarePct - lowerEdge - d;
  if (denom <= 1e-9) return NOT_CALCULATED;
  return { ok: true, grams: (bowlG * d) / denom };
}

export interface TopUpInput {
  bowlG: number; // tare + soup after the first cast
  firstTareG: number;
  tarePct: number;
  /** Upper bound of the soup's salinity. The cap holds at this bound. */
  soupHighPct: number;
  level: SaltLevel;
  tare: TareType;
}

export type TopUpResult =
  | {
      ok: true;
      /** Rounded to half waves and never past the cap. */
      cast: Cast;
      capped: boolean;
      /** Levels 1 and 2 after a first cast: ask the user to check the tare page. */
      checkTarePage: boolean;
      /** The engine never offers another top-up after this one. */
      secondTopUpAllowed: false;
    }
  | NotCalculated;

/**
 * The single top-up. ml = min(round to nearest half wave of the formula, round down to half wave of the cap).
 * The cap keeps the finished salinity at or under 1.2% with the soup at its upper bound.
 */
export function topUp(i: TopUpInput): TopUpResult {
  if (![i.bowlG, i.firstTareG, i.tarePct, i.soupHighPct].every(Number.isFinite)) return NOT_CALCULATED;
  if (i.tarePct <= SALINITY_MAX || i.firstTareG < 0 || i.firstTareG > i.bowlG) return NOT_CALCULATED;
  const raw = rawTopUpGrams(i.bowlG, i.tarePct, i.level);
  if (!raw.ok) return NOT_CALCULATED;
  const dens = TARE_DENSITY[i.tare];
  const soupG = i.bowlG - i.firstTareG;
  const capG = Math.max(
    0,
    (SALINITY_MAX * i.bowlG - i.firstTareG * i.tarePct - soupG * i.soupHighPct) / (i.tarePct - SALINITY_MAX),
  );
  const wantedMl = roundToHalfWaveMl(raw.grams / dens);
  const capMl = floorToHalfWaveMl(capG / dens);
  const ml = Math.min(wantedMl, capMl);
  return {
    ok: true,
    cast: castFromMl(ml, i.tare),
    capped: wantedMl > capMl,
    checkTarePage: i.level === 1 || i.level === 2,
    secondTopUpAllowed: false,
  };
}
