// Backup file (JSON). The user saves it wherever they like (Drive, iCloud, files, mail).
// Nothing is sent anywhere. The region (location) is never written and never imported.
// Import is all-or-nothing: the file is checked field by field, and a bad file changes nothing.
import { POT_MAX_FILL } from '../data/constants';
import { AppState, Book, ChashuPage, OilPage, PlanState, Session, Settings, SoupPage, TarePage, Tools } from '../store/types';
import { validOilMl } from './oil';
import { MIN_TARGET_C } from './chashu';
import { DEFAULT_STRENGTH } from '../data/strength';
import { overrideInRange, SOUP_KEYS, TYPEABLE, validTypedAmount } from './plan';
import { ALL_CRESTS, ALL_INGREDIENT_ROLES, enrichTareIngredient, isIngredientColor, TareIngredient } from '../data/tareIngredients';
import { resolveCircle } from './circle';

export const BACKUP_APP = 'ramen-witch';
export const BACKUP_VERSION = 1;
export const BACKUP_MAX_CHARS = 2_000_000;
const MAX_ITEMS = 2000;

export interface BackupData {
  settings: Omit<Settings, 'region'>;
  plan: PlanState;
  book: Book;
}

export function createBackup(s: AppState): string {
  const { region: _region, ...settings } = s.settings;
  void _region;
  const data: BackupData = { settings, plan: s.plan, book: s.book };
  return JSON.stringify({ app: BACKUP_APP, version: BACKUP_VERSION, data }, null, 2);
}

export type BackupResult =
  | { ok: true; data: BackupData }
  | { ok: false; reason: 'too-large' | 'not-json' | 'not-a-backup' | 'wrong-version' | 'invalid' };

class Bad extends Error {}
const bad = (): never => { throw new Bad(); };

const isObj = (v: unknown): v is Record<string, unknown> => typeof v === 'object' && v !== null && !Array.isArray(v);
const str = (v: unknown, max = 200): string => (typeof v === 'string' && v.length <= max ? v : bad());
const num = (v: unknown, min: number, max: number): number =>
  typeof v === 'number' && Number.isFinite(v) && v >= min && v <= max ? v : bad();
const numOrNull = (v: unknown, min: number, max: number): number | null => (v === null ? null : num(v, min, max));
const bool = (v: unknown): boolean => (typeof v === 'boolean' ? v : bad());
const oneOf = <T extends string>(v: unknown, list: readonly T[]): T => (list.includes(v as T) ? (v as T) : bad());
const arr = (v: unknown): unknown[] => (Array.isArray(v) && v.length <= MAX_ITEMS ? v : bad());
const obj = (v: unknown): Record<string, unknown> => (isObj(v) ? v : bad());

function uniqueIds<T extends { id: string }>(items: T[]): T[] {
  if (new Set(items.map((i) => i.id)).size !== items.length) bad();
  return items;
}

const RICHNESS = ['light', 'standard', 'rich'] as const;
const TARE_TYPES = ['shoyu', 'shio', 'miso'] as const;
const POT_TYPES = Object.keys(POT_MAX_FILL) as (keyof typeof POT_MAX_FILL)[];

function tare(v: unknown): TarePage {
  const o = obj(v);
  const tareType = oneOf(o.type, TARE_TYPES);
  const ingredients = arr(o.ingredients).map((r): TareIngredient => {
    const i = obj(r);
    const roles = i.roles === undefined ? undefined : [...new Set(arr(i.roles).map((x) => oneOf(x, ALL_INGREDIENT_ROLES)))];
    const crest = i.crest === undefined ? undefined : oneOf(i.crest, ALL_CRESTS);
    const color = i.color === undefined ? undefined : isIngredientColor(i.color) ? i.color : bad();
    return enrichTareIngredient({ name: str(i.name), grams: num(i.grams, 0, 1e6), saltPct: num(i.saltPct, 0, 100), roles, crest, color });
  });
  const core = resolveCircle({ tareType, ingredients, strength: 'regular' });
  return {
    id: str(o.id, 64), name: str(o.name), type: core.coreType,
    ingredients,
    finalG: numOrNull(o.finalG, 0, 1e6),
  };
}

