import type { APIGatewayProxyEvent, APIGatewayProxyResult, Context } from 'aws-lambda';
import { ConditionalCheckFailedException, DynamoDBClient } from '@aws-sdk/client-dynamodb';
import { DynamoDBDocumentClient, GetCommand, PutCommand } from '@aws-sdk/lib-dynamodb';
import { bodyText, checkOrigin, errorResponse, isJsonContentType, jsonResponse, parseAllowedOrigins, requestIdOf } from '../shared/http';
import { createRequestLogger, errorNameOf, type RequestLogger, type Route } from '../shared/log';

/**
 * Optional sync of a signed-in user's ingredient profiles (requirements R3.5). Local-first: the
 * app works without it. The profile shape belongs to the browser (task 4), so the server stores
 * the list as an opaque JSON document and checks only its envelope and size.
 * Each user can reach only their own item: the key is the Cognito `sub` from the verified token.
 */
export const USER_PROFILES_SCHEMA_VERSION = 'user-profiles.v1';
export const MAX_PROFILES = 500;
/** DynamoDB items are limited to 400 KB; this leaves room for the key and metadata. */
export const MAX_PROFILES_JSON_BYTES = 350_000;
const MAX_DEPTH = 8;

export interface StoredProfiles {
  revision: number;
  updatedAt: string;
  profilesJson: string;
}

export interface ProfileStore {
  get(sub: string): Promise<StoredProfiles | undefined>;
  /** Writes only if the stored revision is still `baseRevision` (0 = no item yet). Returns false on conflict. */
  put(sub: string, baseRevision: number, next: StoredProfiles): Promise<boolean>;
}

export interface ProfilesDeps {
  store: ProfileStore;
  allowedOrigins: readonly string[];
  log: RequestLogger;
  now?: () => number;
  clock?: () => Date;
}

type Handler = (event: APIGatewayProxyEvent, context: Pick<Context, 'awsRequestId'>) => Promise<APIGatewayProxyResult>;

function depthOf(value: unknown, depth = 0): number {
  if (depth > MAX_DEPTH) return depth;
  if (Array.isArray(value)) return Math.max(depth, ...value.map((v) => depthOf(v, depth + 1)));
  if (value && typeof value === 'object') return Math.max(depth, ...Object.values(value).map((v) => depthOf(v, depth + 1)));
  return depth;
}

type PutBody = { baseRevision: number; profiles: Record<string, unknown>[] };

function parsePutBody(text: string): PutBody | 'too_large' | 'invalid' {
  if (Buffer.byteLength(text, 'utf8') > MAX_PROFILES_JSON_BYTES) return 'too_large';
  let body: unknown;
  try {
    body = JSON.parse(text);
  } catch {
    return 'invalid';
  }
  if (!body || typeof body !== 'object' || Array.isArray(body)) return 'invalid';
  const { schemaVersion, baseRevision, profiles, ...extra } = body as Record<string, unknown>;
  if (Object.keys(extra).length > 0 || schemaVersion !== USER_PROFILES_SCHEMA_VERSION) return 'invalid';
  if (typeof baseRevision !== 'number' || !Number.isSafeInteger(baseRevision) || baseRevision < 0) return 'invalid';
  if (!Array.isArray(profiles) || profiles.length > MAX_PROFILES) return 'invalid';
  if (!profiles.every((p) => p !== null && typeof p === 'object' && !Array.isArray(p))) return 'invalid';
  if (depthOf(profiles) > MAX_DEPTH) return 'invalid';
  return { baseRevision, profiles: profiles as Record<string, unknown>[] };
}

