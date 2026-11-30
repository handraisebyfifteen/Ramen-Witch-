import { describe, expect, it } from 'vitest';
import { buildTimeline, Step, totalTimerMin } from './timeline';
import { METHOD } from '../data/methods';
import { STRINGS } from '../i18n/strings';
import { renderToString } from 'react-dom/server';
import { defaultState } from '../store/store';
import { CookView } from '../ui/CookView';
import { createBackup, parseBackup } from './backup';

const esc = (x: string) => x.replace(/'/g, '&#x27;');

const boil = (steps: Step[]) => steps.filter((s) => s.key === 'boilTopup' || s.key === 'boilReduce' || s.key === 'holdChintan');

describe('long boils: the cook chooses how often the timer rings (owner, 2026-11-30)', () => {
  it('not chosen: one timer per stage, never one per hour', () => {
    const pork = boil(buildTimeline('pork', { porkTotalMin: 12 * 60 }));
    expect(pork.map((s) => [s.key, s.timerMin])).toEqual([['boilTopup', 360], ['boilReduce', 360]]);
    expect(boil(buildTimeline('chicken_chintan')).map((s) => s.timerMin)).toEqual([METHOD.chintan.minutes]);
    expect(boil(buildTimeline('chicken_paitan')).map((s) => s.timerMin)).toEqual([METHOD.paitan.minutes / 2, METHOD.paitan.minutes / 2]);
  });
  it('every 2 hours on a 12-hour pork boil: three timers before the stop, three after, each saying its hours', () => {
    const steps = buildTimeline('pork', { porkTotalMin: 12 * 60, checkEveryH: 2 });
    const b = boil(steps);
    expect(b.map((s) => s.timerMin)).toEqual([120, 120, 120, 120, 120, 120]);
    expect(b[0].params).toMatchObject({ from: 0, to: 2, of: 12 });
    expect(b[3].params).toMatchObject({ from: 6, to: 8, of: 12 });
    expect(steps.findIndex((s) => s.key === 'stopTopping')).toBe(steps.indexOf(b[3]) - 1);
  });
  it('an interval that does not divide the stage leaves a shorter last timer; no minute is lost', () => {
    expect(boil(buildTimeline('pork', { porkTotalMin: 12 * 60, checkEveryH: 4 })).map((s) => s.timerMin)).toEqual([240, 120, 240, 120]);
    const odd = buildTimeline('pork', { porkTotalMin: 11 * 60, checkEveryH: 3 });
    expect(boil(odd).map((s) => s.timerMin)).toEqual([180, 150, 180, 150]);
    expect(boil(odd)[1].params).toMatchObject({ from: 3, to: 5.5, of: 11 });
    for (const every of [undefined, 0, 1, 2, 3, 4]) {
      expect(totalTimerMin(boil(buildTimeline('pork', { porkTotalMin: 13.5 * 60, checkEveryH: every })))).toBe(13.5 * 60);
    }
  });
  it('the step text names the hours it covers', () => {
    expect(STRINGS.ja.steps.boilTopup.text({ from: 0, to: 2, of: 12 })).toMatch(/^全12時間のうち0〜2時間。/);
    expect(STRINGS.en.steps.boilTopup.text({ from: 0, to: 2, of: 12 })).toMatch(/^Hours 0 to 2 of 12\./);
  });
});

describe('the Cook tab asks how often the long-boil timer rings', () => {
  for (const lang of ['en', 'ja'] as const) {
    const t = STRINGS[lang];
    it(`${lang}: asked before the boil, kept once it starts`, () => {
      const s = defaultState();
      s.plan.parts = [{ soup: 'pork', share: 1 }];
      s.cook = { soup: 'pork', index: 0, timerStartedAt: null };
      const ask = renderToString(<CookView t={t} state={s} />);
      expect(ask).toContain('card boil-every ask');
      expect(ask).toContain(esc(t.boilEveryAsk('12'))); // the default pork schedule boils 12 hours
      expect(ask).toContain(esc(t.boilEveryUnset));
      s.plan.checkEveryH = 2;
      const chosen = renderToString(<CookView t={t} state={s} />);
      expect(chosen).toContain(`<option value="2" selected="">${esc(t.boilEveryOption(2))}</option>`);
      expect(chosen).not.toContain('boil-every ask');
      const steps = buildTimeline('pork', { checkEveryH: 2 });
      s.cook = { soup: 'pork', index: steps.findIndex((x) => x.key === 'boilTopup') + 1, timerStartedAt: null };
      const started = renderToString(<CookView t={t} state={s} />);
      expect(started).toContain(esc(t.boilEveryLocked));
      expect(started).toMatch(/<select disabled="">/);
    });
  }
  it('a short broth has no such question', () => {
    const s = defaultState();
    s.plan.parts = [{ soup: 'niboshi', share: 1 }];
    s.cook = { soup: 'niboshi', index: 0, timerStartedAt: null };
    expect(renderToString(<CookView t={STRINGS.ja} state={s} />)).not.toContain('boil-every');
  });
  it('the choice goes through a backup; an unknown spacing is refused', () => {
    const s = defaultState(); s.plan.checkEveryH = 3;
    const r = parseBackup(createBackup(s));
    expect(r.ok && r.data.plan.checkEveryH).toBe(3);
    const j = JSON.parse(createBackup(s)); j.data.plan.checkEveryH = 5;
    expect(parseBackup(JSON.stringify(j)).ok).toBe(false);
  });
});
