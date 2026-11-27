import { describe, expect, it } from 'vitest';
import fc from 'fast-check';
import { gramsToUnitText, parseAmountToGrams, parseDecimal, parseSaltPct } from './parseNumber';
import { planBatchL } from './plan';
import { planCombo } from './combo';
import { createBackup, parseBackup } from './backup';
import { defaultState } from '../store/store';

describe('amount typed by the user (review item 24)', () => {
  it('select all and type 0.8 in kg: the keystrokes save nothing until 0.8, then 800 g', () => {
    const saved = ['', '0', '0.', '0.8'].map((x) => parseAmountToGrams(x, 'kg'));
    expect(saved).toEqual([null, null, null, 800]);
  });
  it('accepts units, a comma decimal and full-width digits; rejects anything not > 0', () => {
    expect(parseAmountToGrams('800', 'g')).toBe(800);
    expect(parseAmountToGrams('0,8', 'kg')).toBe(800);
    expect(parseAmountToGrams('８００', 'g')).toBe(800);
    expect(parseAmountToGrams('０．８', 'kg')).toBe(800);
    expect(parseAmountToGrams('1', 'lb')).toBeCloseTo(453.59237);
    expect(parseAmountToGrams('1', 'oz')).toBeCloseTo(28.349523125);
    for (const bad of ['', ' ', '-', '-1', '0', '0.0', 'abc', '1.2.3', '1e5', 'Infinity', 'NaN']) expect(parseAmountToGrams(bad, 'kg')).toBeNull();
  });
  it('has no upper cap (brief 7.4)', () => {
    expect(parseAmountToGrams('100000', 'kg')).toBe(1e8);
  });
  it('text shown for a stored amount parses back to the same amount, to the shown precision', () => {
    fc.assert(fc.property(fc.double({ min: 1, max: 1e7, noNaN: true }), fc.constantFrom('kg', 'g', 'lb', 'oz' as const), (g, unit) => {
      const back = parseAmountToGrams(gramsToUnitText(g, unit), unit);
      const step = { kg: 10, g: 0.01, lb: 4.54, oz: 0.284 }[unit];
      return back !== null && Math.abs(back - g) <= Math.max(step / 2, g * 0.05) + 1e-6;
    }));
  });
  it('parseDecimal never throws', () => {
    fc.assert(fc.property(fc.string(), (s) => { const v = parseDecimal(s); return v === null || Number.isFinite(v); }));
  });
});

describe('kombu amount (review item 23)', () => {
  it('ignores 0, negative and non-finite values; no cap, only the warning', () => {
    for (const bad of [0, -5, NaN, Infinity]) {
      expect(planBatchL('kombu', 'standard', 1, { kombuGPerL: bad }).ingredient).toEqual({ kind: 'dashi', g: 20 });
    }
    expect(planBatchL('kombu', 'standard', 1, { kombuGPerL: 500 }).ingredient).toEqual({ kind: 'dashi', g: 500 });
    expect(planCombo([{ soup: 'kombu', share: 1 }], 'standard', 1, { kombuGPerL: 500 }).parts[0].kombuTooStrong).toBe(true);
    expect(planCombo([{ soup: 'kombu', share: 1 }], 'standard', 1, { kombuGPerL: -5 }).parts[0].plan.ingredient).toEqual({ kind: 'dashi', g: 20 });
  });
  it('backups reject 0 and negative kombu amounts', () => {
    const withKombu = (v: unknown) => {
      const j = JSON.parse(createBackup(defaultState()));
      j.data.plan.kombuGPerL = v;
      return parseBackup(JSON.stringify(j));
    };
    expect(withKombu(null).ok).toBe(true);
    expect(withKombu(50).ok).toBe(true);
    expect(withKombu(5000).ok).toBe(true);
    for (const bad of [0, -5, -0.1, '20']) expect(withKombu(bad).ok).toBe(false);
  });
});

describe('salt % of a tare ingredient (review item 26)', () => {
  it('accepts 0 to 100 only', () => {
    expect(parseSaltPct('16')).toBe(16);
    expect(parseSaltPct('16.0')).toBe(16);
    expect(parseSaltPct('0')).toBe(0);
    expect(parseSaltPct('100')).toBe(100);
    for (const bad of ['160', '100.1', '-1', '', 'abc', '1e1']) expect(parseSaltPct(bad)).toBeNull();
    fc.assert(fc.property(fc.string(), (s) => { const v = parseSaltPct(s); return v === null || (v >= 0 && v <= 100); }));
  });
});

import { parseLiquidRows } from './parseNumber';
describe('braising liquid lines (review item 26)', () => {
  it('saves valid lines and skips blank ones', () => {
    expect(parseLiquidRows('shoyu, 200, 16\n\nmirin, 50, 0\n')).toEqual({ ok: true, ingredients: [
      { name: 'shoyu', grams: 200, saltPct: 16 }, { name: 'mirin', grams: 50, saltPct: 0 },
    ] });
    expect(parseLiquidRows('醤油、200、16')).toEqual({ ok: true, ingredients: [{ name: '醤油', grams: 200, saltPct: 16 }] });
  });
  it('refuses to save and names every bad line', () => {
    expect(parseLiquidRows('shoyu, 200, 160\nmirin, 50, 0\nsake, -1, 0\nwater 100\n, 10, 0')).toEqual({ ok: false, badLines: [1, 3, 4, 5] });
    expect(parseLiquidRows('a, 1, 1, 1')).toEqual({ ok: false, badLines: [1] });
    expect(parseLiquidRows('\n  \n')).toEqual({ ok: false, badLines: [] });
  });
  it('a saved salt % is always from 0 to 100 (property)', () => {
    fc.assert(fc.property(fc.string(), (s) => {
      const r = parseLiquidRows(s);
      return !r.ok || r.ingredients.every((i) => i.saltPct >= 0 && i.saltPct <= 100 && i.grams >= 0);
    }));
  });
});

import { availableTareIngredients } from '../data/tareIngredients';
describe('MSG and dashi-pack setting', () => {
  it('offers both in Use mode and neither in Do-not-use mode, while dried alternatives remain', () => {
    expect(availableTareIngredients(true).map((x) => x.key)).toEqual(expect.arrayContaining(['msg', 'dashi-pack']));
    const avoid = availableTareIngredients(false).map((x) => x.key);
    expect(avoid).not.toContain('msg');
    expect(avoid).not.toContain('dashi-pack');
    expect(avoid).toEqual(expect.arrayContaining(['kombu', 'dried-mushroom', 'katsuobushi', 'niboshi']));
  });
});
