import type { SoupKey } from '../engine/plan';
import type { PorkBones } from '../engine/sharedPot';
import type { Strings } from '../i18n/strings';

/** The soup's display name. The pork witch's pot is named by its bones (owner, 2026-11-29: beef is taken by the pork witch). */
export const soupName = (t: Strings, soup: SoupKey, porkBones: PorkBones | undefined): string =>
  soup === 'pork' && porkBones !== undefined && porkBones !== 'pork' ? t.porkSoupNames[porkBones] : t.soups[soup];
