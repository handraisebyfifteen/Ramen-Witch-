import { SALINITY_MAX, SALINITY_MIN } from '../data/constants';

export interface Range {
  low: number;
  high: number;
}

/** Finished salinity (%) of tare + soup. Amounts in g, salinities in %. */
export function finishedSalinity(tareG: number, tarePct: number, soupG: number, soupPct: number): number {
  const total = tareG + soupG;
  if (total <= 0) return 0;
  return (tareG * tarePct + soupG * soupPct) / total;
}

/** Tare grams that reach `targetPct` in a bowl of `bowlG` (tare + soup). */
export function tareGramsForTarget(targetPct: number, bowlG: number, tarePct: number, soupPct: number): number {
  return (bowlG * (targetPct - soupPct)) / (tarePct - soupPct);
}

export interface TareIngredient {
  grams: number;
  saltPct: number; // labeled salt equivalent, %
}

/**
 * Salinity (%) of a tare made from ingredients. Pass `finalG` (weight after cooking down, for a braising
 * liquid) to divide by it instead of the sum of the ingredients.
 */
export function tareSalinity(ingredients: TareIngredient[], finalG?: number): number {
  const total = finalG && finalG > 0 ? finalG : ingredients.reduce((s, i) => s + i.grams, 0);
  if (total <= 0) return 0;
  return ingredients.reduce((s, i) => s + i.grams * i.saltPct, 0) / total;
}

/** How many points one wave (ml of tare) raises a bowl of `bowlG`. Approximate; for the tare page. */
export function pointsPerWave(tareG1Wave: number, bowlG: number, tarePct: number, soupPct: number): number {
  return finishedSalinity(tareG1Wave, tarePct, bowlG - tareG1Wave, soupPct) - soupPct;
}

export type SoupSalinityInput =
  | { kind: 'zero' } // chicken, pork, kombu
  | { kind: 'katsuobushi' }
  | { kind: 'niboshi'; gPerL: number }
  | { kind: 'shellfish'; shellKgPerL: number };

/**
 * Soup salinity (brief 7.2).
 * OWNER REVIEW (brief 15, item 4): niboshi 0.04% per 10 g/L (0.2% at 50 g/L) and katsuobushi 0.1% are initial values.
 */
export function soupSalinityRange(input: SoupSalinityInput): Range {
  switch (input.kind) {
    case 'zero':
      return { low: 0, high: 0 };
    case 'katsuobushi':
      return { low: 0.1, high: 0.1 };
    case 'niboshi': {
      const v = 0.04 * (input.gPerL / 10);
      return { low: v, high: v };
    }
    case 'shellfish':
      return { low: 0.1, high: Math.max(0.1, 0.88 * input.shellKgPerL) };
  }
}

/** Volume-weighted average of ranges (lows and highs separately). */
export function combineSoupRanges(parts: { volume: number; range: Range }[]): Range {
  const total = parts.reduce((s, p) => s + p.volume, 0);
  if (total <= 0) return { low: 0, high: 0 };
  return {
    low: parts.reduce((s, p) => s + p.volume * p.range.low, 0) / total,
    high: parts.reduce((s, p) => s + p.volume * p.range.high, 0) / total,
  };
}

export type RangeStatus = 'in' | 'out';

/** Warning only: out of range means the bowl glows green. Never auto-fixes. */
export function checkRange(salinityPct: number): RangeStatus {
  const eps = 1e-9;
  return salinityPct >= SALINITY_MIN - eps && salinityPct <= SALINITY_MAX + eps ? 'in' : 'out';
}
