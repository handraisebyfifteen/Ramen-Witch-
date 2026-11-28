/**
 * Hand-written TypeScript view of `label-analysis.v1.json`.
 * The JSON file is the source of truth. `backend/test/schema.test.ts` fails if the
 * constants below drift from it.
 *
 * Plain TypeScript with no imports, so both the browser app and the backend can use it.
 */

export const LABEL_ANALYSIS_SCHEMA_VERSION = 'label-analysis.v1' as const;

export const LABEL_BASES = ['per100g', 'perServing', 'unknown'] as const;
export type LabelBasis = (typeof LABEL_BASES)[number];

export const LABEL_INGREDIENT_ROLES = ['salt', 'sweet', 'extract', 'acid', 'umami'] as const;
export type LabelIngredientRole = (typeof LABEL_INGREDIENT_ROLES)[number];

/** Same values as `Crest` in `src/data/tareIngredients.ts`. */
export const LABEL_CRESTS = ['glutamate', 'inosinate', 'guanylate', 'succinate', 'acid', 'unknown'] as const;
export type LabelCrest = (typeof LABEL_CRESTS)[number];

/** Ranges and sizes from the JSON schema. Inclusive unless the name says exclusive. */
export const LABEL_ANALYSIS_LIMITS = {
  languagesMax: 10,
  languageTagMaxLength: 35,
  servingG: { exclusiveMin: 0, max: 5000 },
  sodiumMg: { min: 0, max: 100000 },
  saltEquivalentG: { min: 0, max: 100 },
  ingredientsMax: 60,
  sourceTextMaxLength: 200,
  canonicalIdMaxLength: 64,
  genericNameMaxLength: 80,
  rolesMax: 5,
  confidence: { min: 0, max: 1 },
  evidenceMaxLength: 200,
  warningsMax: 20,
  warningMaxLength: 200,
} as const;

export interface LabelFiguresV1 {
  basis: LabelBasis;
  /** Grams per serving, 0 < x ≤ 5000. */
  servingG: number | null;
  /** Sodium in mg for the basis, 0 ≤ x ≤ 100000. */
  sodiumMg: number | null;
  /** Salt equivalent in g for the basis, 0 ≤ x ≤ 100. */
  saltEquivalentG: number | null;
}

export interface LabelIngredientV1 {
  /** As printed on the label, 1–200 characters. */
  sourceText: string;
  /** Shared-catalog ID (lowercase, hyphenated) or null. May name an ID the client does not know yet. */
  canonicalId: string | null;
  /** Generic food name, 1–80 characters. Never a brand, product or shop name. */
  genericName: string;
  /** Unique values, at most 5. */
  roles: LabelIngredientRole[];
  crest: LabelCrest | null;
  /** 0–1. */
  confidence: number;
  /** Label snippet, at most 200 characters. */
  evidence: string;
}

export interface LabelAnalysisV1 {
  schemaVersion: typeof LABEL_ANALYSIS_SCHEMA_VERSION;
  /** BCP-47 tags, at most 10. */
  detectedLanguages: string[];
  label: LabelFiguresV1;
  /** At most 60. */
  ingredients: LabelIngredientV1[];
  /** At most 20, each 1–200 characters. Plain text: never render as HTML. */
  warnings: string[];
  requiresManualReview: true;
}

// HTTP contract of POST /v1/labels/analyze (see backend/README.md).

export const LABEL_MEDIA_TYPES = ['image/jpeg', 'image/png', 'image/webp'] as const;
export type LabelMediaType = (typeof LABEL_MEDIA_TYPES)[number];

/** Largest decoded image the API accepts: the Bedrock Converse per-image limit, 3.75 MB. */
export const LABEL_IMAGE_MAX_BYTES = 3_750_000;

export interface LabelAnalyzeRequest {
  /** Image bytes, standard base64 without a data: prefix. */
  imageBase64: string;
  mediaType: LabelMediaType;
  consent: true;
}

/**
 * Error codes in `{ error, requestId }` bodies.
 * - 400 invalid_request, consent_required
 * - 403 origin_not_allowed
 * - 413 image_too_large
 * - 415 unsupported_media_type
 * - 422 manual_fallback: the model could not give a valid result. Show manual entry.
 * - 429 rate_limited: API Gateway throttling or the WAF per-IP limit (WAF bodies carry requestId "waf")
 * - 500 internal_error
 * - 504 manual_fallback: API Gateway stopped waiting after 29 s (the first call after a deploy can be slow)
 * A network or CORS failure has no body; treat it as manual_fallback too.
 */
export const LABEL_API_ERRORS = [
  'invalid_request',
  'consent_required',
  'origin_not_allowed',
  'image_too_large',
  'unsupported_media_type',
  'manual_fallback',
  'rate_limited',
  'internal_error',
] as const;
export type LabelApiError = (typeof LABEL_API_ERRORS)[number];

export interface LabelApiErrorBody {
  error: LabelApiError;
  requestId: string;
}
