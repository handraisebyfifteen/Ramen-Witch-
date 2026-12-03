import { describe, expect, it } from 'vitest';
import fc from 'fast-check';
import { finishedSalinity, finishedSalinityRange, soupSalinityRange, tareGramsForTarget, tareSalinity, combineSoupRanges } from './salinity';
import { firstCast, rawTopUpGrams, topUp } from './cast';
import { roundToHalfWaveMl, cToF, cupToMl, fToC, gToLb, gToOz, lbToG, mlToCup, ozToG, tareToGrams, tareToMl, wavesToMl } from './units';
import { bonesKg, dashiWaterL, kombuWarning, litersFromBones } from './batch';
import { fitsPot, maxFillMl, potCapacityMl } from './pot';
import { planBatch, requiredPotVolumeL } from './plan';
import { heatingMinutes, regionLines, waterBathPlan } from './chashu';
import { POT_MAX_FILL, PotType, TARE_DENSITY, TareType } from '../data/constants';
import { ALL_SALT_LEVELS, ALL_STRENGTHS, salinityDisplayState, SaltLevel, STRENGTH_BANDS, Strength, TASTE_BANDS } from '../data/strength';
import { REGIONS } from '../data/regions';

const tareType = fc.constantFrom<TareType>('shoyu', 'shio', 'miso');

describe('salinity', () => {
  it('is scale invariant', () => {
    fc.assert(fc.property(fc.double({ min: 1, max: 100, noNaN: true }), fc.double({ min: 100, max: 500, noNaN: true }), fc.double({ min: 5, max: 25, noNaN: true }), fc.double({ min: 0, max: 0.9, noNaN: true }), fc.double({ min: 0.5, max: 20, noNaN: true }), (t, s, T, p, k) =>
      Math.abs(finishedSalinity(t, T, s, p) - finishedSalinity(t * k, T, s * k, p)) < 1e-9));
  });
  it('rises with tare', () => {
    fc.assert(fc.property(fc.double({ min: 1, max: 50, noNaN: true }), fc.double({ min: 0.1, max: 10, noNaN: true }), (t, d) =>
      finishedSalinity(t + d, 16, 300, 0.1) > finishedSalinity(t, 16, 300, 0.1)));
  });
  it('ml and g agree; 1 wave = 5 ml', () => {
    expect(wavesToMl(1)).toBe(5);
    fc.assert(fc.property(tareType, fc.double({ min: 1, max: 60, noNaN: true }), (tare, ml) => {
      const g = ml * TARE_DENSITY[tare];
      return Math.abs(finishedSalinity(tareToGrams(ml, 'ml', tare), 16, 300, 0) - finishedSalinity(tareToGrams(g, 'g', tare), 16, 300, 0)) < 1e-9
        && Math.abs(tareToMl(g, 'g', tare) - ml) < 1e-9;
    }));
  });
  it('target -> tare -> salinity round-trips', () => {
    fc.assert(fc.property(fc.double({ min: 0.8, max: 1.2, noNaN: true }), fc.double({ min: 250, max: 450, noNaN: true }), fc.double({ min: 5, max: 25, noNaN: true }), fc.double({ min: 0, max: 0.5, noNaN: true }), (target, bowl, T, p) => {
      const t = tareGramsForTarget(target, bowl, T, p);
      return Math.abs(finishedSalinity(t, T, bowl - t, p) - target) < 1e-9;
    }));
  });
  it('shellfish upper bound rises with clams and never below lower', () => {
    const r = (k: number) => soupSalinityRange({ kind: 'shellfish', shellKgPerL: k });
    expect(r(0.5).high).toBeCloseTo(0.44);
    expect(r(0.3).high).toBeCloseTo(0.264);
    fc.assert(fc.property(fc.double({ min: 0, max: 2, noNaN: true }), fc.double({ min: 0, max: 2, noNaN: true }), (a, b) => {
      const [lo, hi] = a < b ? [a, b] : [b, a];
      return r(hi).high >= r(lo).high && r(a).high >= r(a).low;
    }));
  });
  it('niboshi: 0.2% at 50 g/L', () => expect(soupSalinityRange({ kind: 'niboshi', gPerL: 50 }).high).toBeCloseTo(0.2));
  it('expected range is ordered and both ends rise with tare', () => {
    fc.assert(fc.property(fc.double({ min: 0, max: 0.5, noNaN: true }), fc.double({ min: 0.5, max: 2, noNaN: true }), fc.double({ min: 0, max: 60, noNaN: true }), fc.double({ min: 0.01, max: 30, noNaN: true }), (low, width, x, dx) => {
      const broth = { low, high: low + width };
      const a = finishedSalinityRange(x, 16, 350 - x, broth);
      const b = finishedSalinityRange(x + dx, 16, 350 - x, broth);
      return a.low <= a.high && b.low <= b.high && b.low > a.low && b.high > a.high;
    }));
  });
  it('warning state starts at 2.0% only; no green state below 0.8%', () => {
    expect(salinityDisplayState(0, 0.79, 'regular')).toBe('neutral');
    expect(salinityDisplayState(0.8, 1.2, 'regular')).toBe('inside');
    expect(salinityDisplayState(1.8, 1.999, 'strong')).not.toBe('warning');
    expect(salinityDisplayState(1.8, 2.0, 'strong')).toBe('warning');
    expect(salinityDisplayState(2.1, 2.2, 'regular')).toBe('warning');
  });
});

