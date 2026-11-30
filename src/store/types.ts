import { Richness, PotType, TareType } from '../data/constants';
import type { BoneSwapH, BoneSwapSoup } from '../data/methods';
import { SaltLevel, Strength } from '../data/strength';
import { OilFinish, OilKind, OilMethod } from '../data/oils';
import { BeefStyle, Meat } from '../data/meatRegions';
import { RegionId } from '../data/regions';
import { Lang } from '../i18n/strings';
import { Assist } from '../engine/timeline';
import { SoupKey } from '../engine/plan';
import type { PorkBones } from '../engine/sharedPot';
import { UnitSystem } from '../ui/format';
import type { DensityCalibration } from '../engine/density';
import type { IngredientProfile, TareSlot } from '../engine/ingredientProfile';

export interface Settings {
  lang: Lang;
  units: UnitSystem;
  region: RegionId | null; // null until confirmed
  assist: Assist;
  theme: 'costume' | 'plain';
  /** Brief v3.0 section 13: Regular (default), Firm or Strong. */
  strength: Strength;
  /** Neutral choice from brief v3.3 section 13. */
  useUmamiProducts: boolean;
}

export interface AdvancedBatchState {
  chintanPrewarm: boolean;
  skimScum: 'skim' | 'leave';
  /** Blanch or steam the bones before the boil (owner, 2026-11-30). Pork blanches and chicken steams by default. */
  porkPreCook?: 'blanch' | 'steam';
  chickenPreCook?: 'blanch' | 'steam';
  porkParts: ('leg' | 'head' | 'chicken-feet' | 'back-bones' | 'niboshi')[];
  porkFinishAtMin: number;
  legHeadHours: number;
  handBlenderFinish: boolean;
  katsuMethod: 'owner' | 'simmer40';
  /** Owner, 2026-12-01: simmer and strain (clear), or blend with the soaking water and never strain. Absent means clear. */
  niboshiMethod?: 'clear' | 'blend';
  niboshiSoak: '30-minutes' | 'overnight-in-fridge';
  niboshiStrength: 'light' | 'strong';
  niboshiSecondG: number;
  kombuReplacementAmountsG: number[];
  /** Bone swap hour per long-boil soup (owner, 2026-12-01). Absent means no swap. Never used in the shared pot. */
  boneSwapAtH?: Partial<Record<BoneSwapSoup, BoneSwapH>>;
  /** Owner, 2026-12-01: hold at 60°C (heat), or soak overnight in the refrigerator with no heat (cold). Absent means heat. */
  kombuMethod?: 'heat' | 'cold';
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
  advanced?: AdvancedBatchState;
  /** Owner, 2026-11-29: cook pork and chicken paitan in one pot. Used only when the combo can share a pot. */
  sharePot?: boolean;
  /** Owner, 2026-11-29: the pork witch's bones (pork, beef, or both). Absent means pork. */
  porkBones?: PorkBones;
}

export interface CookState {
  soup: SoupKey | null;
  index: number;
  /** Epoch ms when the current step's timer started. */
  timerStartedAt: number | null;
  /**
   * Hours per long-boil timer, asked before cooking starts (owner, 2026-11-30). Null or missing: not asked yet.
   * A cook already under way without it uses one hour, as before.
   */
  everyH?: number | null;
}

export interface TarePage {
  id: string;
  name: string;
  type: TareType;
  /** Rows. A row with `profileId` is a template slot whose salt % comes from that ingredient profile. */
  ingredients: TareSlot[];
  finalG: number | null;
  /** Measured density of this tare (bedrock-label-reader R4.2). Absent: the fallback for the type. */
  density?: DensityCalibration;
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
  circulatingBath?: boolean;
  pots: { id: string; name: string; type: PotType; diameter: number; depth: number }[];
}

export interface OilPage {
  id: string;
  name: string;
  kind: OilKind;
  method: OilMethod;
  /** Stored in ml (brief 11 rule 9). */
  amountMl: number;
  finish?: OilFinish;
}

export interface ChashuPage {
  id: string;
  /** Older pages omit meat and migrate to pork. */
  meat?: Meat;
  beefStyle?: BeefStyle;
  beefRoastConfirmed?: boolean;
  name: string;
  method: 'nibuta' | 'lowtemp' | 'yakibuta';
  shape: 'block' | 'roll';
  /** Weight of the meat in g (owner, 2026-11-30). Pages saved before keep `thicknessCm` instead. */
  massG?: number;
  thicknessCm?: number;
  targetC: number | null;
  bathC: number | null;
  totalMin: number | null;
  holdSec?: number | null;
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
  /** Saved ingredient profiles (bedrock-label-reader R3.4). Older data has none. */
  ingredients: IngredientProfile[];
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
  /** With no tare page: 'design' works out the tare salinity the taste needs; 'manual' takes a typed salt %. */
  tareMode: 'design' | 'manual';
  /** Tare per bowl as a share of the bowl's total (owner base: 30 ml in 350 ml). */
  tareShare: number;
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
  oilFinish: OilFinish;
  /** A cold soup (owner, 2026-11-30): its oil is a plant oil. */
  coldSoup: boolean;
}

export interface AppState {
  settings: Settings;
  plan: PlanState;
  cook: CookState;
  book: Book;
  bowl: BowlState;
}
