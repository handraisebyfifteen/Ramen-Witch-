import { describe, expect, it } from 'vitest';
import { renderToString } from 'react-dom/server';
import { STEAM, steamMinutes } from '../data/methods';
import { createBackup, parseBackup } from '../engine/backup';
import { buildTimeline, chickenPrepLeadMin, totalTimerMin } from '../engine/timeline';
import { STRINGS } from '../i18n/strings';
import { defaultState } from '../store/store';
import { AppState } from '../store/types';
import { AdvancedBatchOptions } from './AdvancedBatchOptions';
import { CookView } from './CookView';

const esc = (x: string) => x.replace(/'/g, '&#x27;').replace(/&(?!#x27;)/g, '&amp;');
const ids = (soup: 'pork' | 'chicken_paitan', opts: Parameters<typeof buildTimeline>[1] = {}) => buildTimeline(soup, opts).map((s) => s.id);
const withParts = (...soups: AppState['plan']['parts'][number]['soup'][]): AppState => {
  const s = defaultState();
  s.plan.parts = soups.map((soup) => ({ soup, share: 1 }));
  return s;
};

describe('steaming (owner, 2026-11-30)', () => {
  it('steams 15 minutes, or 20 from 10 kg of bones, turning the bones over at 10', () => {
    expect(steamMinutes(9.9)).toBe(15);
    expect(steamMinutes(10)).toBe(20);
    const small = buildTimeline('pork', { preCook: 'steam', bonesKg: 4 });
    expect(small.slice(0, 3).map((s) => [s.key, s.timerMin])).toEqual([['steamStart', STEAM.flipAtMin], ['steamFlip', undefined], ['steamFinish', 5]]);
    expect(buildTimeline('pork', { preCook: 'steam', bonesKg: 12 })[2].timerMin).toBe(10);
  });

  it('pork blanches by default; steamed pork is rinsed, then goes into the pot', () => {
    expect(ids('pork').slice(0, 4)).toEqual(['setup', 'blanch', 'discard', 'heat']);
    expect(ids('pork', { preCook: 'steam' }).slice(0, 6)).toEqual(['steam1', 'flip', 'steam2', 'rinse', 'setup', 'heat']);
    expect(totalTimerMin(buildTimeline('pork', { preCook: 'steam' }))).toBe(15 + 480);
  });

  it('chicken paitan steams by default; either way the innards come out after the bones are cooked', () => {
    expect(ids('chicken_paitan').slice(0, 6)).toEqual(['steam1', 'flip', 'steam2', 'clean', 'setup', 'heat']);
    expect(ids('chicken_paitan', { preCook: 'blanch' }).slice(0, 4)).toEqual(['blanch', 'clean', 'setup', 'heat']);
    expect(buildTimeline('chicken_paitan', { preCook: 'blanch' })[0]).toMatchObject({ key: 'blanchChicken', timerMin: 5 });
  });

  it('reminds the cook to clean the chicken before it goes into a shared pot', () => {
    const steps = buildTimeline('pork', { chickenInPot: { afterMin: 360, chickenKg: 3 } });
    const prep = steps.findIndex((s) => s.key === 'prepChicken');
    const add = steps.findIndex((s) => s.key === 'addChicken');
    expect(prep).toBeLessThan(add);
    expect(steps[prep].params).toEqual({ min: 15, steam: true });
    const heat = steps.findIndex((s) => s.key === 'heatBoil');
    expect(totalTimerMin(steps.slice(heat, prep))).toBe(360 - chickenPrepLeadMin('steam', 3));
    const blanched = buildTimeline('pork', { chickenInPot: { afterMin: 360, preCook: 'blanch' } });
    expect(blanched.find((s) => s.key === 'prepChicken')?.params).toEqual({ min: 5, steam: false });
  });
});

describe('the scum comes out first (owner, 2026-11-30)', () => {
  for (const [lang, word] of [['en', /blanch or the steaming/], ['ja', /下ゆでや蒸し/]] as const) {
    it(`${lang}: the rolling boil after it asks only for a light skim`, () => {
      const t = STRINGS[lang];
      expect(t.steps.heatBoil.text({})).toMatch(word);
      for (const key of ['blanch', 'blanchChicken', 'steamStart'] as const) expect(t.steps[key].text({ min: 10, of: 15 })).toMatch(lang === 'en' ? /scum/ : /アク/);
    });
  }
});

describe('the bone prep choice on screen', () => {
  for (const lang of ['en', 'ja'] as const) {
    const t = STRINGS[lang];
    it(`${lang}: one choice per bone witch, with the steaming guide when steaming`, () => {
      const s = withParts('pork', 'chicken_paitan');
      const html = renderToString(<AdvancedBatchOptions t={t} state={s} />);
      expect(html).toContain(esc(t.preCookPork));
      expect(html).toContain(esc(t.preCookChicken));
      expect(html).toContain(esc(t.steamGuide(15, 20, 10, 10)));
      const pork = renderToString(<AdvancedBatchOptions t={t} state={withParts('pork')} />);
      expect(pork).not.toContain(esc(t.preCookChicken));
      expect(pork).not.toContain(esc(t.steamGuide(15, 20, 10, 10)));
    });

    it(`${lang}: chicken paitan cooks from the steamer`, () => {
      const s = withParts('chicken_paitan');
      s.cook = { soup: 'chicken_paitan', index: 0, timerStartedAt: null, everyH: 1 }; // timers already picked
      expect(renderToString(<CookView t={t} state={s} />)).toContain(esc(t.steps.steamStart.text({ min: 10, of: 15 })));
    });
  }
});

describe('backup keeps the bone prep', () => {
  it('round trips, gives older backups the defaults, and refuses an unknown method', () => {
    const s = defaultState();
    s.plan.advanced = { ...s.plan.advanced!, porkPreCook: 'steam', chickenPreCook: 'blanch' };
    const r = parseBackup(createBackup(s));
    expect(r.ok && r.data.plan.advanced?.porkPreCook === 'steam' && r.data.plan.advanced?.chickenPreCook === 'blanch').toBe(true);
    const old = JSON.parse(createBackup(defaultState()));
    delete old.data.plan.advanced.porkPreCook;
    delete old.data.plan.advanced.chickenPreCook;
    const o = parseBackup(JSON.stringify(old));
    expect(o.ok && o.data.plan.advanced?.porkPreCook === 'blanch' && o.data.plan.advanced?.chickenPreCook === 'steam').toBe(true);
    old.data.plan.advanced.porkPreCook = 'boil';
    expect(parseBackup(JSON.stringify(old)).ok).toBe(false);
  });
});
