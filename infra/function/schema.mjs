export const LABEL_RESULT_SCHEMA = Object.freeze({
  type: 'object',
  properties: {
    schemaVersion: { const: '1.0' },
    detectedLanguages: { type: 'array', items: { type: 'string' } },
    label: {
      type: 'object',
      properties: {
        basis: {
          type: 'string',
          enum: ['salt_per_100g', 'sodium_per_100g', 'salt_per_serving', 'sodium_per_serving', 'unknown'],
        },
        servingG: { type: ['number', 'null'] },
        sodiumMg: { type: ['number', 'null'] },
        saltEquivalentG: { type: ['number', 'null'] },
      },
      required: ['basis', 'servingG', 'sodiumMg', 'saltEquivalentG'],
      additionalProperties: false,
    },
    ingredients: {
      type: 'array',
      items: {
        type: 'object',
        properties: {
          sourceText: { type: 'string' },
          canonicalId: { type: ['string', 'null'] },
          genericName: { type: 'string' },
          roles: {
            type: 'array',
            items: { type: 'string', enum: ['salt', 'sweet', 'extract', 'acid', 'oil', 'body', 'other'] },
          },
          crest: {
            type: ['string', 'null'],
            enum: ['salt', 'sweet', 'extract', 'acid', 'oil', 'body', 'custom', null],
          },
          color: { type: ['string', 'null'] },
          confidence: { type: 'number' },
          evidence: { type: 'array', items: { type: 'string' } },
        },
        required: ['sourceText', 'canonicalId', 'genericName', 'roles', 'crest', 'color', 'confidence', 'evidence'],
        additionalProperties: false,
      },
    },
    warnings: { type: 'array', items: { type: 'string' } },
    requiresManualReview: { const: true },
  },
  required: ['schemaVersion', 'detectedLanguages', 'label', 'ingredients', 'warnings', 'requiresManualReview'],
  additionalProperties: false,
});

export const LABEL_ANALYSIS_PROMPT = `Read this food label and return only the requested structured result.
Transcribe evidence exactly where useful, but normalize ingredient candidates to generic food names only.
Never put a brand, product, manufacturer, restaurant, or shop name in genericName or canonicalId.
Identify salt-label basis and values only when the label supports them. Use null and warnings when uncertain.
Roles describe taste and cooking function only. Do not make health or nutrition claims.
Do not judge unknown ingredients. Give them a custom crest and a null canonicalId.
Every value is a suggestion that requires manual review.`;
