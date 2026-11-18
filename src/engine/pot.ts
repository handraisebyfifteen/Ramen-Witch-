import { POT_MAX_FILL, PotType } from '../data/constants';

/** Capacity in ml from inner diameter and depth in cm. */
export const potCapacityMl = (diameterCm: number, depthCm: number) => Math.PI * (diameterCm / 2) ** 2 * depthCm;

/**
 * Largest volume (ml) the pot may hold. Never above the max fill for the type.
 * For a pressure cooker, the maker's maximum line (ml) replaces the default fraction, and never exceeds the capacity.
 */
export function maxFillMl(type: PotType, capacityMl: number, makerLineMl?: number | null): number {
  if (type === 'pressure' && makerLineMl && makerLineMl > 0) return Math.min(makerLineMl, capacityMl);
  return capacityMl * POT_MAX_FILL[type];
}

export type FitResult = { fits: true } | { fits: false; suggestion: 'two-batches' | 'larger-pot' };

/** `requiredMl` is water plus ingredient volume (see requiredPotVolumeL). */
export function fitsPot(type: PotType, capacityMl: number, requiredMl: number, makerLineMl?: number | null): FitResult {
  const max = maxFillMl(type, capacityMl, makerLineMl);
  if (requiredMl <= max) return { fits: true };
  return { fits: false, suggestion: requiredMl <= 2 * max ? 'two-batches' : 'larger-pot' };
}
