import { describe, expect, it } from 'vitest';
import { STRINGS } from './strings';
import { exportSession, exportSoup, exportTare } from '../engine/exportText';
import { Session, SoupPage, TarePage } from '../store/types';

// bedrock-label-reader task 1 (R1.1). User-facing terms:
//   Broth（だし）= what is extracted in the pot; Tare（タレ）= seasoning in the bowl; Oil（油）= the finish;
//   Soup（スープ）= broth + tare + oil in the bowl.
// The internal `SoupKey` type and the storage keys keep their names; only screens and exports change.

type Lang = 'en' | 'ja';
const OLD_WORD: Record<Lang, RegExp> = { en: /\bsoups?\b/i, ja: /スープ/ };

/**
 * Strings that keep "soup" / スープ on purpose, each with its reason. Anything else that says soup now means broth
 * and must say broth / だし.
 */
const KEPT: Record<Lang, Record<string, string>> = {
  en: {
    tip: "The owner's core tip, quoted word for word from brief 13. 'The richer the soup' is the bowl result.",
    coldSoup: 'The soup in the bowl (broth + tare + oil) is served cold, so soup is right (owner, 2026-11-30).',
  },
  ja: {
    tip: 'オーナーの核のヒント (brief 13 の原文どおり)。「スープは濃くなる」は丼の結果。',
    'expectedRange()': 'Expected salinity of the soup in the bowl (broth + tare), so スープ is right.',
    coldSoup: '丼のスープ (だし+タレ+油) を冷たく出すので、スープが正しい (オーナー、2026-11-30)。',
  },
};

/** Every user-facing string with its key path. Function strings are called with placeholder arguments. */
function collect(value: unknown, path = ''): [string, string][] {
  if (typeof value === 'string') return [[path, value]];
  if (typeof value === 'function') {
    const args = Array.from({ length: value.length }, (_, i) => `{${i}}`);
    let out: unknown;
    try { out = value(...args); } catch { out = value({ n: 1, of: 2, tempC: 85, min: 10, grams: 100 }); }
    return collect(out, `${path}()`);
  }
  if (value && typeof value === 'object') return Object.entries(value).flatMap(([k, v]) => collect(v, path ? `${path}.${k}` : k));
  return [];
}

describe('terms: broth, tare, oil, soup (task 1)', () => {
  for (const lang of ['en', 'ja'] as const) {
    const all = collect(STRINGS[lang]);

    it(`${lang}: no string says soup where it means the broth`, () => {
      const offenders = all.filter(([key, text]) => OLD_WORD[lang].test(text) && !(key in KEPT[lang]));
      expect(offenders).toEqual([]);
    });

    it(`${lang}: every kept "soup" string still exists and still says it (the list cannot go stale)`, () => {
      for (const key of Object.keys(KEPT[lang])) {
        const found = all.find(([k]) => k === key);
        expect(found, key).toBeDefined();
        expect(found![1]).toMatch(OLD_WORD[lang]);
      }
    });
  }

  it('the four terms are the ones on screen', () => {
    expect(STRINGS.en.soup).toBe('Broth');
    expect(STRINGS.ja.soup).toBe('だし');
    expect(STRINGS.en.tare).toMatch(/^Tare/);
    expect(STRINGS.ja.tare).toMatch(/^タレ/);
    expect(STRINGS.en.oil).toBe('Oil');
    expect(STRINGS.ja.oil).toBe('油');
    expect(STRINGS.en.bowlSize).toBe('Bowl: tare + broth (ml)');
    expect(STRINGS.ja.bowlSize).toBe('丼: タレ+だし (ml)');
    expect(STRINGS.ja.expectedRange('0.9', '1.1', '標準')).toMatch(/^スープの予想塩分/);
  });

  it('exports say broth, not soup, in both languages', () => {
    const soupPage: SoupPage = { id: 's', name: 'mine', soup: 'pork', richness: 'rich', perL: 1, note: '' };
    const session: Session = {
      id: 'e', date: '2026-11-28', soup: 'niboshi', richness: 'standard', potName: 'pot', plannedL: 3, actualL: 2.8, waterL: 3.5,
      brix: null, waterType: 'soft', hardness: null, tasteLevel: 5, toppedUp: false,
    };
    const tare: TarePage = { id: 't', name: 'shoyu', type: 'shoyu', finalG: null, ingredients: [{ name: 'soy sauce', grams: 100, saltPct: 16 }] };
    for (const lang of ['en', 'ja'] as const) {
      const t = STRINGS[lang];
      for (const text of [exportSoup(soupPage, t), exportSession(session, t), exportTare(tare, t)]) expect(text).not.toMatch(OLD_WORD[lang]);
    }
    expect(exportSession(session, STRINGS.en)).toContain('Finished broth');
    expect(exportSession(session, STRINGS.ja)).toContain('仕上がりのだし');
  });
});
