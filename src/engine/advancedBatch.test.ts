import fc from 'fast-check';
import { describe, expect, it } from 'vitest';
import {
  chickenChintanPlan,
  kombuReplacementPlan,
  niboshiSalinityMatchesSoupRange,
  niboshiSalinityPct,
  niboshiStagePlan,
  porkReverseSchedule,
  PorkPart,
  thickCutKatsuobushiCooling,
} from './advancedBatch';
import { soupSalinityRange } from './salinity';

const PORK_PARTS: PorkPart[] = ['leg', 'head', 'chicken-feet', 'back-bones', 'niboshi'];

describe('pork reverse schedule', () => {
  it('uses the fixed durations, defaults leg/head to 12 hours, and ends every addition together', () => {
    const result = porkReverseSchedule({ parts: PORK_PARTS, finishAtMin: 24 * 60 });
    expect(result.calculated).toBe(true);
    if (!result.calculated) return;

    expect(result.totalDurationMin).toBe(12 * 60);
    expect(result.startAtMin).toBe(12 * 60);
    expect(result.additions).toEqual([
      { part: 'head', durationMin: 720, startAtMin: 720, finishAtMin: 1440 },
      { part: 'leg', durationMin: 720, startAtMin: 720, finishAtMin: 1440 },
      { part: 'chicken-feet', durationMin: 360, startAtMin: 1080, finishAtMin: 1440 },
      { part: 'back-bones', durationMin: 180, startAtMin: 1260, finishAtMin: 1440 },
      { part: 'niboshi', durationMin: 120, startAtMin: 1320, finishAtMin: 1440 },
    ]);
  });

  it('accepts leg/head durations from 10 through 14 hours and rejects values outside the range', () => {
    expect(porkReverseSchedule({ parts: ['leg'], finishAtMin: 0, legHeadHours: 10 })).toMatchObject({
      calculated: true,
      totalDurationMin: 600,
    });
    expect(porkReverseSchedule({ parts: ['head'], finishAtMin: 0, legHeadHours: 14 })).toMatchObject({
      calculated: true,
      totalDurationMin: 840,
    });
    for (const legHeadHours of [9.99, 14.01, NaN, Infinity]) {
      expect(porkReverseSchedule({ parts: ['leg'], finishAtMin: 0, legHeadHours })).toEqual({
        calculated: false,
        reason: 'invalid-duration',
      });
    }
  });

  it('deduplicates selected parts and marks an optional blender finish as heat-off with a splash hazard', () => {
    const result = porkReverseSchedule({
      parts: ['back-bones', 'back-bones'],
      finishAtMin: 600,
      handBlenderFinish: true,
    });
    expect(result).toMatchObject({
      calculated: true,
      additions: [{ part: 'back-bones' }],
      handBlenderFinish: { heat: 'off', hazard: 'hot-splashes' },
    });
  });

  it('has total equal to the longest selected duration and makes every addition end at the selected finish', () => {
    fc.assert(fc.property(
      fc.uniqueArray(fc.constantFrom(...PORK_PARTS), { minLength: 1, maxLength: PORK_PARTS.length }),
      fc.double({ min: -100_000, max: 100_000, noNaN: true, noDefaultInfinity: true }),
      fc.double({ min: 10, max: 14, noNaN: true, noDefaultInfinity: true }),
      (parts, finishAtMin, legHeadHours) => {
        const result = porkReverseSchedule({ parts, finishAtMin, legHeadHours });
        if (!result.calculated) return false;
        const longest = Math.max(...result.additions.map((addition) => addition.durationMin));
        return result.totalDurationMin === longest
          && result.startAtMin === finishAtMin - longest
          && result.additions.every((addition) => {
            const roundTrip = addition.startAtMin + addition.durationMin;
            const tolerance = Number.EPSILON * Math.max(1, Math.abs(addition.startAtMin), addition.durationMin);
            return addition.finishAtMin === finishAtMin && Math.abs(roundTrip - finishAtMin) <= tolerance;
          });
      },
    ));
  });

  it('returns explicit failures for no parts and an invalid finish', () => {
    expect(porkReverseSchedule({ parts: [], finishAtMin: 60 })).toEqual({ calculated: false, reason: 'no-parts' });
    expect(porkReverseSchedule({ parts: ['leg'], finishAtMin: NaN })).toEqual({
      calculated: false,
      reason: 'invalid-finish-time',
    });
  });
});

