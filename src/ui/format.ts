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