function soupPage(v: unknown): SoupPage {
  const o = obj(v);
  return {
    id: str(o.id, 64), name: str(o.name), soup: oneOf(o.soup, SOUP_KEYS), richness: oneOf(o.richness, RICHNESS),
    perL: num(o.perL, 0, 1e5), note: str(o.note, 2000),
  };
}

function session(v: unknown): Session {
  const o = obj(v);
  const level = o.tasteLevel === null ? null : num(o.tasteLevel, 1, 7);
  if (level !== null && !Number.isInteger(level)) bad();
  const expectedLow = o.expectedLow === undefined || o.expectedLow === null ? null : num(o.expectedLow, 0, 100);
  const expectedHigh = o.expectedHigh === undefined || o.expectedHigh === null ? null : num(o.expectedHigh, 0, 100);
  if ((expectedLow === null) !== (expectedHigh === null) || (expectedLow !== null && expectedHigh !== null && expectedLow > expectedHigh)) bad();
  return {
    id: str(o.id, 64), date: str(o.date, 10), soup: oneOf(o.soup, SOUP_KEYS), richness: oneOf(o.richness, RICHNESS),
    potName: str(o.potName), plannedL: num(o.plannedL, 0, 1e4), actualL: num(o.actualL, 0, 1e4), waterL: num(o.waterL, 0, 1e4),
    brix: numOrNull(o.brix, 0, 100), waterType: oneOf(o.waterType, ['tap', 'soft', 'hard', 'filtered'] as const),
    hardness: numOrNull(o.hardness, 0, 1e5), tasteLevel: level, toppedUp: o.toppedUp === null ? null : bool(o.toppedUp),
    // Added with brief v2.6. Older backups do not have them.
    body: o.body === undefined || o.body === null ? null : oneOf(o.body, ['thin', 'right', 'heavy'] as const),
    usedPerL: o.usedPerL === undefined || o.usedPerL === null ? null : num(o.usedPerL, 0.000001, 1e6),
    strength: o.strength === undefined ? undefined : oneOf(o.strength, ['regular', 'firm', 'strong'] as const),
    expectedLow,
    expectedHigh,
  };
}

function tools(v: unknown): Tools {
  const o = obj(v);
  return {
    spoons: uniqueIds(arr(o.spoons).map((x) => { const s = obj(x); return { id: str(s.id, 64), name: str(s.name), ml: num(s.ml, 0.1, 1000) }; })),
    staffMl: numOrNull(o.staffMl, 0.1, 5000),
    pots: uniqueIds(arr(o.pots).map((x) => {
      const p = obj(x);
      return { id: str(p.id, 64), name: str(p.name), type: oneOf(p.type, POT_TYPES), diameter: num(p.diameter, 1, 200), depth: num(p.depth, 1, 200) };
    })),
  };
}

function oil(v: unknown): OilPage {
  const o = obj(v);
  const amountMl = o.amountMl;
  if (!validOilMl(amountMl)) bad();
  return {
    id: str(o.id, 64), name: str(o.name), kind: oneOf(o.kind, ['animal', 'aroma'] as const),
    method: oneOf(o.method, ['from-broth', 'render', 'render-75', 'infuse'] as const), amountMl: amountMl as number,
  };
}

function chashu(v: unknown): ChashuPage {
  const o = obj(v);
  const targetC = numOrNull(o.targetC, 0, 150);
  const bathC = numOrNull(o.bathC, 0, 150);
  // Brief 8.4: never below 60°C. Brief 8.3: bath = target + 1°C. Target and bath come as a pair.
  if (targetC !== null && targetC < MIN_TARGET_C) bad();
  if ((targetC === null) !== (bathC === null)) bad();
  if (targetC !== null && bathC !== null && Math.abs(bathC - (targetC + 1)) > 1e-9) bad();
  return {
    id: str(o.id, 64), name: str(o.name), method: oneOf(o.method, ['nibuta', 'lowtemp', 'yakibuta'] as const),
    shape: oneOf(o.shape, ['block', 'roll'] as const), thicknessCm: num(o.thicknessCm, 0, 100),
    targetC, bathC, totalMin: numOrNull(o.totalMin, 0, 1e5), note: str(o.note, 2000),
  };
}

