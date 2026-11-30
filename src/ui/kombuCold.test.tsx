import { describe, expect, it } from 'vitest';
import { renderToString } from 'react-dom/server';
import { STRINGS } from '../i18n/strings';
import { defaultState } from '../store/store';
import { planFromState } from '../store/planFromState';
import { createBackup, parseBackup } from '../engine/backup';
import { buildTimeline, totalTimerMin } from '../engine/timeline';
import { CookView } from './CookView';
import { PlanView } from './PlanView';

const esc = (s: string) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;').replace(/'/g, '&#x27;');

const kombuState = (method: 'heat' | 'cold') => {
  const s = defaultState();
  s.plan.parts = [{ soup: 'kombu', share: 1 }];
  s.plan.advanced!.kombuMethod = method;
  return s;
};

describe('cold-soak kombu: overnight in the fridge, no heat (owner, 2026-12-01)', () => {
  it('the steps: soak overnight, take the kombu out; no timer, no heat, no replacement kombu', () => {
    const steps = buildTimeline('kombu', { kombuMethod: 'cold', kombuReplacementAmountsG: [10, 10] });
    expect(steps.map((s) => s.key)).toEqual(['kbColdSoak', 'kbColdRemove']);
    expect(totalTimerMin(steps)).toBe(0);
    expect(steps.some((s) => s.ghost === 'heat')).toBe(false);
    expect(steps[steps.length - 1].final).toBe(true);
    expect(buildTimeline('kombu').map((s) => s.key)).toEqual(['kbSoak', 'kbRemove', 'kbStrainCool']);
  });

  it('the amount stays the kombu amount, and replacement kombu does not count in a cold soak', () => {
    const heat = kombuState('heat');
    const cold = kombuState('cold');
    expect(planFromState(cold).parts[0].plan.perL).toBe(planFromState(heat).parts[0].plan.perL);
    expect(planFromState(cold).soupSalinity).toEqual(planFromState(heat).soupSalinity);
    cold.plan.advanced!.kombuReplacementAmountsG = [10];
    expect(planFromState(cold).parts[0].plan.perL).toBe(planFromState(heat).parts[0].plan.perL);
  });

  for (const lang of ['ja', 'en'] as const) {
    const t = STRINGS[lang];
    it(`${lang}: the heated step no longer offers the overnight soak on the side`, () => {
      expect(t.steps.kbSoak.text({ tempC: 60, min: 60 })).not.toMatch(lang === 'ja' ? /一晩/ : /overnight/);
    });

    it(`${lang}: Plan offers the method; the cold soak hides replacement kombu`, () => {
      const cold = renderToString(<PlanView t={t} state={kombuState('cold')} go={() => {}} />);
      expect(cold).toContain(esc(t.kombuMethods.cold));
      expect(cold).toContain(esc(t.kombuColdGuide));
      expect(cold).not.toContain(esc(t.kombuReplacement));
      const heat = renderToString(<PlanView t={t} state={kombuState('heat')} go={() => {}} />);
      expect(heat).toContain(esc(t.kombuReplacement));
      expect(heat).not.toContain(esc(t.kombuColdGuide));
    });

    it(`${lang}: Cook walks the cold-soak steps`, () => {
      const s = kombuState('cold');
      s.cook = { soup: 'kombu', index: 0, timerStartedAt: null, everyH: null };
      expect(renderToString(<CookView t={t} state={s} />)).toContain(esc(t.steps.kbColdSoak.text({})));
      s.cook = { soup: 'kombu', index: 1, timerStartedAt: null, everyH: null };
      expect(renderToString(<CookView t={t} state={s} />)).toContain(esc(t.steps.kbColdRemove.text({})));
    });
  }

  it('a backup keeps the method, and an older backup without it reads as the heated method', () => {
    const r = parseBackup(createBackup(kombuState('cold')));
    expect(r.ok && r.data.plan.advanced?.kombuMethod).toBe('cold');
    const old = JSON.parse(createBackup(kombuState('cold')));
    delete old.data.plan.advanced.kombuMethod;
    const o = parseBackup(JSON.stringify(old));
    expect(o.ok && o.data.plan.advanced?.kombuMethod).toBe('heat');
  });
});
