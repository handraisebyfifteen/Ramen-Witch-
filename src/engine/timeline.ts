import { CLEAN_CHICKEN_MIN, METHOD, PreCook, STEAM, steamMinutes } from '../data/methods';
import { SoupKey } from './plan';

export type StepKey =
  | 'bonesSetup' | 'heat85' | 'heatBoil' | 'holdChintan' | 'boilTopup'
  | 'blanch' | 'discardBlanch' | 'addChicken'
  | 'steamStart' | 'steamFlip' | 'steamFinish' | 'steamRinse' | 'blanchChicken' | 'cleanChicken' | 'prepChicken'
  | 'kfHeat' | 'kfSteep' | 'kfThickLow' | 'kfThickAlt' | 'kfCoolSmall' | 'kfCoolLarge' | 'kfStrain'
  | 'kbSoak' | 'kbRemove' | 'kbReplace' | 'kbStrainCool' | 'kbColdSoak' | 'kbColdRemove'
  | 'shCold' | 'shOpen' | 'shPull'
  | 'nbPrep' | 'nbSoak' | 'nbSoakFridge' | 'nbSimmer' | 'nbCool' | 'nbSecondRest' | 'nbSecondHeat' | 'nbStrain'
  | 'nbCover' | 'nbBlend' | 'nbKeepCold'
  | 'chintanPrewarm'
  | 'prepSwapBones' | 'swapBones'
  | 'strain';

export type Witch6 = 'katsuobushi' | 'chicken' | 'pork' | 'kombu' | 'shellfish' | 'niboshi';

export interface Step {
  id: string;
  key: StepKey;
  witch: Witch6;
  /** Show at Standard assist level and above; Minimal also shows these. */
  important: boolean;
  /** Timer length in minutes; steps without one are confirmed by hand. */
  timerMin?: number;
  /** Reminder icon for the ghost. */
  ghost?: 'topup' | 'heat';
  params?: { n?: number; to?: number; of?: number; tempC?: number; maxC?: number; min?: number; grams?: number; skim?: boolean; steam?: boolean; thin?: boolean; blend?: boolean };
  final?: boolean;
}

export interface TimelineOpts {
  /** Length of each long-boil timer in minutes, picked before cooking starts (owner, 2026-11-30). Default 60. */
  boilEveryMin?: number;
  thickCutKatsuobushi?: boolean;
  thickCutMethod?: 'owner' | 'simmer40';
  finishedL?: number;
  chintanPrewarm?: boolean;
  porkTotalMin?: number;
  /** Owner, 2026-12-01: 'blend' soaks the niboshi in water just to cover, blends it all and never strains it. */
  niboshiMethod?: 'clear' | 'blend';
  niboshiSoak?: '30-minutes' | 'overnight-in-fridge';
  niboshiStrength?: 'light' | 'strong';
  niboshiSecondG?: number;
  skimScum?: 'skim' | 'leave';
  kombuReplacementAmountsG?: readonly number[];
  /** Owner, 2026-12-01: 'cold' soaks the kombu overnight in the refrigerator and never heats it. Default 'heat'. */
  kombuMethod?: 'heat' | 'cold';
  /** Pork and chicken paitan: blanch or steam the bones first. Defaults: pork blanches, chicken steams (owner, 2026-11-30). */
  preCook?: PreCook;
  /** Bones in this soup, kg. The steaming time follows it. */
  bonesKg?: number;
  /**
   * Pork only: chicken paitan shares the pork pot and goes in this many minutes into the rolling boil (sharedPot.ts).
   * The chicken is blanched or steamed and cleaned first; a reminder comes that long before it goes in.
   */
  chickenInPot?: { afterMin: number; chickenKg?: number; preCook?: PreCook };
  /**
   * Pork and chicken paitan in their own pot: lift the bones out at `atMin` minutes into the boil and put in new bones
   * (`kg`, prepared like the first), boiling `totalMin` in all (owner, 2026-12-01). Ignored in the shared pot.
   */
  boneSwap?: { atMin: number; totalMin: number; kg?: number };
}

/**
 * A long boil cut into timers of `everyMin` (the last one takes what is left). Each step names the hours it covers,
 * counted in the whole boil: hour n, or hours n to `to`, of `of`.
 */
