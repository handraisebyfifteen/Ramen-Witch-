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
    expect(STRINGS.en.tip).toBe('Good broth means pulling everything out of the ingredients until they are spent. Want it richer? Put in more ingredients — the more you use, the richer the soup.');
    expect(STRINGS.ja.tip).toBe('いい出汁とは、素材が出がらしになるまで全部引き出すこと。もっと濃くしたい？ 素材を増やそう——使うほどスープは濃くなる。');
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
    it(`${lang}: after a "too thin" record below the recommended amount, suggests going back to it`, () => {
      const s = defaultState();
      s.plan.parts = [{ soup: 'niboshi', share: 1 }];
      s.book.sessions = [{
        id: 'a', date: '2026-11-21', soup: 'niboshi', richness: 'standard', potName: '', plannedL: 1, actualL: 1, waterL: 1.1,
        brix: null, waterType: 'tap', hardness: null, tasteLevel: 5, toppedUp: false, body: 'thin', usedPerL: 40,
      }];
      const html = renderToString(<PlanView t={t} state={s} go={() => {}} />);
      expect(html).toContain(esc(t.thinLastTime('40 g', '50 g')));
      expect(html).toContain(esc(t.useSuggestion));
      // An approved override is the recommended amount.
      s.book.overrides = { 'dashi:niboshi': 70 };
      s.book.sessions[0].usedPerL = 60;
      expect(renderToString(<PlanView t={t} state={s} go={() => {}} />)).toContain(esc(t.thinLastTime('60 g', '70 g')));
      s.book.overrides = {};
      // At or above the recommended amount: no amount suggestion (owner decision 2026-11-26).
      for (const used of [50, 60]) {
        s.book.sessions[0].usedPerL = used;
        expect(renderToString(<PlanView t={t} state={s} go={() => {}} />)).not.toContain(esc(t.useSuggestion));
      }
      s.book.sessions[0].usedPerL = 40;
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

describe('broth leaves no room for tare (owner decision 2026-11-24)', () => {
  for (const lang of ['en', 'ja'] as const) {
    const t = STRINGS[lang];
    const shellfish = () => {
      const s = defaultState(); s.plan.parts = [{ soup: 'shellfish', share: 1 }];
      s.plan.bowls = 1; s.plan.bowlMl = 350; s.plan.amountsG = { shellfish: 1500 * 0.35 };
      return s;
    };
    it(`${lang}: Bowl shows the broth range and band, never zero waves or the old line`, () => {
      const html = renderToString(<BowlView t={t} state={shellfish()} />);
      expect(html).toContain(esc(t.noTareRoom('0.10', '1.32', t.strengths.regular, t.strengthBands.regular)));
      expect(html).not.toContain(esc(t.tareAmountOf('0 ml', t.shoyu)));
      expect(html).not.toContain('firstCastZero');
      expect(html).not.toContain(esc(t.firstCast));
    });
    it(`${lang}: a no-room broth at 2.0% gets the green warning but is still not a zero-wave instruction`, () => {
      const s = shellfish(); s.plan.amountsG = { shellfish: 800 }; // 2.01% upper at 0.35 L
      const html = renderToString(<BowlView t={t} state={s} />);
      expect(html).toContain('salinity-warning');
      expect(html).toContain(esc(t.warningTwo));
      expect(html).toContain(esc(t.niboshiWarning));
      expect(html).not.toContain(esc(t.tareAmountOf('0 ml', t.shoyu)));
    });
    it(`${lang}: Plan recommends missing inosinate and glutamate and shows no fixed-ratio guidance, never green or less shellfish`, () => {
      const s = shellfish();
      const html = renderToString(<PlanView t={t} state={s} go={() => {}} />);
      expect(html).toContain(esc(t.noTarePlan));
      expect(html).toContain(esc(t.addInosinate));
      expect(html).toContain(esc(t.addGlutamate));
      expect(html).not.toMatch(/3\s*[:：]\s*1/);
      expect(html).not.toMatch(/poison|green|緑/);
      expect(html).not.toMatch(/less shellfish|貝を減ら/);
      // Niboshi carries inosinate, so even a salty niboshi broth does not get this composition note.
      s.plan.parts = [{ soup: 'niboshi', share: 1 }]; s.plan.amountsG = { niboshi: 105 };
      expect(renderToString(<PlanView t={t} state={s} go={() => {}} />)).not.toContain(esc(t.noTarePlan));
      // Chicken mixed into shellfish supplies inosinate and lowers the weighted salinity.
      s.plan.parts = [{ soup: 'shellfish', share: 1 }, { soup: 'chicken_chintan', share: 3 }];
      expect(renderToString(<PlanView t={t} state={s} go={() => {}} />)).not.toContain(esc(t.noTarePlan));
    });
    it(`${lang}: shellfish + shoyu shows the shellfish tip only; it never blocks the choice`, () => {
      const s = shellfish();
      let html = renderToString(<BowlView t={t} state={s} />);
      expect(html).toContain(esc(t.shellfishShoyuTip));
      expect(html).toContain(`value="shoyu"`);
      s.bowl.tareType = 'shio';
      html = renderToString(<BowlView t={t} state={s} />);
      expect(html).not.toContain(esc(t.shellfishShoyuTip));
      s.plan.parts = [{ soup: 'chicken_chintan', share: 1 }]; s.bowl.tareType = 'shoyu';
      expect(renderToString(<BowlView t={t} state={s} />)).not.toContain(esc(t.shellfishShoyuTip));
    });
  }
});
