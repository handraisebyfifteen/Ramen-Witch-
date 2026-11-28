import fc from 'fast-check';
import { describe, expect, it } from 'vitest';
import { convertLabel, LABEL_FORMATS, LABEL_UNITS, LabelConversion, LabelFormat, LabelInput, LabelUnit, SODIUM_TO_SALT } from './labelConversion';

const pct = (r: LabelConversion): number => {
  if (!r.ok) throw new Error(`not calculated: ${r.reason}`);
  return r.saltPct;
};

describe('convertLabel: the four label formats', () => {
  it('salt equivalent per 100 g is the salt %', () => {
    expect(pct(convertLabel({ format: 'salt-per-100g', amount: 14.5, unit: 'g' }))).toBe(14.5);
  });

  it('sodium per 100 g: sodium g × 2.54', () => {
    expect(pct(convertLabel({ format: 'sodium-per-100g', amount: 5.7, unit: 'g' }))).toBeCloseTo(14.478, 10);
  });

  it('salt equivalent per serving: salt g ÷ serving g × 100', () => {
    expect(pct(convertLabel({ format: 'salt-per-serving', amount: 2.6, unit: 'g', servingG: 18 }))).toBeCloseTo(14.444444, 5);
  });

  it('sodium per serving: sodium g × 2.54 ÷ serving g × 100', () => {
    expect(pct(convertLabel({ format: 'sodium-per-serving', amount: 1000, unit: 'mg', servingG: 18 }))).toBeCloseTo(14.111111, 5);
  });

  it('per-100 g formats ignore a serving weight', () => {
    expect(pct(convertLabel({ format: 'salt-per-100g', amount: 10, unit: 'g', servingG: 5 }))).toBe(10);
    expect(convertLabel({ format: 'salt-per-100g', amount: 10, unit: 'g', servingG: Number.NaN }).ok).toBe(true);
  });
});

describe('convertLabel: mg and g', () => {
  it('sodium in mg and in g give the same %', () => {
    const mg = pct(convertLabel({ format: 'sodium-per-100g', amount: 5700, unit: 'mg' }));
    const g = pct(convertLabel({ format: 'sodium-per-100g', amount: 5.7, unit: 'g' }));
    expect(mg).toBeCloseTo(g, 12);
  });

  it('salt equivalent in mg is also accepted', () => {
    expect(pct(convertLabel({ format: 'salt-per-serving', amount: 2600, unit: 'mg', servingG: 18 }))).toBeCloseTo(14.444444, 5);
  });

  it('steps list every source value, unit and formula in order', () => {
    const r = convertLabel({ format: 'sodium-per-serving', amount: 1000, unit: 'mg', servingG: 18 });
    if (!r.ok) throw new Error('expected a result');
    expect(r.steps.map((s) => s.kind)).toEqual(['label-amount', 'serving', 'mg-to-g', 'sodium-to-salt', 'salt-pct-per-serving']);
    expect(r.steps[0]).toEqual({ kind: 'label-amount', nutrient: 'sodium', amount: 1000, unit: 'mg', basis: 'per-serving' });
    expect(r.steps[1]).toEqual({ kind: 'serving', servingG: 18 });
    expect(r.steps[2]).toEqual({ kind: 'mg-to-g', nutrient: 'sodium', mg: 1000, g: 1 });
    expect(r.steps[3]).toEqual({ kind: 'sodium-to-salt', sodiumG: 1, factor: SODIUM_TO_SALT, saltG: 2.54 });
    const last = r.steps[4];
    expect(last.kind === 'salt-pct-per-serving' && last.saltPct).toBe(r.saltPct);
  });

  it('salt per 100 g in g has no conversion steps', () => {
    const r = convertLabel({ format: 'salt-per-100g', amount: 16, unit: 'g' });
    if (!r.ok) throw new Error('expected a result');
    expect(r.steps.map((s) => s.kind)).toEqual(['label-amount', 'salt-pct-per-100g']);
  });
});

