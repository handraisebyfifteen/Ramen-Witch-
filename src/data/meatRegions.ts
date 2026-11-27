import type { HeatLine, RegionId } from './regions';

export type Meat = 'pork' | 'chicken' | 'beef';
export type BeefStyle = 'roast' | 'full';

export interface MeatRegionRule {
  id: RegionId;
  authority: string;
  lines: HeatLine[];
  source: string;
  checked: '2026-11-27';
}

const CHECKED = '2026-11-27' as const;
const min = (minutes: number): number => minutes * 60;
const lines = (values: readonly (readonly [tempC: number, holdMinutes: number])[]): HeatLine[] =>
  values.map(([tempC, holdMinutes]) => ({ tempC, holdSec: min(holdMinutes) }));

/** Brief v3.3 section 8.3. Chicken lines use pieces, not whole-bird targets. */
export const CHICKEN_REGIONS: Record<RegionId, MeatRegionRule> = {
  JP: {
    id: 'JP', authority: 'Ministry of Health, Labour and Welfare', checked: CHECKED,
    source: 'https://www.mhlw.go.jp/content/11130500/000365043.pdf',
    lines: lines([[75, 1], [70, 3], [69, 4], [68, 5], [66, 11], [65, 15], [63, 30]]),
  },
  US: {
    id: 'US', authority: 'USDA', checked: CHECKED,
    source: 'https://www.fsis.usda.gov/food-safety/safe-food-handling-and-preparation/poultry/chicken-farm-table',
    lines: lines([[73.9, 0]]),
  },
  CA: {
    id: 'CA', authority: 'Health Canada', checked: CHECKED,
    source: 'https://www.canada.ca/en/health-canada/services/general-food-safety-tips/safe-internal-cooking-temperatures.html',
    lines: lines([[74, 0]]),
  },
  UK: {
    id: 'UK', authority: 'Food Standards Agency', checked: CHECKED,
    source: 'https://www.food.gov.uk/safety-hygiene/cooking-your-food',
    lines: lines([[60, 45], [65, 10], [70, 2], [75, 0.5], [80, 0.1]]),
  },
  AU: {
    id: 'AU', authority: 'Food Safety Information Council', checked: CHECKED,
    source: 'https://foodsafety.asn.au/wp-content/uploads/2024/10/SafeHomeCookingTemps_A3_FSIC.pdf',
    lines: lines([[75, 0]]),
  },
  NZ: {
    id: 'NZ', authority: 'Ministry for Primary Industries', checked: CHECKED,
    source: 'https://www.mpi.govt.nz/food-safety-home/preparing-and-storing-food-safely-at-home/how-to-handle-raw-meat-safely',
    lines: lines([[65, 15], [70, 3], [75, 0.5]]),
  },
  DE: {
    id: 'DE', authority: 'BfR, AGES (Germany, Austria)', checked: CHECKED,
    source: 'https://www.bfr.bund.de/en/press_information/2022/14/poultry_meat__correct_preparation_is_the_name_of_the_game-254211.html',
    lines: lines([[70, 2]]),
  },
  KR: {
    id: 'KR', authority: 'Ministry of Food and Drug Safety', checked: CHECKED,
    source: 'https://www.mfds.go.kr/webzine/202303/sub04.html',
    lines: lines([[75, 1]]),
  },
  HK: {
    id: 'HK', authority: 'Centre for Food Safety', checked: CHECKED,
    source: 'https://www.cfs.gov.hk/english/trade_zone/safe_kitchen/files/cooking_and_reheating.pdf',
    lines: lines([[75, 0.5], [70, 2], [65, 10], [60, 45]]),
  },
  OTHER: {
    id: 'OTHER', authority: 'WHO', checked: CHECKED,
    source: 'https://www.who.int/publications/i/item/9789241594639',
    lines: lines([[70, 2]]),
  },
};

