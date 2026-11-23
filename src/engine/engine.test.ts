import { describe, expect, it } from 'vitest';
import fc from 'fast-check';
import { finishedSalinity, soupSalinityRange, tareGramsForTarget, checkRange, tareSalinity, combineSoupRanges } from './salinity';
import { firstCast, rawTopUpGrams, topUp } from './cast';
import { roundToHalfWaveMl, cToF, cupToMl, fToC, gToLb, gToOz, lbToG, mlToCup, ozToG, tareToGrams, tareToMl, wavesToMl } from './units';
import { bonesKg, dashiWaterL, kombuWarning, litersFromBones } from './batch';
import { fitsPot, maxFillMl, potCapacityMl } from './pot';
import { planBatch, requiredPotVolumeL } from './plan';
import { heatingMinutes, regionLines, waterBathPlan } from './chashu';
import { POT_MAX_FILL, PotType, SaltLevel, TARE_DENSITY, TareType } from '../data/constants';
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
  it('range check', () => {
    expect(checkRange(0.8)).toBe('in');
    expect(checkRange(1.2)).toBe('in');
    expect(checkRange(1.3)).toBe('out');
    expect(checkRange(0.5)).toBe('out');
  });
});

const HALF_G = (tare: TareType) => 2.5 * TARE_DENSITY[tare];
const levelOf = (c: number): SaltLevel => (c < 0.1 ? 1 : c < 0.2 ? 2 : c < 0.5 ? 3 : c < 0.8 ? 4 : 5);
function must<T extends { ok: boolean }>(r: T): Extract<T, { ok: true }> {
  if (!r.ok) throw new Error('expected a calculated result');
  return r as Extract<T, { ok: true }>;
}

