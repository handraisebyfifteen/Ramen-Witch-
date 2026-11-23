import { describe, expect, it } from 'vitest';
import { renderToString } from 'react-dom/server';
import { STRINGS } from '../i18n/strings';
import { defaultState } from '../store/store';
import { buildTimeline } from '../engine/timeline';
import { CookView } from './CookView';
import { PlanView } from './PlanView';
import constantsSrc from '../data/constants.ts?raw';
import methodsSrc from '../data/methods.ts?raw';
import regionsSrc from '../data/regions.ts?raw';
import salinitySrc from '../engine/salinity.ts?raw';

describe('pressure cooker safety note (fixed rule 5)', () => {
  for (const lang of ['en', 'ja'] as const) {
    it(`${lang}: the cooking guide shows the note at every assist level and stage`, () => {
      const t = STRINGS[lang];
      for (const assist of ['full', 'standard', 'minimal'] as const) {
        const s = defaultState();
        s.settings.assist = assist;
        s.plan.pot.type = 'pressure';
        s.cook = { soup: 'chicken_chintan', index: 0, timerStartedAt: null };
        expect(renderToString(<CookView t={t} state={s} />)).toContain(t.pressureNote.replace(/'/g, '&#x27;'));
        s.cook.index = buildTimeline('chicken_chintan').length;
        expect(renderToString(<CookView t={t} state={s} />)).toContain(t.pressureNote.replace(/'/g, '&#x27;'));
      }
    });
    it(`${lang}: not shown for other pots; the plan page still shows it`, () => {
      const t = STRINGS[lang];
      const s = defaultState();
      s.cook = { soup: 'chicken_chintan', index: 0, timerStartedAt: null };
      expect(renderToString(<CookView t={t} state={s} />)).not.toContain(t.pressureNote.slice(-10));
      s.plan.pot.type = 'pressure';
      expect(renderToString(<PlanView t={t} state={s} go={() => {}} />)).toContain(t.pressureNote.slice(-10));
    });
  }
  it('says both things in each language', () => {
    expect(STRINGS.en.pressureNote).toMatch(/maximum line/);
    expect(STRINGS.en.pressureNote).toMatch(/Never open the lid/);
    expect(STRINGS.ja.pressureNote).toMatch(/最大線/);
    expect(STRINGS.ja.pressureNote).toMatch(/蓋を開けない/);
  });
});

function collect(v: unknown, out: string[]): void {
  if (typeof v === 'string') out.push(v);
  else if (typeof v === 'function') {
    try { collect((v as (...a: unknown[]) => unknown)('1', '2'), out); } catch { /* helper needs other args */ }
  } else if (v && typeof v === 'object') for (const x of Object.values(v)) collect(x, out);
}

// Brief 11 rule 7: naming what an ingredient is made of is allowed (sodium on a label, brief 6.2); saying what it
// does to the body is not. This includes salt: salt with minerals is recommended for taste only.
const banned = new RegExp(
  [
    'health', 'nutri', 'calor', 'diet', 'vitamin', 'wellness', 'detox', 'immun', 'protein',
    'low[- ]?sodium', 'reduced[- ]?sodium', 'sodium intake', 'salt intake', 'blood pressure', 'hypertension',
    'good for (you|your)', 'better for (you|your)', 'for your body',
    'ヘルシー', '栄養', 'カロリー', '健康', 'ダイエット', 'ビタミン', '免疫', 'たんぱく', 'タンパク', '減塩', '美容',
    '体に(良|いい|優し|やさし)', '血圧', '塩分控えめ', '塩分を控え', '摂取', 'ミネラル補給',
  ].join('|'),
  'i',
);

describe('the health-word list (fixed rule 6, brief 11 rule 7)', () => {
  it('catches health reasons, including ones about salt types', () => {
    for (const s of [
      'Salt with minerals is better for your blood pressure.', 'A low-sodium tare', 'Watch your salt intake.',
      'ミネラル入りの塩は減塩になる', '血圧が気になる方に', '体にやさしい天然塩', 'ミネラル補給にも',
    ]) expect(banned.test(s), s).toBe(true);
  });
  it('allows naming what an ingredient is made of, and taste reasons', () => {
    for (const s of [
      'Salt with minerals (recommended for its taste)', 'Sodium (mg) × 2.54 = salt (g)', 'Salt equivalent: 16.0 g per 100 g',
      'ミネラルを含む塩(味のためのおすすめ)', 'ナトリウム(mg) × 2.54 = 食塩相当量(g)', 'ミネラル感', '塩は感じるけど薄い',
    ]) expect(banned.test(s), s).toBe(false);
  });
});

describe('no health or nutrition claims (fixed rule 6)', () => {
  for (const lang of ['en', 'ja'] as const) {
    it(`${lang}: no app string mentions them`, () => {
      const texts: string[] = [];
      collect(STRINGS[lang], texts);
      // Step texts are functions of an object, so call them with sample parameters too.
      for (const k of Object.keys(STRINGS[lang].steps) as (keyof typeof STRINGS.en.steps)[]) {
        texts.push(STRINGS[lang].steps[k].text({ n: 1, of: 2, tempC: 85, min: 5 }), STRINGS[lang].steps[k].line);
      }
      expect(texts.length).toBeGreaterThan(200);
      expect(texts.filter((x) => banned.test(x))).toEqual([]);
    });
  }
});

describe('owner review marks (brief 15)', () => {
  const marks: [number, string, string][] = [
    [1, 'src/data/constants.ts', constantsSrc], [2, 'src/data/constants.ts', constantsSrc], [3, 'src/data/constants.ts', constantsSrc],
    [4, 'src/engine/salinity.ts', salinitySrc], [5, 'src/data/methods.ts', methodsSrc], [6, 'src/data/regions.ts', regionsSrc],
  ];
  for (const [n, file, src] of marks) {
    it(`item ${n} is tagged in ${file}`, () => {
      expect(src).toContain(`OWNER REVIEW (brief 15, item ${n})`);
    });
  }
});
