/** Pure conversion of nutrition-label salt values to salt-equivalent percentage. */

export const SODIUM_TO_SALT_EQUIVALENT = 2.54 as const;

export type LabelSaltFormat =
  | 'salt-g-per-100g'
  | 'sodium-mg-per-100g'
  | 'salt-g-per-serving'
  | 'sodium-mg-per-serving';

export interface LabelSaltInput {
  format: LabelSaltFormat;
  /** The number printed on the label, in the unit named by `format`. */
  value: number;
  /** Required for per-serving formats. The serving weight is always in grams. */
  servingG?: number;
}

export interface NormalizedLabelSaltSource {
  format: LabelSaltFormat;
  labelValue: number;
  labelUnit: 'g' | 'mg';
  basis: 'per-100g' | 'per-serving';
  /** The label value normalized to grams. */
  valueG: number;
  /** Present only when the label basis is one serving. */
  servingG: number | null;
}

/** All formula operands use grams so the calculation can be reproduced without unit assumptions. */
export interface NormalizedLabelSaltFormula {
  sodiumG: number | null;
  sodiumToSaltFactor: typeof SODIUM_TO_SALT_EQUIVALENT | null;
  saltEquivalentG: number;
  basisG: number;
}

export type LabelSaltNotCalculatedReason =
  | 'input-must-be-finite-and-nonnegative'
  | 'serving-must-be-finite-and-positive'
  | 'result-out-of-range';

export type LabelSaltResult =
  | {
    ok: true;
    status: 'calculated';
    reason: 'calculated';
    source: NormalizedLabelSaltSource;
    formula: NormalizedLabelSaltFormula;
    resultPct: number;
  }
  | {
    ok: false;
    status: 'not-calculated';
    reason: LabelSaltNotCalculatedReason;
    source: null;
    formula: null;
    resultPct: null;
  };

const notCalculated = (reason: LabelSaltNotCalculatedReason): LabelSaltResult => ({
  ok: false,
  status: 'not-calculated',
  reason,
  source: null,
  formula: null,
  resultPct: null,
});

/**
 * Convert one of the four supported label formats to salt-equivalent percentage.
 * Sodium salt equivalent is sodium g × 2.54. Per-serving formats divide by the
 * positive serving weight; per-100 g formats divide by 100 g.
 */
export function calculateLabelSalt(input: LabelSaltInput): LabelSaltResult {
  if (!Number.isFinite(input.value) || input.value < 0) {
    return notCalculated('input-must-be-finite-and-nonnegative');
  }

  const isSodium = input.format === 'sodium-mg-per-100g' || input.format === 'sodium-mg-per-serving';
  const isServing = input.format === 'salt-g-per-serving' || input.format === 'sodium-mg-per-serving';

  if (isServing && (!Number.isFinite(input.servingG) || (input.servingG ?? 0) <= 0)) {
    return notCalculated('serving-must-be-finite-and-positive');
  }

  const valueG = isSodium ? input.value / 1000 : input.value;
  const sodiumG = isSodium ? valueG : null;
  const saltEquivalentG = isSodium ? valueG * SODIUM_TO_SALT_EQUIVALENT : valueG;
  const basisG = isServing ? input.servingG as number : 100;
  const resultPct = (saltEquivalentG / basisG) * 100;

  if (!Number.isFinite(resultPct) || resultPct < 0 || resultPct > 100) {
    return notCalculated('result-out-of-range');
  }

  return {
    ok: true,
    status: 'calculated',
    reason: 'calculated',
    source: {
      format: input.format,
      labelValue: input.value,
      labelUnit: isSodium ? 'mg' : 'g',
      basis: isServing ? 'per-serving' : 'per-100g',
      valueG,
      servingG: isServing ? basisG : null,
    },
    formula: {
      sodiumG,
      sodiumToSaltFactor: isSodium ? SODIUM_TO_SALT_EQUIVALENT : null,
      saltEquivalentG,
      basisG,
    },
    resultPct,
  };
}
