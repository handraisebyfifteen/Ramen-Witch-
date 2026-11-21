import { describe, expect, it } from 'vitest';
import fc from 'fast-check';
import { BONE_KG_PER_L } from '../data/constants';
import { planCombo } from './combo';
import { firstCast } from './cast';
import { planBatchL, requiredPotVolumeL, TYPEABLE } from './plan';
import { fitsPot } from './pot';
import { expectedBrix, LEVEL_ORDER, levelOf, suggestAfterThin } from './richness';
import { soupSalinityRange } from './salinity';
import { createBackup, parseBackup } from './backup';
import { defaultState } from '../store/store';
import { planFromState } from '../store/planFromState';

const rank = (l: ReturnType<typeof levelOf>) => (l === null ? -1 : LEVEL_ORDER.indexOf(l));

describe('more ingredients make a richer soup (brief 16)', () => {
  it('more ingredients for the same finished volume never gives a lower level or a lower expected Brix (property)', () => {
    fc.assert(fc.property(
      fc.constantFrom('chicken_chintan', 'chicken_paitan', 'pork', 'shellfish' as const),
      fc.double({ min: 0.5, max: 50, noNaN: true }),
      fc.double({ min: 10, max: 1e6, noNaN: true }), fc.double({ min: 10, max: 1e6, noNaN: true }),
      (soup, liters, a, b) => {
        const [lo, hi] = a < b ? [a, b] : [b, a];
        const pLo = planBatchL(soup, 'standard', liters, { amountG: lo });
        const pHi = planBatchL(soup, 'standard', liters, { amountG: hi });
        // What the user sees: the per-liter amount, the level and the expected Brix.
        if (pHi.perL < pLo.perL) return false;
        if (rank(levelOf(soup, pHi.perL)) < rank(levelOf(soup, pLo.perL))) return false;
        const bLo = expectedBrix(soup, pLo.perL);
        const bHi = expectedBrix(soup, pHi.perL);
        return bLo === null || (bHi !== null && bHi >= bLo);
      }));
  });
  it('above rich keeps calculating', () => {
    const p = planBatchL('pork', 'rich', 5, { amountG: 10_000 });
    expect(p.perL).toBeCloseTo(2);
    expect(levelOf('pork', p.perL)).toBe('above-rich');
    expect(expectedBrix('pork', p.perL)).toBeCloseTo(2 / 0.12);
    expect(p.waterL).toBeCloseTo(20); // 2 x bones
    expect(levelOf('pork', BONE_KG_PER_L.pork.rich)).toBe('rich');
  });
  it('no upper cap on bones, niboshi, katsuobushi or shellfish; only kombu warns', () => {
    for (const soup of TYPEABLE) {
      for (const g of [1, 1e3, 1e6, 1e8]) {
        const p = planBatchL(soup, 'standard', 2, { amountG: g });
        expect(p.typed).toBe(true);
        expect(p.ingredient.kind === 'dashi' ? p.ingredient.g : p.ingredient.kg * 1000).toBeCloseTo(g, 6);
        expect(Number.isFinite(p.waterL) && Number.isFinite(p.soupSalinity.high)).toBe(true);
      }
    }
    const huge = Object.fromEntries(TYPEABLE.map((k) => [k, 1e7]));
    const c = planCombo([{ soup: 'pork', share: 1 }, { soup: 'niboshi', share: 1 }, { soup: 'kombu', share: 1 }], 'standard', 3, { amountsG: huge, kombuGPerL: 25 });
    expect(c.parts.filter((x) => x.kombuTooStrong).map((x) => x.soup)).toEqual(['kombu']);
    expect(planCombo([{ soup: 'pork', share: 1 }, { soup: 'niboshi', share: 1 }], 'standard', 3, { amountsG: huge }).parts.some((x) => x.kombuTooStrong)).toBe(false);
  });
  it('a typed amount is not limited by the 0.5x-2x range (that range is for approvals and backups)', () => {
    const p = planBatchL('pork', 'standard', 1, { amountG: 7000, overrides: { 'bone:pork:standard': 0.8 } });
    expect(p.perL).toBeCloseTo(7); // 10x the starting value
  });
  it('a typed amount that is not finite and > 0 falls back to the starting value', () => {
    for (const bad of [0, -5, NaN, Infinity, undefined]) {
      const p = planBatchL('pork', 'standard', 2, { amountG: bad as number });
      expect(p.typed).toBe(false);
      expect(p.perL).toBeCloseTo(0.7);
    }
  });
  it('kombu ignores a typed total amount (it uses g/L and keeps its warning)', () => {
    expect(planBatchL('kombu', 'standard', 1, { amountG: 500 }).ingredient).toEqual({ kind: 'dashi', g: 20 });
  });
});

