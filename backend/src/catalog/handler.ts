import type { APIGatewayProxyEvent, APIGatewayProxyResult, Context } from 'aws-lambda';
import { DynamoDBClient } from '@aws-sdk/client-dynamodb';
import { DynamoDBDocumentClient, ScanCommand } from '@aws-sdk/lib-dynamodb';
import type { CatalogItemV1, CatalogResponseV1 } from '../../../schema/ingredient-catalog.v1';
import { checkOrigin, errorResponse, jsonResponse, parseAllowedOrigins, requestIdOf } from '../shared/http';
import { createRequestLogger, errorNameOf, type RequestLogger } from '../shared/log';
import { isPublishableItem } from './catalogSchema';

/** Read-only view of the IngredientCatalog table. */
export interface CatalogStore {
  /** Every stored item, approved or withdrawn, unchecked. The catalog is small (tens to hundreds of items). */
  listAll(): Promise<unknown[]>;
}

export interface CatalogDeps {
  store: CatalogStore;
  allowedOrigins: readonly string[];
  log: RequestLogger;
  now?: () => number;
}

type Handler = (event: APIGatewayProxyEvent, context: Pick<Context, 'awsRequestId'>) => Promise<APIGatewayProxyResult>;

const SINCE = /^\d{1,9}$/;

/**
 * Builds the response from stored items. Withdrawn items appear only as IDs in `removed`.
 * A stored item that fails the schema or the brand and health checks is never served:
 * it is reported as removed, so a client that cached an older copy drops it.
 */
export function catalogResponse(stored: readonly unknown[], since: number): CatalogResponseV1 {
  const all = stored.flatMap((raw): CatalogItemV1[] => {
    if (isPublishableItem(raw)) return [raw];
    const id = (raw as { canonicalId?: unknown } | null)?.canonicalId;
    const version = (raw as { catalogVersion?: unknown } | null)?.catalogVersion;
    if (typeof id !== 'string' || !/^[a-z0-9]+(-[a-z0-9]+)*$/.test(id) || id.length > 64) return [];
    return [{ canonicalId: id, catalogVersion: typeof version === 'number' && Number.isInteger(version) ? version : 1, ownerApproved: false } as CatalogItemV1];
  });
  const changed = all.filter((item) => item.catalogVersion > since);
  return {
    schemaVersion: 'ingredient-catalog.v1',
    latestVersion: all.reduce((max, item) => Math.max(max, item.catalogVersion), 0),
    items: changed.filter((item) => item.ownerApproved === true).sort((a, b) => a.canonicalId.localeCompare(b.canonicalId)),
    removed: changed.filter((item) => item.ownerApproved !== true).map((item) => item.canonicalId).sort(),
  };
}

/** GET /v1/catalog?since=<latestVersion>. Public, generic data only. */
export function createCatalogHandler({ store, allowedOrigins, log, now = Date.now }: CatalogDeps): Handler {
  return async (event, context) => {
    const started = now();
    const requestId = requestIdOf(event, context.awsRequestId);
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
      const query = event.queryStringParameters ?? {};
      if (Object.keys(query).some((k) => k !== 'since')) {
        status = 400;
        return errorResponse(status, 'invalid_request', requestId, corsOrigin);
      }
      const sinceText = query.since ?? '0';
      if (!SINCE.test(sinceText)) {
        status = 400;
        return errorResponse(status, 'invalid_request', requestId, corsOrigin);
      }
      const body = catalogResponse(await store.listAll(), Number(sinceText));
      status = 200;
      return jsonResponse(status, body, requestId, corsOrigin, 'public, max-age=300');
    } catch (error) {
      status = 500;
      errorName = errorNameOf(error);
      return errorResponse(status, 'internal_error', requestId, corsOrigin);
    } finally {
      log({ requestId, route: 'GET /v1/catalog', status, durationMs: now() - started, errorName });
    }
  };
}

const ITEM_FIELDS = [
  'canonicalId', 'schemaVersion', 'catalogVersion', 'names', 'aliases', 'roles', 'crest', 'defaultColor', 'icon',
  'density', 'saltFallbackPct', 'source', 'checkedDate', 'ownerApproved',
] as const;

/** DynamoDB Scan with pagination. Only the schema's fields are read back. */
export function createDynamoCatalogStore(doc: Pick<DynamoDBDocumentClient, 'send'>, tableName: string): CatalogStore {
  return {
    async listAll() {
      const items: unknown[] = [];
      let startKey: Record<string, unknown> | undefined;
      do {
        const page = await doc.send(
          new ScanCommand({
            TableName: tableName,
            ProjectionExpression: ITEM_FIELDS.map((_, i) => `#f${i}`).join(', '),
            ExpressionAttributeNames: Object.fromEntries(ITEM_FIELDS.map((f, i) => [`#f${i}`, f])),
            ExclusiveStartKey: startKey,
          }),
        );
        items.push(...(page.Items ?? []));
        startKey = page.LastEvaluatedKey;
      } while (startKey);
      return items;
    },
  };
}

let cached: Handler | undefined;

export const handler: Handler = async (event, context) => {
  cached ??= createCatalogHandler({
    store: createDynamoCatalogStore(DynamoDBDocumentClient.from(new DynamoDBClient({})), process.env.CATALOG_TABLE_NAME ?? ''),
    allowedOrigins: parseAllowedOrigins(process.env.ALLOWED_ORIGINS),
    log: createRequestLogger(),
  });
  return cached(event, context);
};
