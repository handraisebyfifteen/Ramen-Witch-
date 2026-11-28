import { describe, expect, it } from 'vitest';
import fc from 'fast-check';
import { defaultState, migrateState } from '../store/store';
import { AppState, TarePage } from '../store/types';
import { tarePageSalinity } from './exportText';
import { checkProfile, deleteProfile, IngredientProfile, labelPromptFor, linkSlot, saveProfile, syncPages, TareSlot, unlinkSlot } from './ingredientProfile';

const miso: IngredientProfile = { id: 'p-miso', name: 'red miso', saltPct: 12.5, densityGPerMl: 1.2, source: 'label', checkedOn: '2026-11-28' };
const shoyu: IngredientProfile = { id: 'p-shoyu', name: 'koikuchi', saltPct: 14.5, densityGPerMl: null, source: 'manual', checkedOn: '2026-11-20' };

const page = (rows: TareSlot[]): TarePage => ({ id: 't', name: 'miso tare', type: 'miso', ingredients: rows, finalG: null });

describe('ingredient profiles', () => {
  it('a profile needs a name, a salt % from 0 to 100, an optional density above 0, a date and a known source', () => {
    expect(checkProfile(miso)).toEqual({ ok: true, profile: miso });
    expect(checkProfile({ ...miso, name: '  ' })).toEqual({ ok: false, reason: 'name' });
    expect(checkProfile({ ...miso, saltPct: 100.1 })).toEqual({ ok: false, reason: 'salt' });
    expect(checkProfile({ ...miso, saltPct: Number.NaN })).toEqual({ ok: false, reason: 'salt' });
    expect(checkProfile({ ...miso, densityGPerMl: 0 })).toEqual({ ok: false, reason: 'density' });
    expect(checkProfile({ ...miso, checkedOn: '' })).toEqual({ ok: false, reason: 'date' });
    expect(checkProfile({ ...miso, source: 'ai' })).toEqual({ ok: false, reason: 'source' });
    expect(checkProfile(null)).toEqual({ ok: false, reason: 'not-a-profile' });
    expect(checkProfile({ ...miso, id: 5 })).toEqual({ ok: false, reason: 'not-a-profile' });
  });

  it('a missing density means none, and unknown fields are dropped', () => {
    const { densityGPerMl: _d, ...noDensity } = miso;
    void _d;
    expect(checkProfile({ ...noDensity, brand: 'x' })).toEqual({ ok: true, profile: { ...miso, densityGPerMl: null } });
  });

  it('linking copies the salt % in; an empty slot name takes the profile name', () => {
    expect(linkSlot({ name: '', grams: 50, saltPct: 0 }, miso)).toEqual({ name: 'red miso', grams: 50, saltPct: 12.5, profileId: 'p-miso' });
    expect(linkSlot({ name: 'miso', grams: 50, saltPct: 0 }, miso).name).toBe('miso');
    expect(unlinkSlot({ name: 'miso', grams: 50, saltPct: 12.5, profileId: 'p-miso' })).toEqual({ name: 'miso', grams: 50, saltPct: 12.5 });
  });

  it('editing a profile updates every slot that uses it, on every page', () => {
    const s = defaultState();
    s.book.ingredients = [miso, shoyu];
    s.book.tares = [
      page([linkSlot({ name: 'miso', grams: 100, saltPct: 0 }, miso), { name: 'sugar', grams: 10, saltPct: 0 }]),
      { ...page([linkSlot({ name: 'miso', grams: 40, saltPct: 0 }, miso)]), id: 't2' },
    ];
    const before = tarePageSalinity(s.book.tares[0]);
    const book = saveProfile(s.book, { ...miso, saltPct: 11 });
    expect(book.tares.map((p) => p.ingredients[0].saltPct)).toEqual([11, 11]);
    expect(book.tares[0].ingredients[1]).toBe(s.book.tares[0].ingredients[1]);
    expect(tarePageSalinity(book.tares[0])).toBeLessThan(before);
  });

  it('deleting a profile keeps the slot values and makes them ordinary rows', () => {
    const s = defaultState();
    s.book.ingredients = [miso];
    s.book.tares = [page([linkSlot({ name: 'miso', grams: 100, saltPct: 0 }, miso)])];
    const book = deleteProfile(s.book, miso.id);
    expect(book.ingredients).toEqual([]);
    expect(book.tares[0].ingredients[0]).toEqual({ name: 'miso', grams: 100, saltPct: 12.5 });
  });

  it('sync leaves unchanged pages as they are (same objects)', () => {
    const pages = [page([{ name: 'salt', grams: 10, saltPct: 99 }])];
    expect(syncPages(pages, [miso])).toBe(pages);
  });

  it('a template never invents a salt %: an unlinked row keeps what the user typed (property)', () => {
    fc.assert(fc.property(fc.double({ min: 0, max: 100, noNaN: true }), fc.double({ min: 0, max: 100, noNaN: true }), (typed, profilePct) => {
      const p = { ...miso, saltPct: profilePct };
      const pages = syncPages([page([{ name: 'miso', grams: 10, saltPct: typed }, linkSlot({ name: 'x', grams: 1, saltPct: typed }, p)])], [p]);
      return pages[0].ingredients[0].saltPct === typed && pages[0].ingredients[1].saltPct === profilePct;
    }));
  });

  it('the default book has no built-in profiles', () => {
    expect(defaultState().book.ingredients).toEqual([]);
  });
});