function must<T extends { ok: boolean }>(r: T): Extract<T, { ok: true }> {
  if (!r.ok) throw new Error('expected a calculated result');
  return r as Extract<T, { ok: true }>;
}
const strengthArb = fc.constantFrom<Strength>('regular', 'firm', 'strong');

describe('v3 planned cast', () => {
  it('the displayed half-wave plan keeps its upper end inside the chosen band whenever broth alone is below it', () => {
    fc.assert(fc.property(
      tareType, strengthArb, fc.double({ min: 5, max: 25, noNaN: true }), fc.double({ min: 250, max: 450, noNaN: true }),
      fc.double({ min: 0, max: 1, noNaN: true }), fc.double({ min: 0, max: 1, noNaN: true }),
      (tare, strength, T, B, a, b) => {
        const band = STRENGTH_BANDS[strength];
        const high = Math.min(a * band.high * 0.999, band.high - 1e-6);
        const low = high * b;
        const r = firstCast({ bowlG: B, tarePct: T, soupLowPct: low, soupHighPct: high, tare, strength });
        if (!r.ok) return r.reason === 'no-room-for-tare';
        return r.ml > 0 && r.ml % 2.5 === 0 && r.expected.low <= r.expected.high && r.expected.high <= band.high + 1e-9;
      }), { numRuns: 1000 });
  });
  it('aims inside each band for the v3 chicken example', () => {
    const regular = must(firstCast({ bowlG: 350, tarePct: 16, soupLowPct: 0, soupHighPct: 0.1, tare: 'shoyu', strength: 'regular' }));
    const firm = must(firstCast({ bowlG: 350, tarePct: 16, soupLowPct: 0, soupHighPct: 0.1, tare: 'shoyu', strength: 'firm' }));
    expect(regular.expected.low).toBeGreaterThanOrEqual(0.8);
    expect(regular.expected.high).toBeLessThanOrEqual(1.2);
    expect(firm.expected.low).toBeGreaterThanOrEqual(1.2);
    expect(firm.expected.high).toBeLessThanOrEqual(1.5);
    // The brief's examples are checks of the range formula itself (22 g and 28 g, not the rounded recommendation).
    expect(finishedSalinityRange(22, 16, 328, { low: 0, high: 0.1 })).toEqual({ low: expect.closeTo(1.0057, 3), high: expect.closeTo(1.0994, 3) });
    expect(finishedSalinityRange(28, 16, 322, { low: 0, high: 0.1 })).toEqual({ low: expect.closeTo(1.28, 2), high: expect.closeTo(1.372, 3) });
  });
  it('a broth at the band upper edge reports no room for tare; it never instructs zero waves', () => {
    for (const strength of ALL_STRENGTHS) {
      const band = STRENGTH_BANDS[strength];
      expect(firstCast({ bowlG: 350, tarePct: 16, soupLowPct: band.high, soupHighPct: band.high + 0.2, tare: 'shoyu', strength }))
        .toEqual({ ok: false, reason: 'no-room-for-tare' });
    }
  });
  it('rejects invalid or too-weak tare, never ordinary salty broth', () => {
    expect(firstCast({ bowlG: 0, tarePct: 16, soupLowPct: 0, soupHighPct: 0.1, tare: 'shoyu' }).ok).toBe(false);
    expect(firstCast({ bowlG: 350, tarePct: 0.7, soupLowPct: 0, soupHighPct: 0.1, tare: 'shoyu' })).toEqual({ ok: false, reason: 'tare-too-weak' });
    expect(firstCast({ bowlG: 350, tarePct: 16, soupLowPct: 0.2, soupHighPct: 0.1, tare: 'shoyu' }).ok).toBe(false);
    expect(firstCast({ bowlG: 350, tarePct: 16, soupLowPct: 2, soupHighPct: 4, tare: 'shoyu', strength: 'regular' })).toEqual({ ok: false, reason: 'no-room-for-tare' });
  });
});