function boilSegments(
  prefix: string, key: StepKey, witch: Witch6, durationMin: number, ghost: Step['ghost'] | undefined,
  offsetMin: number, totalMin: number, everyMin = 60,
): Step[] {
  const every = Number.isFinite(everyMin) && everyMin > 0 ? everyMin : 60;
  return Array.from({ length: Math.ceil(durationMin / every) }, (_, index) => {
    const startMin = offsetMin + index * every;
    const timerMin = Math.min(every, durationMin - index * every);
    const n = Math.floor(startMin / 60) + 1;
    return {
      id: `${prefix}${index + 1}`, key, witch, important: index === 0, timerMin, ghost,
      params: { n, to: Math.max(n, Math.ceil((startMin + timerMin) / 60)), of: Math.ceil(totalMin / 60) },
    };
  });
}
/**
 * Put `step` at `atMin` minutes of timer time counted from `startIndex`, splitting the timer step that the moment
 * falls inside. Steps without a timer take no time, so a step at a boundary goes before them.
 */
function insertAtMinute(steps: Step[], startIndex: number, atMin: number, step: Step): Step[] {
  let elapsed = 0;
  for (let i = startIndex; i < steps.length; i++) {
    if (elapsed >= atMin) return [...steps.slice(0, i), step, ...steps.slice(i)];
    const length = steps[i].timerMin ?? 0;
    if (elapsed + length > atMin) {
      const before = atMin - elapsed;
      return [
        ...steps.slice(0, i),
        { ...steps[i], id: `${steps[i].id}a`, timerMin: before },
        step,
        { ...steps[i], id: `${steps[i].id}b`, timerMin: length - before, important: false },
        ...steps.slice(i + 1),
      ];
    }
    elapsed += length;
  }
  return [...steps.slice(0, -1), step, ...steps.slice(-1)];
}

/** Steam, turn the bones over at the flip time, steam the rest (owner, 2026-11-30). */
function steamSteps(witch: Witch6, kg: number): Step[] {
  const total = steamMinutes(kg);
  const first = Math.min(STEAM.flipAtMin, total);
  return [
    { id: 'steam1', key: 'steamStart', witch, important: true, timerMin: first, params: { min: first, of: total } },
    { id: 'flip', key: 'steamFlip', witch, important: true },
    { id: 'steam2', key: 'steamFinish', witch, important: true, timerMin: total - first, params: { min: total - first, of: total } },
  ];
}

/**
 * The bone swap: a reminder to start preparing the new bones, timed so they are ready when the old ones come out,
 * then the swap itself. `prepMin` is the blanch or steaming time; `leadMin` adds any cleaning after it.
 */
function withBoneSwap(steps: Step[], witch: Witch6, atMin: number, prepMin: number, leadMin: number, steam: boolean): Step[] {
  const afterHeat = steps.findIndex((step) => step.id === 'heat') + 1;
  const swapped = insertAtMinute(steps, afterHeat, atMin, {
    id: 'swap-bones', key: 'swapBones', witch, important: true, ghost: 'heat', params: { n: atMin / 60 },
  });
  return insertAtMinute(swapped, afterHeat, Math.max(0, atMin - leadMin), {
    id: 'prep-swap', key: 'prepSwapBones', witch, important: true, params: { min: prepMin, steam },
  });
}

/** Minutes the chicken takes to blanch or steam and clean before it can go into a shared pot. */
export const chickenPrepLeadMin = (preCook: PreCook = 'steam', kg = 0): number =>
  (preCook === 'steam' ? steamMinutes(kg) : METHOD.paitan.blanchMin) + CLEAN_CHICKEN_MIN;

