// Tare density for ml <-> g in the Bowl (bedrock-label-reader R4). Pure.
// The table values (shoyu 1.15, shio 1.10, miso 1.20 g/ml) are fallbacks, not facts about every tare.
// A tare page can store its own measurement; a valid one wins over the fallback.
import { TARE_DENSITY, TareType } from '../data/constants';

export interface DensityCalibration {
  /** weightG ÷ volumeMl. */
  gPerMl: number;
  /** The known volume that was weighed, in ml. */
  volumeMl: number;
  /** What that volume weighed, in g. */
  weightG: number;
  /** Local date of the measurement, YYYY-MM-DD. */
  measuredOn: string;
}

export type CalibrationResult =
  | { ok: true; calibration: DensityCalibration }
  | { ok: false; reason: 'volume-invalid' | 'weight-invalid' | 'date-invalid' };

/** Largest volume or weight a calibration accepts (same scale as other book limits). */
export const CALIBRATION_MAX = 1e6;

/** Outside this range a liquid tare is unusual. Shown as a hint only; it never blocks the value. */
export const TYPICAL_TARE_DENSITY = { low: 0.9, high: 1.5 } as const;

export const isValidDensity = (v: unknown): v is number => typeof v === 'number' && Number.isFinite(v) && v > 0;

export const isLocalDate = (v: unknown): v is string => typeof v === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(v);

const positive = (v: unknown): v is number => typeof v === 'number' && Number.isFinite(v) && v > 0 && v <= CALIBRATION_MAX;

/** density = g ÷ ml. Both must be finite and above 0. */
export function calibrateDensity(volumeMl: number, weightG: number, measuredOn: string): CalibrationResult {
  if (!positive(volumeMl)) return { ok: false, reason: 'volume-invalid' };
  if (!positive(weightG)) return { ok: false, reason: 'weight-invalid' };
  if (!isLocalDate(measuredOn)) return { ok: false, reason: 'date-invalid' };
  const gPerMl = weightG / volumeMl;
  // Both bounds above keep the ratio finite and positive; check anyway so nothing else can slip through.
  if (!isValidDensity(gPerMl)) return { ok: false, reason: 'weight-invalid' };
  return { ok: true, calibration: { gPerMl, volumeMl, weightG, measuredOn } };
}

/** A stored calibration that is still usable (for example after loading old or edited data). */
export function isValidCalibration(c: unknown): c is DensityCalibration {
  if (typeof c !== 'object' || c === null) return false;
  const o = c as Record<string, unknown>;
  if (!positive(o.volumeMl) || !positive(o.weightG) || !isLocalDate(o.measuredOn) || !isValidDensity(o.gPerMl)) return false;
  // The stored ratio must be the measurement's ratio.
  return Math.abs(o.gPerMl - o.weightG / o.volumeMl) <= 1e-9 * o.gPerMl;
}

export type DensityInUse =
  | { gPerMl: number; source: 'calibrated'; calibration: DensityCalibration }
  | { gPerMl: number; source: 'fallback'; tareType: TareType };

/** The density every Bowl conversion uses: a valid calibration, otherwise the fallback for the tare type. */
export function densityInUse(tareType: TareType, calibration?: DensityCalibration | null): DensityInUse {
  if (calibration && isValidCalibration(calibration)) return { gPerMl: calibration.gPerMl, source: 'calibrated', calibration };
  return { gPerMl: TARE_DENSITY[tareType], source: 'fallback', tareType };
}

export const tareDensity = (tareType: TareType, calibration?: DensityCalibration | null): number =>
  densityInUse(tareType, calibration).gPerMl;

export const isUnusualDensity = (gPerMl: number): boolean => gPerMl < TYPICAL_TARE_DENSITY.low || gPerMl > TYPICAL_TARE_DENSITY.high;