describe('broth salinity follows the actual amount (brief 7.2)', () => {
  it('niboshi, katsuobushi, shellfish', () => {
    expect(planBatchL('niboshi', 'standard', 1, { amountG: 100 }).soupSalinity).toEqual({ low: expect.closeTo(0.4), high: expect.closeTo(0.4) });
    expect(planBatchL('katsuobushi', 'standard', 1, { amountG: 80 }).soupSalinity).toEqual({ low: 0.1, high: expect.closeTo(0.2) });
    expect(planBatchL('katsuobushi', 'standard', 1, { amountG: 20 }).soupSalinity).toEqual({ low: 0.1, high: 0.1 });
    expect(planBatchL('katsuobushi', 'standard', 1).soupSalinity).toEqual({ low: 0.1, high: 0.1 });
    expect(planBatchL('shellfish', 'standard', 1, { amountG: 1000 }).soupSalinity.high).toBeCloseTo(0.88);
    fc.assert(fc.property(fc.double({ min: 0, max: 1000, noNaN: true }), (g) => {
      const r = soupSalinityRange({ kind: 'katsuobushi', gPerL: g });
      return r.high >= r.low && r.low === 0.1;
    }));
  });
  it('more niboshi on the plan gives a smaller first cast on the bowl screen', () => {
    const cast = (g?: number) => {
      const s = defaultState();
      s.plan.parts = [{ soup: 'niboshi', share: 1 }];
      s.plan.bowls = 1; s.plan.bowlMl = 350;
      if (g) s.plan.amountsG = { niboshi: g };
      const r = firstCast({ bowlG: 350, tarePct: 16, soupHighPct: planFromState(s).soupSalinity.high, tare: 'shoyu' });
      if (!r.ok) throw new Error('not calculated');
      return r.ml;
    };
    expect(cast(35)).toBeLessThan(cast()); // 100 g/L vs 50 g/L
  });
  it('the pot check uses the typed amount (brief 7.5)', () => {
    const base = planBatchL('pork', 'standard', 5);
    const more = planBatchL('pork', 'standard', 5, { amountG: 10_000 });
    expect(requiredPotVolumeL(more)).toBeGreaterThan(requiredPotVolumeL(base));
    const cap = 20_000;
    expect(fitsPot('stock', cap, requiredPotVolumeL(base) * 1000).fits).toBe(true);
    expect(fitsPot('stock', cap, requiredPotVolumeL(more) * 1000).fits).toBe(false);
  });
});

describe('too thin: more ingredients next time', () => {
  it('suggests more per liter, never less', () => {
    fc.assert(fc.property(fc.double({ min: 0.001, max: 1e5, noNaN: true }), (x) => (suggestAfterThin(x) ?? 0) > x));
    expect(suggestAfterThin(0)).toBeNull();
    expect(suggestAfterThin(NaN)).toBeNull();
  });
});

describe('backup with typed amounts and body notes', () => {
  it('keeps typed amounts and rejects bad ones', () => {
    const s = defaultState();
    s.plan.amountsG = { pork: 12_345, niboshi: 80 };
    const r = parseBackup(createBackup(s));
    expect(r.ok && r.data.plan.amountsG).toEqual({ pork: 12_345, niboshi: 80 });
    for (const bad of [{ kombu: 10 }, { pork: 0 }, { pork: -1 }, { pork: '5' }, { soup: 5 }]) {
      const j = JSON.parse(createBackup(s));
      j.data.plan.amountsG = bad;
      expect(parseBackup(JSON.stringify(j)).ok).toBe(false);
    }
  });
  it('an older backup without the new fields still loads', () => {
    const s = defaultState();
    s.book.sessions = [{
      id: 'a', date: '2026-11-18', soup: 'pork', richness: 'standard', potName: '', plannedL: 3, actualL: 3, waterL: 4,
      brix: null, waterType: 'tap', hardness: null, tasteLevel: null, toppedUp: null,
    }];
    const j = JSON.parse(createBackup(s));
    delete j.data.plan.amountsG;
    const r = parseBackup(JSON.stringify(j));
    expect(r.ok).toBe(true);
    if (r.ok) {
      expect(r.data.plan.amountsG).toEqual({});
      expect(r.data.book.sessions[0].body).toBeNull();
    }
    j.data.book.sessions[0].body = 'watery';
    expect(parseBackup(JSON.stringify(j)).ok).toBe(false);
  });
});
