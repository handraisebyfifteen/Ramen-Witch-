import { describe, expect, it } from 'vitest';
import { STRINGS } from './strings';
import { WITCH_LINES } from './witchLines';

const LANGS = ['ja', 'en'] as const;
type StepKey = keyof typeof STRINGS.en.steps;
const STEP_KEYS = (Object.keys(STRINGS.en.steps) as StepKey[]).sort();

/** Every line of one language, with a label for failure messages. The chant is called with an empty name. */
function lines(lang: (typeof LANGS)[number]): [string, string][] {
  const w = WITCH_LINES[lang];
  return [
    ...STEP_KEYS.map((k): [string, string] => [`steps.${k}`, w.steps[k]]),
    ['leaderLine', w.leaderLine],
    ['niboshiWarning', w.niboshiWarning],
    ['summonChant', w.summonChant('')],
    ['summonChantShio', w.summonChantShio('')],
    ...Object.entries(w.selectLines).map(([k, line]): [string, string] => [`selectLines.${k}`, line]),
    ...Object.entries(w.emptyLines).map(([k, line]): [string, string] => [`emptyLines.${k}`, line]),
  ];
}

// The engine gives every time, temperature and amount; dialogue never repeats or invents one.
const DIGITS = /[0-9０-９%％°℃]/;
const EN_NUMBER_WORDS = new RegExp(
  '\\b(zero|one|two|three|four|five|six|seven|eight|nine|ten|eleven|twelve|thirteen|fourteen|fifteen|sixteen|' +
    'seventeen|eighteen|nineteen|twenty|thirty|forty|fifty|sixty|seventy|eighty|ninety|hundred|thousand|half|dozen|' +
    'percent|degrees?|minutes?|hours?|seconds?|grams?|kilos?|liters?|litres?|ml)\\b',
  'i',
);
const JA_NUMBERS = /[〇一二三四五六七八九十百千万半]\s*(分|度|時間|秒|杯|振り|回|割|個|枚|本|リットル|グラム|キロ)|パーセント|リットル|グラム|ミリ/;

describe('witch dialogue (draft, owner review)', () => {
  it('has a line for every cooking step in both languages, and no extra keys', () => {
    for (const lang of LANGS) expect(Object.keys(WITCH_LINES[lang].steps).sort()).toEqual(STEP_KEYS);
  });

  for (const lang of LANGS) {
    it(`${lang}: every line is non-empty`, () => {
      for (const [key, line] of lines(lang)) expect(line.trim().length, key).toBeGreaterThan(0);
      expect(WITCH_LINES[lang].summonChant('').replace(/^:\s*/, '').trim().length).toBeGreaterThan(0);
    });

    it(`${lang}: the app shows these lines`, () => {
      const t = STRINGS[lang];
      const w = WITCH_LINES[lang];
      for (const k of STEP_KEYS) expect(t.steps[k].line, k).toBe(w.steps[k]);
      expect(t.leaderLine).toBe(w.leaderLine);
      expect(t.niboshiWarning).toBe(w.niboshiWarning);
      expect(t.summonChant(t.witches.pork)).toBe(w.summonChant(t.witches.pork));
      expect(t.summonChant(t.witches.pork)).toContain(t.witches.pork);
      expect(t.summonChantShio(t.witches.pork)).toBe(w.summonChantShio(t.witches.pork));
      expect(t.witchSelectLines).toBe(w.selectLines);
      expect(Object.keys(w.selectLines).sort()).toEqual(Object.keys(t.witches).sort());
      expect(t.emptyLines).toBe(w.emptyLines);
    });

    it(`${lang}: no numbers in dialogue`, () => {
      const words = lang === 'en' ? EN_NUMBER_WORDS : JA_NUMBERS;
      for (const [key, line] of lines(lang)) {
        expect(line, key).not.toMatch(DIGITS);
        expect(line, key).not.toMatch(words);
      }
    });

    it(`${lang}: short enough for a phone bubble`, () => {
      const max = lang === 'ja' ? 32 : 64;
      for (const [key, line] of lines(lang)) expect([...line].length, `${key}: ${line}`).toBeLessThanOrEqual(max);
    });

    it(`${lang}: no characters React escapes, so the raw line matches the rendered page`, () => {
      for (const [key, line] of lines(lang)) expect(line, key).not.toMatch(/['"&<>]/);
    });
  }
});
