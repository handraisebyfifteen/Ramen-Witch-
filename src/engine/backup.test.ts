import { describe, expect, it } from 'vitest';
import fc from 'fast-check';
import { applyBackup, BACKUP_MAX_CHARS, createBackup, parseBackup } from './backup';
import { defaultState } from '../store/store';
import { pickLevel } from '../store/bowl';
import { AppState } from '../store/types';

function filled(): AppState {
  const s = defaultState();
  s.settings.region = 'JP';
  s.book.tares = [{ id: 't1', name: 'shoyu', type: 'shoyu', ingredients: [{ name: 'x', grams: 100, saltPct: 16, roles: ['salt', 'sweet', 'extract'], crest: 'guanylate', color: '#123456' }, { name: 'soy sauce', grams: 50, saltPct: 14.5, roles: ['salt', 'extract'], crest: 'glutamate', color: '#7a3528', saltStandard: 'koikuchi' }], finalG: 90 }];
  s.book.soups = [{ id: 's1', name: 'mine', soup: 'pork', richness: 'rich', perL: 1, note: 'n' }];
  s.book.sessions = [{
    id: 'e1', date: '2026-11-18', soup: 'niboshi', richness: 'standard', potName: 'big', plannedL: 3, actualL: 2.8, waterL: 3.5,
    brix: null, waterType: 'soft', hardness: 40, tasteLevel: 4, toppedUp: true, strength: 'regular', expectedLow: null, expectedHigh: null, body: 'thin', usedPerL: 55,
  }];
  s.book.tools = { spoons: [{ id: 'p1', name: 'a', ml: 5 }], staffMl: 90, circulatingBath: false, pots: [{ id: 'o1', name: 'p', type: 'pressure', diameter: 22, depth: 20 }] };
  s.book.chashu = [{ id: 'c1', name: 'c', meat: 'pork', beefStyle: undefined, beefRoastConfirmed: false, method: 'lowtemp', shape: 'roll', thicknessCm: 3, targetC: 75, bathC: 76, totalMin: 51, holdSec: null, note: '' }];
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
  it('migrates an old tare ingredient by generic name, and unmatched becomes a nameless crest', () => {
    const old = JSON.parse(createBackup(filled()));
    old.data.book.tares[0].ingredients = [
      { name: 'mirin', grams: 25, saltPct: 0 },
      { name: 'regional secret', grams: 10, saltPct: 0 },
    ];
    const r = parseBackup(JSON.stringify(old));
    expect(r.ok).toBe(true);
    if (!r.ok) return;
    expect(r.data.book.tares[0].ingredients).toEqual([
      { name: 'mirin', grams: 25, saltPct: 0, roles: ['sweet', 'extract'], crest: 'unknown', color: '#7f1d3f' },
      { name: 'regional secret', grams: 10, saltPct: 0, roles: ['extract'], crest: 'unknown', color: '#d8c9a7' },
    ]);
  });
  it('rejects invalid circle metadata', () => {
    const bad = (patch: Record<string, unknown>) => {
      const j = JSON.parse(createBackup(filled()));
      Object.assign(j.data.book.tares[0].ingredients[0], patch);
      return parseBackup(JSON.stringify(j));
    };
    expect(bad({ roles: ['magic'] }).ok).toBe(false);
    expect(bad({ crest: 'sixth-taste' }).ok).toBe(false);
    expect(bad({ color: 'green' }).ok).toBe(false);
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
      (d) => { d.book.sessions[0].tasteLevel = 8; },
      (d) => { d.book.sessions[0].tasteLevel = 2.5; },
      (d) => { d.book.sessions[0].actualL = '3'; },
      (d) => { d.book.tools.pots[0].depth = 0; },
      (d) => { d.book.tools.spoons.push({ ...d.book.tools.spoons[0] }); }, // duplicate id
      (d) => { d.book.overrides = { 'bone:pork:rich': 0 }; },
      (d) => { d.book.overrides = JSON.parse('{"__proto__":5}'); },
      (d) => { d.book.overrides = { 'dashi:kombu': 5 }; },
      // An empty team is valid since 2026-11-30 (witchZero.test.tsx); a repeated witch is not.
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
    if (r.ok) expect('extra' in r.data.book.tares[0]).toBe(false);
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

import { planBatch } from './plan';
describe('imported overrides use the same 0.5x-2x range as the plan', () => {
  const withOverrides = (o: Record<string, number>) => {
    const s = filled();
    s.book.overrides = o;
    return createBackup(s);
  };
  it('rejects bone:pork:rich at 3x and dashi:niboshi at 0.4x', () => {
    expect(parseBackup(withOverrides({ 'bone:pork:rich': 3.0 }))).toEqual({ ok: false, reason: 'invalid' });
    expect(parseBackup(withOverrides({ 'dashi:niboshi': 20 }))).toEqual({ ok: false, reason: 'invalid' });
    expect(parseBackup(withOverrides({ 'dashi:niboshi': 9000 }))).toEqual({ ok: false, reason: 'invalid' });
  });
  it('accepts values at the edges (0.5x and 2x)', () => {
    expect(parseBackup(withOverrides({ 'bone:pork:rich': 0.5, 'dashi:niboshi': 100 })).ok).toBe(true);
  });
  it('a plan built from a state that already holds an out-of-range override uses the initial value', () => {
    const p = planBatch('pork', 'rich', 1, 1000, { 'bone:pork:rich': 5000 });
    expect(p.ingredient).toEqual({ kind: 'bones', kg: 1 });
    const n = planBatch('niboshi', 'standard', 1, 1000, { 'dashi:niboshi': 9000 });
    expect(n.ingredient).toEqual({ kind: 'dashi', g: 50 });
    expect(n.soupSalinity.high).toBeCloseTo(0.2);
    const ok = planBatch('niboshi', 'standard', 1, 1000, { 'dashi:niboshi': 80 });
    expect(ok.ingredient).toEqual({ kind: 'dashi', g: 80 });
  });
});

import { exportChashu } from './exportText';
import { STRINGS } from '../i18n/strings';
import { MIN_TARGET_C } from './chashu';
describe('chashu pages in a backup (brief 8.3 and 8.4)', () => {
  const withChashu = (patch: Record<string, unknown>) => {
    const s = filled();
    s.book.chashu = [{ ...s.book.chashu[0], ...patch } as never];
    return createBackup(s);
  };
  it('rejects a core target below the minimum', () => {
    expect(parseBackup(withChashu({ targetC: 45, bathC: 46 }))).toEqual({ ok: false, reason: 'invalid' });
    expect(parseBackup(withChashu({ targetC: MIN_TARGET_C - 0.1, bathC: MIN_TARGET_C + 0.9 })).ok).toBe(false);
    expect(parseBackup(withChashu({ targetC: MIN_TARGET_C, bathC: MIN_TARGET_C + 1 })).ok).toBe(true);
  });
  it('rejects a page that has only one of target and bath', () => {
    expect(parseBackup(withChashu({ targetC: 75, bathC: null })).ok).toBe(false);
    expect(parseBackup(withChashu({ targetC: null, bathC: 76 })).ok).toBe(false);
    expect(parseBackup(withChashu({ targetC: null, bathC: null })).ok).toBe(true);
  });
  it('rejects a bath that is not target + 1', () => {
    expect(parseBackup(withChashu({ targetC: 75, bathC: 80 })).ok).toBe(false);
    expect(parseBackup(withChashu({ targetC: 62.8, bathC: 63.8 })).ok).toBe(true);
  });
  it('keeps the weight of a page (owner, 2026-11-30) and still reads an older page with only a thickness', () => {
    const r = parseBackup(withChashu({ massG: 500, thicknessCm: undefined }));
    expect(r.ok && r.data.book.chashu[0]).toMatchObject({ massG: 500 });
    expect(r.ok && 'thicknessCm' in r.data.book.chashu[0]).toBe(false);
    const old = parseBackup(withChashu({ thicknessCm: 3 }));
    expect(old.ok && old.data.book.chashu[0].thicknessCm).toBe(3);
  });
  it('rejects a page with neither a weight nor a thickness, or a weight out of range', () => {
    expect(parseBackup(withChashu({ thicknessCm: undefined })).ok).toBe(false);
    expect(parseBackup(withChashu({ thicknessCm: undefined, massG: -1 })).ok).toBe(false);
    expect(parseBackup(withChashu({ thicknessCm: undefined, massG: 'heavy' })).ok).toBe(false);
  });
  it('exportChashu prints no temperature below the minimum for a page already in storage', () => {
    const page = { id: '1', name: 'x', method: 'lowtemp', shape: 'block', thicknessCm: 3, targetC: 45, bathC: 46, totalMin: 100, note: '' } as const;
    for (const t of [STRINGS.en, STRINGS.ja]) {
      const text = exportChashu(page, t);
      expect(text).not.toContain('45');
      expect(text).not.toContain('46');
      expect(text.endsWith(t.ex.localRules)).toBe(true);
    }
  });
});

describe('v3 strength backup migration', () => {
  it('round-trips strength and defaults an old backup to Regular', () => {
    const s = defaultState(); s.settings.strength = 'strong';
    const r = parseBackup(createBackup(s));
    expect(r.ok && r.data.settings.strength).toBe('strong');
    const old = JSON.parse(createBackup(s)); delete old.data.settings.strength;
    const migrated = parseBackup(JSON.stringify(old));
    expect(migrated.ok && migrated.data.settings.strength).toBe('regular');
  });
  it('rejects an unknown strength', () => {
    const s = defaultState(); const j = JSON.parse(createBackup(s)); j.data.settings.strength = 'extra';
    expect(parseBackup(JSON.stringify(j)).ok).toBe(false);
  });
});

describe('v3 session range validation', () => {
  const edit = (fn: (session: Record<string, unknown>) => void) => {
    const s = filled(); const j = JSON.parse(createBackup(s)); fn(j.data.book.sessions[0]); return parseBackup(JSON.stringify(j));
  };
  it('accepts taste levels 6 and 7, rejects 8', () => {
    expect(edit((s) => { s.tasteLevel = 6; }).ok).toBe(true);
    expect(edit((s) => { s.tasteLevel = 7; }).ok).toBe(true);
    expect(edit((s) => { s.tasteLevel = 8; }).ok).toBe(false);
  });
  it('requires an ordered expected range as a pair', () => {
    expect(edit((s) => { s.expectedLow = 1.2; s.expectedHigh = 1.5; }).ok).toBe(true);
    expect(edit((s) => { s.expectedLow = 1.6; s.expectedHigh = 1.5; }).ok).toBe(false);
    expect(edit((s) => { s.expectedLow = 1.2; s.expectedHigh = null; }).ok).toBe(false);
    expect(edit((s) => { s.expectedLow = null; s.expectedHigh = 1.5; }).ok).toBe(false);
  });
});

describe('v3.3 meat chashu backup safety', () => {
  const page = (patch: Record<string, unknown>) => {
    const s = defaultState();
    s.book.chashu = [{ id: 'm', name: 'm', meat: 'beef', beefStyle: 'roast', beefRoastConfirmed: true, method: 'lowtemp', shape: 'block', thicknessCm: 3, targetC: 54.4, bathC: 55.4, totalMin: 202, holdSec: 112 * 60, note: '', ...patch } as never];
    return parseBackup(createBackup(s));
  };
  it('accepts the US roast minimum but rejects it for full beef/chicken/pork', () => {
    expect(page({}).ok).toBe(true);
    expect(page({ beefStyle: 'full' }).ok).toBe(false);
    expect(page({ meat: 'chicken', beefStyle: undefined }).ok).toBe(false);
    expect(page({ meat: 'pork', beefStyle: undefined }).ok).toBe(false);
    expect(page({ targetC: 54.3, bathC: 55.3 }).ok).toBe(false);
  });
});

describe('v3.3 carrier liquid and MSG-setting backup', () => {
  it('round-trips carrier ml and the neutral setting; old backups default to Use', () => {
    const s = defaultState();
    s.settings.useUmamiProducts = false;
    s.book.tares = [{ id: 's', name: 'shio', type: 'shio', ingredients: [{ name: 'clam stock', grams: 300, saltPct: 0, roles: ['extract'], crest: 'succinate', color: '#75a7c8', carrierLiquidMl: 300 }], finalG: null }];
    const r = parseBackup(createBackup(s));
    expect(r.ok && r.data.settings.useUmamiProducts).toBe(false);
    expect(r.ok && r.data.book.tares[0].ingredients[0].carrierLiquidMl).toBe(300);
    const old = JSON.parse(createBackup(s)); delete old.data.settings.useUmamiProducts;
    const migrated = parseBackup(JSON.stringify(old));
    expect(migrated.ok && migrated.data.settings.useUmamiProducts).toBe(true);
  });
  it('rejects negative or nonnumeric carrier ml', () => {
    for (const bad of [-1, '300']) {
      const s = defaultState(); s.book.tares = [{ id: 's', name: 's', type: 'shio', ingredients: [{ name: 'water', grams: 300, saltPct: 0, carrierLiquidMl: bad as never }], finalG: null }];
      expect(parseBackup(createBackup(s)).ok).toBe(false);
    }
  });
});

describe('ingredient profiles, template slots and tare density in a backup (bedrock-label-reader R3.4, R4)', () => {
  const profile = { id: 'p1', name: 'red miso', saltPct: 12.5, densityGPerMl: 1.2, source: 'label' as const, checkedOn: '2026-11-28' };
  const withProfiles = (): AppState => {
    const s = defaultState();
    s.book.ingredients = [profile];
    s.book.tares = [{
      id: 't', name: 'miso tare', type: 'miso', finalG: null,
      ingredients: [{ name: 'miso', grams: 100, saltPct: 12.5, roles: ['salt', 'extract'], crest: 'glutamate', color: '#a85b32', profileId: 'p1' }],
      density: { gPerMl: 1.17, volumeMl: 100, weightG: 117, measuredOn: '2026-11-28' },
    }];
    return s;
  };

  it('round-trips profiles, slot links and the measured density', () => {
    const s = withProfiles();
    const r = parseBackup(createBackup(s));
    expect(r.ok).toBe(true);
    if (!r.ok) return;
    expect(r.data.book.ingredients).toEqual(s.book.ingredients);
    expect(r.data.book.tares).toEqual(s.book.tares);
  });

  it('an older backup without profiles imports with none, and its rows stay as they were', () => {
    const s = filled();
    const old = JSON.parse(createBackup(s));
    delete old.data.book.ingredients;
    const r = parseBackup(JSON.stringify(old));
    expect(r.ok && r.data.book.ingredients).toEqual([]);
    expect(r.ok && r.data.book.tares).toEqual(s.book.tares);
  });

  it('a linked slot takes its profile salt % on import', () => {
    const s = withProfiles();
    s.book.tares[0].ingredients[0].saltPct = 3;
    const r = parseBackup(createBackup(s));
    expect(r.ok && r.data.book.tares[0].ingredients[0].saltPct).toBe(12.5);
  });

  it('rejects a slot that points at a missing profile, a bad profile, or duplicate profile ids', () => {
    const dangling = withProfiles(); dangling.book.ingredients = [];
    const badSalt = withProfiles(); badSalt.book.ingredients = [{ ...profile, saltPct: 101 }];
    const twice = withProfiles(); twice.book.ingredients = [profile, profile];
    const badSource = withProfiles(); badSource.book.ingredients = [{ ...profile, source: 'ai' as never }];
    for (const s of [dangling, badSalt, twice, badSource]) expect(parseBackup(createBackup(s))).toEqual({ ok: false, reason: 'invalid' });
  });

  it('rejects a density that is not g ÷ ml of its own measurement, or not above 0', () => {
    const edits: ((d: NonNullable<AppState['book']['tares'][0]['density']>) => void)[] = [
      (d) => { d.gPerMl = 2; },
      (d) => { d.volumeMl = 0; },
      (d) => { d.weightG = -1; },
      (d) => { d.measuredOn = 'today'; },
    ];
    for (const change of edits) {
      const s = withProfiles();
      change(s.book.tares[0].density!);
      expect(parseBackup(createBackup(s))).toEqual({ ok: false, reason: 'invalid' });
    }
  });
});