function overrides(v: unknown): Record<string, number> {
  const o = obj(v);
  const out: Record<string, number> = {};
  for (const k of Object.keys(o)) {
    // Same check the plan uses: known key, finite, within 0.5x-2x of the initial value.
    const v = o[k];
    if (!overrideInRange(k, v)) bad();
    out[k] = v as number;
  }
  return out;
}

/**
 * Typed amounts (brief 7.4): no upper cap, so only "finite and > 0" is checked, plus a known soup key.
 * Older backups have none. The plan screen can only produce amounts below 1e9 g.
 */
function typedAmounts(v: unknown): PlanState['amountsG'] {
  if (v === undefined) return {};
  const o = obj(v);
  const out: PlanState['amountsG'] = {};
  for (const k of Object.keys(o)) {
    const key = oneOf(k, TYPEABLE);
    if (!validTypedAmount(o[k]) || (o[k] as number) >= 1e9) bad();
    out[key] = o[k] as number;
  }
  return out;
}

function plan(v: unknown): PlanState {
  const o = obj(v);
  const parts = arr(o.parts).map((x) => { const p = obj(x); return { soup: oneOf(p.soup, SOUP_KEYS), share: num(p.share, 0.001, 1e6) }; });
  if (parts.length < 1 || parts.length > SOUP_KEYS.length || new Set(parts.map((p) => p.soup)).size !== parts.length) bad();
  const pot = obj(o.pot);
  return {
    parts, richness: oneOf(o.richness, RICHNESS), bowls: num(o.bowls, 1, 1e4), bowlMl: num(o.bowlMl, 100, 2000),
    pot: { type: oneOf(pot.type, POT_TYPES), diameter: num(pot.diameter, 1, 200), depth: num(pot.depth, 1, 200), makerLineMl: numOrNull(pot.makerLineMl, 0, 1e6) },
    kombuGPerL: o.kombuGPerL === null ? null : validTypedAmount(o.kombuGPerL) && o.kombuGPerL < 1e9 ? o.kombuGPerL : bad(), thickCut: bool(o.thickCut),
    amountsG: typedAmounts(o.amountsG),
  };
}

function settings(v: unknown): BackupData['settings'] {
  const o = obj(v);
  return {
    lang: oneOf(o.lang, ['ja', 'en'] as const), units: oneOf(o.units, ['metric', 'us'] as const),
    assist: oneOf(o.assist, ['full', 'standard', 'minimal'] as const), theme: oneOf(o.theme, ['costume', 'plain'] as const),
    strength: o.strength === undefined ? DEFAULT_STRENGTH : oneOf(o.strength, ['regular', 'firm', 'strong'] as const),
  };
}

/** Check a backup file. Unknown fields are dropped. Any problem rejects the whole file. */
export function parseBackup(text: string): BackupResult {
  if (typeof text !== 'string' || text.length > BACKUP_MAX_CHARS) return { ok: false, reason: 'too-large' };
  let json: unknown;
  try { json = JSON.parse(text); } catch { return { ok: false, reason: 'not-json' }; }
  if (!isObj(json) || json.app !== BACKUP_APP || !isObj(json.data)) return { ok: false, reason: 'not-a-backup' };
  if (json.version !== BACKUP_VERSION) return { ok: false, reason: 'wrong-version' };
  try {
    const d = json.data;
    const b = obj(d.book);
    const book: Book = {
      tares: uniqueIds(arr(b.tares).map(tare)),
      soups: uniqueIds(arr(b.soups).map(soupPage)),
      sessions: uniqueIds(arr(b.sessions).map(session)),
      tools: tools(b.tools),
      chashu: uniqueIds(arr(b.chashu).map(chashu)),
      oils: uniqueIds((b.oils === undefined ? [] : arr(b.oils)).map(oil)),
      overrides: overrides(b.overrides),
    };
    return { ok: true, data: { settings: settings(d.settings), plan: plan(d.plan), book } };
  } catch (e) {
    if (e instanceof Bad) return { ok: false, reason: 'invalid' };
    throw e;
  }
}

/**
 * Replace the book, plan and settings with the backup. The region, the current bowl (and its one-taste lock)
 * and the running cook are left alone.
 */
export function applyBackup(s: AppState, data: BackupData): AppState {
  return { ...s, settings: { ...data.settings, region: s.settings.region }, plan: data.plan, book: data.book };
}
