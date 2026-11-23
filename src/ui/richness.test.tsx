import { describe, expect, it } from 'vitest';
import { renderToString } from 'react-dom/server';
import { STRINGS } from '../i18n/strings';
import { defaultState } from '../store/store';
import { pickLevel } from '../store/bowl';
import { BowlSnapshot } from '../store/types';
import { BowlView } from './BowlView';
import { PlanView } from './PlanView';

const esc = (s: string) => s.replace(/&/g, '&amp;').replace(/'/g, '&#x27;').replace(/"/g, '&quot;').replace(/</g, '&lt;');
const snap: BowlSnapshot = {
  tareType: 'shoyu', tarePct: 16, bowlG: 350, castMl: 20, castG: 23, topOk: true, topMl: 0, topG: 0,
  capped: false, checkTarePage: false, soupLow: 0, soupHigh: 0,
};

describe('core tip (brief 13)', () => {
  it('uses the full text in both languages', () => {
    expect(STRINGS.en.tip).toBe('Good soup means pulling everything out of the ingredients until they are spent. Want it richer? Put in more ingredients — the more you use, the richer the soup. Water plays a small part too: soft water suits kombu and bonito.');
    expect(STRINGS.ja.tip).toBe('いいスープとは、素材が出がらしになるまで全部引き出すこと。もっと濃くしたい？ 素材を増やそう——使うほどスープは濃くなる。水も少しだけ関係する：軟水は昆布と鰹節に合う。');
  });
});

describe('plan screen', () => {
  for (const lang of ['en', 'ja'] as const) {
    const t = STRINGS[lang];
    it(`${lang}: shows the core message, the amount input, and "above rich" for a large amount`, () => {
      const s = defaultState();
      s.plan.parts = [{ soup: 'pork', share: 1 }];
      s.plan.bowls = 10; s.plan.bowlMl = 350; // 3.5 L
      s.plan.amountsG = { pork: 10_500 }; // 3 kg/L
      const html = renderToString(<PlanView t={t} state={s} go={() => {}} />);
      expect(html).toContain(esc(t.moreIsRicher));
      expect(html).toContain(esc(t.amountLabel('kg')));
      expect(html).toContain('value="10.5"');
      expect(html).toContain(esc(t.levelNow(t.levelNames['above-rich'])));
      expect(html).toContain(esc(t.expectedBrixText((3 / 0.12).toFixed(1))));
      expect(html).toContain(esc(t.resetAmount));
    });
    it(`${lang}: after a "too thin" record, suggests more per liter`, () => {
      const s = defaultState();
      s.plan.parts = [{ soup: 'niboshi', share: 1 }];
      s.book.sessions = [{
        id: 'a', date: '2026-11-21', soup: 'niboshi', richness: 'standard', potName: '', plannedL: 1, actualL: 1, waterL: 1.1,
        brix: null, waterType: 'tap', hardness: null, tasteLevel: 5, toppedUp: false, body: 'thin', usedPerL: 50,
      }];
      const html = renderToString(<PlanView t={t} state={s} go={() => {}} />);
      expect(html).toContain(esc(t.thinLastTime('60 g')));
      s.book.sessions[0].body = 'right';
      expect(renderToString(<PlanView t={t} state={s} go={() => {}} />)).not.toContain(esc(t.useSuggestion));
    });
  }
});

describe('bowl screen: salt is not richness (brief 7.3)', () => {
  for (const lang of ['en', 'ja'] as const) {
    const t = STRINGS[lang];
    it(`${lang}: shown after level 5 only`, () => {
      for (const level of [1, 2, 3, 4, 5] as const) {
        const html = renderToString(<BowlView t={t} state={pickLevel(defaultState(), level, snap)} />);
        expect(html.includes(esc(t.saltNotRichness))).toBe(level === 5);
      }
    });
  }
});

describe('a salty broth (review item 22)', () => {
  for (const lang of ['en', 'ja'] as const) {
    const t = STRINGS[lang];
    it(`${lang}: the bowl screen shows zero waves and the taste check, not "not calculated"`, () => {
      const s = defaultState();
      s.plan.parts = [{ soup: 'shellfish', share: 1 }];
      s.plan.bowls = 1; s.plan.bowlMl = 350;
      s.plan.amountsG = { shellfish: 1500 * 0.35 }; // 1.32% broth
      const html = renderToString(<BowlView t={t} state={s} />);
      expect(html).not.toContain(esc(t.notCalculated));
      expect(html).toContain(esc(t.wavesOf('0', t.shoyu)));
      expect(html).toContain(esc(t.firstCastZero));
      expect(html).toContain(esc(t.tasteOnce));
    });
    it(`${lang}: the plan screen shows a plain note, not a cap and not green`, () => {
      const s = defaultState();
      s.plan.parts = [{ soup: 'niboshi', share: 1 }];
      s.plan.bowls = 1; s.plan.bowlMl = 350;
      s.plan.amountsG = { niboshi: 300 * 0.35 }; // 1.2%
      const html = renderToString(<PlanView t={t} state={s} go={() => {}} />);
      expect(html).toContain(esc(t.brothSalty('1.20')));
      expect(html).toContain('value="105"'); // the typed amount stays
      expect(html).not.toMatch(/poison|green/);
      s.plan.amountsG = {};
      expect(renderToString(<PlanView t={t} state={s} go={() => {}} />)).not.toContain(esc(t.brothSalty('0.20')));
    });
  }
});