describe('cast', () => {
  it('first cast never exceeds 1.0% for any soup salinity within range', () => {
    fc.assert(fc.property(tareType, fc.double({ min: 5, max: 25, noNaN: true }), fc.double({ min: 250, max: 450, noNaN: true }), fc.double({ min: 0, max: 0.88, noNaN: true }), fc.double({ min: 0, max: 1, noNaN: true }), (tare, T, bowl, high, f) => {
      const soup = high * f;
      const c = must(firstCast({ bowlG: bowl, tarePct: T, soupHighPct: high, tare }));
      return finishedSalinity(c.grams, T, bowl - c.grams, soup) <= 1.0 + 1e-9;
    }));
  });
  it('a saltier soup never gets a larger first cast', () => {
    fc.assert(fc.property(fc.double({ min: 5, max: 25, noNaN: true }), fc.double({ min: 0, max: 0.9, noNaN: true }), fc.double({ min: 0, max: 0.9, noNaN: true }), (T, a, b) => {
      const [lo, hi] = a < b ? [a, b] : [b, a];
      const f = (h: number) => must(firstCast({ bowlG: 350, tarePct: T, soupHighPct: h, tare: 'shoyu' })).grams;
      return f(hi) <= f(lo);
    }));
  });
  it('first cast is a half-wave multiple', () => {
    const c = must(firstCast({ bowlG: 350, tarePct: 16, soupHighPct: 0, tare: 'shoyu' }));
    expect(c.ml % 2.5).toBeCloseTo(0, 9);
  });
  it('returns not-calculated for impossible inputs', () => {
    expect(firstCast({ bowlG: 350, tarePct: 0.5, soupHighPct: 0, tare: 'shoyu' }).ok).toBe(false);
    // A broth at 1.0% or more needs no first cast (review item 22): zero waves, not 'not calculated'.
    expect(firstCast({ bowlG: 350, tarePct: 16, soupHighPct: 16, tare: 'shoyu' })).toMatchObject({ ok: true, ml: 0 });
    expect(firstCast({ bowlG: 350, tarePct: 0, soupHighPct: 0, tare: 'shoyu' }).ok).toBe(false);
    expect(rawTopUpGrams(350, 0.8, 4).ok).toBe(false);
    expect(rawTopUpGrams(350, 0.5, 1).ok).toBe(false);
    expect(topUp({ bowlG: 350, firstTareG: 10, tarePct: 1.2, soupHighPct: 0, level: 3, tare: 'shoyu' }).ok).toBe(false);
  });
  it('raw top-up from anywhere in a band lands within 0.8%-1.2% (formula only)', () => {
    const bands: [SaltLevel, number, number][] = [[1, 0, 0.2], [2, 0, 0.2], [3, 0.2, 0.5], [4, 0.5, 0.8]];
    fc.assert(fc.property(fc.constantFrom(...bands), fc.double({ min: 0, max: 1, noNaN: true }), fc.double({ min: 5, max: 25, noNaN: true }), fc.double({ min: 250, max: 450, noNaN: true }), ([lv, lo, hi], f, T, B) => {
      const c = lo + (hi - lo) * f;
      const x = must(rawTopUpGrams(B, T, lv)).grams;
      const s = (c * B + x * T) / (B + x);
      return s >= 0.8 - 1e-9 && s <= 1.2;
    }));
  });
  it('top-up example: 350 g, 16% -> about 6 / 12 / 16 ml', () => {
    const ml = (l: SaltLevel) => must(rawTopUpGrams(350, 16, l)).grams / TARE_DENSITY.shoyu;
    expect(ml(4)).toBeGreaterThan(5); expect(ml(4)).toBeLessThan(7);
    expect(ml(3)).toBeGreaterThan(10.5); expect(ml(3)).toBeLessThan(13);
    expect(ml(1)).toBeGreaterThan(15); expect(ml(1)).toBeLessThan(17);
  });

  // The rounded output of topUp() is what the user sees.
  it('after the first cast: the shown top-up never passes 1.2% for any soup salinity in [low, high]', () => {
    fc.assert(fc.property(
      tareType, fc.double({ min: 5, max: 25, noNaN: true }), fc.double({ min: 250, max: 450, noNaN: true }),
      fc.double({ min: 0, max: 0.88, noNaN: true }), fc.double({ min: 0, max: 1, noNaN: true }), fc.double({ min: 0, max: 1, noNaN: true }),
      (tare, T, B, high, fLow, fSoup) => {
        const low = high * fLow;
        const s = low + (high - low) * fSoup; // true soup salinity inside the range
        const fc1 = must(firstCast({ bowlG: B, tarePct: T, soupHighPct: high, tare }));
        const soupG = B - fc1.grams;
        const c = (fc1.grams * T + soupG * s) / B; // what the user tastes
        const r = must(topUp({ bowlG: B, firstTareG: fc1.grams, tarePct: T, soupHighPct: high, level: levelOf(c), tare }));
        const fin = ((fc1.grams + r.cast.grams) * T + soupG * s) / (B + r.cast.grams);
        const finHigh = ((fc1.grams + r.cast.grams) * T + soupG * high) / (B + r.cast.grams);
        return fin <= 1.2 + 1e-9 && finHigh <= 1.2 + 1e-9 && r.secondTopUpAllowed === false;
      }));
  });
  it('from anywhere in a band, the rounded top-up stays <= 1.2% and reaches 0.8% unless capped or within one half-wave', () => {
    const bands: [SaltLevel, number, number][] = [[1, 0, 0.2], [2, 0, 0.2], [3, 0.2, 0.5], [4, 0.5, 0.8]];
    fc.assert(fc.property(
      fc.constantFrom(...bands), fc.double({ min: 0, max: 1, noNaN: true }), fc.double({ min: 0, max: 1, noNaN: true }),
      tareType, fc.double({ min: 5, max: 25, noNaN: true }), fc.double({ min: 250, max: 450, noNaN: true }), fc.double({ min: 0, max: 0.88, noNaN: true }),
      ([lv, lo, hi], fc0, fs, tare, T, B, high) => {
        const c = lo + (hi - lo) * fc0;
        const s = Math.min(c, high) * fs; // soup salinity inside the range and not above c
        const t1 = (B * (c - s)) / (T - s);
        const r = must(topUp({ bowlG: B, firstTareG: t1, tarePct: T, soupHighPct: high, level: lv, tare }));
        const soupG = B - t1;
        const at = (x: number, soup: number) => ((t1 + x) * T + soupG * soup) / (B + x);
        const baseHigh = at(0, high);
        const okTop = at(r.cast.grams, high) <= 1.2 + 1e-9 || baseHigh > 1.2;
        const okFloor = r.capped || at(r.cast.grams, s) >= 0.8 - 1e-9 || at(r.cast.grams + HALF_G(tare), s) >= 0.8 - 1e-9;
        return okTop && okFloor;
      }));
  });
  it('review example: bowl 250 g, tare 25%, level 4 from 0.5% is within one half-wave of 0.8%', () => {
    const B = 250, T = 25, t1 = (B * 0.5) / T;
    const r = must(topUp({ bowlG: B, firstTareG: t1, tarePct: T, soupHighPct: 0, level: 4, tare: 'shoyu' }));
    const fin = ((t1 + r.cast.grams) * T) / (B + r.cast.grams);
    expect(fin).toBeGreaterThan(0.75);
    expect(((t1 + r.cast.grams + HALF_G('shoyu')) * T) / (B + r.cast.grams + HALF_G('shoyu'))).toBeGreaterThanOrEqual(0.8);
  });
  it('review example: shellfish at 0.44% never ends past 1.2%', () => {
    const r = must(topUp({ bowlG: 350, firstTareG: 0, tarePct: 16, soupHighPct: 0.44, level: 1, tare: 'shoyu' }));
    expect(((r.cast.grams) * 16 + 350 * 0.44) / (350 + r.cast.grams)).toBeLessThanOrEqual(1.2 + 1e-9);
  });
  it('review example: chicken, 350 g, 16%: the shown cast is in half waves and stays under the cap', () => {
    const fc1 = must(firstCast({ bowlG: 350, tarePct: 16, soupHighPct: 0, tare: 'shoyu' }));
    const r = must(topUp({ bowlG: 350, firstTareG: fc1.grams, tarePct: 16, soupHighPct: 0, level: 1, tare: 'shoyu' }));
    expect((r.cast.waves * 2) % 1).toBeCloseTo(0, 9);
    const fin = ((fc1.grams + r.cast.grams) * 16) / (350 + r.cast.grams);
    expect(fin).toBeLessThanOrEqual(1.2 + 1e-9);
  });
  it('flags check-tare-page for levels 1 and 2 only; level 5 adds nothing', () => {
    const f = (lv: SaltLevel) => must(topUp({ bowlG: 350, firstTareG: 10, tarePct: 16, soupHighPct: 0, level: lv, tare: 'shoyu' }));
    expect([1, 2, 3, 4, 5].map((l) => f(l as SaltLevel).checkTarePage)).toEqual([true, true, false, false, false]);
    expect(f(5).cast.grams).toBe(0);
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
