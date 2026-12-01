import { TARE_DENSITY, TareType } from '../data/constants';
import { Strength } from '../data/strength';
import {
  Crest,
  IngredientRole,
  ResolvedIngredientMetadata,
  SweetIcon,
  TareIngredientMetadata,
  TareIngredientKey,
  resolveIngredientMetadata,
} from '../data/tareIngredients';
import { MisoDissolveHints, misoDissolveHints } from './misoTare';
import { SoupKey } from './plan';

export const CIRCLE_CENTER = 200;
export const SWEET_RING_RADIUS = 112;
export const EXTRACT_RING_RADIUS = 145;
export const SWEET_BEAD_COUNT = 39;
export const EXTRACT_ICONS_PER_CONTRIBUTION = 2;
export const SWEET_BEAD_MARK_RADIUS = 4;
export const EXTRACT_ICON_MARK_RADIUS = 9;
export const SHIO_MIN_CIRCLES = 7;
export const SHIO_MAX_CIRCLES = 19;

export const OUTER_RADIUS: Record<Strength, number> = {
  regular: 170,
  firm: 180,
  strong: 190,
};

export interface Point {
  x: number;
  y: number;
}

export interface CirclePoint extends Point {
  angleDeg: number;
}

export interface CircleIngredientInput extends TareIngredientMetadata {
  name: string;
  grams?: number;
}

export interface ResolvedCircleIngredient extends ResolvedIngredientMetadata {
  name: string;
  index: number;
}

export interface SweetBead extends CirclePoint {
  ingredientIndex: number;
  ingredientName: string;
  icon: SweetIcon;
  color: string;
  markRadius: number;
}

export interface ExtractIcon extends CirclePoint {
  iconIndex: 0 | 1;
  markRadius: number;
}

export interface ExtractContribution {
  source: 'ingredient' | 'broth';
  sourceIndex: number;
  name: string;
  crest: Crest;
  color: string;
  icons: [ExtractIcon, ExtractIcon];
}

export interface ShioCircle extends Point {
  radius: number;
  /** 0 the centre, 1 the Seed of Life's six, 2 the Flower of Life's outer twelve. The bloom and the summon light go ring by ring. */
  ring: 0 | 1 | 2;
}

export type CoreFigure = 'upright-pentagram' | 'seed-flower' | 'triquetra';

export type CoreGeometry =
  | { type: 'shoyu'; figure: 'upright-pentagram'; points: Point[] }
  | { type: 'shio'; figure: 'seed-flower'; circles: ShioCircle[] }
  | { type: 'miso'; figure: 'triquetra'; path: string };

export interface RolePresence {
  salt: boolean;
  sweet: boolean;
  extract: boolean;
}

export interface CircleInput {
  tareType: TareType;
  ingredients: readonly CircleIngredientInput[];
  strength: Strength;
  pairedSoups?: readonly SoupKey[];
  /** Final tare weight after reduction/dilution; same denominator used by tare salinity when present. */
  finalG?: number | null;
}

export interface ResolvedCircle {
  coreType: TareType;
  coreFigure: CoreFigure;
  core: CoreGeometry;
  ingredients: ResolvedCircleIngredient[];
  roles: RolePresence;
  complete: boolean;
  umamiPair: boolean;
  acidGlow: boolean;
  glow: 'normal' | 'bright';
  outerRadius: number;
  sweetBeads: SweetBead[];
  extractContributions: ExtractContribution[];
  pairedBrothCrests: ExtractContribution[];
  shioCircleCount: number;
  saltShare: number;
  /** Static 0.45-0.85 drawn scale; never animated. Owner decision 2026-11-27. */
  coreScale: number;
  /** Shio only: sweet amount divided by carrier-liquid ml. Guide only, never judged. */
  sweetRatioPct: number | null;
  /** Miso core only: whether the paste has something to dissolve it, and which solids to grind. Null otherwise. */
  misoDissolve: MisoDissolveHints | null;
}

const BROTH_CRESTS: Record<SoupKey, Crest> = {
  chicken_chintan: 'inosinate',
  chicken_paitan: 'inosinate',
  pork: 'inosinate',
  katsuobushi: 'inosinate',
  niboshi: 'inosinate',
  kombu: 'glutamate',
  shellfish: 'succinate',
};

