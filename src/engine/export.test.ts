import { describe, expect, it } from 'vitest';
import { STRINGS } from '../i18n/strings';
import { wrapByWidth } from '../ui/shared';
import { exportChashu, exportSession, exportSoup, exportTare, exportTools } from './exportText';
import { localDate } from './date';
import { ChashuPage, Session, SoupPage, TarePage } from '../store/types';

const chashu: ChashuPage = { id: '1', name: 'A', method: 'lowtemp', shape: 'roll', thicknessCm: 3, targetC: 63, bathC: 64, totalMin: 120, note: '' };
const session: Session = {
  id: '1', date: '2026-11-18', soup: 'chicken_chintan', richness: 'standard', potName: 'big', plannedL: 3.5, actualL: 3, waterL: 7,
  brix: null, waterType: 'soft', hardness: null, tasteLevel: 4, toppedUp: true,
};
const soupPage: SoupPage = { id: '1', name: 'S', soup: 'pork', richness: 'rich', perL: 1, note: '' };
const tare: TarePage = { id: '1', name: 'T', type: 'miso', ingredients: [{ name: 'x', grams: 100, saltPct: 12 }], finalG: null };

describe('exports', () => {
  for (const lang of ['en', 'ja'] as const) {
    const t = STRINGS[lang];
    it(`${lang}: every chashu export ends with the local-rules line`, () => {
      for (const c of [chashu, { ...chashu, method: 'yakibuta' as const, targetC: null, bathC: null, totalMin: null, note: 'memo' }]) {
        expect(exportChashu(c, t).endsWith(t.ex.localRules)).toBe(true);
      }
    });
    it(`${lang}: no raw keys, and no region`, () => {
      const all = [exportSession(session, t), exportSoup(soupPage, t), exportTare(tare, t), exportTools({ spoons: [], staffMl: 15, pots: [] }, t), exportChashu(chashu, t)].join('\n');
      for (const raw of ['chicken_chintan', 'standard', 'lowtemp', 'miso', 'soft', 'rich', '(pork)']) expect(all).not.toContain(raw);
      for (const region of Object.values(t.regions)) expect(all).not.toContain(region);
    });
  }
  it('japanese session export uses japanese names', () => {
    const text = exportSession(session, STRINGS.ja);
    expect(text).toContain(STRINGS.ja.soups.chicken_chintan);
    expect(text).toContain(STRINGS.ja.levels[4]);
  });
});

describe('wrapByWidth', () => {
  it('keeps every line within the width for Japanese text', () => {
    const measure = (s: string) => Array.from(s).length * 18; // full-width characters
    const lines = wrapByWidth('これは長い日本語の文章で、スペースがありません。'.repeat(3), 200, measure);
    expect(lines.length).toBeGreaterThan(1);
    for (const l of lines) expect(measure(l)).toBeLessThanOrEqual(200);
    expect(lines.join('')).toBe('これは長い日本語の文章で、スペースがありません。'.repeat(3));
  });
  it('keeps explicit line breaks', () => {
    expect(wrapByWidth('a\nb', 100, () => 1)).toEqual(['a', 'b']);
  });
});

describe('localDate', () => {
  it('uses the local calendar date, not UTC', () => {
    expect(localDate(new Date(2026, 10, 18, 0, 30))).toBe('2026-11-18');
    expect(localDate(new Date(2026, 0, 5, 23, 59))).toBe('2026-01-05');
  });
});

describe('chashu export by weight (owner, 2026-11-30)', () => {
  for (const lang of ['en', 'ja'] as const) {
    const t = STRINGS[lang];
    it(`${lang}: a new page prints its weight; an older page still prints its thickness`, () => {
      const page: ChashuPage = { ...chashu, shape: 'block', thicknessCm: undefined, massG: 500 };
      expect(exportChashu(page, t)).toContain(`${t.lowtemp}, ${t.block}, 500 g`);
      expect(exportChashu(chashu, t)).toContain(`${t.roll}, 3 cm`);
    });
    it(`${lang}: beef in the oven is roast beef, not yakibuta`, () => {
      const beef: ChashuPage = { ...chashu, meat: 'beef', method: 'yakibuta', shape: 'block', massG: 800, targetC: null, bathC: null, totalMin: null };
      expect(exportChashu(beef, t)).toContain(t.roastBeef);
      expect(exportChashu(beef, t)).not.toContain(t.yakibuta);
    });
  }
});

describe('v3.3 below-60 beef export guard', () => {
  const beef = { id: 'b', name: 'beef', meat: 'beef' as const, beefStyle: 'roast' as const, method: 'lowtemp' as const, shape: 'block' as const, thicknessCm: 3, targetC: 54.4, bathC: 55.4, holdSec: 112 * 60, totalMin: 202, note: '' };
  it('prints a confirmed US roast line and omits an unconfirmed/tied/braised one', () => {
    expect(exportChashu({ ...beef, beefRoastConfirmed: true }, STRINGS.en)).toContain('54.4°C');
    expect(exportChashu({ ...beef, beefRoastConfirmed: false }, STRINGS.en)).not.toContain('54.4°C');
    expect(exportChashu({ ...beef, beefRoastConfirmed: true, shape: 'roll' }, STRINGS.en)).not.toContain('54.4°C');
    expect(exportChashu({ ...beef, beefRoastConfirmed: true, method: 'nibuta' }, STRINGS.en)).not.toContain('54.4°C');
  });
});