/** Brief v3.3 section 8.4 table B: non-intact or otherwise full-cook beef. */
export const BEEF_FULL_REGIONS: Record<RegionId, MeatRegionRule> = {
  JP: {
    id: 'JP', authority: 'Ministry of Health, Labour and Welfare', checked: CHECKED,
    source: 'https://www.mhlw.go.jp/content/11130500/000365043.pdf',
    lines: lines([[75, 1], [70, 3], [69, 4], [68, 5], [67, 8], [66, 11], [65, 15]]),
  },
  US: {
    id: 'US', authority: 'USDA', checked: CHECKED,
    source: 'https://www.fsis.usda.gov/food-safety/safe-food-handling-and-preparation/meat/beef-farm-table',
    lines: lines([[62.8, 3]]),
  },
  CA: {
    id: 'CA', authority: 'Health Canada', checked: CHECKED,
    source: 'https://www.canada.ca/en/health-canada/services/general-food-safety-tips/safe-internal-cooking-temperatures.html',
    lines: lines([[63, 0]]),
  },
  UK: {
    id: 'UK', authority: 'Food Standards Agency', checked: CHECKED,
    source: 'https://www.food.gov.uk/safety-hygiene/cooking-your-food',
    lines: lines([[60, 45], [65, 10], [70, 2], [75, 0.5], [80, 0.1]]),
  },
  AU: {
    id: 'AU', authority: 'Food Safety Information Council', checked: CHECKED,
    source: 'https://foodsafety.asn.au/wp-content/uploads/2024/10/SafeHomeCookingTemps_A3_FSIC.pdf',
    lines: lines([[75, 0]]),
  },
  NZ: {
    id: 'NZ', authority: 'Ministry for Primary Industries', checked: CHECKED,
    source: 'https://www.mpi.govt.nz/food-safety-home/preparing-and-storing-food-safely-at-home/how-to-handle-raw-meat-safely',
    lines: lines([[65, 15], [70, 3], [75, 0.5]]),
  },
  DE: {
    id: 'DE', authority: 'BfR, AGES (Germany, Austria)', checked: CHECKED,
    source: 'https://www.bfr.bund.de/en/kitchen_hygiene-194171.html',
    lines: lines([[70, 2]]),
  },
  KR: {
    id: 'KR', authority: 'Ministry of Food and Drug Safety', checked: CHECKED,
    source: 'https://www.mfds.go.kr/webzine/202303/sub04.html',
    lines: lines([[75, 1]]),
  },
  HK: {
    id: 'HK', authority: 'Centre for Food Safety', checked: CHECKED,
    source: 'https://www.cfs.gov.hk/english/trade_zone/safe_kitchen/files/cooking_and_reheating.pdf',
    lines: lines([[75, 0.5], [70, 2], [65, 10], [60, 45]]),
  },
  OTHER: {
    id: 'OTHER', authority: 'WHO', checked: CHECKED,
    source: 'https://www.who.int/publications/i/item/9789241594639',
    lines: lines([[70, 2]]),
  },
};

/** Brief v3.3 section 8.4 table A. Only Japan and the US publish a roast-style line here. */
export const BEEF_ROAST_REGIONS: Partial<Record<RegionId, MeatRegionRule>> = {
  JP: {
    id: 'JP', authority: 'Ministry of Health, Labour and Welfare', checked: CHECKED,
    source: 'https://www.mhlw.go.jp/content/11130500/000365043.pdf',
    lines: lines([[60, 12]]),
  },
  US: {
    id: 'US', authority: 'USDA', checked: CHECKED,
    source: 'https://www.fsis.usda.gov/guidelines/2021-0014',
    lines: lines([
      [54.4, 112], [55, 89], [56.1, 56], [57.2, 36], [57.8, 28],
      [58.9, 18], [60, 12], [61.1, 8], [62.2, 5], [62.8, 4],
    ]),
  },
};

/** Unknown or missing IDs lean safe and use Other. */
export function meatRegionRule(
  table: Record<RegionId, MeatRegionRule>,
  regionId: string | undefined,
): MeatRegionRule {
  return typeof regionId === 'string' && Object.hasOwn(table, regionId)
    ? table[regionId as RegionId]
    : table.OTHER;
}