const BROTH_COLORS: Record<SoupKey, string> = {
  chicken_chintan: '#e4b864',
  chicken_paitan: '#e4b864',
  pork: '#c98272',
  katsuobushi: '#9a4f38',
  niboshi: '#7596b0',
  kombu: '#70628f',
  shellfish: '#d19a83',
};

/** Continuous three-leaf path data. Rendering can add an under-stroke to show the crossings. */
export const TRIQUETRA_PATH = [
  'M 200 108',
  'C 177 148 146 174 130 218',
  'C 118 252 144 283 178 272',
  'C 190 268 196 255 200 246',
  'C 204 255 210 268 222 272',
  'C 256 283 282 252 270 218',
  'C 254 174 223 148 200 108',
  'C 223 148 230 190 270 218',
  'C 238 213 215 224 200 246',
  'C 185 224 162 213 130 218',
  'C 170 190 177 148 200 108',
  'Z',
].join(' ');

/** Angles start at the top and increase clockwise; 180 degrees is the bottom. */
function pointOnRing(radius: number, angleDeg: number): CirclePoint {
  const radians = angleDeg * Math.PI / 180;
  return {
    x: CIRCLE_CENTER + Math.sin(radians) * radius,
    y: CIRCLE_CENTER - Math.cos(radians) * radius,
    angleDeg,
  };
}

function resolveIngredients(ingredients: readonly CircleIngredientInput[]): ResolvedCircleIngredient[] {
  return ingredients.map((ingredient, index) => ({
    name: ingredient.name,
    index,
    ...resolveIngredientMetadata(ingredient),
  }));
}

/** Owner one-core rules, 2026-11-26: miso wins; soy sauce changes a shio core to shoyu. */
export function resolveCoreType(tareType: TareType, ingredients: readonly ResolvedCircleIngredient[]): TareType {
  if (tareType === 'miso' || ingredients.some((ingredient) => ingredient.definitionKey === 'miso')) return 'miso';
  if (tareType === 'shio' && ingredients.some((ingredient) => ingredient.definitionKey === 'soy-sauce')) return 'shoyu';
  return tareType;
}

function pentagramPoints(radius = 67): Point[] {
  const vertices = Array.from({ length: 5 }, (_, index) => pointOnRing(radius, index * 72));
  return [0, 2, 4, 1, 3, 0].map((index) => ({ x: vertices[index].x, y: vertices[index].y }));
}

const FIRST_RING_AXIAL: readonly (readonly [number, number])[] = [
  [1, 0], [0, 1], [-1, 1], [-1, 0], [0, -1], [1, -1],
];
/**
 * The outer twelve, in the order they are added. Each extract adds two, across the centre from each other, so every
 * stage is symmetric (owner, 2026-12-01: the old order grew a lump on one side). The six between the petals come
 * first, which makes thirteen circles a six-fold rosette; the six outer corners follow and close the Flower of Life.
 */
const SECOND_RING_AXIAL: readonly (readonly [number, number])[] = [
  [1, -2], [-1, 2], [2, -1], [-2, 1], [1, 1], [-1, -1],
  [2, 0], [-2, 0], [2, -2], [-2, 2], [0, 2], [0, -2],
];

function axialCenter(q: number, r: number, radius: number): Point {
  return {
    x: CIRCLE_CENTER + radius * (q + r / 2),
    y: CIRCLE_CENTER + radius * Math.sqrt(3) * r / 2,
  };
}

function shioCircles(count: number): ShioCircle[] {
  const radius = 31;
  const positions: (Point & { ring: ShioCircle['ring'] })[] = [
    { x: CIRCLE_CENTER, y: CIRCLE_CENTER, ring: 0 },
    ...FIRST_RING_AXIAL.map(([q, r]) => ({ ...axialCenter(q, r, radius), ring: 1 as const })),
    ...SECOND_RING_AXIAL.map(([q, r]) => ({ ...axialCenter(q, r, radius), ring: 2 as const })),
  ];
  return positions.slice(0, count).map((point) => ({ ...point, radius }));
}

