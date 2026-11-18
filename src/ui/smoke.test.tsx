import { describe, expect, it } from 'vitest';
import { renderToString } from 'react-dom/server';
import { STRINGS } from '../i18n/strings';
import { defaultState } from '../store/store';
import { BookView } from './BookView';
import { BowlView } from './BowlView';
import { ChashuView } from './ChashuView';
import { CookView } from './CookView';
import { GuestsView } from './GuestsView';
import { PlanView } from './PlanView';
import { SettingsView } from './SettingsView';
import { SOUP_KEYS } from '../engine/plan';
import { buildTimeline } from '../engine/timeline';

describe('views render without crashing (both languages, every soup)', () => {
  for (const lang of ['en', 'ja'] as const) {
    const t = STRINGS[lang];
    it(lang, () => {
      for (const soup of SOUP_KEYS) {
        const s = defaultState();
        s.settings.lang = lang;
        s.plan.parts = [{ soup, share: 1 }, ...(soup === 'kombu' ? [] : [{ soup: 'kombu' as const, share: 1 }])];
        s.cook = { soup, index: 0, timerStartedAt: null };
        expect(renderToString(<PlanView t={t} state={s} go={() => {}} />)).toContain('card');
        expect(renderToString(<CookView t={t} state={s} />).length).toBeGreaterThan(50);
        s.cook.index = buildTimeline(soup).length;
        expect(renderToString(<CookView t={t} state={s} />)).toContain(t.record);
        expect(renderToString(<BowlView t={t} state={s} />).length).toBeGreaterThan(50);
      }
      const s = defaultState();
      s.settings.region = 'JP';
      for (const v of [<ChashuView t={t} state={s} />, <BookView t={t} state={s} />, <GuestsView t={t} />, <SettingsView t={t} state={s} />])
        expect(renderToString(v).length).toBeGreaterThan(50);
      s.settings.region = null;
      expect(renderToString(<ChashuView t={t} state={s} />)).toContain(t.confirm);
    });
  }
});
