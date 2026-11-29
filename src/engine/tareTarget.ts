import { STRENGTH_BANDS, Strength } from '../data/strength';

/**
 * Owner, 2026-11-29: the bowl is planned from the taste back. The amount of tare follows the bowl's total
 * (base: 30 ml in a 350 ml bowl), and the app says how much salt the bowl needs and how salty the tare must be.
 */
export const BASE_TARE_ML = 30;
export const BASE_BOWL_ML = 350;
export const BASE_TARE_SHARE = BASE_TARE_ML / BASE_BOWL_ML;

/** Salt dissolves in water up to about 26% by weight; a tare cannot be saltier than that. */
export const MAX_TARE_SALT_PCT = 26;

export interface SaltBudget {
  /** Salt the whole bowl holds at the band's lower and upper edge, g. */
  totalLowG: number;
  totalHighG: number;
  /** Salt the broth brings at its lower and upper salinity, g. */
  brothLowG: number;
  brothHighG: number;
}

export function saltBudget(bowlG: number, tareG: number, soupLowPct: number, soupHighPct: number, strength: Strength): SaltBudget {
  const band = STRENGTH_BANDS[strength];
  const brothG = Math.max(0, bowlG - tareG);
  return {
    totalLowG: (bowlG * band.low) / 100,
    totalHighG: (bowlG * band.high) / 100,
    brothLowG: (brothG * soupLowPct) / 100,
    brothHighG: (brothG * soupHighPct) / 100,
  };
}

export type TareTarget =
  | {
      ok: true;
      budget: SaltBudget;
      tareG: number;
      /** Salt the tare has to bring, g. */
      tareSaltLowG: number;
      tareSaltHighG: number;
      /** Tare salinity that keeps the bowl inside the band for the whole broth range, %. */
      lowPct: number;
      highPct: number;
      /** The broth range is wider than the band allows: one value aimed at the middle instead of a range. */
      centered: boolean;
      /** Even the lower value is more salt than water can hold: use more tare. */
      tooSalty: boolean;
    }
  | { ok: false; reason: 'invalid' | 'no-room-for-tare' };

/**
 * How salty the tare must be so that `tareMl` of it in a bowl of `bowlG` lands in the band.
 * Lower edge with the broth at its lowest salinity, upper edge with the broth at its highest (salt never leaves the bowl).
 */
export function tareTarget(i: { bowlG: number; tareMl: number; density: number; soupLowPct: number; soupHighPct: number; strength: Strength }): TareTarget {
  const band = STRENGTH_BANDS[i.strength];
  const tareG = i.tareMl * i.density;
  if (![i.bowlG, tareG, i.soupLowPct, i.soupHighPct].every(Number.isFinite) || i.bowlG <= 0 || tareG <= 0 || tareG >= i.bowlG
    || i.soupLowPct < 0 || i.soupHighPct < i.soupLowPct) return { ok: false, reason: 'invalid' };
  // Same rule as the first cast: a broth at or above the band's top leaves no room for tare.
  if (i.soupHighPct >= band.high) return { ok: false, reason: 'no-room-for-tare' };
  const budget = saltBudget(i.bowlG, tareG, i.soupLowPct, i.soupHighPct, i.strength);
  let low = Math.max(0, budget.totalLowG - budget.brothLowG);
  let high = budget.totalHighG - budget.brothHighG;
  let centered = false;
  if (low > high) {
    const mid = (budget.totalLowG + budget.totalHighG) / 2 - (budget.brothLowG + budget.brothHighG) / 2;
    low = high = Math.max(0, mid);
    centered = true;
  }
  const lowPct = (low / tareG) * 100;
  return {
    ok: true, budget, tareG, tareSaltLowG: low, tareSaltHighG: high,
    lowPct, highPct: (high / tareG) * 100, centered, tooSalty: lowPct > MAX_TARE_SALT_PCT,
  };
}

/** Tare per bowl from the share of the bowl's total, to the nearest 0.5 ml. */
export const tareMlFor = (bowlMl: number, share: number) => Math.round(bowlMl * share * 2) / 2;
