// Backup file (JSON). The user saves it wherever they like (Drive, iCloud, files, mail).
// Nothing is sent anywhere. The region (location) is never written and never imported.
// Import is all-or-nothing: the file is checked field by field, and a bad file changes nothing.
import { POT_MAX_FILL } from '../data/constants';
import { BONE_SWAP, BoneSwapH, PRE_COOKS } from '../data/methods';
import { AppState, Book, ChashuPage, OilPage, PlanState, Session, Settings, SoupPage, TarePage, Tools } from '../store/types';
import { validOilMl } from './oil';
import { MIN_TARGET_C } from './chashu';
import { BEEF_ROAST_REGIONS, BeefStyle, Meat } from '../data/meatRegions';
import { DEFAULT_STRENGTH } from '../data/strength';
import { overrideInRange, SOUP_KEYS, TYPEABLE, validTypedAmount } from './plan';
import { PORK_BONES } from './sharedPot';
import { ALL_CRESTS, ALL_INGREDIENT_FORMS, ALL_INGREDIENT_ROLES, enrichTareIngredient, isIngredientColor } from '../data/tareIngredients';
import { resolveCircle } from './circle';
import { calibrateDensity, DensityCalibration } from './density';
import { checkProfile, IngredientProfile, syncPages, TareSlot } from './ingredientProfile';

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
  const ingredients = arr(o.ingredients).map((r): TareSlot => {
    const i = obj(r);
    const roles = i.roles === undefined ? undefined : [...new Set(arr(i.roles).map((x) => oneOf(x, ALL_INGREDIENT_ROLES)))];
    const crest = i.crest === undefined ? undefined : oneOf(i.crest, ALL_CRESTS);
    const color = i.color === undefined ? undefined : isIngredientColor(i.color) ? i.color : bad();
    const carrierLiquidMl = i.carrierLiquidMl === undefined ? undefined : num(i.carrierLiquidMl, 0, 1e6);
    // Added with ingredient profiles. Older backups do not have it; a dangling id is rejected in parseBackup.
    const profileId = i.profileId === undefined ? undefined : str(i.profileId, 64);
    // Added 2026-11-29: which food-table kind the salt % came from. Only a label; the salt % itself is above.
    const saltStandard = i.saltStandard === undefined ? undefined : str(i.saltStandard, 40);
    // Added 2026-11-29: the cook's choice of how the ingredient behaves in water (miso tare hints).
    const form = i.form === undefined ? undefined : oneOf(i.form, ALL_INGREDIENT_FORMS);
    const row: TareSlot = enrichTareIngredient({ name: str(i.name), grams: num(i.grams, 0, 1e6), saltPct: num(i.saltPct, 0, 100), roles, crest, color, carrierLiquidMl });
    return { ...row, ...(profileId === undefined ? {} : { profileId }), ...(saltStandard === undefined ? {} : { saltStandard }), ...(form === undefined ? {} : { form }) };
  });
  const core = resolveCircle({ tareType, ingredients, strength: 'regular' });
  const page: TarePage = {
    id: str(o.id, 64), name: str(o.name), type: core.coreType,
    ingredients,
    finalG: numOrNull(o.finalG, 0, 1e6),
  };
  const density = o.density === undefined ? undefined : calibration(o.density);
  return density === undefined ? page : { ...page, density };
}

/** A density measurement is rebuilt from its volume, weight and date, so the stored ratio must match them. */
function calibration(v: unknown): DensityCalibration {
  const o = obj(v);
  const r = calibrateDensity(num(o.volumeMl, 0, 1e6), num(o.weightG, 0, 1e6), str(o.measuredOn, 10));
  if (!r.ok) return bad();
  const stored = num(o.gPerMl, 0, 1e6);
  if (Math.abs(stored - r.calibration.gPerMl) > 1e-9 * r.calibration.gPerMl) bad();
  return r.calibration;
}

function profile(v: unknown): IngredientProfile {
  const r = checkProfile(v);
  return r.ok ? r.profile : bad();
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
    circulatingBath: o.circulatingBath === undefined ? false : bool(o.circulatingBath),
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
    method: oneOf(o.method, ['from-broth', 'render', 'render-75', 'same-day-skim', 'water-clear', 'slow-infusion', 'infuse'] as const), amountMl: amountMl as number,
    finish: o.finish === undefined ? 'floated' : oneOf(o.finish, ['mixed', 'floated'] as const),
  };
}