describe('v3 one top-up', () => {
  it('raw formula raises the level lower edge to the strength lower edge', () => {
    fc.assert(fc.property(
      strengthArb, fc.constantFrom<SaltLevel>(1, 2, 3, 4, 5, 6, 7),
      fc.double({ min: 5, max: 25, noNaN: true }), fc.double({ min: 250, max: 450, noNaN: true }),
      (strength, level, T, B) => {
        const r = must(rawTopUpGrams(B, T, level, strength));
        const levelLow = TASTE_BANDS[level].low;
        const target = STRENGTH_BANDS[strength].low;
        if (levelLow >= target) return r.grams === 0;
        const final = (B * levelLow + r.grams * T) / (B + r.grams);
        return Math.abs(final - target) < 1e-9;
      }));
  });
  it('the displayed top-up upper estimate never reaches 2.0%, and there is never a second top-up', () => {
    fc.assert(fc.property(
      tareType, strengthArb, fc.constantFrom<SaltLevel>(1, 2, 3, 4, 5, 6, 7),
      fc.double({ min: 5, max: 25, noNaN: true }), fc.double({ min: 250, max: 450, noNaN: true }),
      fc.double({ min: 0, max: 1, noNaN: true }), fc.double({ min: 0, max: 1, noNaN: true }),
      (tare, strength, level, T, B, h, f) => {
        const high = h * STRENGTH_BANDS[strength].low * 0.9;
        const low = high * f;
        const c = must(firstCast({ bowlG: B, tarePct: T, soupLowPct: low, soupHighPct: high, tare, strength }));
        const u = must(topUp({ bowlG: B, firstTareG: c.grams, tarePct: T, soupHighPct: high, level, tare, strength }));
        const resultHigh = finishedSalinity(c.grams + u.cast.grams, T, B - c.grams, high);
        return resultHigh < 2.0 && u.cast.ml % 2.5 === 0 && u.secondTopUpAllowed === false;
      }), { numRuns: 1000 });
  });
  it('at 2.0% broth or above, the top-up is zero but input is not blocked', () => {
    for (const strength of ALL_STRENGTHS) for (const level of ALL_SALT_LEVELS) {
      const u = must(topUp({ bowlG: 350, firstTareG: 0, tarePct: 16, soupHighPct: 2, level, tare: 'shoyu', strength }));
      expect(u.cast.ml).toBe(0);
    }
  });
  it('levels 1 and 2 ask to check the tare page; levels in/above the band get no top-up', () => {
    for (const strength of ALL_STRENGTHS) {
      for (const level of ALL_SALT_LEVELS) {
        const u = must(topUp({ bowlG: 350, firstTareG: 10, tarePct: 16, soupHighPct: 0.1, level, tare: 'shoyu', strength }));
        expect(u.checkTarePage).toBe(level === 1 || level === 2);
        if (TASTE_BANDS[level].low >= STRENGTH_BANDS[strength].low) expect(u.cast.ml).toBe(0);
      }
    }
  });
  it('a saltier broth never gets a larger first cast or more tare in total', () => {
    fc.assert(fc.property(
      strengthArb, fc.constantFrom<SaltLevel>(1, 2, 3, 4, 5, 6, 7), fc.double({ min: 5, max: 25, noNaN: true }),
      fc.double({ min: 250, max: 450, noNaN: true }), fc.double({ min: 0, max: 2.5, noNaN: true }), fc.double({ min: 0, max: 2.5, noNaN: true }),
      (strength, level, T, B, a, b) => {
        const [loHigh, hiHigh] = a < b ? [a, b] : [b, a];
        const calc = (high: number) => {
          const c = firstCast({ bowlG: B, tarePct: T, soupLowPct: Math.max(0, high - 0.1), soupHighPct: high, tare: 'shoyu', strength });
          if (!c.ok) return null;
          const u = must(topUp({ bowlG: B, firstTareG: c.grams, tarePct: T, soupHighPct: high, level, tare: 'shoyu', strength }));
          return { first: c.ml, total: c.ml + u.cast.ml };
        };
        const x = calc(loHigh), y = calc(hiHigh);
        if (!y) return true; // the saltier broth has no room, and no tare instruction
        if (!x) return false;
        return y.first <= x.first + 1e-9 && y.total <= x.total + 1e-9;
      }), { numRuns: 1000 });
  });
});

