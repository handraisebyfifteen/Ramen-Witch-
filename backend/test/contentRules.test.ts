import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { hasHealthClaim, hasHealthWords } from '../src/domain/contentRules';

/** The string literals between `marker` and `end` in a source file. */
function listIn(path: string, marker: string, end: string): string[] {
  const source = readFileSync(new URL(path, import.meta.url), 'utf8');
  const start = source.indexOf(marker);
  expect(start, `${marker} in ${path}`).toBeGreaterThanOrEqual(0);
  const block = source.slice(start + marker.length, source.indexOf(end, start));
  return [...block.matchAll(/'((?:[^'\\]|\\.)*)'/g)].map((m) => m[1]);
}

describe('health-word list', () => {
  it('is the same list as src/i18n/healthWords.ts', () => {
    const app = listIn('../../src/i18n/healthWords.ts', 'export const HEALTH_WORDS = new RegExp(', "].join('|')");
    const backend = listIn('../src/domain/contentRules.ts', 'export const HEALTH_WORD_LIST = [', '\n];');
    expect(app.length).toBeGreaterThan(30);
    expect(backend).toEqual(app);
  });

  it('catches health claims a model might write and allows reading notes', () => {
    for (const s of ['Low sodium, good for your heart', '体にやさしい', '減塩タイプ', 'healthy choice', 'reduced-sodium soy sauce']) {
      expect(hasHealthClaim(s), s).toBe(true);
    }
    for (const s of ['Blurred bottom row', '表の一部が読めません', 'Two tables: per 100 g and per serving', 'The nutrition table is cut off']) {
      expect(hasHealthClaim(s), s).toBe(false);
    }
  });

  it('allows ingredient names that the app-strings list would ban, only in model output', () => {
    for (const s of ['hydrolyzed vegetable protein', 'vitamin C', 'nutritional yeast', 'ビタミンC', '大豆たんぱく']) {
      expect(hasHealthClaim(s), s).toBe(false);
      expect(hasHealthWords(s), s).toBe(true);
    }
  });
});