function chashu(v: unknown): ChashuPage {
  const o = obj(v);
  const meat = o.meat === undefined ? 'pork' : oneOf<Meat>(o.meat, ['pork', 'chicken', 'beef']);
  const beefStyle = o.beefStyle === undefined ? undefined : oneOf<BeefStyle>(o.beefStyle, ['roast', 'full']);
  const beefRoastConfirmed = o.beefRoastConfirmed === undefined ? false : bool(o.beefRoastConfirmed);
  const method = oneOf(o.method, ['nibuta', 'lowtemp', 'yakibuta'] as const);
  const shape = oneOf(o.shape, ['block', 'roll'] as const);
  const targetC = numOrNull(o.targetC, 0, 150);
  const bathC = numOrNull(o.bathC, 0, 150);
  const totalMin = numOrNull(o.totalMin, 0, 1e5);
  const holdSec = o.holdSec === undefined || o.holdSec === null ? null : num(o.holdSec, 0, 1e6);
  // Pages carry the weight (owner, 2026-11-30); pages saved before carry the thickness.
  const massG = o.massG === undefined ? undefined : num(o.massG, 0, 1e5);
  const thicknessCm = o.thicknessCm === undefined ? undefined : num(o.thicknessCm, 0, 100);
  if (massG === undefined && thicknessCm === undefined) bad();
  if (method === 'lowtemp') {
    if ((targetC === null) !== (bathC === null)) bad();
    if (targetC !== null && bathC !== null && Math.abs(bathC - (targetC + 1)) > 1e-9) bad();
    if (targetC !== null && (totalMin === null || totalMin <= 0)) bad();
  } else if (bathC !== null) bad();
  if (targetC !== null && targetC < MIN_TARGET_C) {
    const usRoast = BEEF_ROAST_REGIONS.US?.lines.some((line) => line.tempC === targetC && line.holdSec === holdSec) ?? false;
    if (!(meat === 'beef' && beefStyle === 'roast' && beefRoastConfirmed && shape === 'block' && method !== 'nibuta' && usRoast)) bad();
  }
  return {
    id: str(o.id, 64), name: str(o.name), meat, beefStyle, beefRoastConfirmed,
    method, shape, ...(massG === undefined ? {} : { massG }), ...(thicknessCm === undefined ? {} : { thicknessCm }),
    targetC, bathC, totalMin, holdSec, note: str(o.note, 2000),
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

/** Bone swap hours (owner, 2026-12-01): only pork and chicken paitan, only 8 or 12. Older backups have none. */
function boneSwap(v: unknown): NonNullable<PlanState['advanced']>['boneSwapAtH'] {
  if (v === undefined) return {};
  const o = obj(v);
  if (Object.keys(o).some((k) => k !== 'pork' && k !== 'chicken_paitan')) bad();
  const out: NonNullable<NonNullable<PlanState['advanced']>['boneSwapAtH']> = {};
  for (const soup of ['pork', 'chicken_paitan'] as const) {
    if (o[soup] === undefined) continue;
    const h = num(o[soup], 0, 100);
    out[soup] = (BONE_SWAP.atHours as readonly number[]).includes(h) ? (h as BoneSwapH) : bad();
  }
  return out;
}

function advancedPlan(v: unknown): PlanState['advanced'] {
  if (v === undefined) return undefined;
  const o = obj(v);
  const parts = arr(o.porkParts).map((x) => oneOf(x, ['leg', 'head', 'chicken-feet', 'back-bones', 'niboshi'] as const));
  return {
    chintanPrewarm: bool(o.chintanPrewarm), skimScum: oneOf(o.skimScum, ['skim', 'leave'] as const),
    porkPreCook: o.porkPreCook === undefined ? 'blanch' : oneOf(o.porkPreCook, PRE_COOKS),
    chickenPreCook: o.chickenPreCook === undefined ? 'steam' : oneOf(o.chickenPreCook, PRE_COOKS),
    porkParts: [...new Set(parts)], porkFinishAtMin: num(o.porkFinishAtMin, 0, 1e6), legHeadHours: num(o.legHeadHours, 10, 14),
    handBlenderFinish: bool(o.handBlenderFinish), katsuMethod: o.katsuMethod === undefined ? 'owner' : oneOf(o.katsuMethod, ['owner', 'simmer40'] as const), niboshiMethod: o.niboshiMethod === undefined ? 'clear' : oneOf(o.niboshiMethod, ['clear', 'blend'] as const), niboshiSoak: oneOf(o.niboshiSoak, ['30-minutes', 'overnight-in-fridge'] as const),
    niboshiStrength: oneOf(o.niboshiStrength, ['light', 'strong'] as const), niboshiSecondG: num(o.niboshiSecondG, 0, 1e8),
    kombuReplacementAmountsG: arr(o.kombuReplacementAmountsG).map((x) => num(x, 0.000001, 1e8)),
    kombuMethod: o.kombuMethod === undefined ? 'heat' : oneOf(o.kombuMethod, ['heat', 'cold'] as const),
    boneSwapAtH: boneSwap(o.boneSwapAtH),
  };
}

function plan(v: unknown): PlanState {
  const o = obj(v);
  const parts = arr(o.parts).map((x) => { const p = obj(x); return { soup: oneOf(p.soup, SOUP_KEYS), share: num(p.share, 0.001, 1e6) }; });
  // An empty team is allowed: the character select can drop every witch (owner, 2026-11-30).
  if (parts.length > SOUP_KEYS.length || new Set(parts.map((p) => p.soup)).size !== parts.length) bad();
  const pot = obj(o.pot);
  const amountsG = typedAmounts(o.amountsG);
  const advanced = advancedPlan(o.advanced);
  if (advanced && advanced.porkParts.length === 0) bad();
  if (advanced && advanced.niboshiSecondG > 0 && amountsG.niboshi !== undefined && advanced.niboshiSecondG >= amountsG.niboshi) bad();
  return {
    parts, richness: oneOf(o.richness, RICHNESS), bowls: num(o.bowls, 1, 1e4), bowlMl: num(o.bowlMl, 100, 2000),
    pot: { type: oneOf(pot.type, POT_TYPES), diameter: num(pot.diameter, 1, 200), depth: num(pot.depth, 1, 200), makerLineMl: numOrNull(pot.makerLineMl, 0, 1e6) },
    kombuGPerL: o.kombuGPerL === null ? null : validTypedAmount(o.kombuGPerL) && o.kombuGPerL < 1e9 ? o.kombuGPerL : bad(), thickCut: bool(o.thickCut),
    amountsG,
    advanced,
    // Older backups have neither: separate pots and pork bones.
    sharePot: o.sharePot === undefined ? false : bool(o.sharePot),
    porkBones: o.porkBones === undefined ? 'pork' : oneOf(o.porkBones, PORK_BONES),
  };
}

function settings(v: unknown): BackupData['settings'] {
  const o = obj(v);
  return {
    lang: oneOf(o.lang, ['ja', 'en'] as const), units: oneOf(o.units, ['metric', 'us'] as const),
    assist: oneOf(o.assist, ['full', 'standard', 'minimal'] as const), theme: oneOf(o.theme, ['costume', 'plain'] as const),
    strength: o.strength === undefined ? DEFAULT_STRENGTH : oneOf(o.strength, ['regular', 'firm', 'strong'] as const),
    useUmamiProducts: o.useUmamiProducts === undefined ? true : bool(o.useUmamiProducts),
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
    // Ingredient profiles were added later; an older backup has none and its rows stay as they are.
    const ingredients = uniqueIds((b.ingredients === undefined ? [] : arr(b.ingredients)).map(profile));
    const profileIds = new Set(ingredients.map((p) => p.id));
    const tares = uniqueIds(arr(b.tares).map(tare));
    if (tares.some((page) => page.ingredients.some((row) => row.profileId !== undefined && !profileIds.has(row.profileId)))) bad();
    const book: Book = {
      // A linked row takes its profile's salt %, as everywhere else in the app.
      tares: syncPages(tares, ingredients),
      soups: uniqueIds(arr(b.soups).map(soupPage)),
      sessions: uniqueIds(arr(b.sessions).map(session)),
      tools: tools(b.tools),
      chashu: uniqueIds(arr(b.chashu).map(chashu)),
      oils: uniqueIds((b.oils === undefined ? [] : arr(b.oils)).map(oil)),
      overrides: overrides(b.overrides),
      ingredients,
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
