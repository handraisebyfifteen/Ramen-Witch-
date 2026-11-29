import { describe, expect, it } from 'vitest';
import { renderToString } from 'react-dom/server';
import { STRINGS } from '../i18n/strings';
import { defaultState } from '../store/store';
import { BowlView } from './BowlView';
import { BookView } from './BookView';
import { CookView } from './CookView';

const esc = (s: string) => s.replace(/&/g, '&amp;').replace(/'/g, '&#x27;').replace(/"/g, '&quot;').replace(/</g, '&lt;');
describe('oil on screens (brief v3.0 section 7.6)', () => {
  for (const lang of ['en', 'ja'] as const) {
    const t = STRINGS[lang];
    it(`${lang}: Bowl has required oil after tare/broth, in ml, with a guide and no judgment`, () => {
      const s = defaultState(); s.bowl.tareMode = 'manual';
      const html = renderToString(<BowlView t={t} state={s} />);
      expect(html).toContain(esc(t.oilRequired));
      expect(html).toContain(esc(t.oilOrder));
      expect(html).toContain('value="5"');
      expect(html).toContain(esc(t.oilGuide('5', '10'))); // regular planned tare is around 20 ml
      expect(html).not.toMatch(/oil[^<]*(right|wrong|warning)|油[^<]*(適|警告|正|誤)/i);
    });
    it(`${lang}: chicken/pork cooking days show the fridge method; seafood does not`, () => {
      for (const soup of ['chicken_chintan', 'chicken_paitan', 'pork'] as const) {
        const s = defaultState(); s.cook = { soup, index: 0, timerStartedAt: null };
        expect(renderToString(<CookView t={t} state={s} />)).toContain(esc(t.todayOil));
      }
      const s = defaultState(); s.cook = { soup: 'niboshi', index: 0, timerStartedAt: null };
      const seafood = renderToString(<CookView t={t} state={s} />);
      expect(seafood).not.toContain(esc(t.todayOil));
      expect(seafood).toContain(esc(t.otherOilMethods));
    });
    it(`${lang}: seafood Bowl does not offer taking oil from today's broth`, () => {
      const s = defaultState(); s.plan.parts = [{ soup: 'niboshi', share: 1 }]; s.bowl.tareMode = 'manual';
      const html = renderToString(<BowlView t={t} state={s} />);
      expect(html).not.toContain(esc(t.oilMethods['from-broth']));
      expect(html).toContain(esc(t.oilMethods.render));
    });
    it(`${lang}: Recipe Book has oil pages`, () => {
      const s = defaultState();
      s.book.oils = [{ id: 'o', name: 'my oil', kind: 'aroma', method: 'infuse', amountMl: 10 }];
      const html = renderToString(<BookView t={t} state={s} />);
      expect(html).toContain(esc(t.oilPages));
      expect(html).toContain('my oil');
      expect(html).toContain(`2 ${t.waves}`);
    });
  }
});