describe('convertLabel: not calculated', () => {
  it('a zero, negative, missing or non-finite serving is rejected', () => {
    for (const servingG of [0, -0, -18, Number.NaN, Number.POSITIVE_INFINITY, undefined]) {
      expect(convertLabel({ format: 'salt-per-serving', amount: 2, unit: 'g', servingG })).toEqual({ ok: false, reason: 'serving-invalid' });
      expect(convertLabel({ format: 'sodium-per-serving', amount: 800, unit: 'mg', servingG })).toEqual({ ok: false, reason: 'serving-invalid' });
    }
  });

  it('a negative or non-finite amount is rejected', () => {
    for (const amount of [-0.1, -1000, Number.NaN, Number.POSITIVE_INFINITY, Number.NEGATIVE_INFINITY]) {
      for (const format of LABEL_FORMATS) {
        expect(convertLabel({ format, amount, unit: 'g', servingG: 15 })).toEqual({ ok: false, reason: 'amount-invalid' });
      }
    }
  });

  it('a zero amount is a valid 0% (a label that prints 0 g)', () => {
    for (const format of LABEL_FORMATS) expect(pct(convertLabel({ format, amount: 0, unit: 'mg', servingG: 15 }))).toBe(0);
  });

  it('a result above 100% or an overflow is rejected', () => {
    expect(convertLabel({ format: 'salt-per-100g', amount: 100.01, unit: 'g' })).toEqual({ ok: false, reason: 'out-of-range' });
    expect(convertLabel({ format: 'sodium-per-100g', amount: 40, unit: 'g' })).toEqual({ ok: false, reason: 'out-of-range' });
    expect(convertLabel({ format: 'salt-per-serving', amount: 20, unit: 'g', servingG: 10 })).toEqual({ ok: false, reason: 'out-of-range' });
    expect(convertLabel({ format: 'sodium-per-100g', amount: Number.MAX_VALUE, unit: 'g' })).toEqual({ ok: false, reason: 'out-of-range' });
    expect(convertLabel({ format: 'salt-per-serving', amount: 1, unit: 'g', servingG: Number.MIN_VALUE })).toEqual({ ok: false, reason: 'out-of-range' });
  });

  it('100% exactly is accepted', () => {
    expect(pct(convertLabel({ format: 'salt-per-100g', amount: 100, unit: 'g' }))).toBe(100);
    expect(pct(convertLabel({ format: 'salt-per-serving', amount: 25, unit: 'g', servingG: 25 }))).toBe(100);
  });

  it('an unknown format or unit (untrusted input) is rejected', () => {
    expect(convertLabel({ format: 'potassium-per-100g' as LabelFormat, amount: 1, unit: 'g' })).toEqual({ ok: false, reason: 'unknown-format' });
    expect(convertLabel({ format: 'salt-per-100g', amount: 1, unit: 'kg' as LabelUnit })).toEqual({ ok: false, reason: 'unknown-format' });
    expect(convertLabel({ format: 'salt-per-100g', amount: '5' as unknown as number, unit: 'g' })).toEqual({ ok: false, reason: 'amount-invalid' });
  });
});

describe('convertLabel: round trips and properties', () => {
  it('salt % → sodium mg per serving → salt % (round trip)', () => {
    fc.assert(fc.property(
      fc.double({ min: 0, max: 100, noNaN: true }),
      fc.double({ min: 0.1, max: 5000, noNaN: true }),
      (saltPct, servingG) => {
        const sodiumMg = (saltPct / 100) * servingG / SODIUM_TO_SALT * 1000;
        const r = convertLabel({ format: 'sodium-per-serving', amount: sodiumMg, unit: 'mg', servingG });
        // Float rounding can land a hair above 100%; that one case is allowed to be rejected, nothing else.
        if (!r.ok) return r.reason === 'out-of-range' && saltPct > 99.999;
        return Math.abs(r.saltPct - saltPct) <= 1e-9 * Math.max(1, saltPct);
      },
    ));
  });

  it('per 100 g equals per serving with a 100 g serving', () => {
    fc.assert(fc.property(
      fc.constantFrom<LabelUnit>(...LABEL_UNITS),
      fc.double({ min: 0, max: 39_000, noNaN: true }),
      (unit, amount) => {
        const a = convertLabel({ format: 'sodium-per-100g', amount, unit });
        const b = convertLabel({ format: 'sodium-per-serving', amount, unit, servingG: 100 });
        if (!a.ok && !b.ok) return true;
        // Only right at the 100% edge may float rounding accept one and reject the other.
        if (!a.ok || !b.ok) return (a.ok ? a.saltPct : b.ok ? b.saltPct : 0) > 99.999;
        return Math.abs(a.saltPct - b.saltPct) <= 1e-9 * Math.max(1, a.saltPct);
      },
    ));
  });

  it('any input gives a finite 0-100% or is rejected (property)', () => {
    const anyNumber = fc.oneof(fc.double(), fc.integer(), fc.constantFrom(0, -0, Number.NaN, Infinity, -Infinity, Number.MAX_VALUE, Number.MIN_VALUE));
    fc.assert(fc.property(
      fc.constantFrom<LabelFormat>(...LABEL_FORMATS),
      fc.constantFrom<LabelUnit>(...LABEL_UNITS),
      anyNumber,
      fc.option(anyNumber, { nil: undefined }),
      (format, unit, amount, servingG) => {
        const input: LabelInput = { format, amount, unit, servingG };
        const r = convertLabel(input);
        if (!r.ok) return ['amount-invalid', 'serving-invalid', 'out-of-range'].includes(r.reason);
        return Number.isFinite(r.saltPct) && r.saltPct >= 0 && r.saltPct <= 100 && r.steps.length >= 2;
      },
    ), { numRuns: 2000 });
  });
});
