import type { APIGatewayProxyEvent, APIGatewayProxyResult, Context } from 'aws-lambda';
import { createBedrockRuntimeClient, createConverseLabelReader } from '../bedrock/converseLabelReader';
import type { LabelReader } from '../bedrock/labelReader';
import { parseRequestFields, type RequestFields } from '../bedrock/requestFields';
import { checkOrigin, errorResponse, jsonResponse, parseAllowedOrigins, requestIdOf } from '../shared/http';
import { createRequestLogger, errorNameOf, type RequestLogger } from '../shared/log';
import { parseAnalyzeRequest } from './request';
import { checkModelOutput } from './schema';

export interface AnalyzeDeps {
  reader: LabelReader;
  allowedOrigins: readonly string[];
  log: RequestLogger;
  now?: () => number;
}

type Handler = (event: APIGatewayProxyEvent, context: Pick<Context, 'awsRequestId'>) => Promise<APIGatewayProxyResult>;

/**
 * POST /v1/labels/analyze.
 * The image lives only in this invocation's memory: it is passed to the reader and then zeroed.
 * Nothing here writes to disk, S3 or DynamoDB, and the log line carries metadata only.
 * Every model-side failure is 422 manual_fallback; the model's text is never returned or logged.
 */
export function createAnalyzeHandler({ reader, allowedOrigins, log, now = Date.now }: AnalyzeDeps): Handler {
  return async (event, context) => {
    const started = now();
    const requestId = requestIdOf(event, context.awsRequestId);
    let status = 500;
    let errorName: string | undefined;
    let corsOrigin: string | null = null;
    let imageBytes: Uint8Array | undefined;
    try {
      const origin = checkOrigin(event, allowedOrigins);
      if (!origin.allowed) {
        status = 403;
        return errorResponse(status, 'origin_not_allowed', requestId, null);
      }
      corsOrigin = origin.corsOrigin;

      const parsed = parseAnalyzeRequest(event);
      if (!parsed.ok) {
        status = parsed.status;
        return errorResponse(status, parsed.error, requestId, corsOrigin);
      }
      imageBytes = parsed.image.bytes;

      let text: string;
      try {
        text = await reader.readLabel(parsed.image);
      } catch (error) {
        status = 422;
        errorName = errorNameOf(error);
        return errorResponse(status, 'manual_fallback', requestId, corsOrigin);
      }

      const checked = checkModelOutput(text);
      if (!checked.ok) {
        status = 422;
        errorName = checked.reason;
        return errorResponse(status, 'manual_fallback', requestId, corsOrigin);
      }
      status = 200;
      return jsonResponse(status, checked.value, requestId, corsOrigin);
    } catch (error) {
      status = 500;
      errorName = errorNameOf(error);
      return errorResponse(status, 'internal_error', requestId, corsOrigin);
    } finally {
      imageBytes?.fill(0);
      log({ requestId, route: 'POST /v1/labels/analyze', status, durationMs: now() - started, modelId: reader.modelId, errorName });
    }
  };
}

let cached: Handler | undefined;

/** Lambda entry point. Configuration comes from the environment set by the CDK stack. */
export const handler: Handler = async (event, context) => {
  if (!cached) {
    const modelId = process.env.BEDROCK_MODEL_ID ?? '';
    const log = createRequestLogger();
    let requestFields: RequestFields | undefined;
    let problem = modelId === '' ? 'MissingModelId' : undefined;
    try {
      requestFields = parseRequestFields(process.env.BEDROCK_REQUEST_FIELDS);
    } catch {
      problem ??= 'BadRequestFields';
    }
    if (problem) {
      const requestId = requestIdOf(event, context.awsRequestId);
      log({ requestId, route: 'POST /v1/labels/analyze', status: 500, durationMs: 0, errorName: problem });
      return errorResponse(500, 'internal_error', requestId, null);
    }
    cached = createAnalyzeHandler({
      reader: createConverseLabelReader({ client: createBedrockRuntimeClient(), modelId, requestFields }),
      allowedOrigins: parseAllowedOrigins(process.env.ALLOWED_ORIGINS),
      log,
    });
  }
  return cached(event, context);
};
