import { kombuWarning } from './batch';
import { soupSalinityRange } from './salinity';

export type NotCalculatedReason =
  | 'invalid-volume'
  | 'invalid-amount'
  | 'invalid-finish-time'
  | 'invalid-duration'
  | 'invalid-replacement-time'
  | 'no-parts';

export type BatchResult<T> =
  | ({ calculated: true } & T)
  | { calculated: false; reason: NotCalculatedReason };

const finitePositive = (value: number): boolean => Number.isFinite(value) && value > 0;
const finiteNonNegative = (value: number): boolean => Number.isFinite(value) && value >= 0;

/**
 * Safe cooling facts. The room-temperature variant is deliberately limited to the one exception in brief 7.4:
 * at most 3 L of thick-cut katsuobushi, only while it is steeping. Every path ends in the refrigerator.
 */
export type CoolingInstruction =
  | {
      method: 'room-temperature-while-steeping';
      food: 'thick-cut-katsuobushi';
      maxVolumeL: 3;
      then: 'refrigerate';
    }
  | {
      method: 'active-quick-cooling';
      example: 'ice-bath';
      then: 'refrigerate';
    };

export type PorkPart = 'leg' | 'head' | 'chicken-feet' | 'back-bones' | 'niboshi';

const PORK_DURATION_MIN: Record<Exclude<PorkPart, 'leg' | 'head'>, number> = {
  'chicken-feet': 6 * 60,
  'back-bones': 3 * 60,
  niboshi: 2 * 60,
};

export interface PorkReverseScheduleOptions {
  parts: readonly PorkPart[];
  /** The selected finish on any minute-based clock. Starts may be negative when they fall on the previous day. */
  finishAtMin: number;
  /** Leg and head duration, in hours. Brief range 10-14; default 12. */
  legHeadHours?: number;
  /** Optional heat-off hand-blender finish. */
  handBlenderFinish?: boolean;
  /** With a bone swap (owner, 2026-12-01) the leg and head pot boils this many hours in all, in place of `legHeadHours`. */
  totalHours?: number;
}

export interface PorkAddition {
  part: PorkPart;
  durationMin: number;
  startAtMin: number;
  finishAtMin: number;
}

export interface PorkReverseSchedule {
  additions: PorkAddition[];
  totalDurationMin: number;
  startAtMin: number;
  finishAtMin: number;
  handBlenderFinish:
    | { heat: 'off'; hazard: 'hot-splashes' }
    | null;
}

/** Build a reverse pork schedule in which every selected addition ends at the selected finish. */
export function porkReverseSchedule(options: PorkReverseScheduleOptions): BatchResult<PorkReverseSchedule> {
  if (!Number.isFinite(options.finishAtMin)) return { calculated: false, reason: 'invalid-finish-time' };
  const legHeadHours = options.totalHours ?? options.legHeadHours ?? 12;
  if (options.totalHours === undefined && (!Number.isFinite(legHeadHours) || legHeadHours < 10 || legHeadHours > 14)) {
    return { calculated: false, reason: 'invalid-duration' };
  }

  const parts = [...new Set(options.parts)];
  if (parts.length === 0) return { calculated: false, reason: 'no-parts' };

  const additions = parts.map((part): PorkAddition => {
    const durationMin = part === 'leg' || part === 'head' ? legHeadHours * 60 : PORK_DURATION_MIN[part];
    return {
      part,
      durationMin,
      startAtMin: options.finishAtMin - durationMin,
      finishAtMin: options.finishAtMin,
    };
  }).sort((a, b) => a.startAtMin - b.startAtMin || a.part.localeCompare(b.part));

  const totalDurationMin = Math.max(...additions.map((addition) => addition.durationMin));
  return {
    calculated: true,
    additions,
    totalDurationMin,
    startAtMin: options.finishAtMin - totalDurationMin,
    finishAtMin: options.finishAtMin,
    handBlenderFinish: options.handBlenderFinish ? { heat: 'off', hazard: 'hot-splashes' } : null,
  };
}

export type NiboshiSoak = '30-minutes' | 'overnight-in-fridge';
export type NiboshiStrength = 'light' | 'strong';

export interface NiboshiStageOptions {
  finishedL: number;
  firstStageG: number;
  secondStageG?: number;
  soak?: NiboshiSoak;
  strength?: NiboshiStrength;
}

export interface NiboshiPlan {
  totalG: number;
  gPerL: number;
  salinityPct: number;
  firstStage: {
    amountG: number;
    soak: NiboshiSoak;
    soakDurationMin: 30 | null;
    soakLocation: 'refrigerator' | null;
    targetC: 95;
    heatDurationMin: 5 | 20;
  };
  secondStage: {
    amountG: number;
    cooling: Extract<CoolingInstruction, { method: 'active-quick-cooling' }>;
    restLocation: 'refrigerator';
    targetC: 95;
    heatDurationMin: 10;
  } | null;
}

/** Brief 7.4 initial salinity value: 0.04% for every 10 g/L of total niboshi. */
export function niboshiSalinityPct(gPerL: number): number {
  return 0.04 * (gPerL / 10);
}

