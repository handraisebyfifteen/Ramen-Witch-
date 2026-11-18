import {
  BONE_KG_PER_L,
  BONE_WATER_FACTOR,
  BoneSoup,
  DASHI_YIELD,
  KOMBU_WARN_G_PER_L,
  Richness,
  Witch,
} from '../data/constants';

export const boneKgPerL = (soup: BoneSoup, richness: Richness) => BONE_KG_PER_L[soup][richness];

/** Bones (kg) needed for a finished volume (L). */
export const bonesKg = (soup: BoneSoup, richness: Richness, liters: number) => boneKgPerL(soup, richness) * liters;

/** Finished volume (L) from bones (kg). */
export const litersFromBones = (soup: BoneSoup, richness: Richness, kg: number) => kg / boneKgPerL(soup, richness);

/** Starting water (L) for bone soups: 2 x bone weight. */
export const startWaterL = (bonesKgValue: number) => bonesKgValue * BONE_WATER_FACTOR;

/** Water (L) for a dashi witch = finished volume / yield. */
export function dashiWaterL(witch: Witch, finishedL: number): number | null {
  const y = DASHI_YIELD[witch];
  return y === undefined ? null : finishedL / y;
}

export function kombuWarning(gPerL: number, isCombo: boolean): boolean {
  return gPerL > (isCombo ? KOMBU_WARN_G_PER_L.combo : KOMBU_WARN_G_PER_L.solo);
}
