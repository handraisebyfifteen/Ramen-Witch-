export type RegionId = 'JP' | 'US' | 'CA' | 'UK' | 'AU' | 'NZ' | 'DE' | 'KR' | 'HK' | 'OTHER';

export interface HeatLine {
  tempC: number;
  /** Seconds the core must hold the temperature (or rest, where the rule gives a rest). */
  holdSec: number;
}

export interface RegionRule {
  id: RegionId;
  authority: string;
  lines: HeatLine[];
  /** Stricter lines for rolled roasts, where the region's source gives them. */
  rolledLines?: HeatLine[];
  /**
   * True when no rolled/stuffed/non-intact rule was found in the source. The rolled shape then uses the highest
   * line of `lines` (owner decision 2026-11-18) and the app shows a notice. Do not invent values.
   */
  rolledNeedsOwnerReview?: boolean;
  source: string;
  checked: string;
}

const CHECKED = '2026-11-18';

// Rolled chashu (checked 2026-11-18). Rolling puts the outer surface inside the meat.
// Only Australia gives a rolled-roast line (75°C). For the other regions, the readable sources were searched for
// "rolled": no rule was found, and none is invented.
// Owner decision 2026-11-18: rolled meat in a region without `rolledLines` uses only the highest-temperature line
// of that region's own table (see `regionLines` in engine/chashu.ts). The rolled notice stays visible for those
// regions, flagged with `rolledNeedsOwnerReview`.
const m = (n: number) => n * 60;

/** OWNER REVIEW (brief v3.0 section 15: list of regions): the list of regions and their lines (brief 8.2). Checked 2026-11-18. */
export const REGIONS: Record<RegionId, RegionRule> = {
  JP: {
    rolledNeedsOwnerReview: true,
    id: 'JP', authority: 'Ministry of Health, Labour and Welfare', checked: CHECKED,
    source: 'https://www.mhlw.go.jp/content/11130500/000365043.pdf',
    lines: [[63, m(30)], [65, m(15)], [66, m(11)], [67, m(8)], [68, m(5)], [69, m(4)], [70, m(3)], [75, 60]].map(([tempC, holdSec]) => ({ tempC, holdSec })),
  },
  US: {
    rolledNeedsOwnerReview: true,
    id: 'US', authority: 'USDA', checked: CHECKED, source: 'https://webarchive.library.unt.edu/web/20130216174109/http:/www.fsis.usda.gov/News_&_Events/NR_052411_01/index.asp',
    lines: [{ tempC: 62.8, holdSec: m(3) }],
  },
  CA: {
    rolledNeedsOwnerReview: true,
    id: 'CA', authority: 'Health Canada', checked: CHECKED, source: 'https://www.canada.ca/en/health-canada/services/general-food-safety-tips/safe-internal-cooking-temperatures.html',
    lines: [{ tempC: 71, holdSec: 0 }],
  },
  UK: {
    rolledNeedsOwnerReview: true,
    id: 'UK', authority: 'Food Standards Agency', checked: CHECKED, source: 'https://food.gov.uk/safety-hygiene/cooking-your-food',
    lines: [[60, m(45)], [65, m(10)], [70, m(2)], [75, 30], [80, 6]].map(([tempC, holdSec]) => ({ tempC, holdSec })),
  },
  AU: {
    id: 'AU', authority: 'Food Safety Information Council', checked: CHECKED, source: 'https://foodsafety.asn.au/wp-content/uploads/2024/10/SafeHomeCookingTemps_A3_FSIC.pdf',
    lines: [{ tempC: 70, holdSec: m(3) }],
    rolledLines: [{ tempC: 75, holdSec: m(3) }],
  },
  NZ: {
    rolledNeedsOwnerReview: true,
    id: 'NZ', authority: 'Ministry for Primary Industries', checked: CHECKED, source: 'https://www.mpi.govt.nz/food-safety-home/preparing-and-storing-food-safely-at-home/how-to-handle-raw-meat-safely',
    lines: [[65, m(15)], [70, m(3)], [75, 30]].map(([tempC, holdSec]) => ({ tempC, holdSec })),
  },
  DE: {
    rolledNeedsOwnerReview: true,
    id: 'DE', authority: 'BfR, AGES (Germany, Austria)', checked: CHECKED, source: 'https://bfr.bund.de/en/kitchen_hygiene-194171.html',
    lines: [{ tempC: 70, holdSec: m(2) }],
  },
  KR: {
    rolledNeedsOwnerReview: true,
    id: 'KR', authority: 'Ministry of Food and Drug Safety', checked: CHECKED, source: 'https://www.mfds.go.kr/webzine/202303/sub04.html',
    lines: [{ tempC: 75, holdSec: 60 }],
  },
  HK: {
    rolledNeedsOwnerReview: true,
    id: 'HK', authority: 'Centre for Food Safety', checked: CHECKED, source: 'https://www.cfs.gov.hk/english/trade_zone/safe_kitchen/files/cooking_and_reheating.pdf',
    lines: [[75, 30], [70, m(2)], [65, m(10)], [60, m(45)]].map(([tempC, holdSec]) => ({ tempC, holdSec })),
  },
  OTHER: {
    rolledNeedsOwnerReview: true,
    id: 'OTHER', authority: 'WHO', checked: CHECKED, source: 'https://www.who.int/europe/news-room/fact-sheets/item/public-health-advice-on-food-safety-during-summer',
    lines: [{ tempC: 70, holdSec: m(2) }],
  },
};

