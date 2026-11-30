import {
  BEEF_FULL_REGIONS,
  BEEF_ROAST_REGIONS,
  CHICKEN_REGIONS,
  meatRegionRule,
  type BeefStyle,
  type Meat,
} from '../data/meatRegions';
import type { HeatLine, RegionId } from '../data/regions';
import { heatingMinutesFromMass, regionLines, type Shape } from './chashu';

export type { BeefStyle, Meat } from '../data/meatRegions';

export interface BeefPreparation {
  /** Rolling or tying can carry a contaminated surface into the center. */
  rolled?: boolean;
  tied?: boolean;
  tenderized?: boolean;
  injected?: boolean;
  preMarinated?: boolean;
  intactWholeMuscle?: boolean;
  surfaceHeatedFirst?: boolean;
}

/**
 * Brief v3.3 section 8.4: table A is only for an intact whole-muscle roast whose surface is heated first.
 * Explicitly recording any disqualifying preparation selects the full-cook table. A selected roast with
 * omitted preparation fields means those conditions were already confirmed by the caller.
 */
export function normalizeBeefStyle(
  requested: BeefStyle,
  preparation: Readonly<BeefPreparation> = {},
): BeefStyle {
  if (requested === 'full') return 'full';
  if (
    preparation.rolled
    || preparation.tied
    || preparation.tenderized
    || preparation.injected
    || preparation.preMarinated
    || preparation.intactWholeMuscle === false
    || preparation.surfaceHeatedFirst === false
  ) return 'full';
  return 'roast';
}

function beefLines(regionId: string | undefined, style: BeefStyle): HeatLine[] {
  const fullRule = meatRegionRule(BEEF_FULL_REGIONS, regionId);
  if (style === 'full') return fullRule.lines;

  // Brief v3.3 section 8.4: only JP and US have table-A lines. Every other region uses its own table B.
  const roastRule = typeof regionId === 'string' && Object.hasOwn(BEEF_ROAST_REGIONS, regionId)
    ? BEEF_ROAST_REGIONS[regionId as RegionId]
    : undefined;
  return roastRule?.lines ?? fullRule.lines;
}

/**
 * Returns every allowed core-temperature line for a meat and preparation.
 * Pork delegates to the existing shape-aware rules. Chicken uses its own table and can never use pork lines.
 */
export function meatRegionLines(
  meat: Meat,
  regionId: string | undefined,
  shape: Shape,
  beefStyle: BeefStyle = 'full',
  preparation: Readonly<BeefPreparation> = {},
): HeatLine[] {
  if (meat === 'pork') return regionLines(regionId, shape);
  if (meat === 'chicken') return meatRegionRule(CHICKEN_REGIONS, regionId).lines;
  const style = normalizeBeefStyle(beefStyle, { ...preparation, rolled: preparation.rolled || shape === 'roll' });
  return beefLines(regionId, style);
}

/** Lowest-temperature valid line, used for a circulating water bath. */
export function lowestMeatLine(
  meat: Meat,
  regionId: string | undefined,
  shape: Shape,
  beefStyle: BeefStyle = 'full',
  preparation: Readonly<BeefPreparation> = {},
): HeatLine {
  return meatRegionLines(meat, regionId, shape, beefStyle, preparation)
    .reduce((lowest, line) => (line.tempC < lowest.tempC ? line : lowest));
}

export interface MeatWaterBathInput {
  meat: Meat;
  regionId?: string;
  shape: Shape;
  /** Weight of the meat (owner, 2026-11-30: chashu goes by weight, not thickness). */
  massG: number;
  beefStyle?: BeefStyle;
  beefPreparation?: Readonly<BeefPreparation>;
}

export interface MeatWaterBathPlan {
  meat: Meat;
  /** The normalized style is present only for beef. */
  beefStyle?: BeefStyle;
  targetLine: HeatLine;
  targetC: number;
  bathC: number;
  holdMinutes: number;
  heatingMinutes: number;
  totalMinutes: number;
  /** Thickness (cm) of the assumed shape the heating time was read at. */
  estimatedCm: number;
  thermometerRequired: true;
}

export type MeatWaterBathResult =
  | { ok: true; plan: MeatWaterBathPlan }
  | { ok: false; reason: 'not-calculated' };

/**
 * Brief v3.3 sections 8.1, 8.3, 8.4 and 8.6: bath is target + 1°C and total is heat-up + hold.
 * Hold starts only after the core reaches the target. The heat-up comes from the weight (owner, 2026-11-30)
 * through the assumed shape; a weight outside the table is not calculated.
 */
export function meatWaterBathPlan(input: Readonly<MeatWaterBathInput>): MeatWaterBathResult {
  const heat = heatingMinutesFromMass(input.shape, input.massG);
  if (!heat.ok) return heat;

  const requestedStyle = input.beefStyle ?? 'full';
  const normalizedStyle = input.meat === 'beef'
    ? normalizeBeefStyle(requestedStyle, {
      ...input.beefPreparation,
      rolled: input.beefPreparation?.rolled || input.shape === 'roll',
    })
    : undefined;
  const targetLine = lowestMeatLine(
    input.meat,
    input.regionId,
    input.shape,
    normalizedStyle,
    input.beefPreparation,
  );
  const holdMinutes = targetLine.holdSec / 60;

  return {
    ok: true,
    plan: {
      meat: input.meat,
      ...(normalizedStyle === undefined ? {} : { beefStyle: normalizedStyle }),
      targetLine,
      targetC: targetLine.tempC,
      bathC: targetLine.tempC + 1,
      holdMinutes,
      heatingMinutes: heat.minutes,
      totalMinutes: heat.minutes + holdMinutes,
      estimatedCm: heat.cm,
      thermometerRequired: true,
    },
  };
}
