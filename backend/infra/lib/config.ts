import { parseRequestFields, type RequestFields } from '../../src/bedrock/requestFields';

/**
 * Deploy settings, read from CDK context (infra/cdk.json, or `-c key=value` on the command line).
 * Every value is checked here so a typo fails at synth time with a plain message.
 */
export interface BackendConfig {
  /** Bedrock foundation model ID or system-defined inference profile ID. The code has no default; cdk.json holds the owner's choice. */
  bedrockModelId: string;
  /** Model-specific Converse fields (thinking, output_config), or undefined. Must suit the model above. */
  bedrockRequestFields: RequestFields | undefined;
  /** Exact browser origins allowed by CORS. The first one is also used on gateway and WAF error responses. */
  allowedOrigins: string[];
  /** Creates the Cognito user pool, the UserData table and /v1/me/profiles. */
  enableUserSync: boolean;
  /** API Gateway stage throttling: steady requests per second, and burst. */
  throttleRateLimit: number;
  throttleBurstLimit: number;
  /** Stricter throttling for POST /v1/labels/analyze only: each call is a paid model call. */
  analyzeRateLimit: number;
  analyzeBurstLimit: number;
  /** WAF: requests one IP address may send in 5 minutes before it gets 429. */
  wafRateLimitPer5Min: number;
  /** Lambda reserved concurrency for the label reader. 0 = not reserved (needed on new accounts). */
  analyzeReservedConcurrency: number;
}

/** Geography prefixes of system-defined cross-region inference profiles. */
export const INFERENCE_PROFILE_PREFIXES = ['us', 'us-gov', 'eu', 'apac', 'jp', 'au', 'ca', 'global'] as const;

const MODEL_ID = /^[a-z0-9-]+\.[A-Za-z0-9._:-]+$/;
const ORIGIN = /^(https:\/\/[A-Za-z0-9.-]+(:\d{1,5})?|http:\/\/(localhost|127\.0\.0\.1)(:\d{1,5})?)$/;

type Get = (key: string) => unknown;

function text(get: Get, key: string): string {
  const value = get(key);
  return value === undefined || value === null ? '' : String(value).trim();
}

function int(get: Get, key: string, fallback: number, min: number, max: number): number {
  const raw = get(key);
  const value = raw === undefined || raw === '' ? fallback : Number(raw);
  if (!Number.isInteger(value) || value < min || value > max) {
    throw new Error(`Context "${key}" must be a whole number from ${min} to ${max}; got ${JSON.stringify(raw)}.`);
  }
  return value;
}

function bool(get: Get, key: string): boolean {
  const raw = get(key);
  if (raw === undefined || raw === false || raw === 'false') return false;
  if (raw === true || raw === 'true') return true;
  throw new Error(`Context "${key}" must be true or false; got ${JSON.stringify(raw)}.`);
}

export function readConfig(get: Get): BackendConfig {
  const bedrockModelId = text(get, 'bedrockModelId');
  if (bedrockModelId === '') {
    throw new Error(
      'Set the Bedrock model first: put its ID in "bedrockModelId" in backend/infra/cdk.json, ' +
        'or add -c bedrockModelId=<id>. See docs/deploy-aws.md, step 4.',
    );
  }
  if (!MODEL_ID.test(bedrockModelId) || bedrockModelId.startsWith('arn:')) {
    throw new Error(
      `"bedrockModelId" must be a model ID such as provider.model-name-v1:0 or an inference profile ID such as jp.provider.model; got "${bedrockModelId}". ARNs are not supported.`,
    );
  }

  const allowedOrigins = text(get, 'allowedOrigins')
    .split(',')
    .map((o) => o.trim())
    .filter((o) => o !== '');
  if (allowedOrigins.length === 0) throw new Error('Context "allowedOrigins" needs at least one origin.');
  for (const origin of allowedOrigins) {
    if (!ORIGIN.test(origin)) {
      throw new Error(`"${origin}" in "allowedOrigins" is not an exact origin. Use https://host (or http://localhost:port), with no path and no "*".`);
    }
  }

  return {
    bedrockModelId,
    bedrockRequestFields: parseRequestFields(get('bedrockRequestFields')),
    allowedOrigins,
    enableUserSync: bool(get, 'enableUserSync'),
    throttleRateLimit: int(get, 'throttleRateLimit', 5, 1, 1000),
    throttleBurstLimit: int(get, 'throttleBurstLimit', 10, 1, 2000),
    analyzeRateLimit: int(get, 'analyzeRateLimit', 1, 1, 1000),
    analyzeBurstLimit: int(get, 'analyzeBurstLimit', 2, 1, 2000),
    // AWS WAF rate-based rules accept limits from 10 upward.
    wafRateLimitPer5Min: int(get, 'wafRateLimitPer5Min', 100, 10, 2_000_000_000),
    analyzeReservedConcurrency: int(get, 'analyzeReservedConcurrency', 0, 0, 1000),
  };
}

/** Splits an inference profile ID into its prefix and the foundation model ID it routes to. */
export function parseModelId(modelId: string): { profilePrefix: string | null; foundationModelId: string } {
  for (const prefix of INFERENCE_PROFILE_PREFIXES) {
    if (modelId.startsWith(`${prefix}.`)) return { profilePrefix: prefix, foundationModelId: modelId.slice(prefix.length + 1) };
  }
  return { profilePrefix: null, foundationModelId: modelId };
}
