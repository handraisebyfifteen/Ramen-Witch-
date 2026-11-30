import { useSyncExternalStore } from 'react';
import { BASE_TARE_SHARE } from '../engine/tareTarget';
import { guessRegion } from '../data/regions';
import { AppState, TarePage } from './types';
import { enrichTareIngredient } from '../data/tareIngredients';
import { resolveCircle } from '../engine/circle';
import { checkProfile, syncPages } from '../engine/ingredientProfile';

const KEY = 'ramen-witch:v1';

export function defaultState(): AppState {
  return {
    settings: {
      lang: typeof navigator !== 'undefined' && navigator.language.startsWith('ja') ? 'ja' : 'en',
      units: 'metric',
      region: null,
      assist: 'standard',
      theme: 'costume',
      strength: 'regular',
      useUmamiProducts: true,
    },
    plan: {
      parts: [{ soup: 'chicken_chintan', share: 1 }],
      richness: 'standard',
      bowls: 10,
      bowlMl: 350,
      pot: { type: 'stock', diameter: 30, depth: 30, makerLineMl: null },
      kombuGPerL: null,
      thickCut: false,
      amountsG: {},
      sharePot: false,
      porkBones: 'pork',
      advanced: { chintanPrewarm: false, skimScum: 'skim', porkPreCook: 'blanch', chickenPreCook: 'steam', porkParts: ['leg'], porkFinishAtMin: 20 * 60, legHeadHours: 12, handBlenderFinish: false, katsuMethod: 'owner', niboshiMethod: 'clear', niboshiSoak: '30-minutes', niboshiStrength: 'light', niboshiSecondG: 0, kombuReplacementAmountsG: [], kombuMethod: 'heat', boneSwapAtH: {} },
    },
    cook: { soup: null, index: 0, timerStartedAt: null, everyH: null },
    book: { tares: [], soups: [], sessions: [], tools: { spoons: [], staffMl: null, pots: [] }, chashu: [], oils: [], overrides: {}, ingredients: [] },
    bowl: { tareId: null, tareMode: 'design', tareShare: BASE_TARE_SHARE, tareType: 'shoyu', tarePct: 16, bowlG: 350, level: null, snapshot: null, oilId: null, oilKind: 'animal', oilMethod: 'render', oilName: 'chicken-oil', oilMl: 5, oilFinish: 'floated', coldSoup: false },
  };
}

/** Fill defaults under saved data. Exported for tests. */
export function merge<T>(base: T, saved: unknown): T {
  if (saved === null || typeof saved !== 'object' || Array.isArray(base) || typeof base !== 'object' || base === null) {
    return (saved === undefined || saved === null ? base : (saved as T));
  }
  const out: Record<string, unknown> = { ...(base as Record<string, unknown>) };
  for (const k of Object.keys(saved as object)) {
    out[k] = k in out ? merge(out[k], (saved as Record<string, unknown>)[k]) : (saved as Record<string, unknown>)[k];
  }
  return out as T;
}


/** Migrate pre-circle pages without changing their grams, salt %, final weight or calculated power. */
export function migrateTarePage(page: TarePage): TarePage {
  const ingredients = page.ingredients.map(enrichTareIngredient);
  const core = resolveCircle({ tareType: page.type, ingredients, strength: 'regular' });
  return { ...page, type: core.coreType, ingredients };
}

/**
 * Older data has no ingredient profiles (an empty list, so every row stays as it was). A profile that no longer checks
 * out is dropped, and the rows that used it keep their values. Linked rows take the salt % of their profile.
 */
export function migrateState(s: AppState): AppState {
  const seen = new Set<string>();
  const profiles = (Array.isArray(s.book.ingredients) ? s.book.ingredients : []).flatMap((p) => {
    const checked = checkProfile(p);
    if (!checked.ok || seen.has(checked.profile.id)) return [];
    seen.add(checked.profile.id);
    return [checked.profile];
  });
  const tares = syncPages(s.book.tares.map(migrateTarePage), profiles);
  return { ...s, book: { ...s.book, ingredients: profiles, tares } };
}
function load(): AppState {
  const base = defaultState();
  try {
    const raw = localStorage.getItem(KEY);
    return raw ? migrateState(merge(base, JSON.parse(raw))) : base;
  } catch {
    return base;
  }
}

let state: AppState = load();
const listeners = new Set<() => void>();

export function update(fn: (s: AppState) => AppState): void {
  state = fn(state);
  try { localStorage.setItem(KEY, JSON.stringify(state)); } catch { /* storage full or blocked */ }
  listeners.forEach((l) => l());
}

export function useAppState(): AppState {
  return useSyncExternalStore(
    (cb) => { listeners.add(cb); return () => listeners.delete(cb); },
    () => state,
    () => state,
  );
}

export const regionGuess = () => guessRegion(typeof navigator !== 'undefined' ? navigator.language : 'en');
export const uid = () => Math.random().toString(36).slice(2, 10);
