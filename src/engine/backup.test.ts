import { describe, expect, it } from 'vitest';
import fc from 'fast-check';
import { applyBackup, BACKUP_MAX_CHARS, createBackup, parseBackup } from './backup';
import { defaultState } from '../store/store';
import { pickLevel } from '../store/bowl';
import { AppState } from '../store/types';

function filled(): AppState {
  const s = defaultState();
  s.settings.region = 'JP';
  s.book.tares = [{ id: 't1', name: 'shoyu', type: 'shoyu', ingredients: [{ name: 'x', grams: 100, saltPct: 16 }], finalG: 90 }];
  s.book.soups = [{ id: 's1', name: 'mine', soup: 'pork', richness: 'rich', perL: 1, note: 'n' }];
  s.book.sessions = [{
    id: 'e1', date: '2026-11-18', soup: 'niboshi', richness: 'standard', potName: 'big', plannedL: 3, actualL: 2.8, waterL: 3.5,
    brix: null, waterType: 'soft', hardness: 40, tasteLevel: 4, toppedUp: true,
  }];
  s.book.tools = { spoons: [{ id: 'p1', name: 'a', ml: 5 }], staffMl: 90, pots: [{ id: 'o1', name: 'p', type: 'pressure', diameter: 22, depth: 20 }] };
  s.book.chashu = [{ id: 'c1', name: 'c', method: 'lowtemp', shape: 'roll', thicknessCm: 3, targetC: 75, bathC: 76, totalMin: 51, note: '' }];
  s.book.overrides = { 'bone:pork:rich': 1.1, 'dashi:kombu:solo': 18 };
  s.plan.parts = [{ soup: 'kombu', share: 1 }, { soup: 'katsuobushi', share: 2 }];
  s.settings.lang = 'ja';
  return s;
}

describe('backup', () => {
  it('round-trips the book, plan and settings', () => {
    const s = filled();
    const r = parseBackup(createBackup(s));
    expect(r.ok).toBe(true);
    if (!r.ok) return;
    expect(r.data.book).toEqual(s.book);
    expect(r.data.plan).toEqual(s.plan);
    expect(r.data.settings.lang).toBe('ja');
  });
  it('never writes the region or other location data', () => {
    const text = createBackup(filled());
    expect(text).not.toContain('"region"');
    expect(text).not.toContain('JP"');
  });
  it('apply keeps the region, the bowl lock and the running cook', () => {
    const cur = pickLevel(defaultState(), 3, {
      tareType: 'shoyu', tarePct: 16, bowlG: 350, castMl: 10, castG: 11.5, topOk: true, topMl: 5, topG: 5.75, capped: false,
      checkTarePage: false, soupLow: 0, soupHigh: 0,
    });
    cur.settings.region = 'UK';
    cur.cook = { soup: 'pork', index: 2, timerStartedAt: 5 };
    const r = parseBackup(createBackup(filled()));
    if (!r.ok) throw new Error('expected ok');
    const next = applyBackup(cur, r.data);
    expect(next.settings.region).toBe('UK');
    expect(next.bowl.level).toBe(3);
    expect(next.cook).toEqual(cur.cook);
    expect(next.book.tares).toHaveLength(1);
  });
  it('rejects bad files and reports why', () => {
    const good = JSON.parse(createBackup(filled()));
    const withData = (f: (d: Record<string, any>) => void) => { const c = structuredClone(good); f(c.data); return JSON.stringify(c); };
    expect(parseBackup('nope')).toEqual({ ok: false, reason: 'not-json' });
    expect(parseBackup('{}')).toEqual({ ok: false, reason: 'not-a-backup' });
    expect(parseBackup('[1]')).toEqual({ ok: false, reason: 'not-a-backup' });
    expect(parseBackup(JSON.stringify({ ...good, app: 'other' }))).toEqual({ ok: false, reason: 'not-a-backup' });
    expect(parseBackup(JSON.stringify({ ...good, version: 2 }))).toEqual({ ok: false, reason: 'wrong-version' });
    expect(parseBackup('x'.repeat(BACKUP_MAX_CHARS + 1))).toEqual({ ok: false, reason: 'too-large' });
    const cases: ((d: Record<string, any>) => void)[] = [
      (d) => { d.book.tares[0].type = 'soy'; },
      (d) => { d.book.tares[0].ingredients[0].grams = -1; },
      (d) => { d.book.tares[0].ingredients[0].saltPct = null; },
      (d) => { d.book.sessions[0].tasteLevel = 7; },
      (d) => { d.book.sessions[0].tasteLevel = 2.5; },
      (d) => { d.book.sessions[0].actualL = '3'; },
      (d) => { d.book.tools.pots[0].depth = 0; },
      (d) => { d.book.tools.spoons.push({ ...d.book.tools.spoons[0] }); }, // duplicate id
      (d) => { d.book.overrides = { 'bone:pork:rich': 0 }; },
      (d) => { d.book.overrides = JSON.parse('{"__proto__":5}'); },
      (d) => { d.book.overrides = { 'dashi:kombu': 5 }; },
      (d) => { d.plan.parts = []; },
      (d) => { d.plan.parts = [{ soup: 'pork', share: 1 }, { soup: 'pork', share: 1 }]; },
      (d) => { d.plan.bowls = 1e9; },
      (d) => { d.settings.lang = 'fr'; },
      (d) => { delete d.book; },
      (d) => { d.book.soups[0].note = 'x'.repeat(3000); },
    ];
    for (const f of cases) expect(parseBackup(withData(f))).toEqual({ ok: false, reason: 'invalid' });
  });
  it('drops unknown fields and cannot pollute prototypes', () => {
    const good = JSON.parse(createBackup(filled()));
    good.data.book.tares[0].extra = 'x';
    good.data.evil = { a: 1 };
    const text = JSON.stringify(good).replace('"app"', '"__proto__":{"polluted":true},"app"');
    const r = parseBackup(text);
    expect(r.ok).toBe(true);
    if (r.ok) expect(JSON.stringify(r.data)).not.toContain('extra');
    expect(({} as Record<string, unknown>).polluted).toBeUndefined();
  });
  it('arbitrary JSON never throws and is either rejected or fully valid', () => {
    fc.assert(fc.property(fc.jsonValue(), (v) => {
      const r = parseBackup(JSON.stringify(v));
      return r.ok === false;
    }));
    fc.assert(fc.property(fc.string(), (t) => parseBackup(t).ok === false));
  });
});
