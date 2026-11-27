// Brief v3.0 section 7.6. Generic names only (fixed rule 8).
export type OilKind = 'animal' | 'aroma';
export type OilMethod = 'from-broth' | 'render' | 'render-75' | 'same-day-skim' | 'water-clear' | 'slow-infusion' | 'infuse';
export type OilFinish = 'mixed' | 'floated';
export interface OilChoice { id: string; kind: OilKind; method: OilMethod }
export const OIL_CHOICES: OilChoice[] = [
  { id: 'chicken-oil', kind: 'animal', method: 'render' },
  { id: 'pork-fat', kind: 'animal', method: 'render' },
  { id: 'scallion-oil', kind: 'aroma', method: 'infuse' },
  { id: 'chili-oil', kind: 'aroma', method: 'infuse' },
  { id: 'truffle-oil', kind: 'aroma', method: 'infuse' },
  { id: 'soybean-oil', kind: 'aroma', method: 'infuse' },
];