describe('migration from data saved before profiles', () => {
  const oldState = (): AppState => {
    const s = defaultState();
    const raw = JSON.parse(JSON.stringify(s));
    delete raw.book.ingredients;
    raw.book.tares = [{ id: 'old', name: 'mine', type: 'shoyu', ingredients: [{ name: 'soy sauce', grams: 200, saltPct: 16 }, { name: 'mirin', grams: 50, saltPct: 0 }], finalG: 230 }];
    return raw;
  };

  it('old data gets an empty profile list and its rows and salinity stay the same', () => {
    const before = oldState();
    const after = migrateState({ ...before, book: { ...before.book, ingredients: undefined as never } });
    expect(after.book.ingredients).toEqual([]);
    expect(after.book.tares[0].ingredients.map(({ name, grams, saltPct }) => ({ name, grams, saltPct }))).toEqual(before.book.tares[0].ingredients);
    expect(tarePageSalinity(after.book.tares[0])).toBe(tarePageSalinity(before.book.tares[0]));
    expect(after.book.tares[0].ingredients.some((r) => 'profileId' in r)).toBe(false);
  });

  it('a broken profile is dropped and the rows that used it keep their values', () => {
    const s = defaultState();
    s.book.ingredients = [{ ...miso, saltPct: 500 }, shoyu, shoyu];
    s.book.tares = [page([{ name: 'miso', grams: 100, saltPct: 12.5, profileId: miso.id }, { name: 'shoyu', grams: 10, saltPct: 1, profileId: shoyu.id }])];
    const after = migrateState(s);
    expect(after.book.ingredients).toEqual([shoyu]);
    expect(after.book.tares[0].ingredients[0]).toMatchObject({ name: 'miso', saltPct: 12.5 });
    expect(after.book.tares[0].ingredients[0].profileId).toBeUndefined();
    expect(after.book.tares[0].ingredients[1].saltPct).toBe(14.5);
  });
});

describe('when "Calculate from label" opens by itself (R1.5)', () => {
  const row = (name: string, extra: Partial<TareSlot> = {}): TareSlot => ({ name, grams: 0, saltPct: 0, ...extra });

  it('miso, pastes and seasoned salts open it', () => {
    for (const name of ['miso', '味噌', '豆板醤', '甜麺醤', 'コチュジャン', 'gochujang', 'chili paste', 'ニンニクペースト', 'seasoned salt', '味塩', 'ハーブソルト', '塩麹']) {
      expect([name, labelPromptFor(row(name))]).toEqual([name, 'open']);
    }
  });

  it('other salty ingredients only offer it', () => {
    for (const name of ['soy sauce', '醤油', 'fish sauce', '魚醤', 'table salt', 'sea salt', 'ponzu', 'dashi pack']) {
      expect([name, labelPromptFor(row(name))]).toEqual([name, 'offer']);
    }
    expect(labelPromptFor(row('my stock', { saltPct: 2 }))).toBe('offer');
  });

  it('ingredients without salt, empty rows and rows that use a profile do not open it', () => {
    expect(labelPromptFor(row('white sugar'))).toBe('none');
    expect(labelPromptFor(row('sake'))).toBe('none');
    expect(labelPromptFor(row(''))).toBe('none');
    expect(labelPromptFor(row('miso', { profileId: 'p' }))).toBe('offer');
  });
});
