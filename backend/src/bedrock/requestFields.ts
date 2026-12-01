/**
 * Model-specific Converse fields (`additionalModelRequestFields`), such as the thinking setting.
 * They are a deploy setting, not code: "bedrockRequestFields" in infra/cdk.json, passed to the
 * Lambda as BEDROCK_REQUEST_FIELDS (a JSON object). The same check runs at synth time and when the
 * Lambda starts.
 *
 * Only the keys below are accepted, so the setting can tune how much the model thinks but cannot
 * switch on other provider features. Each model accepts its own values; for example, Kimi K3.1
 * takes {"reasoning":{"effort":"low"}} and Claude Sonnet 5.5 takes {"thinking":{"type":"between_tools"}}.
 */
export const REQUEST_FIELD_KEYS = ['thinking', 'output_config', 'reasoning'] as const;

const MAX_JSON_CHARS = 1000;

export type RequestFields = Record<string, unknown>;

function isPlainObject(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

/**
 * A JSON object string (from the environment or `-c`) or an object (from cdk.json) → the fields,
 * or undefined when unset or empty. Throws with a plain message for anything else.
 */
export function parseRequestFields(raw: unknown): RequestFields | undefined {
  if (raw === undefined || raw === null || raw === '') return undefined;
  let value = raw;
  if (typeof raw === 'string') {
    try {
      value = JSON.parse(raw);
    } catch {
      throw new Error('"bedrockRequestFields" must be a JSON object, such as {"thinking":{"type":"between_tools"}}.');
    }
  }
  if (!isPlainObject(value)) {
    throw new Error('"bedrockRequestFields" must be a JSON object, such as {"thinking":{"type":"between_tools"}}.');
  }
  const json = JSON.stringify(value);
  if (json.length > MAX_JSON_CHARS) throw new Error(`"bedrockRequestFields" must be at most ${MAX_JSON_CHARS} characters of JSON.`);
  for (const [key, field] of Object.entries(value)) {
    if (!(REQUEST_FIELD_KEYS as readonly string[]).includes(key)) {
      throw new Error(`"bedrockRequestFields" may only set ${REQUEST_FIELD_KEYS.join(', ')}; got "${key}".`);
    }
    if (!isPlainObject(field)) throw new Error(`"bedrockRequestFields.${key}" must be an object.`);
  }
  return Object.keys(value).length === 0 ? undefined : (JSON.parse(json) as RequestFields);
}