describe('units', () => {
  it('wave / tsp / tbsp round-trip and agree', () => {
    expect(tareToMl(1, 'tbsp', 'shoyu')).toBe(15);
    expect(tareToMl(3, 'wave', 'shoyu')).toBe(tareToMl(1, 'tbsp', 'shoyu'));
    expect(tareToMl(2, 'tsp', 'miso')).toBe(10);
    fc.assert(fc.property(fc.double({ min: 0, max: 100, noNaN: true }), (w) => Math.abs(tareToMl(wavesToMl(w), 'ml', 'shio') / 5 - w) < 1e-9));
  });
  it('rounds to half waves', () => {
    expect(roundToHalfWaveMl(6)).toBe(5);
    expect(roundToHalfWaveMl(6.3)).toBe(7.5);
    expect(roundToHalfWaveMl(0)).toBe(0);
  });
  it('display conversions round-trip', () => {
    fc.assert(fc.property(fc.double({ min: 0, max: 1e5, noNaN: true }), (v) =>
      Math.abs(ozToG(gToOz(v)) - v) < 1e-6 && Math.abs(lbToG(gToLb(v)) - v) < 1e-6 &&
      Math.abs(cupToMl(mlToCup(v)) - v) < 1e-6 && Math.abs(fToC(cToF(v)) - v) < 1e-6));
  });
});

describe('tare and combo salinity', () => {
  it('tare salinity is the gram-weighted mean (R2.5)', () => {
    expect(tareSalinity([{ grams: 100, saltPct: 18 }, { grams: 50, saltPct: 0 }])).toBeCloseTo(12);
    expect(tareSalinity([])).toBe(0);
    fc.assert(fc.property(fc.double({ min: 1, max: 500, noNaN: true }), fc.double({ min: 0, max: 30, noNaN: true }), fc.double({ min: 1, max: 500, noNaN: true }), fc.double({ min: 0, max: 30, noNaN: true }), (g1, p1, g2, p2) => {
      const v = tareSalinity([{ grams: g1, saltPct: p1 }, { grams: g2, saltPct: p2 }]);
      return v >= Math.min(p1, p2) - 1e-9 && v <= Math.max(p1, p2) + 1e-9;
    }));
  });
  it('combines ranges by volume, lows and highs separately', () => {
    const r = combineSoupRanges([{ volume: 3, range: { low: 0, high: 0 } }, { volume: 1, range: { low: 0.1, high: 0.44 } }]);
    expect(r.low).toBeCloseTo(0.025);
    expect(r.high).toBeCloseTo(0.11);
    expect(combineSoupRanges([])).toEqual({ low: 0, high: 0 });
  });
});

describe('batch and pot', () => {
  it('bones round-trip; richer never needs fewer bones', () => {
    fc.assert(fc.property(fc.double({ min: 0.5, max: 50, noNaN: true }), (l) =>
      Math.abs(litersFromBones('pork', 'rich', bonesKg('pork', 'rich', l)) - l) < 1e-9
      && bonesKg('pork', 'light', l) <= bonesKg('pork', 'standard', l)
      && bonesKg('pork', 'standard', l) <= bonesKg('pork', 'rich', l)
      && bonesKg('chicken_paitan', 'light', l) <= bonesKg('chicken_paitan', 'standard', l)
      && bonesKg('chicken_paitan', 'standard', l) <= bonesKg('chicken_paitan', 'rich', l)));
  });
  it('pot output never exceeds the max fill, and a request over it does not fit', () => {
    fc.assert(fc.property(fc.constantFrom<PotType>('stock', 'regular', 'pressure'), fc.double({ min: 10, max: 50, noNaN: true }), fc.double({ min: 10, max: 50, noNaN: true }), fc.double({ min: 0, max: 3, noNaN: true }), (type, d, h, k) => {
      const cap = potCapacityMl(d, h);
      const max = maxFillMl(type, cap);
      const req = max * k;
      const r = fitsPot(type, cap, req);
      return max < cap && r.fits === (req <= max);
    }));
  });
  it('pressure cooker: the maker line is never exceeded, nor the capacity', () => {
    expect(maxFillMl('pressure', 6000, 3000)).toBe(3000);
    expect(maxFillMl('pressure', 6000, 9000)).toBe(6000);
    expect(maxFillMl('pressure', 6000, null)).toBeCloseTo(6000 * POT_MAX_FILL.pressure);
    expect(fitsPot('pressure', 6000, 3500, 3000).fits).toBe(false);
  });
  it('suggests two batches, then a larger pot', () => {
    expect(fitsPot('stock', 10000, 9000)).toEqual({ fits: false, suggestion: 'two-batches' });
    expect(fitsPot('stock', 10000, 20000)).toEqual({ fits: false, suggestion: 'larger-pot' });
  });
  it('ingredient volume counts toward the pot', () => {
    const p = planBatch('pork', 'standard', 20, 350);
    expect(requiredPotVolumeL(p)).toBeGreaterThan(p.waterL);
  });
  it('dashi water, kombu warning', () => {
    expect(dashiWaterL('niboshi', 0.9)).toBeCloseTo(1);
    expect(dashiWaterL('pork', 1)).toBeNull();
    expect(kombuWarning(20, true)).toBe(false);
    expect(kombuWarning(20.1, true)).toBe(true);
    expect(kombuWarning(30, false)).toBe(false);
    expect(kombuWarning(30.1, false)).toBe(true);
  });
});

