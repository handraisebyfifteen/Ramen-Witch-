// Salt % of an ingredient from the numbers on its nutrition label (bedrock-label-reader R1.2-R1.3).
// Pure: no React, no I/O. The UI and the photo reader both call `convertLabel` and show `steps` before anything is applied.

/** Salt equivalent g = sodium g × 2.54. */
export const SODIUM_TO_SALT = 2.54;

/** The four label formats the user can pick. */
export type LabelFormat = 'salt-per-100g' | 'sodium-per-100g' | 'salt-per-serving' | 'sodium-per-serving';

export const LABEL_FORMATS: readonly LabelFormat[] = ['salt-per-100g', 'sodium-per-100g', 'salt-per-serving', 'sodium-per-serving'];

/** Unit of the printed amount. Sodium is printed in mg or g; salt equivalent is usually g. */
export type LabelUnit = 'g' | 'mg';

export const LABEL_UNITS: readonly LabelUnit[] = ['g', 'mg'];

export interface LabelInput {
  format: LabelFormat;
  /** The amount printed on the label, in `unit`. */
  amount: number;
  unit: LabelUnit;
  /** Serving weight in g. Required for the per-serving formats, ignored for the per-100 g ones. */
  servingG?: number;
}

export type LabelNutrient = 'salt' | 'sodium';
export type LabelBasis = 'per-100g' | 'per-serving';

/** One line of the worked calculation. Every number the result depends on appears in a step. */
export type LabelStep =
  /** The amount as printed, with its unit and basis. */
  | { kind: 'label-amount'; nutrient: LabelNutrient; amount: number; unit: LabelUnit; basis: LabelBasis }
  /** The serving weight as printed (per-serving formats only). */
  | { kind: 'serving'; servingG: number }
  /** mg ÷ 1000 = g. */
  | { kind: 'mg-to-g'; nutrient: LabelNutrient; mg: number; g: number }
  /** sodium g × 2.54 = salt equivalent g. */
  | { kind: 'sodium-to-salt'; sodiumG: number; factor: typeof SODIUM_TO_SALT; saltG: number }
  /** Per 100 g, salt % = salt equivalent g. */
  | { kind: 'salt-pct-per-100g'; saltG: number; saltPct: number }
  /** salt equivalent g ÷ serving g × 100 = salt %. */
  | { kind: 'salt-pct-per-serving'; saltG: number; servingG: number; saltPct: number };

export type LabelRejectReason =
  /** Not one of the four formats or two units (for example from an untrusted photo result). */
  | 'unknown-format'
  /** The label amount is not a finite number of 0 or more. */
  | 'amount-invalid'
  /** A per-serving format without a finite serving weight above 0. */
  | 'serving-invalid'
  /** The result is not finite or not from 0% to 100%. */
  | 'out-of-range';

export type LabelConversion =
  | { ok: true; saltPct: number; steps: LabelStep[] }
  | { ok: false; reason: LabelRejectReason };

export const isSodiumFormat = (format: LabelFormat): boolean => format === 'sodium-per-100g' || format === 'sodium-per-serving';
export const isServingFormat = (format: LabelFormat): boolean => format === 'salt-per-serving' || format === 'sodium-per-serving';

const reject = (reason: LabelRejectReason): LabelConversion => ({ ok: false, reason });

/**
 * Convert one label reading to salt %. Never returns a number outside 0-100 or a non-finite number:
 * anything else is "not calculated" with its reason (tech.md rule).
 */
export function convertLabel(input: LabelInput): LabelConversion {
  const { format, amount, unit, servingG } = input;
  if (!LABEL_FORMATS.includes(format) || !LABEL_UNITS.includes(unit)) return reject('unknown-format');
  if (typeof amount !== 'number' || !Number.isFinite(amount) || amount < 0) return reject('amount-invalid');
  const serving = isServingFormat(format);
  if (serving && (typeof servingG !== 'number' || !Number.isFinite(servingG) || servingG <= 0)) return reject('serving-invalid');

  const nutrient: LabelNutrient = isSodiumFormat(format) ? 'sodium' : 'salt';
  const basis: LabelBasis = serving ? 'per-serving' : 'per-100g';
  const steps: LabelStep[] = [{ kind: 'label-amount', nutrient, amount, unit, basis }];
  if (serving) steps.push({ kind: 'serving', servingG: servingG as number });

  let g = amount;
  if (unit === 'mg') {
    g = amount / 1000;
    steps.push({ kind: 'mg-to-g', nutrient, mg: amount, g });
  }
  let saltG = g;
  if (nutrient === 'sodium') {
    saltG = g * SODIUM_TO_SALT;
    steps.push({ kind: 'sodium-to-salt', sodiumG: g, factor: SODIUM_TO_SALT, saltG });
  }

  let saltPct: number;
  if (serving) {
    saltPct = (saltG / (servingG as number)) * 100;
    steps.push({ kind: 'salt-pct-per-serving', saltG, servingG: servingG as number, saltPct });
  } else {
    saltPct = saltG;
    steps.push({ kind: 'salt-pct-per-100g', saltG, saltPct });
  }

  if (!Number.isFinite(saltPct) || saltPct < 0 || saltPct > 100) return reject('out-of-range');
  return { ok: true, saltPct, steps };
}

/**
 * The salt % the form puts into a field: rounded to 0.01 %, the precision a label gives anyway.
 * The form shows this exact value before Apply, so what the user confirms is what is stored.
 */
export const saltPctForEntry = (saltPct: number): number => Math.min(100, Math.max(0, Math.round(saltPct * 100) / 100));
