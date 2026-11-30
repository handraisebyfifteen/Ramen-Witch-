import { describe, expect, it } from 'vitest';
import fc from 'fast-check';
import {
  BEEF_FULL_REGIONS,
  BEEF_ROAST_REGIONS,
  CHICKEN_REGIONS,
  type BeefStyle,
  type Meat,
} from '../data/meatRegions';
import { REGIONS, type HeatLine, type RegionId } from '../data/regions';
import { chashuTareSaltPct, regionLines, type Shape } from './chashu';
import {
  lowestMeatLine,
  meatRegionLines,
  meatWaterBathPlan,
  normalizeBeefStyle,
  type BeefPreparation,
} from './meatChashu';

const REGION_IDS = Object.keys(REGIONS) as RegionId[];
const line = (tempC: number, minutes = 0): HeatLine => ({ tempC, holdSec: minutes * 60 });
const expectLines = (actual: HeatLine[], expected: readonly (readonly [number, number])[]): void => {
  expect(actual).toEqual(expected.map(([tempC, minutes]) => line(tempC, minutes)));
};

const CHICKEN_EXPECTED: Record<RegionId, readonly (readonly [number, number])[]> = {
  JP: [[75, 1], [70, 3], [69, 4], [68, 5], [66, 11], [65, 15], [63, 30]],
  US: [[73.9, 0]],
  CA: [[74, 0]],
  UK: [[60, 45], [65, 10], [70, 2], [75, 0.5], [80, 0.1]],
  AU: [[75, 0]],
  NZ: [[65, 15], [70, 3], [75, 0.5]],
  DE: [[70, 2]],
  KR: [[75, 1]],
  HK: [[75, 0.5], [70, 2], [65, 10], [60, 45]],
  OTHER: [[70, 2]],
};

const BEEF_FULL_EXPECTED: Record<RegionId, readonly (readonly [number, number])[]> = {
  JP: [[75, 1], [70, 3], [69, 4], [68, 5], [67, 8], [66, 11], [65, 15]],
  US: [[62.8, 3]],
  CA: [[63, 0]],
  UK: [[60, 45], [65, 10], [70, 2], [75, 0.5], [80, 0.1]],
  AU: [[75, 0]],
  NZ: [[65, 15], [70, 3], [75, 0.5]],
  DE: [[70, 2]],
  KR: [[75, 1]],
  HK: [[75, 0.5], [70, 2], [65, 10], [60, 45]],
  OTHER: [[70, 2]],
};

const BEEF_ROAST_EXPECTED = {
  JP: [[60, 12]],
  US: [
    [54.4, 112], [55, 89], [56.1, 56], [57.2, 36], [57.8, 28],
    [58.9, 18], [60, 12], [61.1, 8], [62.2, 5], [62.8, 4],
  ],
} as const;

