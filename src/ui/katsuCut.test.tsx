import { describe, expect, it } from 'vitest';
import { renderToString } from 'react-dom/server';
import { STRINGS } from '../i18n/strings';
import { defaultState } from '../store/store';
import { METHOD } from '../data/methods';
import { buildTimeline } from '../engine/timeline';
import { CookView } from './CookView';
import { PlanView } from './PlanView';

const esc = (x: string) => x.replace(/'/g, '&#x27;');
const K = METHOD.katsuobushi;

describe('katsuobushi: thin or thick-cut is a visible choice (owner, 2026-11-30)', () => {
  for (const lang of ['en', 'ja'] as const) {
    const t = STRINGS[lang];
    it(`${lang}: Plan and Cook both offer the cut with its method`, () => {
      const s = defaultState();
      s.plan.parts = [{ soup: 'katsuobushi', share: 1 }];
      const plan = renderToString(<PlanView t={t} state={s} go={() => {}} />);
      expect(plan).toContain(`<option value="thin" selected="">${esc(t.katsuCuts.thin(K.thinMin))}</option>`);
      expect(plan).toContain(esc(t.katsuCuts.thick(K.thickLowMin)));
      expect(t.katsuCuts.thin(K.thinMin)).not.toMatch(/85/); // into boiling water since 2026-11-30
      s.cook = { soup: 'katsuobushi', index: 0, timerStartedAt: null };
      s.plan.thickCut = true;
      const cook = renderToString(<CookView t={t} state={s} />);
      expect(cook).toContain(`<option value="thick" selected="">`);
      expect(cook).toContain(esc(t.steps.kfHeat.text({})));
      s.cook.index = 1;
      const later = renderToString(<CookView t={t} state={s} />);
      expect(later).toContain(esc(t.steps.kfThickLow.text({ min: K.thickLowMin })));
      expect(later).toMatch(/<select disabled="">/);
    });
  }
  it('thick-cut: in at the boil, 5 minutes on low heat, heat off and steep until it cools, then strain', () => {
    expect(buildTimeline('katsuobushi', { thickCutKatsuobushi: true, finishedL: 2 }).map((x) => [x.key, x.timerMin])).toEqual([
      ['kfHeat', undefined], ['kfThickLow', 5], ['kfCoolSmall', undefined], ['kfStrain', undefined],
    ]);
    expect(STRINGS.ja.steps.kfCoolSmall.text({})).toMatch(/火を止めます。.*冷まし/);
  });
});