/** GET and PUT /v1/me/profiles, behind the Cognito authorizer. */
export function createProfilesHandler({ store, allowedOrigins, log, now = Date.now, clock = () => new Date() }: ProfilesDeps): Handler {
  return async (event, context) => {
    const started = now();
    const requestId = requestIdOf(event, context.awsRequestId);
    const route: Route = event.httpMethod === 'PUT' ? 'PUT /v1/me/profiles' : 'GET /v1/me/profiles';
    let status = 500;
    let errorName: string | undefined;
    let corsOrigin: string | null = null;
    try {
      const origin = checkOrigin(event, allowedOrigins);
      if (!origin.allowed) {
        status = 403;
        return errorResponse(status, 'origin_not_allowed', requestId, null);
      }
      corsOrigin = origin.corsOrigin;
      const sub: unknown = event.requestContext?.authorizer?.claims?.sub;
      if (typeof sub !== 'string' || !/^[A-Za-z0-9-]{1,128}$/.test(sub)) {
        status = 401;
        return errorResponse(status, 'unauthorized', requestId, corsOrigin);
      }

      if (event.httpMethod === 'GET') {
        const stored = await store.get(sub);
        status = 200;
        return jsonResponse(
          status,
          {
            schemaVersion: USER_PROFILES_SCHEMA_VERSION,
            revision: stored?.revision ?? 0,
            updatedAt: stored?.updatedAt ?? null,
            profiles: stored ? (JSON.parse(stored.profilesJson) as unknown[]) : [],
          },
          requestId,
          corsOrigin,
        );
      }

      if (event.httpMethod !== 'PUT') {
        status = 405;
        return errorResponse(status, 'method_not_allowed', requestId, corsOrigin);
      }
      const text = bodyText(event);
      if (!isJsonContentType(event) || text === null) {
        status = 400;
        return errorResponse(status, 'invalid_request', requestId, corsOrigin);
      }
      const body = parsePutBody(text);
      if (body === 'too_large') {
        status = 413;
        return errorResponse(status, 'payload_too_large', requestId, corsOrigin);
      }
      if (body === 'invalid') {
        status = 400;
        return errorResponse(status, 'invalid_request', requestId, corsOrigin);
      }
      const next: StoredProfiles = {
        revision: body.baseRevision + 1,
        updatedAt: clock().toISOString(),
        profilesJson: JSON.stringify(body.profiles),
      };
      if (!(await store.put(sub, body.baseRevision, next))) {
        status = 409;
        return errorResponse(status, 'conflict', requestId, corsOrigin);
      }
      status = 200;
      return jsonResponse(status, { schemaVersion: USER_PROFILES_SCHEMA_VERSION, revision: next.revision, updatedAt: next.updatedAt }, requestId, corsOrigin);
    } catch (error) {
      status = 500;
      errorName = errorNameOf(error);
      return errorResponse(status, 'internal_error', requestId, corsOrigin);
    } finally {
      log({ requestId, route, status, durationMs: now() - started, errorName });
    }
  };
}

/** UserData table: partition key `sub`. GetItem and conditional PutItem only. */
export function createDynamoProfileStore(doc: Pick<DynamoDBDocumentClient, 'send'>, tableName: string): ProfileStore {
  return {
    async get(sub) {
      const out = await doc.send(new GetCommand({ TableName: tableName, Key: { sub }, ConsistentRead: true }));
      const item = out.Item;
      if (!item) return undefined;
      return { revision: Number(item.revision), updatedAt: String(item.updatedAt), profilesJson: String(item.profilesJson) };
    },
    async put(sub, baseRevision, next) {
      try {
        await doc.send(
          new PutCommand({
            TableName: tableName,
            Item: { sub, ...next },
            ConditionExpression: baseRevision === 0 ? 'attribute_not_exists(#sub)' : '#revision = :base',
            ExpressionAttributeNames: baseRevision === 0 ? { '#sub': 'sub' } : { '#revision': 'revision' },
            ExpressionAttributeValues: baseRevision === 0 ? undefined : { ':base': baseRevision },
          }),
        );
        return true;
      } catch (error) {
        if (error instanceof ConditionalCheckFailedException) return false;
        throw error;
      }
    },
  };
}

let cached: Handler | undefined;

export const handler: Handler = async (event, context) => {
  cached ??= createProfilesHandler({
    store: createDynamoProfileStore(DynamoDBDocumentClient.from(new DynamoDBClient({})), process.env.USER_DATA_TABLE_NAME ?? ''),
    allowedOrigins: parseAllowedOrigins(process.env.ALLOWED_ORIGINS),
    log: createRequestLogger(),
  });
  return cached(event, context);
};