describe('niboshi two-stage plan', () => {
  it('uses both stages for total g/L and 0.04% salinity per 10 g/L', () => {
    const result = niboshiStagePlan({
      finishedL: 2,
      firstStageG: 160,
      secondStageG: 106,
      soak: 'overnight-in-fridge',
      strength: 'strong',
    });
    expect(result).toEqual({
      calculated: true,
      totalG: 266,
      gPerL: 133,
      salinityPct: 0.532,
      firstStage: {
        amountG: 160,
        soak: 'overnight-in-fridge',
        soakDurationMin: null,
        soakLocation: 'refrigerator',
        targetC: 95,
        heatDurationMin: 20,
      },
      secondStage: {
        amountG: 106,
        cooling: { method: 'active-quick-cooling', example: 'ice-bath', then: 'refrigerate' },
        restLocation: 'refrigerator',
        targetC: 95,
        heatDurationMin: 10,
      },
    });
  });

  it('defaults to the 30-minute soak and light 5-minute heat, with no second stage', () => {
    expect(niboshiStagePlan({ finishedL: 1, firstStageG: 50 })).toMatchObject({
      calculated: true,
      firstStage: {
        soak: '30-minutes',
        soakDurationMin: 30,
        soakLocation: null,
        targetC: 95,
        heatDurationMin: 5,
      },
      secondStage: null,
    });
  });

  it('total amount alone drives salinity and matches the shared salinity engine', () => {
    fc.assert(fc.property(
      fc.double({ min: 0.01, max: 10_000, noNaN: true, noDefaultInfinity: true }),
      fc.double({ min: 0.01, max: 10_000, noNaN: true, noDefaultInfinity: true }),
      fc.double({ min: 0, max: 10_000, noNaN: true, noDefaultInfinity: true }),
      (finishedL, firstStageG, secondStageG) => {
        const result = niboshiStagePlan({ finishedL, firstStageG, secondStageG });
        if (!result.calculated) return false;
        const expected = soupSalinityRange({ kind: 'niboshi', gPerL: result.gPerL });
        return Math.abs(result.totalG - (firstStageG + secondStageG)) < 1e-9
          && Math.abs(result.salinityPct - expected.low) < 1e-12
          && expected.low === expected.high
          && niboshiSalinityMatchesSoupRange(result.gPerL);
      },
    ));
  });

  it('salinity rises by exactly 0.04 percentage points for each extra 10 g/L', () => {
    fc.assert(fc.property(
      fc.double({ min: 0, max: 10_000, noNaN: true, noDefaultInfinity: true }),
      (gPerL) => Math.abs(niboshiSalinityPct(gPerL + 10) - niboshiSalinityPct(gPerL) - 0.04) < 1e-12,
    ));
  });

  it('rejects invalid volume or amounts explicitly', () => {
    expect(niboshiStagePlan({ finishedL: 0, firstStageG: 50 })).toEqual({ calculated: false, reason: 'invalid-volume' });
    expect(niboshiStagePlan({ finishedL: 1, firstStageG: -1 })).toEqual({ calculated: false, reason: 'invalid-amount' });
    expect(niboshiStagePlan({ finishedL: 1, firstStageG: 50, secondStageG: -1 })).toEqual({
      calculated: false,
      reason: 'invalid-amount',
    });
  });
});

describe('safe cooling decisions', () => {
  it('allows at most 3 L of thick-cut katsuobushi at room temperature only while steeping, then refrigerates', () => {
    expect(thickCutKatsuobushiCooling(3)).toEqual({
      calculated: true,
      cooling: {
        method: 'room-temperature-while-steeping',
        food: 'thick-cut-katsuobushi',
        maxVolumeL: 3,
        then: 'refrigerate',
      },
    });
  });

  it('requires active quick cooling above 3 L and always ends in the refrigerator', () => {
    expect(thickCutKatsuobushiCooling(3.001)).toEqual({
      calculated: true,
      cooling: { method: 'active-quick-cooling', example: 'ice-bath', then: 'refrigerate' },
    });
    fc.assert(fc.property(
      fc.double({ min: 0.001, max: 1_000, noNaN: true, noDefaultInfinity: true }),
      (finishedL) => {
        const result = thickCutKatsuobushiCooling(finishedL);
        if (!result.calculated) return false;
        return result.cooling.then === 'refrigerate'
          && (finishedL <= 3
            ? result.cooling.method === 'room-temperature-while-steeping'
            : result.cooling.method === 'active-quick-cooling');
      },
    ));
  });

  it('does not calculate cooling for invalid volumes', () => {
    for (const finishedL of [0, -1, NaN, Infinity]) {
      expect(thickCutKatsuobushiCooling(finishedL)).toEqual({ calculated: false, reason: 'invalid-volume' });
    }
  });
});