describe('chashu', () => {
  it('time rises with thickness; roll never slower than block', () => {
    fc.assert(fc.property(fc.double({ min: 1, max: 6.5, noNaN: true }), fc.double({ min: 1, max: 6.5, noNaN: true }), (a, b) => {
      const [lo, hi] = a < b ? [a, b] : [b, a];
      const m = (s: 'block' | 'roll', x: number) => (heatingMinutes(s, x) as { minutes: number }).minutes;
      return m('block', hi) >= m('block', lo) && m('roll', hi) >= m('roll', lo) && m('roll', a) <= m('block', a);
    }));
  });
  it('table points and interpolation', () => {
    expect(heatingMinutes('block', 3)).toEqual({ ok: true, minutes: 90 });
    expect(heatingMinutes('block', 1.5)).toEqual({ ok: true, minutes: 34.5 });
  });
  it('outside the table is not calculated', () => {
    for (const [s, t] of [['block', 0.9], ['block', 6.6], ['roll', 7.1], ['roll', 0]] as const)
      expect(heatingMinutes(s, t).ok).toBe(false);
    expect(heatingMinutes('roll', 7)).toEqual({ ok: true, minutes: 210 });
  });
  it('total = heating + hold; bath = target + 1', () => {
    const r = waterBathPlan('JP', 'block', 3);
    expect(r.ok && r.plan).toMatchObject({ targetC: 63, bathC: 64, holdMinutes: 30, heatingMinutes: 90, totalMinutes: 120 });
  });
  it('targets are never below the region rule nor 60°C; fallback and AU roll', () => {
    for (const id of [...Object.keys(REGIONS), 'ZZ', undefined]) for (const shape of ['block', 'roll'] as const) {
      const lines = regionLines(id, shape);
      expect(lines.length).toBeGreaterThan(0);
      for (const l of lines) expect(l.tempC).toBeGreaterThanOrEqual(60);
    }
    expect(regionLines('ZZ', 'block')).toEqual(REGIONS.OTHER.lines);
    expect(regionLines('AU', 'roll')[0].tempC).toBe(75);
    expect(regionLines('AU', 'block')[0].tempC).toBe(70);
  });
});

describe('plan', () => {
  it('bone soup: 2 x bones water, finished volume from bowls', () => {
    const p = planBatch('chicken_chintan', 'standard', 10, 350);
    expect(p.finishedL).toBeCloseTo(3.5);
    expect(p.ingredient).toEqual({ kind: 'bones', kg: expect.closeTo(0.71 * 3.5, 9) });
    expect(p.waterL).toBeCloseTo(0.71 * 3.5 * 2);
  });
  it('dashi: water = volume / yield', () => {
    const p = planBatch('katsuobushi', 'standard', 10, 350);
    expect(p.waterL).toBeCloseTo(3.5 / 0.86);
    expect(p.ingredient).toEqual({ kind: 'dashi', g: expect.closeTo(140, 9) });
  });
});