function makeCore(coreType: TareType, shioCount: number): CoreGeometry {
  switch (coreType) {
    case 'shoyu': return { type: 'shoyu', figure: 'upright-pentagram', points: pentagramPoints() };
    case 'shio': return { type: 'shio', figure: 'seed-flower', circles: shioCircles(shioCount) };
    case 'miso': return { type: 'miso', figure: 'triquetra', path: TRIQUETRA_PATH };
  }
}

function sweetBeads(ingredients: readonly ResolvedCircleIngredient[]): SweetBead[] {
  const sweets = ingredients.filter((ingredient) => ingredient.roles.includes('sweet'));
  if (sweets.length === 0) return [];
  const step = 360 / SWEET_BEAD_COUNT;
  // The seam between the last and first bead is centered at the unobtrusive bottom of the circle.
  const firstAngle = 180 + step / 2;
  return Array.from({ length: SWEET_BEAD_COUNT }, (_, index) => {
    const ingredient = sweets[index % sweets.length];
    return {
      ...pointOnRing(SWEET_RING_RADIUS, firstAngle + index * step),
      ingredientIndex: ingredient.index,
      ingredientName: ingredient.name,
      icon: ingredient.sweetIcon,
      color: ingredient.color,
      markRadius: SWEET_BEAD_MARK_RADIUS,
    };
  });
}

interface ContributionSeed {
  source: 'ingredient' | 'broth';
  sourceIndex: number;
  name: string;
  crest: Crest;
  color: string;
}

function ingredientContributionSeeds(
  coreType: TareType,
  ingredients: readonly ResolvedCircleIngredient[],
): ContributionSeed[] {
  return ingredients.flatMap((ingredient): ContributionSeed[] => {
    const isExtract = ingredient.roles.includes('extract');
    // Plain table salt has no crest except around a miso core, where the owner assigned a nameless extract crest.
    const isMisoPlainSalt = coreType === 'miso' && ingredient.definitionKey === 'table-salt' && !isExtract;
    if (!isExtract && !isMisoPlainSalt) return [];
    return [{
      source: 'ingredient',
      sourceIndex: ingredient.index,
      name: ingredient.name,
      crest: isMisoPlainSalt ? 'unknown' : (ingredient.crest ?? 'unknown'),
      color: ingredient.color,
    }];
  });
}

function brothContributionSeeds(pairedSoups: readonly SoupKey[]): ContributionSeed[] {
  return pairedSoups.map((soup, sourceIndex) => ({
    source: 'broth',
    sourceIndex,
    name: soup,
    crest: BROTH_CRESTS[soup],
    color: BROTH_COLORS[soup],
  }));
}

function placeContributions(seeds: readonly ContributionSeed[]): ExtractContribution[] {
  const count = seeds.length;
  if (count === 0) return [];
  const primaryStep = 180 / count;
  return seeds.map((seed, index) => {
    const angle = index * primaryStep;
    return {
      ...seed,
      icons: [
        { ...pointOnRing(EXTRACT_RING_RADIUS, angle), iconIndex: 0, markRadius: EXTRACT_ICON_MARK_RADIUS },
        { ...pointOnRing(EXTRACT_RING_RADIUS, angle + 180), iconIndex: 1, markRadius: EXTRACT_ICON_MARK_RADIUS },
      ],
    };
  });
}

const hasRole = (ingredients: readonly ResolvedCircleIngredient[], role: IngredientRole): boolean =>
  ingredients.some((ingredient) => ingredient.roles.includes(role));

