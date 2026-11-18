import { describe, expect, it } from 'vitest';
import fc from 'fast-check';
import { comboName, comboSynergy, planCombo } from './combo';
import { buildTimeline, extractionProgress, totalTimerMin, visibleSteps } from './timeline';
import { SOUP_KEYS } from './plan';
import { evaluateSession, proposeOverride } from './session';
import { lineMet, regionLines } from './chashu';
import { regionRule, REGIONS } from '../data/regions';
import { tareSalinity } from './salinity';
import { planBatch } from './plan';

describe('combo', () => {
  it('names and synergy', () => {
    expect([1, 2, 3, 5].map(comboName)).toEqual(['solo', 'double', 'coven', 'coven']);
    expect(comboSynergy([{ soup: 'kombu', share: 1 }, { soup: 'katsuobushi', share: 1 }])).toBe('strong');
    expect(comboSynergy([{ soup: 'niboshi', share: 1 }, { soup: 'katsuobushi', share: 1 }])).toBe('light');
    expect(comboSynergy([{ soup: 'kombu', share: 1 }])).toBeNull();
  });
  it('volume-weighted salinity and split', () => {
    const p = planCombo([{ soup: 'katsuobushi', share: 1 }, { soup: 'chicken_chintan', share: 3 }], 'standard', 4);
    expect(p.parts[0].finishedL).toBeCloseTo(1);
    expect(p.soupSalinity.high).toBeCloseTo(0.025);
  });
  it('kombu uses 10 g/L in a combo, 20 solo, and warns past the limits', () => {
    const c = planCombo([{ soup: 'kombu', share: 1 }, { soup: 'katsuobushi', share: 1 }], 'standard', 2);
    expect(c.parts[0].plan.ingredient).toEqual({ kind: 'dashi', g: expect.closeTo(10, 9) });
    expect(c.parts[0].kombuTooStrong).toBe(false);
    expect(planCombo([{ soup: 'kombu', share: 1 }, { soup: 'niboshi', share: 1 }], 'standard', 2, { kombuGPerL: 25 }).parts[0].kombuTooStrong).toBe(true);
    expect(planCombo([{ soup: 'kombu', share: 1 }], 'standard', 1, { kombuGPerL: 25 }).parts[0].kombuTooStrong).toBe(false);
    expect(planCombo([{ soup: 'kombu', share: 1 }], 'standard', 1, { kombuGPerL: 31 }).parts[0].kombuTooStrong).toBe(true);
  });
  it('share scale does not change the plan', () => {
    fc.assert(fc.property(fc.double({ min: 0.1, max: 10, noNaN: true }), (k) => {
      const a = planCombo([{ soup: 'niboshi', share: 1 }, { soup: 'pork', share: 2 }], 'standard', 3);
      const b = planCombo([{ soup: 'niboshi', share: k }, { soup: 'pork', share: 2 * k }], 'standard', 3);
      return Math.abs(a.soupSalinity.high - b.soupSalinity.high) < 1e-9;
    }));
  });
});

describe('timeline', () => {
  it('totals match the method table', () => {
    const total = (s: Parameters<typeof buildTimeline>[0]) => totalTimerMin(buildTimeline(s));
    expect(total('chicken_chintan')).toBe(240);
    expect(total('chicken_paitan')).toBe(360);
    expect(total('pork')).toBe(15 + 480);
    expect(total('kombu')).toBe(60);
    expect(total('katsuobushi')).toBe(2);
    expect(totalTimerMin(buildTimeline('katsuobushi', { thickCutKatsuobushi: true }))).toBe(12);
  });
  it('bone soups stop topping up at the half', () => {
    for (const soup of ['chicken_paitan', 'pork'] as const) {
      const steps = buildTimeline(soup);
      const stop = steps.findIndex((s) => s.key === 'stopTopping');
      const timed = steps.slice(0, stop).filter((s) => s.key === 'boilTopup').length;
      expect(timed * 60).toBe((soup === 'pork' ? 480 : 360) / 2);
      expect(steps.slice(stop).some((s) => s.key === 'boilTopup')).toBe(false);
    }
  });
  it('every soup ends with exactly one final step and progress is monotonic', () => {
    for (const soup of SOUP_KEYS) {
      const steps = buildTimeline(soup);
      expect(steps.filter((s) => s.final)).toHaveLength(1);
      let prev = 0;
      for (let i = 0; i <= steps.length; i++) {
        const p = extractionProgress(steps, i, 0);
        expect(p).toBeGreaterThanOrEqual(prev);
        prev = p;
      }
      expect(prev).toBeCloseTo(1);
    }
  });
  it('minimal and standard hide detail steps', () => {
    const s = buildTimeline('chicken_paitan');
    expect(visibleSteps(s, 'full')).toHaveLength(s.length);
    expect(visibleSteps(s, 'minimal').length).toBeLessThan(s.length);
  });
});

describe('session and tare', () => {
  it('proposes an updated value from the actual result', () => {
    const r = evaluateSession({ soup: 'chicken_chintan', plannedL: 14, actualL: 12, ingredientAmount: 10, brix: 6 });
    expect(r.volumeRatio).toBeCloseTo(12 / 14);
    expect(r.actualKgPerL).toBeCloseTo(10 / 12);
    expect(r.brixKgPerL).toBeCloseTo(0.72);
    expect(proposeOverride('chicken_chintan', 'standard', r)).toEqual({ key: 'bone:chicken_chintan:standard', value: 0.833 });
  });
  it('overrides change the plan', () => {
    const p = planBatch('chicken_chintan', 'standard', 10, 350, { 'bone:chicken_chintan:standard': 1 });
    expect(p.ingredient).toEqual({ kind: 'bones', kg: expect.closeTo(3.5, 9) });
  });
  it('braising liquid salinity divides by final weight', () => {
    expect(tareSalinity([{ grams: 100, saltPct: 16 }, { grams: 100, saltPct: 0 }])).toBeCloseTo(8);
    expect(tareSalinity([{ grams: 100, saltPct: 16 }, { grams: 100, saltPct: 0 }], 160)).toBeCloseTo(10);
  });
  it('yakibuta: any one line is enough; hold counts', () => {
    const lines = regionLines('JP', 'block');
    expect(lineMet(lines, 62, 99999)).toBeNull();
    expect(lineMet(lines, 63, 1799)).toBeNull();
    expect(lineMet(lines, 63, 1800)).not.toBeNull();
    expect(lineMet(lines, 75, 60)).not.toBeNull();
  });
});

describe('region lookup', () => {
  it('does not return Object.prototype members', () => {
    for (const id of ['constructor', '__proto__', 'toString', 'hasOwnProperty']) expect(regionRule(id)).toBe(REGIONS.OTHER);
    expect(regionLines('constructor', 'block')).toEqual(REGIONS.OTHER.lines);
  });
});