/** Unknown or missing region falls back to OTHER. */
export const regionRule = (id: string | undefined): RegionRule => (typeof id === 'string' && Object.hasOwn(REGIONS, id) ? REGIONS[id as RegionId] : REGIONS.OTHER);

/** Heating time (min) for fridge-cold meat to reach bath temperature. Thickness in cm. */
export const HEATING_TIME_TABLE: { cm: number; block: number | null; roll: number | null }[] = [
  { cm: 1, block: 19, roll: 11 },
  { cm: 2, block: 50, roll: 30 },
  { cm: 2.5, block: 75, roll: 40 },
  { cm: 3, block: 90, roll: 50 },
  { cm: 3.5, block: 120, roll: 60 },
  { cm: 4, block: 150, roll: 75 },
  { cm: 4.5, block: 180, roll: 90 },
  { cm: 5, block: 210, roll: 120 },
  { cm: 5.5, block: 240, roll: 135 },
  { cm: 6, block: 285, roll: 150 },
  { cm: 6.5, block: 330, roll: 180 },
  { cm: 7, block: null, roll: 210 },
];

/**
 * Owner, 2026-11-30: chashu is entered by weight, not by thickness (「厚みじゃなくて質量で決めて」).
 * The table above goes by thickness, so the weight is turned into the thickness of an assumed shape.
 * Claude's assumption, owner approved 2026-11-30 (「OK」): a block is T thick, 2T wide and 3T long; a roll is D across and 3D long;
 * meat is taken as 1 g/cm³ (lean meat is a little heavier, fat a little lighter).
 * The table then covers a block of about 6 g to 1.65 kg and a roll of about 2.4 g to 0.8 kg.
 */
export const MASS_SHAPE = { densityGPerCm3: 1, blockWidth: 2, blockLength: 3, rollLength: 3 } as const;

/**
 * First guess of the region from the browser language. A locale without a country (a bare "en") gives OTHER,
 * not a lenient region. Only a clear country part maps to a region.
 * The user confirms it when the chashu guide first opens. */
export function guessRegion(locale: string): RegionId {
  const l = locale.toLowerCase();
  if (l.startsWith('ja')) return 'JP';
  if (l.startsWith('ko')) return 'KR';
  if (l === 'zh-hk' || l === 'zh-hant-hk') return 'HK';
  if (l === 'de-de' || l === 'de-at') return 'DE';
  if (l.endsWith('-us')) return 'US';
  if (l.endsWith('-gb')) return 'UK';
  if (l.endsWith('-ca')) return 'CA';
  if (l.endsWith('-au')) return 'AU';
  if (l.endsWith('-nz')) return 'NZ';
  return 'OTHER';
}
