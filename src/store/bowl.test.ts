import { describe, expect, it } from 'vitest';
import { defaultState, merge } from './store';
import { newBowl, pickLevel, setBowlInputs } from './bowl';
import { AppState, BowlSnapshot } from './types';

const snap: BowlSnapshot = {
  tareType: 'shoyu', tarePct: 16, bowlG: 350, castMl: 10, castG: 11.5, topOk: true, topMl: 5, topG: 5.75,
  capped: false, checkTarePage: false, soupLow: 0, soupHigh: 0,
};

describe('bowl lock (fixed rule 3)', () => {
  it('after a level is set, only newBowl clears it', () => {
    let s: AppState = pickLevel(defaultState(), 4, snap);
    expect(s.bowl.level).toBe(4);
    s = setBowlInputs(s, { tarePct: 25, bowlG: 250, tareId: 'x', tareType: 'miso' });
    expect(s.bowl).toMatchObject({ level: 4, tarePct: 16, bowlG: 350, tareId: null, tareType: 'shoyu' });
    s = pickLevel(s, 1, { ...snap, topMl: 99 });
    expect(s.bowl.level).toBe(4);
    expect(s.bowl.snapshot?.topMl).toBe(5);
    s = newBowl(s);
    expect(s.bowl.level).toBeNull();
    expect(s.bowl.snapshot).toBeNull();
  });
  it('inputs change freely before a level is picked', () => {
    const s = setBowlInputs(defaultState(), { tarePct: 12 });
    expect(s.bowl.tarePct).toBe(12);
  });
  it('the lock survives a reload (saved JSON merged over defaults)', () => {
    const locked = pickLevel(defaultState(), 3, snap);
    const reloaded = merge(defaultState(), JSON.parse(JSON.stringify(locked)));
    expect(reloaded.bowl.level).toBe(3);
    expect(reloaded.bowl.snapshot).toEqual(snap);
    expect(setBowlInputs(reloaded, { tarePct: 5 }).bowl.tarePct).toBe(16);
  });
});