/** Resolve all descriptive circle state and geometry without salinity, I/O, timers, DOM, or React. */
export function resolveCircle(input: CircleInput): ResolvedCircle {
  const ingredients = resolveIngredients(input.ingredients);
  const coreType = resolveCoreType(input.tareType, ingredients);
  const ingredientSeeds = ingredientContributionSeeds(coreType, ingredients);
  const brothSeeds = brothContributionSeeds(input.pairedSoups ?? []);
  const extractContributions = placeContributions([...ingredientSeeds, ...brothSeeds]);
  const pairedBrothCrests = extractContributions.filter((contribution) => contribution.source === 'broth');
  const roles: RolePresence = {
    salt: hasRole(ingredients, 'salt'),
    sweet: hasRole(ingredients, 'sweet'),
    extract: extractContributions.length > 0,
  };
  const crests = new Set(extractContributions.map((contribution) => contribution.crest));
  const acidGlow = crests.has('acid');
  const ingredientTotalG = input.ingredients.reduce((sum, ingredient) => sum + (Number.isFinite((ingredient as { grams?: number }).grams) ? Math.max(0, (ingredient as { grams?: number }).grams ?? 0) : 0), 0);
  const totalG = input.finalG !== null && input.finalG !== undefined && Number.isFinite(input.finalG) && input.finalG > 0 ? input.finalG : ingredientTotalG;
  const saltG = ingredients.reduce((sum, ingredient) => sum + (ingredient.roles.includes('salt') ? Math.max(0, (input.ingredients[ingredient.index] as { grams?: number }).grams ?? 0) : 0), 0);
  const saltShare = totalG > 0 ? Math.min(1, saltG / totalG) : 0;
  const coreScale = 0.45 + saltShare * 0.4;
  const carrierMl = input.ingredients.reduce((sum, ingredient) => sum + (Number.isFinite(ingredient.carrierLiquidMl) ? Math.max(0, ingredient.carrierLiquidMl ?? 0) : 0), 0);
  const sweetAmount = ingredients.reduce((sum, ingredient) => sum + (ingredient.roles.includes('sweet') ? Math.max(0, (input.ingredients[ingredient.index] as { grams?: number }).grams ?? 0) : 0), 0);
  const coreLiquidMl = coreType === 'shio' ? carrierMl : saltG / TARE_DENSITY[coreType];
  const sweetRatioPct = coreLiquidMl > 0 ? sweetAmount / coreLiquidMl * 100 : null;
  const shioCircleCount = Math.min(SHIO_MAX_CIRCLES, SHIO_MIN_CIRCLES + 2 * extractContributions.length);
  const core = makeCore(coreType, shioCircleCount);
  return {
    coreType,
    coreFigure: core.figure,
    core,
    ingredients,
    roles,
    complete: roles.salt && roles.sweet && roles.extract,
    umamiPair: crests.has('glutamate') && (crests.has('inosinate') || crests.has('guanylate')),
    acidGlow,
    glow: acidGlow ? 'bright' : 'normal',
    outerRadius: OUTER_RADIUS[input.strength],
    sweetBeads: sweetBeads(ingredients),
    extractContributions,
    pairedBrothCrests,
    shioCircleCount,
    saltShare, coreScale, sweetRatioPct,
    misoDissolve: misoDissolveHints(coreType, input.ingredients),
  };
}

/** Useful to consumers that need to recognize one-core ingredients without duplicating string matching. */
export function isCoreIngredient(key: TareIngredientKey | undefined): boolean {
  return key === 'table-salt' || key === 'mineral-salt' || key === 'soy-sauce' || key === 'miso' || key === 'fish-sauce';
}

/** Resolve the one effective core without exposing geometry to callers such as Bowl or export. */
export function effectiveTareType(tareType: TareType, ingredients: readonly CircleIngredientInput[]): TareType {
  return resolveCircle({ tareType, ingredients, strength: 'regular' }).coreType;
}

export const SUMMON_DURATION_MS = 10_000;
export const SUMMON_CHARGE_START_MS = 8_000;
export const SUMMON_REVEAL_MS = 1_200;
const smoothstep = (x: number) => x * x * (3 - 2 * x);
/** Global summon multiplier: never decelerates or stops before the 10-second reveal. */
export function summonSpeedMultiplier(elapsedMs: number): number {
  const seconds = Math.max(0, elapsedMs) / 1000;
  if (seconds < 2) return 1;
  if (seconds < 5) return 1 + 2 * smoothstep((seconds - 2) / 3);
  if (seconds < 8) return 3 + 7 * smoothstep((seconds - 5) / 3);
  return 10;
}