/** Sequential step list. Each step is confirmed by hand; timer steps count down. */
export function buildTimeline(soup: SoupKey, opts: TimelineOpts = {}): Step[] {
  const M = METHOD;
  let steps: Step[];
  switch (soup) {
    case 'chicken_chintan':
      steps = [
        { id: 'setup', key: 'bonesSetup', witch: 'chicken', important: true },
        ...(opts.chintanPrewarm ? [{ id: 'prewarm', key: 'chintanPrewarm' as const, witch: 'chicken' as const, important: true, timerMin: 60, params: { tempC: 50, min: 60 } }] : []),
        { id: 'heat', key: 'heat85', witch: 'chicken', important: true, ghost: 'heat', params: { tempC: M.chintan.tempC, maxC: M.chintan.maxC, skim: opts.skimScum !== 'leave' } },
        ...boilSegments('hold', 'holdChintan', 'chicken', M.chintan.minutes, 'topup', 0, M.chintan.minutes, opts.boilEveryMin),
        { id: 'strain', key: 'strain', witch: 'chicken', important: true },
      ];
      break;
    case 'chicken_paitan': {
      const swap = opts.boneSwap;
      const totalMin = swap?.totalMin ?? M.paitan.minutes;
      const clean: Step = { id: 'clean', key: 'cleanChicken', witch: 'chicken', important: true };
      steps = [
        ...(opts.preCook === 'blanch'
          ? [{ id: 'blanch', key: 'blanchChicken' as const, witch: 'chicken' as const, important: true, timerMin: M.paitan.blanchMin, params: { min: M.paitan.blanchMin } }]
          : steamSteps('chicken', opts.bonesKg ?? 0)),
        clean,
        { id: 'setup', key: 'bonesSetup', witch: 'chicken', important: true },
        { id: 'heat', key: 'heatBoil', witch: 'chicken', important: true, ghost: 'heat' },
        // Owner, 2026-12-01: the bones stay under water to the end; no half-way stop to the top-ups.
        ...boilSegments('top', 'boilTopup', 'chicken', totalMin, 'topup', 0, totalMin, opts.boilEveryMin),
        { id: 'strain', key: 'strain', witch: 'chicken', important: true },
      ];
      if (swap) {
        const pre = opts.preCook === 'blanch' ? 'blanch' : 'steam';
        const kg = swap.kg ?? 0;
        const atMin = Math.min(Math.max(0, swap.atMin), totalMin);
        steps = withBoneSwap(steps, 'chicken', atMin, pre === 'steam' ? steamMinutes(kg) : M.paitan.blanchMin, chickenPrepLeadMin(pre, kg), pre === 'steam');
      }
      break;
    }
    case 'pork': {
      // A bone swap is for a pot of its own; the shared pot keeps its own times.
      const swap = opts.chickenInPot ? undefined : opts.boneSwap;
      const totalMin = swap?.totalMin ?? opts.porkTotalMin ?? M.pork.minutes;
      const setup: Step = { id: 'setup', key: 'bonesSetup', witch: 'pork', important: true };
      steps = [
        ...(opts.preCook === 'steam'
          ? [...steamSteps('pork', opts.bonesKg ?? 0), { id: 'rinse', key: 'steamRinse' as const, witch: 'pork' as const, important: true }, setup]
          : [setup,
            { id: 'blanch', key: 'blanch' as const, witch: 'pork' as const, important: true, timerMin: M.pork.blanchMin, params: { min: M.pork.blanchMin } },
            { id: 'discard', key: 'discardBlanch' as const, witch: 'pork' as const, important: true }]),
        { id: 'heat', key: 'heatBoil', witch: 'pork', important: true, ghost: 'heat' },
        ...boilSegments('top', 'boilTopup', 'pork', totalMin, 'topup', 0, totalMin, opts.boilEveryMin),
        { id: 'strain', key: 'strain', witch: 'pork', important: true },
      ];
      if (opts.chickenInPot) {
        const afterHeat = steps.findIndex((step) => step.id === 'heat') + 1;
        const atMin = Math.min(Math.max(0, opts.chickenInPot.afterMin), totalMin);
        steps = insertAtMinute(steps, afterHeat, atMin, {
          id: 'add-chicken', key: 'addChicken', witch: 'chicken', important: true, ghost: 'heat', params: { min: atMin },
        });
        const chickenPre = opts.chickenInPot.preCook ?? 'steam';
        const chickenKg = opts.chickenInPot.chickenKg ?? 0;
        const prepMin = chickenPre === 'steam' ? steamMinutes(chickenKg) : M.paitan.blanchMin;
        steps = insertAtMinute(steps, afterHeat, Math.max(0, atMin - chickenPrepLeadMin(chickenPre, chickenKg)), {
          id: 'prep-chicken', key: 'prepChicken', witch: 'chicken', important: true, params: { min: prepMin, steam: chickenPre === 'steam' },
        });
      }
      if (swap) {
        const steam = opts.preCook === 'steam';
        const prepMin = steam ? steamMinutes(swap.kg ?? 0) : M.pork.blanchMin;
        steps = withBoneSwap(steps, 'pork', Math.min(Math.max(0, swap.atMin), totalMin), prepMin, prepMin, steam);
      }
      break;
    }
    case 'katsuobushi': {
      steps = opts.thickCutKatsuobushi ? (opts.thickCutMethod === 'simmer40' ? [
        { id: 'heat', key: 'kfHeat', witch: 'katsuobushi', important: true, ghost: 'heat' },
        { id: 'alt', key: 'kfThickAlt', witch: 'katsuobushi', important: true, timerMin: M.katsuobushi.thickAltMin, params: { min: M.katsuobushi.thickAltMin } },
        { id: 'strain', key: 'kfStrain', witch: 'katsuobushi', important: true },
      ] : [
        { id: 'heat', key: 'kfHeat', witch: 'katsuobushi', important: true, ghost: 'heat' },
        { id: 'low', key: 'kfThickLow', witch: 'katsuobushi', important: true, timerMin: M.katsuobushi.thickLowMin, params: { min: M.katsuobushi.thickLowMin } },
        { id: 'cool', key: opts.finishedL !== undefined && opts.finishedL <= 3 ? 'kfCoolSmall' : 'kfCoolLarge', witch: 'katsuobushi', important: true },
        { id: 'strain', key: 'kfStrain', witch: 'katsuobushi', important: true },
      ]) : [
        // Owner, 2026-11-30: into boiling water, heat off before it boils again (no 85°C).
        { id: 'heat', key: 'kfHeat', witch: 'katsuobushi', important: true, ghost: 'heat', params: { thin: true } },
        { id: 'steep', key: 'kfSteep', witch: 'katsuobushi', important: true, timerMin: M.katsuobushi.thinMin, params: { min: M.katsuobushi.thinMin } },
        { id: 'strain', key: 'kfStrain', witch: 'katsuobushi', important: true },
      ];
      break;
    }
    case 'kombu':
      if (opts.kombuMethod === 'cold') {
        // Owner, 2026-12-01: overnight in the refrigerator, no heat. Replacement kombu belongs to the heated method.
        steps = [
          { id: 'soak', key: 'kbColdSoak', witch: 'kombu', important: true },
          { id: 'remove', key: 'kbColdRemove', witch: 'kombu', important: true },
        ];
        break;
      }
      steps = [
        { id: 'soak', key: 'kbSoak', witch: 'kombu', important: true, timerMin: M.kombu.minutes, ghost: 'heat', params: { tempC: M.kombu.tempC, min: M.kombu.minutes } },
        { id: 'remove', key: 'kbRemove', witch: 'kombu', important: true },
        ...(opts.kombuReplacementAmountsG ?? []).map((amount, index) => ({ id: `replace-${index + 1}`, key: 'kbReplace' as const, witch: 'kombu' as const, important: true, timerMin: 90, params: { n: index + 1, min: 90, grams: amount } })),
        { id: 'cool', key: 'kbStrainCool', witch: 'kombu', important: true },
      ];
      break;
    case 'shellfish':
      steps = [
        { id: 'cold', key: 'shCold', witch: 'shellfish', important: true },
        // Owner, 2026-11-30: lift out when the shells open and it comes to the boil; no 80-85°C hold.
        { id: 'open', key: 'shOpen', witch: 'shellfish', important: true, ghost: 'heat' },
        { id: 'pull', key: 'shPull', witch: 'shellfish', important: true },
      ];
      break;
    case 'niboshi': {
      if (opts.niboshiMethod === 'blend') {
        // Owner, 2026-12-01: water just to cover, overnight in the fridge, blend it all with the water, no straining,
        // no heat until it is served. The soak, extraction and second-addition choices belong to the clear broth.
        steps = [
          { id: 'prep', key: 'nbPrep', witch: 'niboshi', important: true, params: { blend: true } },
          { id: 'cover', key: 'nbCover', witch: 'niboshi', important: true },
          { id: 'blend', key: 'nbBlend', witch: 'niboshi', important: true },
          { id: 'keep', key: 'nbKeepCold', witch: 'niboshi', important: true },
        ];
        break;
      }
      const strong = opts.niboshiStrength === 'strong';
      steps = [
        { id: 'prep', key: 'nbPrep', witch: 'niboshi', important: true },
        opts.niboshiSoak === 'overnight-in-fridge'
          ? { id: 'soak', key: 'nbSoakFridge', witch: 'niboshi', important: true }
          : { id: 'soak', key: 'nbSoak', witch: 'niboshi', important: true, timerMin: M.niboshi.soakMin, params: { min: M.niboshi.soakMin } },
        { id: 'simmer', key: 'nbSimmer', witch: 'niboshi', important: true, timerMin: strong ? 20 : M.niboshi.simmerMin, params: { min: strong ? 20 : M.niboshi.simmerMin, tempC: strong ? 95 : undefined } },
        ...(opts.niboshiSecondG && opts.niboshiSecondG > 0 ? [
          { id: 'cool', key: 'nbCool' as const, witch: 'niboshi' as const, important: true },
          { id: 'second-rest', key: 'nbSecondRest' as const, witch: 'niboshi' as const, important: true },
          { id: 'second-heat', key: 'nbSecondHeat' as const, witch: 'niboshi' as const, important: true, timerMin: 10, params: { min: 10, tempC: 95 } },
        ] : []),
        { id: 'strain', key: 'nbStrain', witch: 'niboshi', important: true },
      ];
      break;
    }
  }
  steps[steps.length - 1].final = true;
  return steps;
}

