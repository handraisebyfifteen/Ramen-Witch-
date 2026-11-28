import fc from 'fast-check';
import { describe, expect, it } from 'vitest';
import { TARE_DENSITY, TareType } from '../data/constants';
import { ALL_SALT_LEVELS, ALL_STRENGTHS } from '../data/strength';
import { firstCast, topUp } from './cast';
import { calibrateDensity, DensityCalibration, densityInUse, isUnusualDensity, isValidCalibration, tareDensity } from './density';

const TARES: TareType[] = ['shoyu', 'shio', 'miso'];
const day = '2026-11-28';
const cal = (volumeMl: number, weightG: number): DensityCalibration => {
  const r = calibrateDensity(volumeMl, weightG, day);
  if (!r.ok) throw new Error(r.reason);
  return r.calibration;
};

describe('density calibration: g ÷ ml', () => {
  it('stores the ratio, the measurement and the date', () => {
    expect(cal(100, 117)).toEqual({ gPerMl: 1.17, volumeMl: 100, weightG: 117, measuredOn: day });
    expect(cal(50, 60).gPerMl).toBeCloseTo(1.2, 12);
  });

  it('rejects a zero, negative, non-finite or huge volume or weight, and a bad date', () => {
    for (const bad of [0, -1, Number.NaN, Infinity, 1e7]) {
      expect(calibrateDensity(bad, 100, day)).toEqual({ ok: false, reason: 'volume-invalid' });
      expect(calibrateDensity(100, bad, day)).toEqual({ ok: false, reason: 'weight-invalid' });
    }
    expect(calibrateDensity(100, 115, '28/11/2026')).toEqual({ ok: false, reason: 'date-invalid' });
  });

  it('a valid calibration wins over the fallback', () => {
    const c = cal(100, 117);
    expect(densityInUse('shoyu', c)).toEqual({ gPerMl: 1.17, source: 'calibrated', calibration: c });
    expect(tareDensity('shoyu', c)).toBe(1.17);
  });

  it('without a calibration, or with a broken one, the fallback is used (shoyu 1.15, shio 1.10, miso 1.20)', () => {
    expect(tareDensity('shoyu')).toBe(1.15);
    expect(tareDensity('shio', null)).toBe(1.1);
    expect(tareDensity('miso')).toBe(1.2);
    const broken = [
      { gPerMl: 0, volumeMl: 100, weightG: 0, measuredOn: day },
      { gPerMl: Number.NaN, volumeMl: 100, weightG: 115, measuredOn: day },
      { gPerMl: 5, volumeMl: 100, weightG: 115, measuredOn: day },
      { gPerMl: 1.15, volumeMl: 100, weightG: 115, measuredOn: 'yesterday' },
    ] as DensityCalibration[];
    for (const c of broken) {
      expect(isValidCalibration(c)).toBe(false);
      expect(densityInUse('shoyu', c)).toEqual({ gPerMl: 1.15, source: 'fallback', tareType: 'shoyu' });
    }
  });

  it('an unusual value is only a hint', () => {
    expect(isUnusualDensity(1.15)).toBe(false);
    expect(isUnusualDensity(0.5)).toBe(true);
    expect(isUnusualDensity(3)).toBe(true);
    expect(tareDensity('shoyu', cal(10, 30))).toBe(3);
  });
});

describe('Bowl conversions use the calibrated density', () => {
  const bowl = { bowlG: 350, tarePct: 16, soupLowPct: 0.05, soupHighPct: 0.1, strength: 'regular' as const };

  it('the first cast grams follow the density; the ml stays on half waves', () => {
    const fallback = firstCast({ ...bowl, tare: 'shoyu' });
    const heavy = firstCast({ ...bowl, tare: 'shoyu', density: 1.3 });
    if (!fallback.ok || !heavy.ok) throw new Error('expected a cast');
    expect(fallback.grams).toBeCloseTo(fallback.ml * 1.15, 12);
    expect(heavy.grams).toBeCloseTo(heavy.ml * 1.3, 12);
    expect(heavy.ml % 2.5).toBe(0);
  });

  it('a density that is not finite and above 0 is not calculated', () => {
    for (const density of [0, -1, Number.NaN, Infinity]) {
      expect(firstCast({ ...bowl, tare: 'shoyu', density }).ok).toBe(false);
      expect(topUp({ bowlG: 350, firstTareG: 20, tarePct: 16, soupHighPct: 0.1, level: 3, tare: 'shoyu', density }).ok).toBe(false);
    }
  });

  it('a calibrated value equal to the fallback gives identical first casts and top-ups (property)', () => {
    fc.assert(fc.property(
      fc.constantFrom(...TARES),
      fc.constantFrom(...ALL_STRENGTHS),
      fc.constantFrom(...ALL_SALT_LEVELS),
      fc.double({ min: 250, max: 450, noNaN: true }),
      fc.double({ min: 2.1, max: 30, noNaN: true }),
      fc.double({ min: 0, max: 0.4, noNaN: true }),
      fc.double({ min: 0, max: 0.3, noNaN: true }),
      (tare, strength, level, bowlG, tarePct, low, extra) => {
        const fallbackDensity = TARE_DENSITY[tare];
        // A measurement that lands exactly on the table value: 100 ml weighing 100 × fallback g.
        const calibrated = tareDensity(tare, cal(100, 100 * fallbackDensity));
        expect(calibrated).toBe(fallbackDensity);
        const input = { bowlG, tarePct, soupLowPct: low, soupHighPct: low + extra, tare, strength };
        const a = firstCast(input);
        const b = firstCast({ ...input, density: calibrated });
        expect(b).toEqual(a);
        if (!a.ok) return;
        const top = { bowlG, firstTareG: a.grams, tarePct, soupHighPct: low + extra, level, tare, strength };
        expect(topUp({ ...top, density: calibrated })).toEqual(topUp(top));
      },
    ), { numRuns: 500 });
  });
});
