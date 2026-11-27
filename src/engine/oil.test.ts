import { describe, expect, it } from 'vitest';
import fc from 'fast-check';
import { createBackup, parseBackup } from './backup';
import { finishedSalinity } from './salinity';
import { oilGuide, parseOilWaves, salinityWithOil, validOilMl } from './oil';
import { defaultState } from '../store/store';

describe('oil (brief v3.0 section 7.6)', () => {
  it('guide: one wave to about half the tare, shown in half waves', () => {
    expect(oilGuide(30)).toEqual({ minMl: 5, maxMl: 15, minWaves: 1, maxWaves: 3 });
    expect(oilGuide(60)).toEqual({ minMl: 5, maxMl: 30, minWaves: 1, maxWaves: 6 });
    expect(oilGuide(0)).toEqual({ minMl: 5, maxMl: 5, minWaves: 1, maxWaves: 1 });
    fc.assert(fc.property(fc.double({ min: 0, max: 500, noNaN: true }), (tareMl) => {
      const g = oilGuide(tareMl);
      return g.minMl === 5 && g.maxMl >= 5 && (g.maxMl / 2.5) % 1 === 0;
    }));
  });
  it('oil waves are stored in ml, rounded to half waves', () => {
    expect(parseOilWaves('1')).toBe(5);
    expect(parseOilWaves('3')).toBe(15);
    expect(parseOilWaves('1.2')).toBe(5);
    expect(parseOilWaves('1.3')).toBe(7.5);
    for (const bad of ['', '0', '0.4', '-1', 'x']) expect(parseOilWaves(bad)).toBeNull();
    expect(validOilMl(2.5)).toBe(true);
    expect(validOilMl(0)).toBe(false);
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
    for (const patch of [{ amountMl: 6 }, { amountMl: 0 }, { amountMl: -5 }, { amountMl: '5' }, { kind: 'food' }, { method: 'fry' }]) expect(bad(patch).ok).toBe(false);
  });
});
