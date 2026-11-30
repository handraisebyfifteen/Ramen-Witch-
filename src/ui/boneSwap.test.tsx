import { describe, expect, it } from 'vitest';
import { renderToString } from 'react-dom/server';
import { STRINGS } from '../i18n/strings';
import { defaultState } from '../store/store';
import { boneSwapAtH, canSwapBones, planFromState } from '../store/planFromState';
import { createBackup, parseBackup } from '../engine/backup';
import { porkReverseSchedule } from '../engine/advancedBatch';
import { SoupKey } from '../engine/plan';
import { boilTimerChoices, buildTimeline, chickenPrepLeadMin, Step, totalTimerMin } from '../engine/timeline';
import { METHOD, steamMinutes } from '../data/methods';
import { CookView } from './CookView';
import { PlanView } from './PlanView';
import { fmtWeightG } from './format';

const esc = (s: string) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;').replace(/'/g, '&#x27;');
const boilBefore = (steps: Step[], key: Step['key']) => totalTimerMin(steps.slice(0, steps.findIndex((s) => s.key === key)).filter((s) => s.key === 'boilTopup'));

const swapState = (soup: SoupKey, h: 8 | 12, others: SoupKey[] = []) => {
  const s = defaultState();
  s.plan.parts = [soup, ...others].map((x) => ({ soup: x, share: 1 }));
  s.plan.advanced!.boneSwapAtH = { [soup]: h };
  return s;
};

describe('long boils top up whenever the bones show, with no half-way stop (owner, 2026-12-01)', () => {
  it('pork and paitan boil in one stretch of top-ups to the end', () => {
    for (const soup of ['pork', 'chicken_paitan'] as const) {
      const keys = buildTimeline(soup).map((s) => s.key);
      expect(keys).not.toContain('stopTopping');
      expect(keys.slice(keys.indexOf('heatBoil') + 1, keys.indexOf('strain')).every((k) => k === 'boilTopup')).toBe(true);
    }
    expect(STRINGS.ja.steps.boilTopup.text({ n: 1, of: 8 })).toContain('骨が水から出てきたら、ちょうどかぶるまで水を足します');
    expect(STRINGS.en.steps.boilTopup.text({ n: 1, of: 8 })).toContain('Whenever the bones show, top up water until they are just covered');
  });
});

