import fc from 'fast-check';
import { describe, expect, it } from 'vitest';
import { calculateLabelSalt, SODIUM_TO_SALT_EQUIVALENT } from './labelSalt';

const expectCalculatedPct = (result: ReturnType<typeof calculateLabelSalt>, expected: number): void => {
  expect(result.ok).toBe(true);
  if (result.ok) expect(result.resultPct).toBeCloseTo(expected, 12);
};

describe('label salt conversion', () => {
  it('calculates salt-equivalent grams per 100 g', () => {
    const result = calculateLabelSalt({ format: 'salt-g-per-100g', value: 12.5 });
    expect(result).toEqual({
      ok: true,
      status: 'calculated',
      reason: 'calculated',
      source: {
        format: 'salt-g-per-100g',
        labelValue: 12.5,
        labelUnit: 'g',
        basis: 'per-100g',
        valueG: 12.5,
        servingG: null,
      },
      formula: {
        sodiumG: null,
        sodiumToSaltFactor: null,
        saltEquivalentG: 12.5,
        basisG: 100,
      },
      resultPct: 12.5,
    });
  });

  it('calculates sodium milligrams per 100 g', () => {
    const result = calculateLabelSalt({ format: 'sodium-mg-per-100g', value: 1000 });
    expectCalculatedPct(result, 2.54);
    if (result.ok) {
      expect(result.source.valueG).toBe(1);
      expect(result.formula).toEqual({
        sodiumG: 1,
        sodiumToSaltFactor: 2.54,
        saltEquivalentG: 2.54,
        basisG: 100,
      });
    }
  });

  it('calculates salt-equivalent grams per serving', () => {
    const result = calculateLabelSalt({ format: 'salt-g-per-serving', value: 3, servingG: 30 });
    expectCalculatedPct(result, 10);
    if (result.ok) {
      expect(result.source.servingG).toBe(30);
      expect(result.formula.basisG).toBe(30);
    }
  });

  it('calculates sodium milligrams per serving', () => {
    const result = calculateLabelSalt({ format: 'sodium-mg-per-serving', value: 500, servingG: 50 });
    expectCalculatedPct(result, 2.54);
    if (result.ok) {
      expect(result.source).toMatchObject({ labelUnit: 'mg', basis: 'per-serving', valueG: 0.5, servingG: 50 });
      expect(result.formula.saltEquivalentG).toBe(1.27);
    }
  });

  it('returns explicit reasons instead of a number for invalid input', () => {
    const invalidValues = [-1, Number.NaN, Number.POSITIVE_INFINITY, Number.NEGATIVE_INFINITY];
    for (const value of invalidValues) {
      expect(calculateLabelSalt({ format: 'salt-g-per-100g', value })).toEqual({
        ok: false,
        status: 'not-calculated',
        reason: 'input-must-be-finite-and-nonnegative',
        source: null,
        formula: null,
        resultPct: null,
      });
    }

    for (const servingG of [undefined, 0, -1, Number.NaN, Number.POSITIVE_INFINITY]) {
      expect(calculateLabelSalt({ format: 'salt-g-per-serving', value: 1, servingG })).toMatchObject({
        ok: false,
        status: 'not-calculated',
        reason: 'serving-must-be-finite-and-positive',
      });
    }

    expect(calculateLabelSalt({ format: 'salt-g-per-100g', value: 100.01 })).toMatchObject({
      ok: false,
      status: 'not-calculated',
      reason: 'result-out-of-range',
      resultPct: null,
    });
    expect(calculateLabelSalt({ format: 'sodium-mg-per-serving', value: Number.MAX_VALUE, servingG: 1 })).toMatchObject({
      ok: false,
      status: 'not-calculated',
      reason: 'result-out-of-range',
    });
  });

  it('accepts the inclusive 0%-100% result boundaries', () => {
    expectCalculatedPct(calculateLabelSalt({ format: 'salt-g-per-100g', value: 0 }), 0);
    expectCalculatedPct(calculateLabelSalt({ format: 'salt-g-per-100g', value: 100 }), 100);
    expectCalculatedPct(calculateLabelSalt({ format: 'salt-g-per-serving', value: 25, servingG: 25 }), 100);
  });

  // The property tests stay just under 100%: converting back and forth in floating point
  // can land a hair above 100 and be rejected. The exact 100% boundary is tested above.
  it('salt and sodium formats are equivalent (property)', () => {
    fc.assert(fc.property(
      fc.double({ min: 0, max: 99.999, noNaN: true }),
      fc.double({ min: 0.01, max: 10000, noNaN: true }),
      (saltG, servingG) => {
        const sodiumMg = (saltG / SODIUM_TO_SALT_EQUIVALENT) * 1000;
        const per100Salt = calculateLabelSalt({ format: 'salt-g-per-100g', value: saltG });
        const per100Sodium = calculateLabelSalt({ format: 'sodium-mg-per-100g', value: sodiumMg });
        const servingSaltG = (saltG * servingG) / 100;
        const perServingSalt = calculateLabelSalt({ format: 'salt-g-per-serving', value: servingSaltG, servingG });
        const perServingSodium = calculateLabelSalt({
          format: 'sodium-mg-per-serving',
          value: (servingSaltG / SODIUM_TO_SALT_EQUIVALENT) * 1000,
          servingG,
        });

        if (!per100Salt.ok || !per100Sodium.ok || !perServingSalt.ok || !perServingSodium.ok) return false;
        return Math.abs(per100Salt.resultPct - per100Sodium.resultPct) < 1e-10
          && Math.abs(per100Salt.resultPct - perServingSalt.resultPct) < 1e-10
          && Math.abs(per100Salt.resultPct - perServingSodium.resultPct) < 1e-10;
      },
    ));
  });

  it('scaling a serving and its label amount preserves the percentage (property)', () => {
    fc.assert(fc.property(
      fc.double({ min: 0, max: 99.999, noNaN: true }),
      fc.double({ min: 0.01, max: 1000, noNaN: true }),
      fc.double({ min: 0.01, max: 100, noNaN: true }),
      (resultPct, servingG, scale) => {
        const saltG = (resultPct * servingG) / 100;
        const original = calculateLabelSalt({ format: 'salt-g-per-serving', value: saltG, servingG });
        const scaled = calculateLabelSalt({
          format: 'salt-g-per-serving',
          value: saltG * scale,
          servingG: servingG * scale,
        });
        return original.ok && scaled.ok && Math.abs(original.resultPct - scaled.resultPct) < 1e-10;
      },
    ));
  });
});
