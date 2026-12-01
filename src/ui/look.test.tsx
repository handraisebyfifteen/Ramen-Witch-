import { describe, expect, it } from 'vitest';
import { renderToString } from 'react-dom/server';
import { STRINGS } from '../i18n/strings';
import { defaultState } from '../store/store';
import { buildTimeline, visibleSteps } from '../engine/timeline';
import { BookView } from './BookView';
import { BowlView } from './BowlView';
import { ChashuView } from './ChashuView';
import { CookView } from './CookView';
import { PlanView } from './PlanView';
import { TareView } from './TareView';
import { WITCH_ART } from './art';
import { PRISM } from './MagicCircle';
import { CONFETTI_COLORS, CONFETTI_PRISM } from './Confetti';
import stylesSrc from './styles.css?raw';

// Owner, 2026-12-01: the review fixes 1-5 and the new look.
const esc = (s: string) => s.replace(/&/g, '&amp;').replace(/'/g, '&#x27;').replace(/"/g, '&quot;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
const count = (html: string, s: string) => html.split(esc(s)).length - 1;

describe('look and flow (owner, 2026-12-01)', () => {
  for (const lang of ['ja', 'en'] as const) {
    const t = STRINGS[lang];

    it(`${lang}: the cooking step comes before the notes, with the witch's line at Standard assist`, () => {
      const s = defaultState();
      s.settings.assist = 'standard';
      s.cook = { soup: 'chicken_chintan', index: 0, timerStartedAt: null, everyH: 1 };
      const html = renderToString(<CookView t={t} state={s} />);
      const step = html.indexOf('step-card');
      expect(step).toBeGreaterThan(-1);
      expect(step).toBeLessThan(html.indexOf(esc(t.cookNotes)));
      expect(step).toBeLessThan(html.indexOf(esc(t.otherOilMethods)));
      expect(html).toContain(esc(t.steps.bonesSetup.line));
      expect(html).toContain(`src="${WITCH_ART.chicken.src}"`);
    });

    it(`${lang}: the step count matches the step list, and the progress shows once`, () => {
      const steps = buildTimeline('chicken_chintan', { boilEveryMin: 60 });
      for (const assist of ['standard', 'full'] as const) {
        const shown = visibleSteps(steps, assist);
        expect(shown.length).toBeLessThanOrEqual(steps.length);
        const s = defaultState();
        s.settings.assist = assist;
        s.cook = { soup: 'chicken_chintan', index: 0, timerStartedAt: null, everyH: 1 };
        const html = renderToString(<CookView t={t} state={s} />);
        expect(html).toContain(esc(t.stepOf(1, shown.length)));
        expect((html.match(/<ol class="route">([\s\S]*?)<\/ol>/)?.[1].match(/<li/g) ?? []).length).toBe(shown.length);
        // One cauldron: its aria-label and its caption. The extra progress line under it is gone.
        expect(count(html, t.progress)).toBe(2);
        // A hidden step (a later hour of the boil) counts as part of the step before it.
        const hidden = steps.findIndex((x) => !shown.includes(x));
        if (assist === 'standard' && hidden > 0) {
          s.cook.index = hidden;
          const before = shown.filter((x) => steps.indexOf(x) <= hidden).length;
          expect(renderToString(<CookView t={t} state={s} />)).toContain(esc(t.stepOf(before, shown.length)));
        }
      }
    });

    it(`${lang}: empty screens have a witch and a line`, () => {
      const s = defaultState();
      s.cook = { soup: null, index: 0, timerStartedAt: null };
      const cook = renderToString(<CookView t={t} state={s} />);
      expect(cook).toContain(esc(t.emptyLines.cook));
      expect(cook).toContain('class="bubble"');
      const book = renderToString(<BookView t={t} state={s} />);
      expect(book).toContain(esc(t.emptyLines.book));
      s.settings.region = null;
      const chashu = renderToString(<ChashuView t={t} state={s} />);
      expect(chashu).toContain(esc(t.emptyLines.chashu));
      expect(chashu).toContain(`src="${WITCH_ART.pork.src}"`);
    });

    it(`${lang}: a saved record takes the empty line away`, () => {
      const s = defaultState();
      s.book.sessions = [{
        id: 'a', date: '2026-12-01', soup: 'kombu', richness: 'standard', potName: '', plannedL: 1, actualL: 1, waterL: 1, brix: null,
        waterType: 'tap', hardness: null, tasteLevel: null, toppedUp: null, strength: 'regular', expectedLow: null, expectedHigh: null, body: null, usedPerL: null,
      }];
      expect(renderToString(<BookView t={t} state={s} />)).not.toContain(esc(t.emptyLines.book));
    });

    it(`${lang}: the Plan tab says what the app does, and the combo name shows once`, () => {
      const s = defaultState();
      const html = renderToString(<PlanView t={t} state={s} go={() => {}} />);
      expect(html).toContain(esc(t.flowLead));
      for (const k of ['plan', 'cook', 'tare', 'bowl']) expect(html).toContain(esc(t.flowSteps[k]));
      expect(count(html, t.comboNames.solo)).toBe(1);
      expect(html).toContain(esc(t.potTitle));
      expect(html.indexOf('<details class="card fold">')).toBeLessThan(html.indexOf(esc(t.diameter)));
    });

    it(`${lang}: the Plan tab shows the flow with no witch picked too`, () => {
      const s = defaultState();
      s.plan.parts = [];
      expect(renderToString(<PlanView t={t} state={s} go={() => {}} />)).toContain(esc(t.flowLead));
    });

    it(`${lang}: an empty circle keeps the Summon label; only a locked bowl asks for a new bowl`, () => {
      const s = defaultState();
      const empty = renderToString(<TareView t={t} state={s} goBowl={() => {}} />);
      expect(empty).not.toContain(esc(t.summonLocked));
      expect(empty).toContain(esc(t.summon));
      s.bowl.level = 5;
      expect(renderToString(<TareView t={t} state={s} goBowl={() => {}} />)).toContain(esc(t.summonLocked));
    });

    it(`${lang}: the Tare builder puts the chips right under the circle; name and type come before Save`, () => {
      const html = renderToString(<TareView t={t} state={defaultState()} goBowl={() => {}} />);
      const circle = html.lastIndexOf('magic-circle-svg');
      const palette = html.indexOf('pour-palette');
      const row = html.indexOf('tare-ingredient-editor');
      const name = html.indexOf('tare-meta');
      expect(circle).toBeLessThan(palette);
      expect(palette).toBeLessThan(row);
      expect(row).toBeLessThan(name);
      expect(name).toBeLessThan(html.indexOf(`>${esc(t.save)}</button>`));
      // The floating gauge appears only after the circle scrolls away, never in the first render.
      expect(html).not.toContain('pour-hud');
      expect(t.gaugeRange('8.2', '11.2')).toContain('8.2');
    });

    it(`${lang}: a shio circle goes up as fireworks, one circle at a time, and its chant says bloom, not turn`, () => {
      const s = defaultState();
      s.book.tares = [{ id: 's', name: 'shio', type: 'shio', finalG: null, ingredients: [
        { name: 'table salt', grams: 20, saltPct: 99 }, { name: 'white sugar', grams: 10, saltPct: 0 }, { name: 'kombu', grams: 10, saltPct: 0 },
      ] }];
      const html = renderToString(<TareView t={t} state={s} goBowl={() => {}} />);
      expect(html).toContain('data-core="shio"');
      const petals = (html.match(/core-line core-shio shio-petal/g) ?? []).length;
      expect(petals).toBeGreaterThanOrEqual(7);
      // One burst per circle, each with its own start time; every circle but the centre flies out from the centre.
      expect((html.match(/class="shio-fw"/g) ?? []).length).toBe(petals);
      expect((html.match(/class="fw-trail"/g) ?? []).length).toBe(petals - 1);
      const starts = [...html.matchAll(/class="shio-fw" style="--t:(\d+)ms"/g)].map((m) => +m[1]);
      expect(new Set(starts).size).toBe(petals);
      // Not before the summon: the finale belongs to the summon.
      expect(html).not.toContain('shio-finale');
      expect(t.summonChantShio('')).not.toBe(t.summonChant(''));
    });

    it(`${lang}: the Bowl tab has a heading`, () => {
      expect(renderToString(<BowlView t={t} state={defaultState()} />)).toContain(`<h2>${esc(t.bowlTitle)}</h2>`);
    });
  }

  it('the summon show and the fireworks use no green (green is the 2.0% warning only)', () => {
    const greenish = (hex: string) => {
      const [r, g, b] = [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16));
      return g > r * 1.08 && g > b * 1.08;
    };
    for (const c of [...PRISM, ...CONFETTI_COLORS, ...CONFETTI_PRISM]) expect(greenish(c), c).toBe(false);
    const show = stylesSrc.slice(stylesSrc.indexOf('Shio core (owner, 2026-12-01)'));
    for (const c of show.match(/#[0-9a-f]{6}/gi) ?? []) expect(greenish(c), c).toBe(false);
  });

  it('chicken broths are named without a comma', () => {
    expect(STRINGS.ja.soups.chicken_chintan).toBe('鶏清湯');
    expect(STRINGS.ja.soups.chicken_paitan).toBe('鶏白湯');
    expect(STRINGS.en.soups.chicken_chintan).not.toContain(',');
    expect(STRINGS.en.soups.chicken_paitan).not.toContain(',');
  });
});
