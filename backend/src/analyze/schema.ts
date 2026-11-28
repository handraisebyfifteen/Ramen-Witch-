import Ajv2020 from 'ajv/dist/2020';
import labelAnalysisSchema from '../../../schema/label-analysis.v1.json';
import type { LabelAnalysisV1 } from '../../../schema/label-analysis.v1';
import { hasBrandWords, hasHealthClaim } from '../domain/contentRules';

export { labelAnalysisSchema };

/**
 * Keywords Bedrock Structured Outputs accepts (docs: "Supported JSON Schema features").
 * It rejects numeric ranges (minimum, maximum) and string lengths (minLength, maxLength), and
 * does not document maxItems or uniqueItems, so the model gets the schema without them.
 * The server checks the full schema, ranges included, on every response.
 */
const MODEL_SCHEMA_KEYWORDS = new Set([
  'type', 'properties', 'required', 'additionalProperties', 'items', 'enum', 'const', 'description', 'pattern',
]);

type Json = null | boolean | number | string | Json[] | { [key: string]: Json };

function reduce(node: Json): Json {
  if (Array.isArray(node)) return node.map(reduce);
  if (node === null || typeof node !== 'object') return node;
  const out: { [key: string]: Json } = {};
  for (const [key, value] of Object.entries(node)) {
    if (!MODEL_SCHEMA_KEYWORDS.has(key)) continue;
    if (key === 'properties' && value && typeof value === 'object' && !Array.isArray(value)) {
      out.properties = Object.fromEntries(Object.entries(value).map(([name, sub]) => [name, reduce(sub)]));
    } else {
      out[key] = reduce(value);
    }
  }
  return out;
}

/** The schema as sent to Bedrock: same structure and enums, without the keywords Bedrock refuses. */
export const MODEL_OUTPUT_SCHEMA = reduce(labelAnalysisSchema as Json) as { [key: string]: Json };

const ajv = new Ajv2020({ strict: true, allErrors: false });
const validateFull = ajv.compile<LabelAnalysisV1>(labelAnalysisSchema);

/** Longest model reply worth parsing: 60 ingredients at the maximum lengths fit well inside this. */
const MAX_OUTPUT_CHARS = 200_000;

export type OutputRejection = 'OutputTooLong' | 'OutputNotJson' | 'OutputSchemaMismatch' | 'OutputContentRejected';
export type OutputCheck = { ok: true; value: LabelAnalysisV1 } | { ok: false; reason: OutputRejection };

/**
 * Model text → a validated result, or a reason (an identifier, never the text) for manual fallback.
 * - Must parse as JSON and pass the full v1 schema: unknown keys, unknown enum values and
 *   out-of-range numbers all fail.
 * - A generic name or catalog ID that reads like a brand, product or company fails.
 * - A generic name with a health claim fails ("reduced-sodium soy sauce"); ingredient words such as
 *   "protein" or "vitamin C" are allowed.
 * - A warning with a health claim is dropped (warnings are notes, not data).
 * The caller returns a fresh serialization of the validated value, never the model's text.
 */
export function checkModelOutput(text: string): OutputCheck {
  if (text.length > MAX_OUTPUT_CHARS) return { ok: false, reason: 'OutputTooLong' };
  let parsed: unknown;
  try {
    parsed = JSON.parse(text);
  } catch {
    return { ok: false, reason: 'OutputNotJson' };
  }
  if (!validateFull(parsed)) return { ok: false, reason: 'OutputSchemaMismatch' };
  for (const item of parsed.ingredients) {
    if (hasBrandWords(item.genericName) || hasHealthClaim(item.genericName)) return { ok: false, reason: 'OutputContentRejected' };
    if (item.canonicalId !== null && hasBrandWords(item.canonicalId.replace(/-/g, ' '))) {
      return { ok: false, reason: 'OutputContentRejected' };
    }
  }
  return { ok: true, value: { ...parsed, warnings: parsed.warnings.filter((w) => !hasHealthClaim(w)) } };
}

/** Full-schema check for any value, for tests and for the browser-facing contract. */
export function isLabelAnalysisV1(value: unknown): value is LabelAnalysisV1 {
  return validateFull(value);
}