describe('v3 audit regressions', () => {
  it('a top-up is strictly below 2.0% when the exact cap is a half-wave boundary', () => {
    for (const x of [
      { bowlG: 300, tarePct: 8, soupHighPct: 1.31, expectedRawMl: 30 },
      { bowlG: 350, tarePct: 16, soupHighPct: 1.31, expectedRawMl: 15 },
    ]) {
      const raw = must(rawTopUpGrams(x.bowlG, x.tarePct, 1, 'regular'));
      expect(roundToHalfWaveMl(raw.grams / 1.15)).toBe(x.expectedRawMl);
      const u = must(topUp({ ...x, firstTareG: 0, level: 1, tare: 'shoyu', strength: 'regular' }));
      const high = finishedSalinity(u.cast.grams, x.tarePct, x.bowlG, x.soupHighPct);
      expect(high).toBeLessThan(2);
      expect(u.cast.ml).toBeLessThan(x.expectedRawMl);
      expect(u.capped).toBe(true);
    }
  });
  it('the adjacent rounding-boundary example gets no more total tare when broth gets saltier', () => {
    const calc = (high: number) => {
      const c = must(firstCast({ bowlG: 350, tarePct: 12, soupLowPct: Math.max(0, high - 0.1), soupHighPct: high, tare: 'shoyu', strength: 'firm' }));
      const u = must(topUp({ bowlG: 350, firstTareG: c.grams, tarePct: 12, soupHighPct: high, level: 1, tare: 'shoyu', strength: 'firm' }));
      return { first: c.ml, top: u.cast.ml, total: c.ml + u.cast.ml };
    };
    const a = calc(0.162), b = calc(0.164);
    expect(b.first).toBeLessThanOrEqual(a.first);
    expect(b.total).toBeLessThanOrEqual(a.total);
  });
  it('a low-power tare never becomes more grams than the bowl or reverses its range', () => {
    const r = firstCast({ bowlG: 350, tarePct: 1.6, soupLowPct: 1.4, soupHighPct: 1.45, tare: 'shoyu', strength: 'strong' });
    expect(!r.ok || (r.grams < 350 && r.expected.low <= r.expected.high)).toBe(true);
    fc.assert(fc.property(
      tareType, strengthArb, fc.double({ min: 2.01, max: 25, noNaN: true }), fc.double({ min: 250, max: 450, noNaN: true }),
      fc.double({ min: 0, max: 1.9, noNaN: true }), fc.double({ min: 0, max: 1, noNaN: true }),
      (tare, strength, T, B, high, f) => {
        const x = firstCast({ bowlG: B, tarePct: T, soupLowPct: high * f, soupHighPct: high, tare, strength });
        return !x.ok || (x.grams < B && x.expected.low <= x.expected.high);
      }));
  });
  it('a tare at or below 2.0% cannot cause the warning and is not artificially capped', () => {
    const u = must(topUp({ bowlG: 350, firstTareG: 0, tarePct: 1.9, soupHighPct: 0, level: 6, tare: 'shoyu', strength: 'strong' }));
    expect(u.capped).toBe(false);
  });
});

describe('adjacent salinity scan (review item 27)', () => {
  // A brute-force scan (about 1.4 s on a laptop). GitHub's runners vary and once took over 5 s,
  // vitest's default, so this one test gets a longer limit instead of a coarser step.
  it('first cast and total tare never grow from h to h + 0.002', () => {
    for (const strength of ALL_STRENGTHS) for (const level of ALL_SALT_LEVELS)
      for (const T of [8, 12, 16, 20]) for (const B of [300, 350, 400])
        for (let h = 0; h < 1.998; h += 0.002) {
          const calc = (high: number) => {
            const c = firstCast({ bowlG: B, tarePct: T, soupLowPct: Math.max(0, high - 0.1), soupHighPct: high, tare: 'shoyu', strength });
            if (!c.ok) return null;
            const u = topUp({ bowlG: B, firstTareG: c.grams, tarePct: T, soupHighPct: high, level, tare: 'shoyu', strength });
            if (!u.ok) return null;
            return { first: c.ml, total: c.ml + u.cast.ml };
          };
          const a = calc(h), b = calc(h + 0.002);
          if (!b) continue; // saltier broth leaves no room, so no amount is instructed
          expect(a, `${strength}/${level}/${T}/${B}/${h.toFixed(3)}`).not.toBeNull();
          expect(b.first).toBeLessThanOrEqual(a!.first);
          expect(b.total).toBeLessThanOrEqual(a!.total);
        }
  }, 30_000);
});
