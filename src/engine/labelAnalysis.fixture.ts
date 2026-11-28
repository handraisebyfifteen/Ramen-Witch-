// Test fixture: a valid label-analysis.v1 answer for a shoyu label. Used by tests and the fake API only.
import type { LabelAnalysisV1 } from '../../schema/label-analysis.v1';

export function validAnalysis(): LabelAnalysisV1 {
  return {
    schemaVersion: 'label-analysis.v1',
    detectedLanguages: ['ja'],
    label: { basis: 'per100g', servingG: null, sodiumMg: 5700, saltEquivalentG: 14.5 },
    ingredients: [
      { sourceText: '本醸造しょうゆ', canonicalId: 'soy-sauce', genericName: 'soy sauce', roles: ['salt', 'umami'], crest: 'glutamate', confidence: 0.92, evidence: '原材料名 本醸造しょうゆ' },
      { sourceText: '砂糖', canonicalId: 'white-sugar', genericName: 'sugar', roles: ['sweet'], crest: null, confidence: 0.8, evidence: '砂糖' },
      { sourceText: '謎の素', canonicalId: null, genericName: 'unknown seasoning', roles: ['extract'], crest: null, confidence: 0.3, evidence: '' },
    ],
    warnings: ['Serving size not printed.'],
    requiresManualReview: true,
  };
}
