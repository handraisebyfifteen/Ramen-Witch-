import { describe, expect, it } from 'vitest';
import { renderToString } from 'react-dom/server';
import { STRINGS } from '../i18n/strings';
import { defaultState } from '../store/store';
import { CookView } from './CookView';

const esc = (s: string) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;').replace(/'/g, '&#x27;');

describe('the cook screen asks the timer length first (owner, 2026-11-30)', () => {
  for (const lang of ['ja', 'en'] as const) {
    const t = STRINGS[lang];
    it(`${lang}: pork asks before the first step, with the choices for its 12-hour boil`, () => {
      const s = defaultState();
      s.plan.parts = [{ soup: 'pork', share: 1 }];
      s.cook = { soup: 'pork', index: 0, timerStartedAt: null, everyH: null };
      const html = renderToString(<CookView t={t} state={s} />);
      expect(html).toContain(esc(t.timerAsk));
      expect(html).toContain(esc(t.timerHalfStop));
      for (const [min, n] of [[60, 12], [120, 6], [180, 4], [360, 2]]) expect(html).toContain(esc(t.timerChoice(t.fmtDuration(min), n, true)));
      expect(html).not.toContain(esc(t.steps.bonesSetup.text({})));
    });

    it(`${lang}: after the pick, the timers run at that length`, () => {
      const s = defaultState();
      s.plan.parts = [{ soup: 'pork', share: 1 }];
      s.plan.advanced!.porkPreCook = 'blanch';
      s.cook = { soup: 'pork', index: 4, timerStartedAt: null, everyH: 2 };
      const html = renderToString(<CookView t={t} state={s} />);
      expect(html).not.toContain(esc(t.timerAsk));
      expect(html).toContain('2:00:00');
    });

    it(`${lang}: seafood never asks, and a cook already under way keeps one-hour timers`, () => {
      const sea = defaultState();
      sea.plan.parts = [{ soup: 'kombu', share: 1 }];
      sea.cook = { soup: 'kombu', index: 0, timerStartedAt: null, everyH: null };
      expect(renderToString(<CookView t={t} state={sea} />)).not.toContain(esc(t.timerAsk));
      const running = defaultState();
      running.cook = { soup: 'chicken_chintan', index: 3, timerStartedAt: null };
      const html = renderToString(<CookView t={t} state={running} />);
      expect(html).not.toContain(esc(t.timerAsk));
      expect(html).toContain('1:00:00');
    });
  }
});
