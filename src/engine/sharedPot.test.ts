import { describe, expect, it } from 'vitest';
import { METHOD } from '../data/methods';
import { planCombo } from './combo';
import { SoupKey } from './plan';
import { canSharePot, chickenInAfterMin, porkBoneKinds, sharedPot } from './sharedPot';
import { buildTimeline, Step, totalTimerMin } from './timeline';

const parts = (...soups: SoupKey[]) => soups.map((soup) => ({ soup, share: 1 }));
const boilMinutes = (steps: Step[]) => steps.filter((s) => s.key === 'boilTopup' || s.key === 'boilReduce').reduce((sum, s) => sum + (s.timerMin ?? 0), 0);

describe('which soups share a pot (owner, 2026-11-29)', () => {
  it('only the pork pot with chicken paitan', () => {
    expect(canSharePot(['pork', 'chicken_paitan'])).toBe(true);
    expect(canSharePot(['chicken_paitan', 'pork', 'kombu'])).toBe(true);
    expect(canSharePot(['pork', 'chicken_chintan'])).toBe(false);
    expect(canSharePot(['chicken_paitan'])).toBe(false);
    expect(canSharePot(['kombu', 'katsuobushi'])).toBe(false);
    expect(canSharePot(['pork', 'niboshi'])).toBe(false);
  });

  it('puts the chicken in so both finish together: about 2 hours with the default times', () => {
    expect(chickenInAfterMin()).toBe(120);
    expect(chickenInAfterMin(METHOD.pork.minutes)).toBe(METHOD.pork.minutes - METHOD.paitan.minutes);
    expect(chickenInAfterMin(600)).toBe(240);
    expect(chickenInAfterMin(300)).toBe(0);
  });
});

describe('beef in the pork pot', () => {
  it('splits the pork witch bones by kind', () => {
    expect(porkBoneKinds('pork', 4)).toEqual({ porkKg: 4, beefKg: 0 });
    expect(porkBoneKinds('beef', 4)).toEqual({ porkKg: 0, beefKg: 4 });
    expect(porkBoneKinds('pork-beef', 4)).toEqual({ porkKg: 2, beefKg: 2 });
  });
});

describe('the shared pot plan', () => {
  it('keeps each soup amount and puts the chicken water in with the chicken', () => {
    const combo = planCombo(parts('pork', 'chicken_paitan'), 'standard', 4, { sharePot: true });
    const pork = combo.parts.find((p) => p.soup === 'pork')!;
    const chicken = combo.parts.find((p) => p.soup === 'chicken_paitan')!;
    const kg = (p: typeof pork) => (p.plan.ingredient.kind === 'bones' ? p.plan.ingredient.kg : NaN);
    expect(combo.sharedPot).toEqual({
      soups: ['pork', 'chicken_paitan'],
      chickenInAfterMin: 120,
      porkKg: kg(pork),
      chickenKg: kg(chicken),
      startWaterL: pork.plan.waterL,
      chickenWaterL: chicken.plan.waterL,
      finishedL: 4,
      requiredPotVolumeL: pork.plan.waterL + chicken.plan.waterL + kg(pork) + kg(chicken),
    });
    expect(combo.name).toBe('double');
  });

  it('is null unless asked for and allowed, and leaves the rest of the plan as it was', () => {
    const separate = planCombo(parts('pork', 'chicken_paitan'), 'standard', 4);
    const shared = planCombo(parts('pork', 'chicken_paitan'), 'standard', 4, { sharePot: true });
    expect(separate.sharedPot).toBeNull();
    expect(planCombo(parts('pork', 'chicken_chintan'), 'standard', 4, { sharePot: true }).sharedPot).toBeNull();
    expect(planCombo(parts('kombu', 'katsuobushi'), 'standard', 4, { sharePot: true }).sharedPot).toBeNull();
    expect({ ...shared, sharedPot: null }).toEqual(separate);
  });

  it('follows a pork schedule that changes the boil', () => {
    expect(planCombo(parts('pork', 'chicken_paitan'), 'rich', 3, { sharePot: true, porkBoilMin: 600 }).sharedPot?.chickenInAfterMin).toBe(240);
  });

  it('keeps wa-dashi in its own pots in a coven', () => {
    const coven = planCombo(parts('pork', 'chicken_paitan', 'kombu'), 'standard', 6, { sharePot: true });
    expect(coven.sharedPot?.soups).toEqual(['pork', 'chicken_paitan']);
    expect(coven.name).toBe('coven');
  });

  it('is built from plans alone, and needs both soups', () => {
    const combo = planCombo(parts('pork'), 'standard', 2);
    expect(sharedPot(combo.parts)).toBeNull();
  });
});

describe('the pork timeline with chicken in the pot', () => {
  it('adds the chicken after 2 hours of rolling boil without changing the total time', () => {
    const alone = buildTimeline('pork', { checkEveryH: 1 });
    const shared = buildTimeline('pork', { checkEveryH: 1, chickenInPot: { afterMin: 120 } });
    const at = shared.findIndex((s) => s.key === 'addChicken');
    expect(shared.slice(0, at).map((s) => s.id)).toEqual(['setup', 'blanch', 'discard', 'heat', 'top1', 'top2a', 'prep-chicken', 'top2b']);
    expect(shared[at]).toMatchObject({ witch: 'chicken', important: true, params: { min: 120 } });
    expect(totalTimerMin(shared)).toBe(totalTimerMin(alone));
    expect(shared.at(-1)).toMatchObject({ key: 'strain', final: true });
    expect(shared.filter((s) => s.final)).toHaveLength(1);
  });

  it('splits an hour when the moment falls inside it', () => {
    const shared = buildTimeline('pork', { porkTotalMin: 450, checkEveryH: 1, chickenInPot: { afterMin: chickenInAfterMin(450) } });
    const at = shared.findIndex((s) => s.key === 'addChicken');
    expect(shared[at - 1]).toMatchObject({ id: 'top2a', timerMin: 30 });
    expect(shared[at + 1]).toMatchObject({ id: 'top2b', timerMin: 30, important: false });
    expect(boilMinutes(shared)).toBe(450);
    expect(new Set(shared.map((s) => s.id)).size).toBe(shared.length);
  });

  it('puts the chicken in at the start of the boil, or before the stop step at the half', () => {
    const start = buildTimeline('pork', { porkTotalMin: 300, chickenInPot: { afterMin: chickenInAfterMin(300) } });
    expect(start.map((s) => s.id).slice(3, 6)).toEqual(['heat', 'prep-chicken', 'add-chicken']);
    const half = buildTimeline('pork', { porkTotalMin: 720, chickenInPot: { afterMin: chickenInAfterMin(720) } });
    const at = half.findIndex((s) => s.key === 'addChicken');
    expect(half[at + 1].key).toBe('stopTopping');
    expect(boilMinutes(half)).toBe(720);
  });

  it('leaves the pork timeline as it was without a chicken', () => {
    expect(buildTimeline('pork').some((s) => s.key === 'addChicken')).toBe(false);
  });
});
