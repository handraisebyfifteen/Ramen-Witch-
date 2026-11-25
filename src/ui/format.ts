import { cupToMl, gToLb, gToOz, mlToCup } from '../engine/units';

export type UnitSystem = 'metric' | 'us';

const n = (v: number, d = 1) => (Math.round(v * 10 ** d) / 10 ** d).toString();

/** Display-only conversions. Inputs are always g / ml / L. */
export function fmtWeightG(g: number, u: UnitSystem): string {
  if (u === 'us') return g >= 453.6 ? `${n(gToLb(g), 2)} lb` : `${n(gToOz(g), 1)} oz`;
  return g >= 1000 ? `${n(g / 1000, 2)} kg` : `${n(g, 0)} g`;
}

export function fmtVolumeL(l: number, u: UnitSystem): string {
  return u === 'us' ? `${n(mlToCup(l * 1000), 1)} cup` : `${n(l, 2)} L`;
}

export function fmtVolumeMl(ml: number, u: UnitSystem): string {
  return u === 'us' ? `${n(mlToCup(ml), 2)} cup` : `${n(ml, 1)} ml`;
}

export const fmtWaves = (ml: number) => n(ml / 5, 1);

export { cupToMl };

/**
 * Salinity shown to two decimals, rounded down (owner decision 2026-11-24). The tiny margin repairs floating-point
 * results such as 1.199999999 without turning a real value below 2.0% into "2.00%".
 */
export function fmtSalinity(v: number): string {
  if (!Number.isFinite(v)) return '';
  return (Math.floor((v + 1e-10) * 100) / 100).toFixed(2);
}
