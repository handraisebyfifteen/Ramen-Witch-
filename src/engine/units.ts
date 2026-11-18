import { HALF_WAVE_ML, SOUP_DENSITY, TARE_DENSITY, TBSP_ML, TareType, WAVE_ML } from '../data/constants';

export type TareUnit = 'wave' | 'tsp' | 'tbsp' | 'ml' | 'g';

/** Convert a tare amount to ml. */
export function tareToMl(value: number, unit: TareUnit, tare: TareType): number {
  switch (unit) {
    case 'wave':
    case 'tsp':
      return value * WAVE_ML;
    case 'tbsp':
      return value * TBSP_ML;
    case 'ml':
      return value;
    case 'g':
      return value / TARE_DENSITY[tare];
  }
}

export function tareToGrams(value: number, unit: TareUnit, tare: TareType): number {
  return unit === 'g' ? value : tareToMl(value, unit, tare) * TARE_DENSITY[tare];
}

export function gramsToTareMl(g: number, tare: TareType): number {
  return g / TARE_DENSITY[tare];
}

export const mlToWaves = (ml: number) => ml / WAVE_ML;
export const wavesToMl = (w: number) => w * WAVE_ML;
export const soupMlToGrams = (ml: number) => ml * SOUP_DENSITY;

/** Round ml down to a half-wave step (first cast). */
export function floorToHalfWaveMl(ml: number): number {
  return Math.floor(ml / HALF_WAVE_ML + 1e-9) * HALF_WAVE_ML;
}

/** Round ml to the nearest half-wave step (display). */
export function roundToHalfWaveMl(ml: number): number {
  return Math.round(ml / HALF_WAVE_ML) * HALF_WAVE_ML;
}

// Display-only conversions (US customary).
const G_PER_OZ = 28.349523125;
const G_PER_LB = 453.59237;
const ML_PER_US_CUP = 236.588236;
export const gToOz = (g: number) => g / G_PER_OZ;
export const ozToG = (oz: number) => oz * G_PER_OZ;
export const gToLb = (g: number) => g / G_PER_LB;
export const lbToG = (lb: number) => lb * G_PER_LB;
export const mlToCup = (ml: number) => ml / ML_PER_US_CUP;
export const cupToMl = (c: number) => c * ML_PER_US_CUP;
export const cToF = (c: number) => (c * 9) / 5 + 32;
export const fToC = (f: number) => ((f - 32) * 5) / 9;
