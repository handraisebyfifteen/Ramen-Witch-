// Brief v3.0 sections 7.1 and 7.3. Percent values are plain numbers (1.2 means 1.2%).

export type Strength = 'regular' | 'firm' | 'strong';
export type CircleSize = 'small' | 'medium' | 'large';
export interface StrengthBand { low: number; high: number; size: CircleSize; highExclusive: boolean }

/** Fixed strength bands (brief 7.1). Strong ends immediately below the 2.0% warning line. */
export const STRENGTH_BANDS: Record<Strength, StrengthBand> = {
  regular: { low: 0.8, high: 1.2, size: 'small', highExclusive: false },
  firm: { low: 1.2, high: 1.5, size: 'medium', highExclusive: false },
  strong: { low: 1.5, high: 2.0, size: 'large', highExclusive: true },
};
export const DEFAULT_STRENGTH: Strength = 'regular';
export const WARNING_SALINITY = 2.0;
export const ALL_STRENGTHS: Strength[] = ['regular', 'firm', 'strong'];

export type SaltLevel = 1 | 2 | 3 | 4 | 5 | 6 | 7;
export interface TasteBand { low: number; high: number }
/** Level 1 and 2 use the same lower edge (0) for a top-up, as in brief 7.3. */
export const TASTE_BANDS: Record<SaltLevel, TasteBand> = {
  1: { low: 0, high: 0.1 },
  2: { low: 0, high: 0.2 },
  3: { low: 0.2, high: 0.5 },
  4: { low: 0.5, high: 0.8 },
  5: { low: 0.8, high: 1.2 },
  6: { low: 1.2, high: 1.5 },
  7: { low: 1.5, high: 2.0 },
};
export const ALL_SALT_LEVELS: SaltLevel[] = [1, 2, 3, 4, 5, 6, 7];

export type SalinityDisplayState = 'inside' | 'neutral' | 'warning';
export function salinityDisplayState(low: number, high: number, strength: Strength): SalinityDisplayState {
  if (high >= WARNING_SALINITY) return 'warning';
  const band = STRENGTH_BANDS[strength];
  return low >= band.low && high <= band.high ? 'inside' : 'neutral';
}
