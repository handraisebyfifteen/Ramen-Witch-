import { describe, expect, it } from 'vitest';
import fc from 'fast-check';
import { createBackup, parseBackup } from './backup';
import { finishedSalinity } from './salinity';
import { oilGuideState, oilTeaspoons, OIL_GUIDE_ML, parseOilMl, salinityWithOil, validOilMl } from './oil';
import { defaultState } from '../store/store';

describe('oil (brief v3.0 section 7.6)', () => {
  it('owner, 2026-11-30: 5-15 ml (1-3 teaspoons) is a recommendation; more or less is allowed', () => {
    expect(OIL_GUIDE_ML).toEqual({ low: 5, high: 15 });
    expect(oilTeaspoons(5)).toBe(1);
    expect(oilTeaspoons(7.5)).toBe(1.5);
    expect(oilGuideState(2.5)).toBe('below');
    expect(oilGuideState(5)).toBe('inside');
    expect(oilGuideState(15)).toBe('inside');
    expect(oilGuideState(30)).toBe('above');
  });
  it('typed ml are stored in 2.5 ml steps; zero is fine too (owner, 2026-11-30)', () => {
    expect(parseOilMl('0')).toBe(0);
    expect(oilGuideState(0)).toBe('none');
    expect(parseOilMl('2.5')).toBe(2.5);
    expect(parseOilMl('5')).toBe(5);
    expect(parseOilMl('6')).toBe(5);
    expect(parseOilMl('6.5')).toBe(7.5);
    expect(parseOilMl('40')).toBe(40);
    for (const bad of ['', '-1', '-2.5', 'x']) expect(parseOilMl(bad)).toBeNull();
    fc.assert(fc.property(fc.double({ min: 0, max: 500, noNaN: true }), (ml) => validOilMl(parseOilMl(ml.toFixed(1)))));
    expect(validOilMl(0)).toBe(true);
    expect(validOilMl(-2.5)).toBe(false);
  });
  it('changing oil never changes salinity (property)', () => {
    fc.assert(fc.property(
      fc.double({ min: 0, max: 100, noNaN: true }), fc.double({ min: 0, max: 1000, noNaN: true }),
      fc.double({ min: 0, max: 1000, noNaN: true }),
      (tareG, brothG, oilMl) => {
        const soup = finishedSalinity(tareG, 16, brothG, 0.1);
        return salinityWithOil(soup, oilMl) === soup;
      }));
  });
  it('oil pages round-trip in backup; old backups without oils load with an empty list', () => {
    const s = defaultState();
    s.book.oils = [{ id: 'o1', name: 'oil', kind: 'animal', method: 'render-75', amountMl: 15, finish: 'floated' }];
    const r = parseBackup(createBackup(s));
    expect(r.ok && r.data.book.oils).toEqual(s.book.oils);
    const old = JSON.parse(createBackup(s));
    delete old.data.book.oils;
    const migrated = parseBackup(JSON.stringify(old));
    expect(migrated.ok && migrated.data.book.oils).toEqual([]);
  });
  it('backup rejects invalid oil pages', () => {
    const bad = (patch: Record<string, unknown>) => {
      const s = defaultState();
      s.book.oils = [{ id: 'o1', name: 'oil', kind: 'animal', method: 'render', amountMl: 5 }];
      const j = JSON.parse(createBackup(s));
      Object.assign(j.data.book.oils[0], patch);
      return parseBackup(JSON.stringify(j));
    };
    for (const patch of [{ amountMl: 6 }, { amountMl: -5 }, { amountMl: '5' }, { kind: 'food' }, { method: 'fry' }]) expect(bad(patch).ok).toBe(false);
  });
});
