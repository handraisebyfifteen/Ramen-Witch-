import { describe, expect, it } from 'vitest';
import { renderToString } from 'react-dom/server';
import { STRINGS } from '../i18n/strings';
import { defaultState } from '../store/store';
import { TARE_INGREDIENTS } from '../data/tareIngredients';
import { buildTimeline } from '../engine/timeline';
import { AdvancedBatchOptions } from './AdvancedBatchOptions';
import { BowlView } from './BowlView';
import { TareView } from './TareView';
import { MagicCircle } from './MagicCircle';
import { ChashuView } from './ChashuView';
import { CookView } from './CookView';
import { GuestsView } from './GuestsView';
import { PlanView } from './PlanView';
import { WITCH_ACCENT } from './WitchSelect';

const esc = (x: string) => x.replace(/'/g, '&#x27;');

describe('cooking guide: a timer step can be finished early (two taps)', () => {
  for (const lang of ['en', 'ja'] as const) {
    it(`${lang}: Done is never disabled on a timer step`, () => {
      const t = STRINGS[lang];
      const s = defaultState();
      const steps = buildTimeline('kombu');
      const index = steps.findIndex((x) => x.timerMin);
      s.cook = { soup: 'kombu', index, timerStartedAt: null };
      const notStarted = renderToString(<CookView t={t} state={s} />);
      expect(notStarted).toContain(`<button>${t.done}</button>`);
      s.cook.timerStartedAt = Date.now();
      const running = renderToString(<CookView t={t} state={s} />);
      expect(running).toContain(`<button>${t.done}</button>`);
      expect(running).not.toMatch(/<button disabled="">/);
    });
  }
  it('the question names the time left, and says when the timer never started', () => {
    expect(STRINGS.ja.doneEarlyAsk('12:34')).toContain('12:34');
    expect(STRINGS.en.doneEarlyAsk('12:34')).toContain('12:34');
    expect(STRINGS.ja.doneEarlyNotStarted).toMatch(/始めていません/);
  });
});

describe('plan page: character select', () => {
  for (const lang of ['en', 'ja'] as const) {
    it(`${lang}: stage, tiles with pick order, and the team`, () => {
      const t = STRINGS[lang];
      const s = defaultState();
      s.plan.parts = [{ soup: 'pork', share: 1 }, { soup: 'kombu', share: 1 }];
      const html = renderToString(<PlanView t={t} state={s} go={() => {}} />);
      expect(html).toContain('class="char-select costume"');
      expect(html).toContain(esc(t.witchProfiles.pork.role));
      expect(html).toContain(t.witchSelectLines.pork.replace(/'/g, '&#x27;'));
      expect(html).toContain(t.csEntry(1));
      expect((html.match(/class="cs-badge"/g) ?? []).length).toBe(2);
      expect((html.match(/aria-pressed="true"/g) ?? []).length).toBe(2);
      expect(html).toContain(t.comboNames.double);
      expect(html).toContain(t.fmtDuration(buildTimeline('pork').reduce((a, x) => a + (x.timerMin ?? 0), 0)));
    });
    it(`${lang}: the grimoire theme keeps the witches and their names`, () => {
      const t = STRINGS[lang];
      const s = defaultState();
      s.settings.theme = 'plain';
      const html = renderToString(<PlanView t={t} state={s} go={() => {}} />);
      expect(html).toContain('class="char-select plain"');
      for (const name of Object.values(t.witches)) expect(html).toContain(`alt="${name}"`);
    });
  }
  it('no stage light is green (green is only the 2.0% warning)', () => {
    for (const color of Object.values(WITCH_ACCENT)) {
      const [r, g, b] = [1, 3, 5].map((i) => parseInt(color.slice(i, i + 2), 16));
      expect(g > r * 1.08 && g > b * 1.08, color).toBe(false);
    }
  });
});

describe('guests: roster screen', () => {
  it('shows one guest on stage and keeps both timers mounted', () => {
    const t = STRINGS.ja;
    const html = renderToString(<GuestsView t={t} costume />);
    expect(html).toContain(t.guests.chashu.name);
    expect((html.match(/<button type="button" aria-pressed/g) ?? []).length).toBe(4);
    expect((html.match(/<div class="card" hidden="">/g) ?? []).length).toBe(2);
  });
  it('the chashu guest talks about a block first', () => {
    expect(STRINGS.ja.guests.chashu.tip).toMatch(/基本ブロック/);
    expect(STRINGS.en.guests.chashu.tip).toMatch(/block/);
  });
});

describe('seasoned egg: boiling water, 7 minutes (owner, 2026-11-30)', () => {
  for (const lang of ['en', 'ja'] as const) {
    it(`${lang}: gently in, stir the first 1-2 minutes, 7 minutes from when it goes in`, () => {
      const t = STRINGS[lang];
      const html = renderToString(<GuestsView t={t} costume />);
      expect(html).toContain(esc(t.eggBoil));
      expect(html).not.toMatch(/placeholder|仮の値/);
      expect(html).toContain(esc(t.eggSteps.lower));
      expect(html).toContain(esc(t.eggSteps.stir(1, 2)));
      expect(html).toContain(esc(t.eggSteps.cool(7)));
    });
  }
  it('the Japanese says boiling water, gently, and 1-2 minutes of slow stirring', () => {
    expect(STRINGS.ja.eggBoil).toMatch(/熱湯/);
    expect(STRINGS.ja.eggSteps.lower).toMatch(/静かに.*割れないように/);
    expect(STRINGS.ja.eggSteps.stir(1, 2)).toBe('最初の1〜2分は、黄身が真ん中に来るようにゆっくり混ぜます。');
  });
});

describe('chashu: block first', () => {
  for (const lang of ['en', 'ja'] as const) {
    it(`${lang}: block by default; rolling is an unchecked option`, () => {
      const t = STRINGS[lang];
      const s = defaultState();
      s.settings.region = 'JP';
      const html = renderToString(<ChashuView t={t} state={s} />);
      expect(html).toContain(t.blockFirst);
      expect(html).toContain(t.rollOption);
      expect(html).not.toContain(`<option value="roll">`);
      expect(html).toContain(`<input type="checkbox"/> <!-- -->${esc(t.rollOption)}`);
    });
  }
});

describe('pork schedule: the finish is a clock time', () => {
  it('labels say clock time, and a start before midnight says the day before', () => {
    const t = STRINGS.ja;
    const s = defaultState();
    s.plan.parts = [{ soup: 'pork', share: 1 }];
    s.plan.advanced = {
      chintanPrewarm: false, skimScum: 'skim', porkParts: ['leg', 'back-bones'], porkFinishAtMin: 6 * 60, legHeadHours: 12,
      handBlenderFinish: false, katsuMethod: 'owner', niboshiSoak: '30-minutes', niboshiStrength: 'light', niboshiSecondG: 0, kombuReplacementAmountsG: [],
    };
    const html = renderToString(<AdvancedBatchOptions t={t} state={s} />);
    expect(html).toContain(t.finishTime);
    expect(html).toContain(t.legHeadHours);
    expect(html).toContain(t.startAt('前日の18:00'));
    expect(html).toContain(t.addAt(t.porkPartNames['back-bones'], '03:00'));
    expect(html).toContain('value="06:00"');
  });
});

describe('bowl: taste first, then the tare (owner, 2026-11-29)', () => {
  for (const lang of ['en', 'ja'] as const) {
    it(`${lang}: with no tare yet, the bowl shows the salt it needs and the tare salt % at 30 ml`, () => {
      const t = STRINGS[lang];
      const s = defaultState();
      const html = renderToString(<BowlView t={t} state={s} />);
      expect(html).toContain(esc(t.saltNeedTitle));
      expect(html).toContain(esc(t.tareNeedsPct('30 ml', '8.2', '11.2')));
      expect(html).toContain(esc(t.tareBatch(10, '300 ml')));
      expect(html).not.toContain(esc(t.tasteOnce));
      expect(html).not.toMatch(/振り|waves/);
    });
    it(`${lang}: a tare with a known salt % gives the amount in ml and the salt in it`, () => {
      const t = STRINGS[lang];
      const s = defaultState(); s.bowl.tareMode = 'manual';
      const html = renderToString(<BowlView t={t} state={s} />);
      expect(html).toMatch(new RegExp(`\\d+(\\.\\d)? ml`));
      expect(html).toContain(esc(t.tasteOnce));
      expect(html).toContain('16.00%');
      expect(html).not.toMatch(/振り|waves/);
    });
  }
});

describe('Tare tab: toss in, fill the target gauge (owner, 2026-11-29)', () => {
  for (const lang of ['en', 'ja'] as const) {
    it(`${lang}: chips for every catalog ingredient and the Bowl tab target`, () => {
      const t = STRINGS[lang];
      const html = renderToString(<TareView t={t} state={defaultState()} />);
      expect(html).toContain(esc(t.pourTitle));
      expect((html.match(/class="pour-chip"/g) ?? []).length).toBe(TARE_INGREDIENTS.length);
      expect(html).toContain(esc(t.gaugeTarget('30 ml', t.strengths.regular, '8.2', '11.2')));
      expect(html).toContain('class="gauge-ring"');
    });
    it(`${lang}: a tare inside the target locks gold; too salty says so`, () => {
      const t = STRINGS[lang];
      // A 10% tare sits inside 8.2-11.2%.
      const inside = { id: 'x', name: 'x', type: 'shoyu' as const, finalG: null, ingredients: [{ name: 'soy sauce', grams: 100, saltPct: 16 }, { name: 'mirin', grams: 60, saltPct: 0 }] };
      const html = renderToString(<MagicCircle page={inside} strength="regular" pairedSoups={[]} t={t} costume gauge={{ nowPct: 10, lowPct: 8.2, highPct: 11.2 }} />);
      expect(html).toContain('gauge-in');
      const over = renderToString(<MagicCircle page={inside} strength="regular" pairedSoups={[]} t={t} costume gauge={{ nowPct: 14, lowPct: 8.2, highPct: 11.2 }} />);
      expect(over).toContain('gauge-over');
    });
  }
  it('the Tare tab sits between Cook and Bowl; Records replaced the Recipe Book', () => {
    expect(STRINGS.ja.tabTare).toBe('タレ');
    expect(STRINGS.ja.tabBook).toBe('記録');
    expect(STRINGS.ja.themePlain).toMatch(/魔導書/);
  });
});
