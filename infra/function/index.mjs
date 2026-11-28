import { invokeBedrock } from './bedrock.mjs';
import { DEFAULT_MAX_IMAGE_BYTES, PublicError, parseRequest } from './validation.mjs';

function allowedOrigins(env) {
  return new Set(
    String(env.CORS_ALLOWED_ORIGINS ?? '')
      .split(',')
      .map((origin) => origin.trim())
      .filter((origin) => origin !== '' && origin !== '*'),
  );
}

function requestOrigin(event) {
  return event?.headers?.origin ?? event?.headers?.Origin ?? null;
}

function responseHeaders(origin, origins) {
  const headers = {
    'Content-Type': 'application/json; charset=utf-8',
    'Cache-Control': 'no-store',
    Vary: 'Origin',
  };
  if (origin && origins.has(origin)) {
    headers['Access-Control-Allow-Origin'] = origin;
    headers['Access-Control-Allow-Methods'] = 'POST,OPTIONS';
    headers['Access-Control-Allow-Headers'] = 'Content-Type';
  }
  return headers;
}

function jsonResponse(statusCode, body, origin, origins) {
  return {
    statusCode,
    headers: responseHeaders(origin, origins),
    body: JSON.stringify(body),
  };
}

function configuredMaxBytes(env) {
  const parsed = Number(env.MAX_IMAGE_BYTES ?? DEFAULT_MAX_IMAGE_BYTES);
  return Number.isSafeInteger(parsed) && parsed > 0 && parsed <= 5 * 1024 * 1024
    ? parsed
    : DEFAULT_MAX_IMAGE_BYTES;
}

function metadataLog(logger, requestId, status, startedAt, now) {
  const entry = {
    requestId: String(requestId ?? 'unknown'),
    status,
    durationMs: Math.max(0, now() - startedAt),
  };
  logger.info(JSON.stringify(entry));
}

export function createHandler({ analyzeImage = invokeBedrock, env = process.env, logger = console, now = Date.now } = {}) {
  return async function handle(event, context = {}) {
    const startedAt = now();
    const requestId = context.awsRequestId ?? event?.requestContext?.requestId ?? 'unknown';
    const origin = requestOrigin(event);
    const origins = allowedOrigins(env);
    let status = 500;

    try {
      if (origin && !origins.has(origin)) {
        status = 403;
        return jsonResponse(status, { error: { code: 'ORIGIN_NOT_ALLOWED', message: 'Origin is not allowed.' } }, origin, origins);
      }
      if (typeof env.BEDROCK_MODEL_ARN !== 'string' || env.BEDROCK_MODEL_ARN.trim() === '') {
        status = 500;
        return jsonResponse(
          status,
          { error: { code: 'CONFIGURATION_ERROR', message: 'Label analysis is unavailable.' }, manualFallback: true },
          origin,
          origins,
        );
      }

      const request = parseRequest(event, configuredMaxBytes(env));
      const result = await analyzeImage({
        imageBytes: request.imageBytes,
        format: request.format,
        modelId: env.BEDROCK_MODEL_ARN,
      });
      status = 200;
      return jsonResponse(status, result, origin, origins);
    } catch (error) {
      if (error instanceof PublicError) {
        status = error.statusCode;
        return jsonResponse(status, { error: { code: error.code, message: error.message } }, origin, origins);
      }
      status = 502;
      return jsonResponse(
        status,
        {
          error: {
            code: 'LABEL_ANALYSIS_FAILED',
            message: 'The label could not be analyzed. Enter the label values manually.',
          },
          manualFallback: true,
        },
        origin,
        origins,
      );
    } finally {
      metadataLog(logger, requestId, status, startedAt, now);
    }
  };
}

export const handler = createHandler();
