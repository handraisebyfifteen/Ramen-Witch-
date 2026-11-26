import { Richness, PotType, TareType } from '../data/constants';
import { SaltLevel, Strength } from '../data/strength';
import { OilKind, OilMethod } from '../data/oils';
import { TareIngredient } from '../data/tareIngredients';
import { RegionId } from '../data/regions';
import { Lang } from '../i18n/strings';
import { Assist } from '../engine/timeline';
import { SoupKey } from '../engine/plan';
import { UnitSystem } from '../ui/format';

export interface Settings {
  lang: Lang;
  units: UnitSystem;
  region: RegionId | null; // null until confirmed
  assist: Assist;
  theme: 'costume' | 'plain';
  /** Brief v3.0 section 13: Regular (default), Firm or Strong. */
  strength: Strength;
}

export interface PlanState {
  parts: { soup: SoupKey; share: number }[];
  richness: Richness;
  bowls: number;
  bowlMl: number;
  pot: { type: PotType; diameter: number; depth: number; makerLineMl: number | null };
  kombuGPerL: number | null;
  thickCut: boolean;
  /**
   * Total amounts the user typed, in g, per soup (brief 7.4). Missing means the level's starting value.
   * Not capped (only finite and > 0 is used).
   */
  amountsG: Partial<Record<SoupKey, number>>;
}

export interface CookState {
  soup: SoupKey | null;
  index: number;
  /** Epoch ms when the current step's timer started. */
  timerStartedAt: number | null;
}

export interface TarePage {
  id: string;
  name: string;
  type: TareType;
  ingredients: TareIngredient[];
  finalG: number | null;
}

export interface SoupPage {
  id: string;
  name: string;
  soup: SoupKey;
  richness: Richness;
  /** kg per liter (bones, shellfish) or g per liter (dashi). */
  perL: number;
  note: string;
}

export type BodyNote = 'thin' | 'right' | 'heavy';

export interface Session {
  id: string;
  date: string;
  soup: SoupKey;
  richness: Richness;
  potName: string;
  plannedL: number;
  actualL: number;
  waterL: number;
  brix: number | null;
  waterType: 'tap' | 'soft' | 'hard' | 'filtered';
  hardness: number | null;
  tasteLevel: number | null;
  toppedUp: boolean | null;
  /** Brief 10: "a body note (too thin / just right / too heavy)". Optional: older records do not have it. */
  /** Brief v3.0 section 10. */
  strength?: Strength;
  expectedLow?: number | null;
  expectedHigh?: number | null;
  body?: BodyNote | null;
  /** Ingredient actually used per finished liter (kg/L for bones and shellfish, g/L for dashi). Older records: absent. */
  usedPerL?: number | null;
}

export interface Tools {
  spoons: { id: string; name: string; ml: number }[];
  staffMl: number | null;
  pots: { id: string; name: string; type: PotType; diameter: number; depth: number }[];
}

export interface OilPage {
  id: string;
  name: string;
  kind: OilKind;
  method: OilMethod;
  /** Stored in ml (brief 11 rule 9). */
  amountMl: number;
}

export interface ChashuPage {
  id: string;
  name: string;
  method: 'nibuta' | 'lowtemp' | 'yakibuta';
  shape: 'block' | 'roll';
  thicknessCm: number;
  targetC: number | null;
  bathC: number | null;
  totalMin: number | null;
  note: string;
}

export interface Book {
  tares: TarePage[];
  soups: SoupPage[];
  sessions: Session[];
  tools: Tools;
  chashu: ChashuPage[];
  oils: OilPage[];
  overrides: Record<string, number>;
}

/** What the user saw when they picked the level. Shown unchanged while the bowl is locked. */
export interface BowlSnapshot {
  tareType: TareType;
  tarePct: number;
  bowlG: number;
  castMl: number;
  castG: number;
  topOk: boolean;
  topMl: number;
  topG: number;
  capped: boolean;
  checkTarePage: boolean;
  soupLow: number;
  soupHigh: number;
  strength?: Strength;
  expectedLow?: number;
  expectedHigh?: number;
}

/** The current bowl. Persisted. Once `level` is set, only the new-bowl action clears it (fixed rule 3). */
export interface BowlState {
  tareId: string | null;
  tareType: TareType;
  tarePct: number;
  bowlG: number;
  level: SaltLevel | null;
  snapshot: BowlSnapshot | null;
  oilId: string | null;
  oilKind: OilKind;
  oilMethod: OilMethod;
  oilName: string;
  oilMl: number;
}

export interface AppState {
  settings: Settings;
  plan: PlanState;
  cook: CookState;
  book: Book;
  bowl: BowlState;
}
