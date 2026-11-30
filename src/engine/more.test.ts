import { describe, expect, it } from 'vitest';
import fc from 'fast-check';
import { firstCast } from './cast';
import { STRINGS } from '../i18n/strings';
import { comboName, comboSynergy, planCombo } from './combo';
import { buildTimeline, extractionProgress, totalTimerMin, visibleSteps } from './timeline';
import { SOUP_KEYS } from './plan';
import { evaluateSession, proposeOverride } from './session';
import { planBatchL } from './plan';
import { lineMet, regionLines, waterBathPlan } from './chashu';
import { guessRegion, regionRule, REGIONS } from '../data/regions';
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
    expect(p.soupSalinity.low).toBeCloseTo(0.025);
    // Katsuobushi 0.1%-0.1% at 40 g/L (owner decision 2026-11-26) and chicken 0%-0.1%, 1 : 3 by volume.
    expect(p.soupSalinity.high).toBeCloseTo(0.1);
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
    expect(total('chicken_paitan')).toBe(15 + 360); // steamed first (owner, 2026-11-30)
    expect(total('pork')).toBe(15 + 480);
    expect(total('kombu')).toBe(60);
    expect(total('katsuobushi')).toBe(2);
    expect(totalTimerMin(buildTimeline('katsuobushi', { thickCutKatsuobushi: true }))).toBe(5);
  });
  it('bone soups top up whenever the bones show, to the end, with no half-way stop (owner, 2026-12-01)', () => {
    for (const soup of ['chicken_paitan', 'pork'] as const) {
      const steps = buildTimeline(soup);
      const heat = steps.findIndex((s) => s.key === 'heatBoil');
      const strain = steps.findIndex((s) => s.key === 'strain');
      expect(steps.slice(heat + 1, strain).every((s) => s.key === 'boilTopup')).toBe(true);
      expect(totalTimerMin(steps.slice(heat + 1, strain))).toBe(soup === 'pork' ? 480 : 360);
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

describe('overrides are validated', () => {
  it('ignores non-finite, zero and negative overrides', () => {
    for (const bad of [0, -1, NaN, Infinity]) {
      const p = planBatchL('chicken_chintan', 'standard', 1, { overrides: { 'bone:chicken_chintan:standard': bad } });
      expect(p.ingredient).toEqual({ kind: 'bones', kg: expect.closeTo(0.71, 9) });
      const d = planBatchL('niboshi', 'standard', 1, { overrides: { 'dashi:niboshi': bad } });
      expect(d.ingredient).toEqual({ kind: 'dashi', g: 50 });
    }
  });
  it('does not propose a value outside 0.5x-2x of the initial value (the 10 ml example)', () => {
    const r = evaluateSession({ soup: 'chicken_chintan', plannedL: 3.5, actualL: 0.01, ingredientAmount: 2.5 });
    expect(r.actualKgPerL).toBeCloseTo(250);
    expect(proposeOverride('chicken_chintan', 'standard', r)).toBeNull();
    const ok = evaluateSession({ soup: 'chicken_chintan', plannedL: 3.5, actualL: 3, ingredientAmount: 2.5 });
    expect(proposeOverride('chicken_chintan', 'standard', ok)).toEqual({ key: 'bone:chicken_chintan:standard', value: 0.833 });
    const low = evaluateSession({ soup: 'niboshi', plannedL: 1, actualL: 1, ingredientAmount: 20 });
    expect(proposeOverride('niboshi', 'standard', low)).toBeNull(); // 20 g/L < 0.5 x 50
    const edge = evaluateSession({ soup: 'niboshi', plannedL: 1, actualL: 1, ingredientAmount: 25 });
    expect(proposeOverride('niboshi', 'standard', edge)).toEqual({ key: 'dashi:niboshi', value: 25 });
  });
  it('kombu has separate solo and combo keys', () => {
    const solo = evaluateSession({ soup: 'kombu', plannedL: 1, actualL: 1, ingredientAmount: 15 });
    expect(proposeOverride('kombu', 'standard', solo, false)?.key).toBe('dashi:kombu:solo');
    expect(proposeOverride('kombu', 'standard', solo, true)?.key).toBe('dashi:kombu:combo');
    const ov = { 'dashi:kombu:solo': 18, 'dashi:kombu:combo': 12 };
    expect(planBatchL('kombu', 'standard', 1, { overrides: ov }).ingredient).toEqual({ kind: 'dashi', g: 18 });
    expect(planBatchL('kombu', 'standard', 1, { isCombo: true, overrides: ov }).ingredient).toEqual({ kind: 'dashi', g: 12 });
  });
  it('a kombu amount typed by the user wins over an override', () => {
    const p = planBatchL('kombu', 'standard', 1, { kombuGPerL: 7, overrides: { 'dashi:kombu:solo': 18 } });
    expect(p.ingredient).toEqual({ kind: 'dashi', g: 7 });
  });
});

describe('guessRegion', () => {
  it('a bare en or an unknown locale is OTHER, never US', () => {
    for (const l of ['en', 'EN', 'fr', 'es-ES', 'en-IN', '', 'zh']) expect(guessRegion(l)).toBe('OTHER');
  });
  it('maps clear country locales', () => {
    expect(guessRegion('en-US')).toBe('US');
    expect(guessRegion('ja')).toBe('JP');
    expect(guessRegion('de-DE')).toBe('DE');
    expect(guessRegion('de-CH')).toBe('OTHER');
    expect(guessRegion('ja-JP')).toBe('JP');
    expect(guessRegion('en-GB')).toBe('UK');
    expect(guessRegion('en-AU')).toBe('AU');
    expect(guessRegion('de-AT')).toBe('DE');
  });
});

describe('rolled chashu uses the highest-temperature line (owner decision 2026-11-18)', () => {
  it('for every region, roll gives exactly one line with the highest temperature (or the rolled lines)', () => {
    for (const rule of Object.values(REGIONS)) {
      const roll = regionLines(rule.id, 'roll');
      if (rule.rolledLines) {
        expect(roll).toEqual(rule.rolledLines);
      } else {
        expect(roll).toHaveLength(1);
        expect(roll[0].tempC).toBe(Math.max(...rule.lines.map((l) => l.tempC)));
        expect(rule.lines).toContainEqual(roll[0]); // taken from the region's own table
      }
    }
  });
  it('JP, UK, AU examples', () => {
    expect(regionLines('JP', 'roll')).toEqual([{ tempC: 75, holdSec: 60 }]);
    expect(regionLines('UK', 'roll')).toEqual([{ tempC: 80, holdSec: 6 }]);
    expect(regionLines('AU', 'roll')[0].tempC).toBe(75);
  });
  it('JP roll water bath: 75°C target, 76°C bath, 1 min hold', () => {
    const r = waterBathPlan('JP', 'roll', 3);
    expect(r.ok && r.plan).toMatchObject({ targetC: 75, bathC: 76, holdMinutes: 1, heatingMinutes: 50, totalMinutes: 51 });
  });
  it('yakibuta on a JP roll: only the 75°C line counts', () => {
    expect(lineMet(regionLines('JP', 'roll'), 63, 99999)).toBeNull();
    expect(lineMet(regionLines('JP', 'roll'), 75, 60)).not.toBeNull();
  });
  it('block results do not change', () => {
    expect(regionLines('JP', 'block')).toEqual(REGIONS.JP.lines);
    expect(regionLines('UK', 'block')).toEqual(REGIONS.UK.lines);
    expect(regionLines('AU', 'block')[0].tempC).toBe(70);
    expect(regionLines('ZZ', 'block')).toEqual(REGIONS.OTHER.lines);
    expect(waterBathPlan('JP', 'block', 3)).toMatchObject({ ok: true, plan: { targetC: 63, bathC: 64, totalMinutes: 120 } });
  });
  it('single-line regions are unchanged for rolls', () => {
    for (const id of ['US', 'CA', 'DE', 'KR', 'OTHER'] as const) expect(regionLines(id, 'roll')).toEqual(REGIONS[id].lines);
  });
});

describe('v3.3 free broth blend ratios', () => {
  it('a larger shellfish share raises weighted broth salt and never increases planned tare', () => {
    const calc = (shellShare: number) => {
      const combo = planCombo([{ soup: 'shellfish', share: shellShare }, { soup: 'chicken_chintan', share: 10 - shellShare }], 'standard', 3.5);
      const cast = firstCast({ bowlG: 350, tarePct: 16, soupLowPct: combo.soupSalinity.low, soupHighPct: combo.soupSalinity.high, tare: 'shoyu', strength: 'regular' });
      if (!cast.ok) throw new Error(cast.reason);
      return { high: combo.soupSalinity.high, ml: cast.ml };
    };
    let prior = calc(0.1);
    for (let share = 0.2; share <= 9.5; share += 0.1) {
      const next = calc(share);
      expect(next.high).toBeGreaterThanOrEqual(prior.high);
      expect(next.ml).toBeLessThanOrEqual(prior.ml);
      prior = next;
    }
  });
});

describe('v3.3 cooking timeline options', () => {
  it('thick-cut katsuobushi uses 5 min low heat then volume-specific cooling', () => {
    const small = buildTimeline('katsuobushi', { thickCutKatsuobushi: true, finishedL: 3 });
    const large = buildTimeline('katsuobushi', { thickCutKatsuobushi: true, finishedL: 3.1 });
    const unknown = buildTimeline('katsuobushi', { thickCutKatsuobushi: true });
    expect(small.map((x) => x.key)).toEqual(['kfHeat', 'kfThickLow', 'kfCoolSmall', 'kfStrain']);
    expect(large.map((x) => x.key)).toEqual(['kfHeat', 'kfThickLow', 'kfCoolLarge', 'kfStrain']);
    expect(unknown.map((x) => x.key)).toEqual(['kfHeat', 'kfThickLow', 'kfCoolLarge', 'kfStrain']);
    expect(totalTimerMin(small)).toBe(5);
    const alternative = buildTimeline('katsuobushi', { thickCutKatsuobushi: true, thickCutMethod: 'simmer40', finishedL: 10 });
    expect(alternative.map((x) => x.key)).toEqual(['kfHeat', 'kfThickAlt', 'kfStrain']);
    expect(totalTimerMin(alternative)).toBe(40);
  });
  it('thin katsuobushi and shellfish go in first, then the heat goes off before the boil (owner, 2026-11-30)', () => {
    const thin = buildTimeline('katsuobushi');
    expect(thin.map((x) => x.key)).toEqual(['kfHeat', 'kfSteep', 'kfStrain']);
    expect(thin.find((x) => x.timerMin)?.key).toBe('kfSteep');
    const shell = buildTimeline('shellfish');
    expect(shell.map((x) => x.key)).toEqual(['shCold', 'shOpen', 'shPull']);
    expect(totalTimerMin(shell)).toBe(0);
    for (const lang of ['ja', 'en'] as const) {
      const steps = STRINGS[lang].steps;
      // Into boiling water, not about 85°C (owner: 「沸騰した鍋に鰹入れるんだよ」).
      const heat = steps.kfHeat.text(thin[0].params ?? {});
      const order = lang === 'ja' ? ['湯を沸騰させ', 'かつお節を入れます', '再び沸騰する前に火を止めます'] : ['Bring the water to the boil', 'add the bonito flakes', 'Turn off the heat before it boils again'];
      const at = order.map((x) => heat.indexOf(x));
      expect(at.every((x) => x >= 0)).toBe(true);
      expect([...at].sort((a, b) => a - b)).toEqual(at);
      expect(heat).not.toMatch(/85/);
      expect(steps.shOpen.text({})).toContain(lang === 'ja' ? '引き上げて火を止めます' : 'lift the shellfish out and turn off the heat');
      expect(steps.shOpen.text({})).not.toMatch(/80|85/);
    }
  });
  it('adds optional chicken prewarm and two-stage refrigerated niboshi', () => {
    const chicken = buildTimeline('chicken_chintan', { chintanPrewarm: true });
    expect(chicken[0].key).toBe('bonesSetup');
    expect(chicken[1]).toMatchObject({ key: 'chintanPrewarm', timerMin: 60 });
    const niboshi = buildTimeline('niboshi', { niboshiSoak: 'overnight-in-fridge', niboshiStrength: 'strong', niboshiSecondG: 100 });
    expect(niboshi.map((x) => x.key)).toEqual(['nbPrep', 'nbSoakFridge', 'nbSimmer', 'nbCool', 'nbSecondRest', 'nbSecondHeat', 'nbStrain']);
    expect(niboshi.find((x) => x.key === 'nbSimmer')?.timerMin).toBe(20);
    expect(niboshi.find((x) => x.key === 'nbSecondHeat')?.timerMin).toBe(10);
  });
  it('uses the longest selected pork-part duration', () => {
    const steps = buildTimeline('pork', { porkTotalMin: 12 * 60 });
    expect(steps.filter((x) => x.key === 'boilTopup')).toHaveLength(12);
  });
});

describe('v3.3 fractional pork cook timeline', () => {
  it('keeps every minute of an 11 h and a 13.5 h schedule', () => {
    for (const total of [11 * 60, 13.5 * 60]) {
      const steps = buildTimeline('pork', { porkTotalMin: total });
      const boil = steps.filter((x) => x.key === 'boilTopup').reduce((sum, x) => sum + (x.timerMin ?? 0), 0);
      expect(boil).toBe(total);
    }
  });
});


describe('v3.3 kombu replacement cooking timeline', () => {
  it('times every replacement and ends with quick cooling and refrigeration', () => {
    const steps = buildTimeline('kombu', { kombuReplacementAmountsG: [10, 15] });
    expect(steps.map((x) => x.key)).toEqual(['kbSoak', 'kbRemove', 'kbReplace', 'kbReplace', 'kbStrainCool']);
    expect(steps.filter((x) => x.key === 'kbReplace').map((x) => [x.timerMin, x.params?.grams])).toEqual([[90, 10], [90, 15]]);
    expect(STRINGS.en.steps.kbStrainCool.text({})).toMatch(/quick-cool.*refrigerate/i);
  });
});