describe('brief v3.3 meat region data', () => {
  it('stores every chicken line exactly, with sources and checked dates', () => {
    for (const id of REGION_IDS) {
      expectLines(CHICKEN_REGIONS[id].lines, CHICKEN_EXPECTED[id]);
      expect(CHICKEN_REGIONS[id]).toMatchObject({ id, checked: '2026-11-27' });
      expect(CHICKEN_REGIONS[id].authority.length).toBeGreaterThan(0);
      expect(CHICKEN_REGIONS[id].source).toMatch(/^https:\/\//);
    }
  });

  it('uses the Canada chicken-pieces line, never the whole-bird target or pork line', () => {
    expect(CHICKEN_REGIONS.CA.lines).toEqual([line(74)]);
    expect(CHICKEN_REGIONS.CA.lines.some(({ tempC }) => tempC === 82)).toBe(false);
    expect(meatRegionLines('chicken', 'CA', 'block')).not.toEqual(regionLines('CA', 'block'));
    expect(lowestMeatLine('chicken', 'CA', 'block')).toEqual(line(74));
  });

  it('stores every beef table-B line exactly, with sources and checked dates', () => {
    for (const id of REGION_IDS) {
      expectLines(BEEF_FULL_REGIONS[id].lines, BEEF_FULL_EXPECTED[id]);
      expect(BEEF_FULL_REGIONS[id]).toMatchObject({ id, checked: '2026-11-27' });
      expect(BEEF_FULL_REGIONS[id].authority.length).toBeGreaterThan(0);
      expect(BEEF_FULL_REGIONS[id].source).toMatch(/^https:\/\//);
    }
  });

  it('stores table A only for JP and US, with every line exact', () => {
    expect(Object.keys(BEEF_ROAST_REGIONS).sort()).toEqual(['JP', 'US']);
    expectLines(BEEF_ROAST_REGIONS.JP!.lines, BEEF_ROAST_EXPECTED.JP);
    expectLines(BEEF_ROAST_REGIONS.US!.lines, BEEF_ROAST_EXPECTED.US);
    for (const rule of Object.values(BEEF_ROAST_REGIONS)) {
      expect(rule?.checked).toBe('2026-11-27');
      expect(rule?.source).toMatch(/^https:\/\//);
    }
  });
});

describe('meat and style selection', () => {
  it('delegates every pork region and shape to the existing rules unchanged', () => {
    for (const id of [...REGION_IDS, 'unknown', undefined]) {
      for (const shape of ['block', 'roll'] as const) {
        expect(meatRegionLines('pork', id, shape, 'roast')).toEqual(regionLines(id, shape));
      }
    }
  });

  it('never selects a pork table for chicken', () => {
    for (const id of REGION_IDS) for (const shape of ['block', 'roll'] as const) {
      expect(meatRegionLines('chicken', id, shape)).toEqual(CHICKEN_REGIONS[id].lines);
      expect(meatRegionLines('chicken', id, shape)).not.toBe(REGIONS[id].lines);
    }
  });

  it('selects table A only for roast-style JP and US beef', () => {
    expect(meatRegionLines('beef', 'JP', 'block', 'roast')).toEqual(BEEF_ROAST_REGIONS.JP!.lines);
    expect(meatRegionLines('beef', 'US', 'block', 'roast')).toEqual(BEEF_ROAST_REGIONS.US!.lines);
    for (const id of REGION_IDS.filter((region) => region !== 'JP' && region !== 'US')) {
      expect(meatRegionLines('beef', id, 'block', 'roast')).toEqual(BEEF_FULL_REGIONS[id].lines);
    }
  });

  it('falls unknown and missing regions back to Other for chicken and both beef styles', () => {
    for (const id of ['unknown', 'constructor', undefined]) {
      expect(meatRegionLines('chicken', id, 'block')).toEqual(CHICKEN_REGIONS.OTHER.lines);
      expect(meatRegionLines('beef', id, 'block', 'full')).toEqual(BEEF_FULL_REGIONS.OTHER.lines);
      expect(meatRegionLines('beef', id, 'block', 'roast')).toEqual(BEEF_FULL_REGIONS.OTHER.lines);
    }
  });

  it('normalizes every non-intact preparation to full', () => {
    const disqualifiers: BeefPreparation[] = [
      { rolled: true }, { tied: true }, { tenderized: true }, { injected: true },
      { preMarinated: true }, { intactWholeMuscle: false }, { surfaceHeatedFirst: false },
    ];
    for (const preparation of disqualifiers) {
      expect(normalizeBeefStyle('roast', preparation)).toBe('full');
      expect(meatRegionLines('beef', 'US', 'block', 'roast', preparation)).toEqual(BEEF_FULL_REGIONS.US.lines);
    }
    expect(normalizeBeefStyle('full', {})).toBe('full');
    expect(normalizeBeefStyle('roast', { intactWholeMuscle: true, surfaceHeatedFirst: true })).toBe('roast');
  });

  it('always maps a rolled beef shape to full', () => {
    for (const id of REGION_IDS) {
      expect(meatRegionLines('beef', id, 'roll', 'roast')).toEqual(BEEF_FULL_REGIONS[id].lines);
    }
  });

  it('selects the lowest-temperature line for water baths', () => {
    expect(lowestMeatLine('chicken', 'HK', 'block')).toEqual(line(60, 45));
    expect(lowestMeatLine('beef', 'JP', 'block', 'full')).toEqual(line(65, 15));
    expect(lowestMeatLine('beef', 'JP', 'block', 'roast')).toEqual(line(60, 12));
    expect(lowestMeatLine('beef', 'US', 'block', 'roast')).toEqual(line(54.4, 112));
    expect(lowestMeatLine('beef', 'CA', 'block', 'roast')).toEqual(line(63));
  });
});

describe('the nibuta chashu tare (owner, 2026-11-30)', () => {
  it('1:1:1 soy sauce, mirin and sake holds a third of the soy sauce salt: about 4.8%', () => {
    expect(chashuTareSaltPct()).toBeCloseTo(14.5 / 3, 9);
    expect(Math.round(chashuTareSaltPct())).toBe(5);
  });
});

describe('meat water-bath plans (owner, 2026-11-30: by weight)', () => {
  // The weight of a block 3 cm thick (3 x 6 x 9 cm) and of a roll 3 cm across (3 x 9 cm), at 1 g/cm³.
  const BLOCK_3CM_G = 6 * 27;
  const ROLL_3CM_G = (3 * Math.PI / 4) * 27;

  it('turns the weight into a block thickness and adds hold after heat-up', () => {
    const result = meatWaterBathPlan({ meat: 'beef', regionId: 'JP', shape: 'block', massG: BLOCK_3CM_G, beefStyle: 'roast' });
    if (!result.ok) throw new Error('not calculated');
    expect(result.plan).toMatchObject({
      meat: 'beef', beefStyle: 'roast', targetLine: line(60, 12), targetC: 60, bathC: 61, holdMinutes: 12, thermometerRequired: true,
    });
    expect(result.plan.estimatedCm).toBeCloseTo(3, 9);
    expect(result.plan.heatingMinutes).toBeCloseTo(90, 6);
    expect(result.plan.totalMinutes).toBeCloseTo(102, 6);
  });

  it('reads a roll at its diameter and forces a rolled US beef roast to full', () => {
    const result = meatWaterBathPlan({ meat: 'beef', regionId: 'US', shape: 'roll', massG: ROLL_3CM_G, beefStyle: 'roast' });
    if (!result.ok) throw new Error('not calculated');
    expect(result.plan).toMatchObject({ meat: 'beef', beefStyle: 'full', targetLine: line(62.8, 3), targetC: 62.8, bathC: 63.8, holdMinutes: 3 });
    expect(result.plan.heatingMinutes).toBeCloseTo(50, 6);
    expect(result.plan.totalMinutes).toBeCloseTo(53, 6);
  });

  it('a 500 g pork block in Japan: about 4.4 cm, 63°C for 30 minutes after about 172 minutes', () => {
    const result = meatWaterBathPlan({ meat: 'pork', regionId: 'JP', shape: 'block', massG: 500 });
    if (!result.ok) throw new Error('not calculated');
    expect(result.plan).toMatchObject({ targetC: 63, bathC: 64, holdMinutes: 30 });
    expect(result.plan.estimatedCm).toBeCloseTo(4.37, 2);
    expect(Math.round(result.plan.heatingMinutes)).toBe(172);
  });

  it('keeps chicken lines in the engine for pages saved before', () => {
    const result = meatWaterBathPlan({ meat: 'chicken', regionId: 'CA', shape: 'block', massG: 6 * 8 });
    if (!result.ok) throw new Error('not calculated');
    expect(result.plan).toMatchObject({ meat: 'chicken', targetLine: line(74), targetC: 74, bathC: 75, holdMinutes: 0 });
    expect(result.plan.heatingMinutes).toBeCloseTo(50, 6);
  });

  it('returns not calculated for no weight, or a weight outside the table', () => {
    for (const massG of [0, -1, Number.NaN, 5]) {
      expect(meatWaterBathPlan({ meat: 'pork', regionId: 'JP', shape: 'block', massG })).toEqual({ ok: false, reason: 'not-calculated' });
    }
    expect(meatWaterBathPlan({ meat: 'beef', regionId: 'US', shape: 'block', massG: 2000 })).toEqual({ ok: false, reason: 'not-calculated' });
    expect(meatWaterBathPlan({ meat: 'pork', regionId: 'JP', shape: 'roll', massG: 1000 })).toEqual({ ok: false, reason: 'not-calculated' });
  });

  it('a heavier piece never heats faster', () => {
    fc.assert(fc.property(
      fc.constantFrom<Shape>('block', 'roll'),
      fc.double({ min: 7, max: 800, noNaN: true }),
      fc.double({ min: 0, max: 100, noNaN: true }),
      (shape, massG, more) => {
        const a = meatWaterBathPlan({ meat: 'pork', regionId: 'JP', shape, massG });
        const b = meatWaterBathPlan({ meat: 'pork', regionId: 'JP', shape, massG: Math.min(800, massG + more) });
        return a.ok && b.ok && b.plan.heatingMinutes >= a.plan.heatingMinutes - 1e-9;
      },
    ));
  });

  it('keeps bath = target + 1 and total = heat-up + hold for all models', () => {
    const meatArb = fc.constantFrom<Meat>('pork', 'chicken', 'beef');
    const regionArb = fc.constantFrom<RegionId>(...REGION_IDS);
    const shapeArb = fc.constantFrom<Shape>('block', 'roll');
    const styleArb = fc.constantFrom<BeefStyle>('roast', 'full');
    fc.assert(fc.property(
      meatArb,
      regionArb,
      shapeArb,
      styleArb,
      fc.double({ min: 7, max: 800, noNaN: true }),
      (meat, regionId, shape, beefStyle, massG) => {
        const result = meatWaterBathPlan({ meat, regionId, shape, beefStyle, massG });
        if (!result.ok) return false;
        return result.plan.bathC === result.plan.targetC + 1
          && Math.abs(result.plan.totalMinutes - (result.plan.heatingMinutes + result.plan.holdMinutes)) < 1e-9
          && result.plan.targetLine.tempC === result.plan.targetC
          && result.plan.thermometerRequired;
      },
    ));
  });

  it('allows a target below 60°C only for a valid US roast-style block', () => {
    for (const meat of ['pork', 'chicken', 'beef'] as const) {
      for (const regionId of REGION_IDS) {
        for (const shape of ['block', 'roll'] as const) {
          for (const beefStyle of ['roast', 'full'] as const) {
            const target = lowestMeatLine(meat, regionId, shape, beefStyle);
            if (target.tempC < 60) {
              expect({ meat, regionId, shape, beefStyle }).toEqual({
                meat: 'beef', regionId: 'US', shape: 'block', beefStyle: 'roast',
              });
              expect(target).toEqual(line(54.4, 112));
            } else {
              expect(target.tempC).toBeGreaterThanOrEqual(60);
            }
          }
        }
      }
    }
  });
});
