import { describe, expect, it } from 'vitest';
import { renderToString } from 'react-dom/server';
import { STRINGS } from '../i18n/strings';
import { defaultState } from '../store/store';
import { CookView } from './CookView';
import { PlanView } from './PlanView';

describe('shellfish is lifted out at the boil, with no timed hold (owner, 2026-11-30)', () => {
  for (const lang of ['ja', 'en'] as const) {
    const t = STRINGS[lang];
    it(`${lang}: the character select says the shellfish has no timer, not zero minutes`, () => {
      const s = defaultState();
      s.plan.parts = [{ soup: 'shellfish', share: 1 }];
      const html = renderToString(<PlanView t={t} state={s} go={() => {}} />);
      expect(html).toContain(t.csNoTimer);
      expect(html).not.toContain(t.fmtDuration(0));
    });
    it(`${lang}: the cook screen's second shellfish step is the lift-out, with the heat reminder`, () => {
      const s = defaultState();
      s.plan.parts = [{ soup: 'shellfish', share: 1 }];
      s.cook = { soup: 'shellfish', index: 1, timerStartedAt: null };
      const html = renderToString(<CookView t={t} state={s} />);
      expect(html).toContain(t.steps.shOpen.text({}));
      expect(html).toContain(t.ghostHeat);
    });
  }
});
