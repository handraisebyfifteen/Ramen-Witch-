import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { renderToString } from 'react-dom/server';
import { STRINGS } from '../i18n/strings';
import { defaultState } from '../store/store';
import { buildTimeline } from '../engine/timeline';
import { CookView } from './CookView';
import { PlanView } from './PlanView';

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

describe('no health or nutrition claims (fixed rule 6)', () => {
  const banned = /health|nutri|calor|diet|vitamin|wellness|detox|immun|protein|sodium|ヘルシー|栄養|カロリー|健康|ダイエット|ビタミン|免疫|たんぱく|タンパク|減塩|体に(良|いい)|美容/i;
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
  const read = (p: string) => readFileSync(new URL(`../../${p}`, import.meta.url), 'utf8');
  const marks: [number, string][] = [
    [1, 'src/data/constants.ts'], [2, 'src/data/constants.ts'], [3, 'src/data/constants.ts'],
    [4, 'src/engine/salinity.ts'], [5, 'src/data/methods.ts'], [6, 'src/data/regions.ts'],
  ];
  for (const [n, file] of marks) {
    it(`item ${n} is tagged in ${file}`, () => {
      expect(read(file)).toContain(`OWNER REVIEW (brief 15, item ${n})`);
    });
  }
});