describe('bone swap: new bones at 8 or 12 hours, 24 hours in all (owner, 2026-12-01)', () => {
  it('pork: the swap at its hour, the blanch reminder one blanch before it, 24 hours of boil', () => {
    const steps = buildTimeline('pork', { boneSwap: { atMin: 480, totalMin: 1440, kg: 2 } });
    expect(totalTimerMin(steps.filter((s) => s.key === 'boilTopup'))).toBe(1440);
    expect(boilBefore(steps, 'swapBones')).toBe(480);
    expect(boilBefore(steps, 'prepSwapBones')).toBe(480 - METHOD.pork.blanchMin);
    expect(steps.find((s) => s.key === 'prepSwapBones')?.params).toEqual({ min: METHOD.pork.blanchMin, steam: false });
    expect(steps.find((s) => s.key === 'swapBones')?.params).toEqual({ n: 8 });
    expect(new Set(steps.map((s) => s.id)).size).toBe(steps.length);
    expect(steps.filter((s) => s.final)).toHaveLength(1);
  });

  it('paitan: steamed and cleaned new bones, ready at the swap', () => {
    const steps = buildTimeline('chicken_paitan', { boneSwap: { atMin: 720, totalMin: 1440, kg: 3 } });
    expect(totalTimerMin(steps.filter((s) => s.key === 'boilTopup'))).toBe(1440);
    expect(boilBefore(steps, 'swapBones')).toBe(720);
    expect(boilBefore(steps, 'prepSwapBones')).toBe(720 - chickenPrepLeadMin('steam', 3));
    expect(steps.find((s) => s.key === 'prepSwapBones')?.params).toEqual({ min: steamMinutes(3), steam: true });
  });

  it('every timer length keeps all 24 hours', () => {
    const choices = boilTimerChoices('pork', { boneSwap: { atMin: 720, totalMin: 1440, kg: 2 } });
    expect(choices.map((c) => c.everyH)).toEqual([1, 2, 3, 6, 12]);
    for (const c of choices) expect(c.timersMin.reduce((a, b) => a + b, 0)).toBe(1440);
  });

  it('the shared pot never swaps', () => {
    const steps = buildTimeline('pork', { porkTotalMin: 720, chickenInPot: { afterMin: 360 }, boneSwap: { atMin: 480, totalMin: 1440 } });
    expect(steps.some((s) => s.key === 'swapBones' || s.key === 'prepSwapBones')).toBe(false);
    expect(totalTimerMin(steps.filter((s) => s.key === 'boilTopup'))).toBe(720);
    const shared = swapState('pork', 8, ['chicken_paitan']);
    shared.plan.sharePot = true;
    expect(boneSwapAtH(shared, 'pork')).toBeUndefined();
    shared.plan.sharePot = false;
    expect(boneSwapAtH(shared, 'pork')).toBe(8);
    expect(canSwapBones(shared, 'chicken_chintan')).toBe(false);
  });

  it('the pork schedule starts 24 hours before the finish', () => {
    const r = porkReverseSchedule({ parts: ['leg'], finishAtMin: 20 * 60, legHeadHours: 12, totalHours: 24 });
    expect(r.calculated && r.totalDurationMin).toBe(1440);
    expect(r.calculated && r.startAtMin).toBe(20 * 60 - 1440);
  });

  for (const lang of ['ja', 'en'] as const) {
    const t = STRINGS[lang];
    it(`${lang}: Plan offers the swap, lists the new bones at the first weight, and drops the 10-14 h input`, () => {
      const s = swapState('pork', 8);
      const html = renderToString(<PlanView t={t} state={s} go={() => {}} />);
      const part = planFromState(s).parts[0].plan.ingredient;
      expect(html).toContain(esc(t.boneSwap));
      expect(html).toContain(esc(t.boneSwapAt(8, 24)));
      expect(html).toContain(esc(t.swapBonesLine(8)));
      expect(part.kind === 'bones' && html.split(esc(fmtWeightG(part.kg * 1000, s.settings.units))).length - 1).toBeGreaterThanOrEqual(2);
      expect(html).not.toContain(esc(t.legHeadHours));
      const off = defaultState();
      off.plan.parts = [{ soup: 'pork', share: 1 }];
      const plain = renderToString(<PlanView t={t} state={off} go={() => {}} />);
      expect(plain).not.toContain(esc(t.swapBonesLine(8)));
      expect(plain).toContain(esc(t.legHeadHours));
    });

    it(`${lang}: Cook reaches the swap at its hour`, () => {
      const s = swapState('pork', 8);
      const ing = planFromState(s).parts[0].plan.ingredient;
      const kg = ing.kind === 'bones' ? ing.kg : 0;
      const steps = buildTimeline('pork', { boilEveryMin: 720, preCook: 'blanch', bonesKg: kg, boneSwap: { atMin: 480, totalMin: 1440, kg } });
      s.cook = { soup: 'pork', index: steps.findIndex((x) => x.key === 'swapBones'), timerStartedAt: null, everyH: 12 };
      expect(renderToString(<CookView t={t} state={s} />)).toContain(esc(t.steps.swapBones.text({ n: 8 })));
    });
  }

  it('a backup keeps the swap; an older backup has none; another hour is refused', () => {
    const s = swapState('pork', 8);
    s.plan.advanced!.boneSwapAtH = { pork: 8, chicken_paitan: 12 };
    const r = parseBackup(createBackup(s));
    expect(r.ok && r.data.plan.advanced?.boneSwapAtH).toEqual({ pork: 8, chicken_paitan: 12 });
    const old = JSON.parse(createBackup(s));
    delete old.data.plan.advanced.boneSwapAtH;
    const o = parseBackup(JSON.stringify(old));
    expect(o.ok && o.data.plan.advanced?.boneSwapAtH).toEqual({});
    old.data.plan.advanced.boneSwapAtH = { pork: 10 };
    expect(parseBackup(JSON.stringify(old)).ok).toBe(false);
  });
});
