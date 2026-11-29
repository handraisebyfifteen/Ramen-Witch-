// Saved ingredient profiles and tare-page templates (bedrock-label-reader R3.4). Pure.
// A tare slot can use a profile; its salt % then comes from the profile, and editing the profile updates every slot
// that uses it. Nothing here holds a built-in product value: profiles are only what the user saved.
import { resolveIngredientMetadata, TareIngredient } from '../data/tareIngredients';
import { isLocalDate, isValidDensity } from './density';

export type ProfileSource = 'manual' | 'label' | 'catalog';
export const PROFILE_SOURCES: readonly ProfileSource[] = ['manual', 'label', 'catalog'];

export interface IngredientProfile {
  id: string;
  name: string;
  /** Salt %, 0-100 (same rule as the tare page). */
  saltPct: number;
  /** g/ml of the ingredient itself, if known. */
  densityGPerMl: number | null;
  /** Where the salt % came from. */
  source: ProfileSource;
  /** Local date the values were last checked, YYYY-MM-DD. */
  checkedOn: string;
}

/** A tare-page ingredient row. `profileId` makes the row a template slot. */
export interface TareSlot extends TareIngredient {
  profileId?: string;
  /** The salt % is the food-composition-table value for this kind (src/data/saltStandards.ts) until the cook types another. */
  saltStandard?: string;
}

/** The pieces of a tare page this module reads and writes. */
interface PageLike { ingredients: TareSlot[] }

export const PROFILE_NAME_MAX = 200;

export type ProfileCheck =
  | { ok: true; profile: IngredientProfile }
  | { ok: false; reason: 'not-a-profile' | 'name' | 'salt' | 'density' | 'date' | 'source' };

/** Check a profile before it is saved, loaded or imported. Unknown fields are dropped. */
export function checkProfile(value: unknown): ProfileCheck {
  if (typeof value !== 'object' || value === null || Array.isArray(value)) return { ok: false, reason: 'not-a-profile' };
  const p = value as Record<string, unknown>;
  if (typeof p.id !== 'string' || p.id === '' || p.id.length > 64) return { ok: false, reason: 'not-a-profile' };
  if (typeof p.name !== 'string' || p.name.trim() === '' || p.name.length > PROFILE_NAME_MAX) return { ok: false, reason: 'name' };
  if (typeof p.saltPct !== 'number' || !Number.isFinite(p.saltPct) || p.saltPct < 0 || p.saltPct > 100) return { ok: false, reason: 'salt' };
  const density = p.densityGPerMl ?? null;
  if (density !== null && !isValidDensity(density)) return { ok: false, reason: 'density' };
  if (!isLocalDate(p.checkedOn)) return { ok: false, reason: 'date' };
  if (!PROFILE_SOURCES.includes(p.source as ProfileSource)) return { ok: false, reason: 'source' };
  return {
    ok: true,
    profile: {
      id: p.id, name: p.name.trim(), saltPct: p.saltPct, densityGPerMl: density,
      source: p.source as ProfileSource, checkedOn: p.checkedOn,
    },
  };
}

/** Use a profile in a slot: its salt % is copied in, and an empty slot name takes the profile name. */
export function linkSlot<T extends TareSlot>(slot: T, profile: IngredientProfile): T {
  return { ...slot, profileId: profile.id, saltPct: profile.saltPct, name: slot.name.trim() === '' ? profile.name : slot.name };
}

/** Stop using a profile. The slot keeps the values it has now. */
export function unlinkSlot<T extends TareSlot>(slot: T): T {
  const { profileId: _drop, ...rest } = slot;
  void _drop;
  return rest as T;
}

/**
 * Bring every slot in line with its profile: salt % from the profile; a slot whose profile no longer exists is
 * unlinked and keeps its values. Pages and slots that do not change keep their identity.
 */
export function syncPages<P extends PageLike>(pages: P[], profiles: readonly IngredientProfile[]): P[] {
  const byId = new Map(profiles.map((p) => [p.id, p]));
  let changedAny = false;
  const next = pages.map((page) => {
    let changed = false;
    const ingredients = page.ingredients.map((slot) => {
      if (slot.profileId === undefined) return slot;
      const profile = byId.get(slot.profileId);
      if (!profile) { changed = true; return unlinkSlot(slot); }
      if (slot.saltPct === profile.saltPct) return slot;
      changed = true;
      return { ...slot, saltPct: profile.saltPct };
    });
    if (!changed) return page;
    changedAny = true;
    return { ...page, ingredients };
  });
  return changedAny ? next : pages;
}

interface BookLike<P extends PageLike> { tares: P[]; ingredients: IngredientProfile[] }

/** Save a new or edited profile and update every slot that uses it. */
export function saveProfile<P extends PageLike, B extends BookLike<P>>(book: B, profile: IngredientProfile): B {
  const exists = book.ingredients.some((p) => p.id === profile.id);
  const ingredients = exists ? book.ingredients.map((p) => (p.id === profile.id ? profile : p)) : [...book.ingredients, profile];
  return { ...book, ingredients, tares: syncPages(book.tares, ingredients) };
}

/** Delete a profile. Slots that used it keep their values and become ordinary rows. */
export function deleteProfile<P extends PageLike, B extends BookLike<P>>(book: B, id: string): B {
  const ingredients = book.ingredients.filter((p) => p.id !== id);
  return { ...book, ingredients, tares: syncPages(book.tares, ingredients) };
}

export const profileFor = (slot: TareSlot, profiles: readonly IngredientProfile[]): IngredientProfile | undefined =>
  slot.profileId === undefined ? undefined : profiles.find((p) => p.id === slot.profileId);

// --- When to offer "Calculate from label" (R1.5) ---

/**
 * Generic words for ingredients whose salt varies a lot between products: pastes and seasoned salts.
 * Miso is matched through the ingredient table. No brand or product name belongs here.
 */
const VARIABLE_SALT_WORDS: readonly RegExp[] = [
  /paste/i, /ペースト/, /ジャン/, /醤(?!油)/, /gochujang|doubanjiang|tianmianjiang|jiang\b/i,
  /seasoned salt|seasoning salt|herb salt|garlic salt/i, /味塩|調味塩|ハーブ塩|ハーブソルト|ガーリックソルト/,
  /塩麹|塩こうじ|shio ?koji/i,
];

export type LabelPrompt = 'open' | 'offer' | 'none';

/**
 * 'open': salt varies by product, so placing it opens "Calculate from label" (miso, pastes, seasoned salt).
 * 'offer': another salty ingredient; the label calculation is offered as a link. 'none': no salt role.
 * A row that already uses a profile never opens the form by itself.
 */
export function labelPromptFor(slot: TareSlot): LabelPrompt {
  if (slot.name.trim() === '') return 'none';
  const meta = resolveIngredientMetadata(slot);
  const salty = meta.roles.includes('salt') || slot.saltPct > 0;
  if (slot.profileId !== undefined) return salty ? 'offer' : 'none';
  if (meta.definitionKey === 'miso') return 'open';
  if (meta.definitionKey === undefined && VARIABLE_SALT_WORDS.some((re) => re.test(slot.name.normalize('NFKC')))) return 'open';
  return salty ? 'offer' : 'none';
}
