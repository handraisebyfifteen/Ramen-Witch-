import { describe, expect, it } from 'vitest';
import { renderToString } from 'react-dom/server';
import { STRINGS } from '../i18n/strings';
import { defaultState } from '../store/store';
import { BowlView } from './BowlView';
import { BookView } from './BookView';
import { CookView } from './CookView';
import { liquidWhenCold, OIL_CHOICES, LIQUID_COLD_CHOICES } from '../data/oils';

const esc = (s: string) => s.replace(/&/g, '&amp;').replace(/'/g, '&#x27;').replace(/"/g, '&quot;').replace(/</g, '&lt;');
describe('a cold soup never takes oil that sets (owner, 2026-11-30)', () => {
  it('only oil drawn into plant oil counts; lard and rendered fat do not', () => {
    expect(LIQUID_COLD_CHOICES.map((x) => x.id)).toEqual(['scallion-oil', 'chili-oil', 'truffle-oil', 'soybean-oil']);
    for (const x of OIL_CHOICES.filter((c) => c.kind === 'animal')) expect(liquidWhenCold(x.method)).toBe(false);
    expect(liquidWhenCold('slow-infusion')).toBe(false);
    expect(liquidWhenCold('infuse')).toBe(true);
  });
});
describe('oil on screens (brief v3.0 section 7.6)', () => {
  for (const lang of ['en', 'ja'] as const) {
    const t = STRINGS[lang];
    it(`${lang}: Bowl has oil after tare/broth, in ml, with a guide and no judgment`, () => {
      const s = defaultState(); s.bowl.tareMode = 'manual';
      const html = renderToString(<BowlView t={t} state={s} />);
      expect(html).toContain(esc(t.oilIntro));
      expect(html).toContain(esc(t.oilOrder));
      expect(html).toContain('value="5"');
      expect(html).toContain(esc(t.teaspoons(1)));
      expect(html).toContain(esc(t.oilGuide('5', '15')));
      expect(html).not.toContain(esc(t.oilBelowGuide));
      expect(html).not.toContain(esc(t.oilAboveGuide));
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
      expect(html).toContain(`10 ml (${esc(t.teaspoons(2))})`);
      expect(html).not.toMatch(/振り|waves/);
    });
    it(`${lang}: oil normally goes in, cold bowls too; zero or outside 5-15 ml gets a note, never a block`, () => {
      expect(t.oilIntro).toMatch(lang === 'ja' ? /冷たい/ : /cold/);
      const none = defaultState(); none.bowl.tareMode = 'manual'; none.bowl.oilMl = 0;
      const html = renderToString(<BowlView t={t} state={none} />);
      expect(html).toContain(esc(t.oilNone));
      expect(html).not.toContain(esc(t.teaspoons(0)));
      const s = defaultState(); s.bowl.tareMode = 'manual';
      s.bowl.oilMl = 2.5;
      expect(renderToString(<BowlView t={t} state={s} />)).toContain(esc(t.oilBelowGuide));
      s.bowl.oilMl = 30;
      const lots = renderToString(<BowlView t={t} state={s} />);
      expect(lots).toContain(esc(t.oilAboveGuide));
      expect(lots).toContain('value="30"');
    });
    it(`${lang}: the tare design screen plans the oil too: which oil, and the amount for the plan (owner, 2026-11-30)`, () => {
      const s = defaultState(); // tareMode 'design', 10 bowls, chicken oil 5 ml
      const html = renderToString(<BowlView t={t} state={s} />);
      expect(html).toContain(esc(t.saltNeedTitle));
      expect(html).toContain(esc(t.oilPlanTitle));
      expect(html).toContain(esc(t.oilChoices['chicken-oil']));
      expect(html).toContain(esc(t.oilKinds.aroma));
      expect(html).toContain(esc(t.coldSoup));
      expect(html).toContain(esc(t.oilBatch(10, '50 ml')));
      expect(html).not.toContain(esc(t.oilOrder));
      expect(html).not.toContain(esc(t.tasteOnce));
    });
    it(`${lang}: a cold soup on a rich animal broth says it sets when chilled`, () => {
      const s = defaultState(); s.bowl.tareMode = 'manual';
      s.bowl = { ...s.bowl, coldSoup: true, oilKind: 'aroma', oilName: 'scallion-oil', oilMethod: 'infuse' };
      s.plan.parts = [{ soup: 'pork', share: 1 }];
      expect(renderToString(<BowlView t={t} state={s} />)).toContain(esc(t.coldRichBroth));
      s.plan.parts = [{ soup: 'niboshi', share: 1 }];
      expect(renderToString(<BowlView t={t} state={s} />)).not.toContain(esc(t.coldRichBroth));
      s.plan.parts = [{ soup: 'pork', share: 1 }]; s.bowl.coldSoup = false;
      expect(renderToString(<BowlView t={t} state={s} />)).not.toContain(esc(t.coldRichBroth));
    });
    it(`${lang}: a cold soup offers only plant oil that stays liquid (owner, 2026-11-30)`, () => {
      const s = defaultState(); s.bowl.tareMode = 'manual';
      const warm = renderToString(<BowlView t={t} state={s} />);
      expect(warm).toContain(esc(t.coldSoup));
      expect(warm).not.toContain(esc(t.coldSoupOil));
      s.bowl = { ...s.bowl, coldSoup: true, oilKind: 'aroma', oilName: 'scallion-oil', oilMethod: 'infuse' };
      const cold = renderToString(<BowlView t={t} state={s} />);
      expect(cold).toContain(esc(t.coldSoupOil));
      expect(cold).toContain('<option value="animal" disabled="">');
      expect(cold).toContain(`<option value="infuse" selected="">${esc(t.oilMethods.infuse)}</option>`);
      for (const m of ['render', 'render-75', 'slow-infusion', 'water-clear']) expect(cold).not.toContain(`<option value="${m}"`);
      expect(cold).not.toContain(esc(t.coldSoupPageNotPlant));
    });
    it(`${lang}: a cold soup with an animal-fat oil page says it sets when cold`, () => {
      const s = defaultState(); s.bowl.tareMode = 'manual';
      s.book.oils = [{ id: 'lard', name: 'lard', kind: 'animal', method: 'render', amountMl: 10 }];
      s.bowl = { ...s.bowl, coldSoup: true, oilId: 'lard' };
      expect(renderToString(<BowlView t={t} state={s} />)).toContain(esc(t.coldSoupPageNotPlant));
    });
  }
});
