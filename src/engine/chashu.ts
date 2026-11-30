import { HEATING_TIME_TABLE, HeatLine, MASS_SHAPE, regionRule } from '../data/regions';
import { standardVariant } from '../data/saltStandards';

export type Shape = 'block' | 'roll';
export type HeatingTime = { ok: true; minutes: number } | { ok: false; reason: 'not-calculated' };
export type MassHeatingTime = { ok: true; minutes: number; cm: number } | { ok: false; reason: 'not-calculated' };

/** The nibuta's chashu tare: soy sauce, mirin and sake about 1:1:1 (owner, 2026-11-30). */
export const CHASHU_TARE = ['soy-sauce', 'mirin', 'sake'] as const;

/**
 * Salt % of that tare by the composition table's usual kinds (koikuchi 14.5, hon-mirin 0, sake 0): about 4.8%.
 * Owner, 2026-11-30: it looks dark, but its salt is low (「見た目と違って塩分濃度は低い」).
 */
export function chashuTareSaltPct(): number {
  const pcts = CHASHU_TARE.map((key) => {
    const variant = standardVariant(key);
    if (!variant) throw new Error(`no salt standard for ${key}`);
    return variant.saltPct;
  });
  return pcts.reduce((a, b) => a + b, 0) / pcts.length;
}

/** Brief 8.4: never a target below 60°C in any region. */
export const MIN_TARGET_C = 60;

/** Heating time in minutes from thickness (linear interpolation). Outside the table: not calculated. */
export function heatingMinutes(shape: Shape, thicknessCm: number): HeatingTime {
  const rows = HEATING_TIME_TABLE.filter((r) => r[shape] !== null);
  const first = rows[0];
  const last = rows[rows.length - 1];
  if (!(thicknessCm >= first.cm) || thicknessCm > last.cm) return { ok: false, reason: 'not-calculated' };
  for (let i = 0; i < rows.length - 1; i++) {
    const a = rows[i];
    const b = rows[i + 1];
    if (thicknessCm <= b.cm) {
      const t = (thicknessCm - a.cm) / (b.cm - a.cm);
      return { ok: true, minutes: (a[shape] as number) + t * ((b[shape] as number) - (a[shape] as number)) };
    }
  }
  return { ok: true, minutes: last[shape] as number };
}

/** Thickness (cm) of the assumed shape for a weight (owner, 2026-11-30: chashu goes by weight). See MASS_SHAPE. */
export function thicknessFromMass(shape: Shape, grams: number): number {
  const cm3 = grams / MASS_SHAPE.densityGPerCm3;
  const perCube = shape === 'block' ? MASS_SHAPE.blockWidth * MASS_SHAPE.blockLength : (Math.PI / 4) * MASS_SHAPE.rollLength;
  return Math.cbrt(cm3 / perCube);
}

/** Heating time from the weight, through the thickness of the assumed shape. `cm` is that thickness. */
export function heatingMinutesFromMass(shape: Shape, grams: number): MassHeatingTime {
  if (!(grams > 0)) return { ok: false, reason: 'not-calculated' };
  const cm = thicknessFromMass(shape, grams);
  const h = heatingMinutes(shape, cm);
  return h.ok ? { ok: true, minutes: h.minutes, cm } : h;
}

/**
 * Region lines for the shape, never below 60°C.
 * Rolled meat (owner decision 2026-11-18): use the region's `rolledLines` when it has them (Australia, 75°C).
 * Otherwise use only the highest-temperature line of the region's own table. No value is invented.
 */
export function regionLines(regionId: string | undefined, shape: Shape): HeatLine[] {
  const rule = regionRule(regionId);
  const all = rule.lines.filter((l) => l.tempC >= MIN_TARGET_C);
  if (shape === 'block') return all;
  if (rule.rolledLines) return rule.rolledLines.filter((l) => l.tempC >= MIN_TARGET_C);
  const highest = all.reduce((a, b) => (b.tempC > a.tempC ? b : a));
  return [highest];
}

/** Lowest-temperature line, used for the water bath. */
export function lowestLine(regionId: string | undefined, shape: Shape): HeatLine {
  return regionLines(regionId, shape).reduce((a, b) => (b.tempC < a.tempC ? b : a));
}

export interface WaterBathPlan {
  targetC: number;
  bathC: number;
  holdMinutes: number;
  heatingMinutes: number;
  totalMinutes: number;
}

/** Water bath plan: bath = target + 1°C; total = heating + hold. */
export function waterBathPlan(
  regionId: string | undefined,
  shape: Shape,
  thicknessCm: number,
): { ok: true; plan: WaterBathPlan } | { ok: false; reason: 'not-calculated' } {
  const h = heatingMinutes(shape, thicknessCm);
  if (!h.ok) return h;
  const line = lowestLine(regionId, shape);
  const holdMinutes = line.holdSec / 60;
  return {
    ok: true,
    plan: {
      targetC: line.tempC,
      bathC: line.tempC + 1,
      holdMinutes,
      heatingMinutes: h.minutes,
      totalMinutes: h.minutes + holdMinutes,
    },
  };
}

/** Yakibuta: done when any one line is met. `heldSec` counts only time at or above the line's temperature. */
export function lineMet(lines: HeatLine[], coreC: number, heldSec: number): HeatLine | null {
  return lines.find((l) => coreC >= l.tempC && heldSec >= l.holdSec) ?? null;
}