export const totalTimerMin = (steps: Step[]) => steps.reduce((s, x) => s + (x.timerMin ?? 0), 0);

/** Timer lengths the cook can pick for a long boil, in hours (owner, 2026-11-30: 1 h × 12, 2 h × 6, 3, 6, 12 h). */
export const BOIL_EVERY_HOURS = [1, 2, 3, 6, 12] as const;
const BOIL_KEYS: readonly StepKey[] = ['holdChintan', 'boilTopup'];

/**
 * The long-boil timers at each length the cook can pick. A length that gives the same timers as a shorter one is
 * left out (12 hours on a 6-hour boil is one 6-hour timer, the same as 6 hours). Empty when the broth has no long boil.
 */
export function boilTimerChoices(soup: SoupKey, opts: TimelineOpts = {}): { everyH: number; timersMin: number[] }[] {
  const seen = new Set<string>();
  return BOIL_EVERY_HOURS.flatMap((everyH) => {
    const timersMin = buildTimeline(soup, { ...opts, boilEveryMin: everyH * 60 })
      .filter((step) => BOIL_KEYS.includes(step.key)).map((step) => step.timerMin ?? 0);
    const key = timersMin.join(',');
    if (timersMin.length === 0 || seen.has(key)) return [];
    seen.add(key);
    return [{ everyH, timersMin }];
  });
}

/** Extraction progress 0..1 from completed steps and elapsed minutes in the current one. */
export function extractionProgress(steps: Step[], currentIndex: number, elapsedInCurrentMin: number): number {
  const total = totalTimerMin(steps);
  if (total === 0) return currentIndex >= steps.length ? 1 : currentIndex / steps.length;
  let done = 0;
  for (let i = 0; i < Math.min(currentIndex, steps.length); i++) done += steps[i].timerMin ?? 0;
  const cur = steps[currentIndex]?.timerMin ?? 0;
  return Math.min(1, (done + Math.min(cur, Math.max(0, elapsedInCurrentMin))) / total);
}

export type Assist = 'full' | 'standard' | 'minimal';

/** Which steps to show per assist level. Full: all. Standard and Minimal: key steps. */
export const visibleSteps = (steps: Step[], assist: Assist): Step[] =>
  assist === 'full' ? steps : steps.filter((s) => s.important || s.final);