/** Plan one or two niboshi additions. Both additions count toward g/L and salinity. */
export function niboshiStagePlan(options: NiboshiStageOptions): BatchResult<NiboshiPlan> {
  const secondStageG = options.secondStageG ?? 0;
  if (!finitePositive(options.finishedL)) return { calculated: false, reason: 'invalid-volume' };
  if (!finitePositive(options.firstStageG) || !finiteNonNegative(secondStageG)) {
    return { calculated: false, reason: 'invalid-amount' };
  }

  const totalG = options.firstStageG + secondStageG;
  const gPerL = totalG / options.finishedL;
  const soak = options.soak ?? '30-minutes';
  const strength = options.strength ?? 'light';
  return {
    calculated: true,
    totalG,
    gPerL,
    salinityPct: niboshiSalinityPct(gPerL),
    firstStage: {
      amountG: options.firstStageG,
      soak,
      soakDurationMin: soak === '30-minutes' ? 30 : null,
      soakLocation: soak === 'overnight-in-fridge' ? 'refrigerator' : null,
      targetC: 95,
      heatDurationMin: strength === 'light' ? 5 : 20,
    },
    secondStage: secondStageG > 0 ? {
      amountG: secondStageG,
      cooling: { method: 'active-quick-cooling', example: 'ice-bath', then: 'refrigerate' },
      restLocation: 'refrigerator',
      targetC: 95,
      heatDurationMin: 10,
    } : null,
  };
}

/** Cross-check helper for callers that also use the shared soup-salinity engine. */
export function niboshiSalinityMatchesSoupRange(gPerL: number): boolean {
  if (!finiteNonNegative(gPerL)) return false;
  const range = soupSalinityRange({ kind: 'niboshi', gPerL });
  const salinityPct = niboshiSalinityPct(gPerL);
  return range.low === salinityPct && range.high === salinityPct;
}

/** Choose the only permitted cooling path for thick-cut katsuobushi by finished volume. */
export function thickCutKatsuobushiCooling(finishedL: number): BatchResult<{ cooling: CoolingInstruction }> {
  if (!finitePositive(finishedL)) return { calculated: false, reason: 'invalid-volume' };
  return {
    calculated: true,
    cooling: finishedL <= 3
      ? {
          method: 'room-temperature-while-steeping',
          food: 'thick-cut-katsuobushi',
          maxVolumeL: 3,
          then: 'refrigerate',
        }
      : { method: 'active-quick-cooling', example: 'ice-bath', then: 'refrigerate' },
  };
}

export interface KombuReplacementPlan {
  initialG: number;
  replacements: { sequence: number; amountG: number; replaceAtMin: number }[];
  totalG: number;
  gPerL: number;
  tooStrong: boolean;
  isCombo: boolean;
}

/**
 * Total kombu across the initial addition and every replacement. Each replacement happens after another 1-2 hours;
 * all additions count toward g/L and the existing solo/combo warning.
 */
export function kombuReplacementPlan(
  initialG: number,
  replacementAmountsG: readonly number[],
  finishedL: number,
  isCombo: boolean,
  replacementIntervalMin = 90,
): BatchResult<KombuReplacementPlan> {
  if (!finitePositive(finishedL)) return { calculated: false, reason: 'invalid-volume' };
  if (!finitePositive(initialG) || replacementAmountsG.some((amount) => !finitePositive(amount))) {
    return { calculated: false, reason: 'invalid-amount' };
  }
  if (!Number.isFinite(replacementIntervalMin) || replacementIntervalMin < 60 || replacementIntervalMin > 120) {
    return { calculated: false, reason: 'invalid-replacement-time' };
  }

  const replacements = replacementAmountsG.map((amountG, index) => ({
    sequence: index + 1,
    amountG,
    replaceAtMin: replacementIntervalMin * (index + 1),
  }));
  const totalG = initialG + replacementAmountsG.reduce((sum, amount) => sum + amount, 0);
  const gPerL = totalG / finishedL;
  return {
    calculated: true,
    initialG,
    replacements,
    totalG,
    gPerL,
    tooStrong: kombuWarning(gPerL, isCombo),
    isCombo,
  };
}

export interface ChickenChintanPlan {
  stages: (
    | { stage: 'optional-prewarm'; tempC: 50; durationMin: 60 }
    | { stage: 'main'; tempC: 85; maxC: 93; durationMin: 240 }
  )[];
  prewarmDurationMin: 0 | 60;
  totalDurationMin: 240 | 300;
}

/** Chicken chintan at 85°C, optionally preceded by the 50°C one-hour stage. */
export function chickenChintanPlan(includePrewarm: boolean): ChickenChintanPlan {
  const main = { stage: 'main', tempC: 85, maxC: 93, durationMin: 240 } as const;
  if (!includePrewarm) return { stages: [main], prewarmDurationMin: 0, totalDurationMin: 240 };
  return {
    stages: [{ stage: 'optional-prewarm', tempC: 50, durationMin: 60 }, main],
    prewarmDurationMin: 60,
    totalDurationMin: 300,
  };
}
