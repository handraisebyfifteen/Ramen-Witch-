// Brief 1: "more ingredients make a richer soup. The amounts in this app are starting points, not limits."
import { BONE_KG_PER_L, Richness, SHELLFISH_KG_PER_L } from '../data/constants';
import { SoupKey } from './plan';

/** Brief 7.4: "Rough guide: kg of bones per finished liter ≈ Brix × 0.12 (observed range 0.10–0.14)." */
export const BRIX_KG_PER_L = 0.12;

/** Expected Brix for bone soups (a rough guide; Brix is never required). Null for other soups. */
export function expectedBrix(soup: SoupKey, kgPerL: number): number | null {
  if (soup !== 'chicken_chintan' && soup !== 'chicken_paitan' && soup !== 'pork') return null;
  return kgPerL / BRIX_KG_PER_L;
}

/** Where an amount sits against the levels. `above-rich` keeps calculating (brief 7.4). */
export type Level = 'below-light' | Richness | 'above-rich';
export const LEVEL_ORDER: Level[] = ['below-light', 'light', 'standard', 'rich', 'above-rich'];

/**
 * The highest level whose starting value the amount reaches. Null for soups without levels
 * (chicken chintan, kombu, niboshi, katsuobushi).
 */
export function levelOf(soup: SoupKey, perL: number): Level | null {
  const eps = 1e-9;
  if (soup === 'chicken_paitan' || soup === 'pork') {
    const t = BONE_KG_PER_L[soup];
    if (perL > t.rich + eps) return 'above-rich';
    if (perL >= t.rich - eps) return 'rich';
    if (perL >= t.standard - eps) return 'standard';
    if (perL >= t.light - eps) return 'light';
    return 'below-light';
  }
  if (soup === 'shellfish') {
    if (perL > SHELLFISH_KG_PER_L.standard + eps) return 'above-rich';
    if (perL >= SHELLFISH_KG_PER_L.standard - eps) return 'standard';
    if (perL >= SHELLFISH_KG_PER_L.light - eps) return 'light';
    return 'below-light';
  }
  return null;
}

/**
 * Brief 10: "When the body note is 'too thin', the next suggestion for that soup page is more ingredients per liter."
 * The step is +20% of what was actually used (not in brief, owner review). Never a tare change (brief 11 rule 4).
 */
export const THIN_STEP = 1.2;
export function suggestAfterThin(usedPerL: number): number | null {
  return Number.isFinite(usedPerL) && usedPerL > 0 ? usedPerL * THIN_STEP : null;
}
