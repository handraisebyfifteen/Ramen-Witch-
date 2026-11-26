import { describe, expect, it } from 'vitest';
import fc from 'fast-check';
import { BONE_KG_PER_L } from '../data/constants';
import { planCombo } from './combo';
import { firstCast, topUp } from './cast';
import { SaltLevel } from '../data/constants';
import { planBatchL, recommendedPerL, requiredPotVolumeL, TYPEABLE } from './plan';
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
    expect(planBatchL('chicken_chintan', 'standard', 1).soupSalinity).toEqual({ low: 0, high: 0.1 });
    expect(planBatchL('pork', 'standard', 1).soupSalinity).toEqual({ low: 0, high: 0.1 });
    expect(planBatchL('kombu', 'standard', 1).soupSalinity).toEqual({ low: 0.1, high: 0.2 });
    expect(planBatchL('niboshi', 'standard', 1, { amountG: 100 }).soupSalinity).toEqual({ low: expect.closeTo(0.4), high: expect.closeTo(0.4) });
    // Katsuobushi (owner decision 2026-11-26): 0.1% x g/L / 40 above 40 g/L, never above the mineral range (0.2%).
    expect(planBatchL('katsuobushi', 'standard', 1).soupSalinity).toEqual({ low: 0.1, high: 0.1 });
    expect(planBatchL('katsuobushi', 'standard', 1, { amountG: 20 }).soupSalinity).toEqual({ low: 0.1, high: 0.1 });
    expect(planBatchL('katsuobushi', 'standard', 1, { amountG: 60 }).soupSalinity).toEqual({ low: 0.1, high: expect.closeTo(0.15) });
    expect(planBatchL('katsuobushi', 'standard', 1, { amountG: 80 }).soupSalinity).toEqual({ low: 0.1, high: expect.closeTo(0.2) });
    expect(planBatchL('katsuobushi', 'standard', 1, { amountG: 400 }).soupSalinity).toEqual({ low: 0.1, high: 0.2 });
    expect(planBatchL('katsuobushi', 'standard', 1, { amountG: 1e7 }).soupSalinity).toEqual({ low: 0.1, high: 0.2 });
    expect(planBatchL('shellfish', 'standard', 1, { amountG: 1000 }).soupSalinity.high).toBeCloseTo(0.88);
    fc.assert(fc.property(fc.double({ min: 0, max: 1e6, noNaN: true }), fc.double({ min: 0, max: 1e6, noNaN: true }), (a, b) => {
      const [lo, hi] = a < b ? [a, b] : [b, a];
      const x = soupSalinityRange({ kind: 'katsuobushi', gPerL: lo });
      const y = soupSalinityRange({ kind: 'katsuobushi', gPerL: hi });
      return x.low === 0.1 && x.high >= x.low && x.high <= 0.2 && y.high >= x.high;
    }));
  });
  // Review item 22, brief 16: "A saltier soup never gets a larger first cast." Uses the values the bowl screen shows:
  // the shared plan's broth range, the rounded first cast, and the rounded, capped top-up.
  const bowl = (soup: 'shellfish' | 'niboshi' | 'katsuobushi', g: number, T: number, B: number, level: SaltLevel) => {
    const s = defaultState();
    s.plan.parts = [{ soup, share: 1 }];
    s.plan.bowls = 1; s.plan.bowlMl = 350;
    s.plan.amountsG = { [soup]: g };
    const range = planFromState(s).soupSalinity;
    const c = firstCast({ bowlG: B, tarePct: T, soupLowPct: range.low, soupHighPct: range.high, tare: 'shoyu', strength: 'regular' });
    if (!c.ok) return null;
    const u = topUp({ bowlG: B, firstTareG: c.grams, tarePct: T, soupHighPct: range.high, level, tare: 'shoyu', strength: 'regular' });
    if (!u.ok) return null;
    return { high: range.high, first: c, top: u.cast, capped: u.capped };
  };
  it('a larger amount never gives a larger first cast or more tare in total, and is always calculated (property)', () => {
    fc.assert(fc.property(
      fc.constantFrom('shellfish', 'niboshi', 'katsuobushi' as const),
      fc.double({ min: 1, max: 1e7, noNaN: true }), fc.double({ min: 1, max: 1e7, noNaN: true }),
      fc.double({ min: 5, max: 25, noNaN: true }), fc.double({ min: 250, max: 450, noNaN: true }),
      fc.constantFrom<SaltLevel>(1, 2, 3, 4, 5, 6, 7),
      (soup, a, b, T, B, level) => {
        const [lo, hi] = a < b ? [a, b] : [b, a];
        const x = bowl(soup, lo, T, B, level);
        const y = bowl(soup, hi, T, B, level);
        if (!y) return true; // saltier broth has no room and receives no tare instruction
        if (!x) return false;
        if (y.first.ml > x.first.ml + 1e-9) return false;
        if (y.first.ml + y.top.ml > x.first.ml + x.top.ml + 1e-9) return false;
        // The bowl never reaches 2.0% at the broth's upper bound, unless the broth alone already does.
        const fin = (r: NonNullable<typeof x>) => ((r.first.grams + r.top.grams) * T + (B - r.first.grams) * r.high) / (B + r.top.grams);
        for (const r of [x, y]) {
          if (r.high < 2 && fin(r) >= 2) return false;
          if (r.high >= 2 && r.top.ml !== 0) return false;
        }
        return true;
      }), { numRuns: 500 });
  });
  it("a broth at the selected band's upper edge reports no room, never zero waves", () => {
    for (const [soup, g] of [['shellfish', 1400], ['niboshi', 300]] as const) {
      expect(bowl(soup, g * 0.35, 16, 350, 3)).toBeNull();
    }
  });
  it('katsuobushi stays in the mineral range, so any amount leaves room for tare (owner decision 2026-11-26)', () => {
    for (const g of [40, 240, 1e5]) expect(bowl('katsuobushi', g * 0.35, 16, 350, 3)?.high).toBeCloseTo(Math.min(0.2, Math.max(0.1, (0.1 * g) / 40)), 12);
  });
  it('more niboshi on the plan gives a smaller first cast (example)', () => {
    expect(bowl('niboshi', 35, 16, 350, 5)!.first.ml).toBeLessThan(bowl('niboshi', 17.5, 16, 350, 5)!.first.ml);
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

describe('too thin: back to the recommended amount (owner decision 2026-11-26)', () => {
  it('suggests the recommended amount only when less was used, and never less than was used', () => {
    expect(suggestAfterThin(40, 50)).toBe(50);
    expect(suggestAfterThin(50, 50)).toBeNull();
    expect(suggestAfterThin(60, 50)).toBeNull();
    expect(suggestAfterThin(0, 50)).toBeNull();
    expect(suggestAfterThin(NaN, 50)).toBeNull();
    expect(suggestAfterThin(40, NaN)).toBeNull();
    fc.assert(fc.property(fc.double({ min: 0.001, max: 1e5, noNaN: true }), fc.double({ min: 0.001, max: 1e5, noNaN: true }), (used, rec) => {
      const next = suggestAfterThin(used, rec);
      return used < rec * (1 - 1e-9) ? next === rec && next > used : next === null;
    }));
  });
  it('the recommended amount is the level value or the approved override', () => {
    expect(recommendedPerL('niboshi', 'standard')).toBe(50);
    expect(recommendedPerL('niboshi', 'standard', { 'dashi:niboshi': 70 })).toBe(70);
    expect(recommendedPerL('pork', 'rich')).toBeCloseTo(BONE_KG_PER_L.pork.rich);
    expect(recommendedPerL('shellfish', 'light')).toBe(0.3);
    expect(recommendedPerL('shellfish', 'standard')).toBe(0.5);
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