describe('kombu replacements', () => {
  it('counts initial and replacement kombu toward total g/L and the warning', () => {
    expect(kombuReplacementPlan(10, [10, 10], 1, false)).toEqual({
      calculated: true,
      initialG: 10,
      replacements: [
        { sequence: 1, amountG: 10, replaceAtMin: 90 },
        { sequence: 2, amountG: 10, replaceAtMin: 180 },
      ],
      totalG: 30,
      gPerL: 30,
      tooStrong: false,
      isCombo: false,
    });
    expect(kombuReplacementPlan(10, [10, 10.01], 1, false)).toMatchObject({ calculated: true, tooStrong: true });
    expect(kombuReplacementPlan(10, [10.01], 1, true)).toMatchObject({ calculated: true, tooStrong: true });
  });

  it('schedules each replacement at a selected interval from 1 through 2 hours', () => {
    expect(kombuReplacementPlan(10, [10], 1, false, 60)).toMatchObject({
      calculated: true,
      replacements: [{ replaceAtMin: 60 }],
    });
    expect(kombuReplacementPlan(10, [10], 1, false, 120)).toMatchObject({
      calculated: true,
      replacements: [{ replaceAtMin: 120 }],
    });
    for (const replacementIntervalMin of [59, 121, NaN, Infinity]) {
      expect(kombuReplacementPlan(10, [10], 1, false, replacementIntervalMin)).toEqual({
        calculated: false,
        reason: 'invalid-replacement-time',
      });
    }
  });

  it('property: every replacement contributes to total and warnings use total g/L', () => {
    fc.assert(fc.property(
      fc.double({ min: 0.01, max: 1_000, noNaN: true, noDefaultInfinity: true }),
      fc.array(fc.double({ min: 0.01, max: 1_000, noNaN: true, noDefaultInfinity: true }), { maxLength: 12 }),
      fc.double({ min: 0.01, max: 100, noNaN: true, noDefaultInfinity: true }),
      fc.boolean(),
      (initialG, replacements, finishedL, isCombo) => {
        const result = kombuReplacementPlan(initialG, replacements, finishedL, isCombo);
        if (!result.calculated) return false;
        const expectedTotal = initialG + replacements.reduce((sum, amount) => sum + amount, 0);
        const expectedGPerL = expectedTotal / finishedL;
        const threshold = isCombo ? 20 : 30;
        return Math.abs(result.totalG - expectedTotal) < 1e-8
          && Math.abs(result.gPerL - expectedGPerL) < 1e-8
          && result.tooStrong === (expectedGPerL > threshold)
          && result.replacements.every((replacement, index) => replacement.replaceAtMin === (index + 1) * 90);
      },
    ));
  });

  it('rejects invalid totals and replacement amounts', () => {
    expect(kombuReplacementPlan(10, [], 0, false)).toEqual({ calculated: false, reason: 'invalid-volume' });
    expect(kombuReplacementPlan(0, [], 1, false)).toEqual({ calculated: false, reason: 'invalid-amount' });
    expect(kombuReplacementPlan(10, [0], 1, false)).toEqual({ calculated: false, reason: 'invalid-amount' });
  });
});

describe('chicken chintan optional prewarm', () => {
  it('uses the main 85°C stage with a 93°C maximum', () => {
    expect(chickenChintanPlan(false)).toEqual({
      stages: [{ stage: 'main', tempC: 85, maxC: 93, durationMin: 240 }],
      prewarmDurationMin: 0,
      totalDurationMin: 240,
    });
  });

  it('adds the optional 50°C one-hour stage before the unchanged main stage', () => {
    expect(chickenChintanPlan(true)).toEqual({
      stages: [
        { stage: 'optional-prewarm', tempC: 50, durationMin: 60 },
        { stage: 'main', tempC: 85, maxC: 93, durationMin: 240 },
      ],
      prewarmDurationMin: 60,
      totalDurationMin: 300,
    });
  });
});

import { defaultState } from '../store/store';
import { planFromState } from '../store/planFromState';
describe('kombu replacements in the shared plan', () => {
  it('count toward ingredient total and warning after bowl volume changes', () => {
    const s = defaultState(); s.plan.parts = [{ soup: 'kombu', share: 1 }]; s.plan.bowls = 10; s.plan.bowlMl = 300;
    s.plan.advanced!.kombuReplacementAmountsG = [40];
    let p = planFromState(s).parts[0];
    expect(p.plan.ingredient).toEqual({ kind: 'dashi', g: 100 }); // 20 g/L * 3 L + 40 g
    expect(p.kombuTooStrong).toBe(true);
    s.plan.bowls = 20;
    p = planFromState(s).parts[0];
    expect(p.plan.ingredient).toEqual({ kind: 'dashi', g: 160 }); // 20 g/L * 6 L + same 40 g
    expect(p.plan.perL).toBeCloseTo(26.667);
    expect(p.kombuTooStrong).toBe(false);
  });
});
