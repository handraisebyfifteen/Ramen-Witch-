import { describe, expect, it } from 'vitest';
import { STRINGS } from '../i18n/strings';
import { boilTimerChoices, buildTimeline, totalTimerMin } from './timeline';

const boil = (steps: ReturnType<typeof buildTimeline>) => steps.filter((s) => ['holdChintan', 'boilTopup', 'boilReduce'].includes(s.key));

describe('long-boil timer length, picked before cooking (owner, 2026-11-30)', () => {
  it('a 12-hour pork boil: 1 h × 12, 2 h × 6, 3 h × 4, 6 h × 2; 12 h is the same as 6 h because of the half stop', () => {
    const choices = boilTimerChoices('pork', { porkTotalMin: 720 });
    expect(choices).toEqual([
      { everyH: 1, timersMin: Array(12).fill(60) },
      { everyH: 2, timersMin: Array(6).fill(120) },
      { everyH: 3, timersMin: Array(4).fill(180) },
      { everyH: 6, timersMin: [360, 360] },
    ]);
  });

  it('chintan and paitan offer only the lengths that change the timers', () => {
    expect(boilTimerChoices('chicken_chintan').map((c) => c.timersMin)).toEqual([[60, 60, 60, 60], [120, 120], [180, 60], [240]]);
    expect(boilTimerChoices('chicken_paitan').map((c) => c.timersMin)).toEqual([Array(6).fill(60), [120, 60, 120, 60], [180, 180]]);
    for (const soup of ['katsuobushi', 'kombu', 'shellfish', 'niboshi'] as const) expect(boilTimerChoices(soup)).toEqual([]);
  });

  it('the total time and the half stop never move, whatever the length', () => {
    for (const soup of ['chicken_chintan', 'chicken_paitan', 'pork'] as const) {
      const base = buildTimeline(soup);
      for (const everyH of [1, 2, 3, 6, 12]) {
        const steps = buildTimeline(soup, { boilEveryMin: everyH * 60 });
        expect(totalTimerMin(steps)).toBe(totalTimerMin(base));
        const stop = steps.findIndex((s) => s.key === 'stopTopping');
        if (soup !== 'chicken_chintan') expect(totalTimerMin(boil(steps.slice(0, stop)))).toBe(totalTimerMin(boil(base)) / 2);
      }
    }
  });

  it('the default is still one hour per timer', () => {
    expect(buildTimeline('pork', { porkTotalMin: 720 })).toEqual(buildTimeline('pork', { porkTotalMin: 720, boilEveryMin: 60 }));
  });

  it('a longer timer names the hours it covers', () => {
    const steps = boil(buildTimeline('pork', { porkTotalMin: 720, boilEveryMin: 120 }));
    expect(steps[1].params).toEqual({ n: 3, to: 4, of: 12 });
    expect(STRINGS.ja.steps.boilTopup.text(steps[1].params ?? {})).toMatch(/^12時間中の3〜4時間目。/);
    expect(STRINGS.en.steps.boilTopup.text(steps[1].params ?? {})).toMatch(/^Hours 3–4 of 12\./);
    const hourly = boil(buildTimeline('pork', { porkTotalMin: 720 }));
    expect(STRINGS.ja.steps.boilTopup.text(hourly[2].params ?? {})).toMatch(/^12時間中の3時間目。/);
    expect(STRINGS.en.steps.boilTopup.text(hourly[2].params ?? {})).toMatch(/^Hour 3 of 12\./);
  });

  it('the shared pot still adds the chicken at its minute inside a long timer', () => {
    const steps = buildTimeline('pork', { porkTotalMin: 720, boilEveryMin: 360, chickenInPot: { afterMin: 120, chickenKg: 1 } });
    const at = steps.findIndex((s) => s.key === 'addChicken');
    expect(totalTimerMin(steps.slice(steps.findIndex((s) => s.id === 'heat'), at))).toBe(120);
  });
});
