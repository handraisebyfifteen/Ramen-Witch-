import type { APIGatewayProxyEvent, APIGatewayProxyResult } from 'aws-lambda';

/** Exact origins only. `*` and anything that is not an http(s) origin are dropped. */
export function parseAllowedOrigins(value: string | undefined): string[] {
  return (value ?? '')
    .split(',')
    .map((o) => o.trim())
    .filter((o) => /^https?:\/\/[A-Za-z0-9.-]+(:\d{1,5})?$/.test(o));
}

export function headerValue(event: Pick<APIGatewayProxyEvent, 'headers'>, name: string): string | undefined {
  const wanted = name.toLowerCase();
  for (const [key, value] of Object.entries(event.headers ?? {})) {
    if (key.toLowerCase() === wanted && typeof value === 'string') return value;
  }
  return undefined;
}

/** API Gateway's request ID, which the client also gets in the x-request-id header. */
export function requestIdOf(event: APIGatewayProxyEvent, fallback: string): string {
  return event.requestContext?.requestId ?? fallback;
}

export type OriginCheck = { allowed: true; corsOrigin: string | null } | { allowed: false };

/**
 * A browser request from an origin outside the allowlist is refused.
 * A request without an Origin header (curl, server-to-server) is served without CORS headers;
 * CORS is a browser rule, not authentication.
 */
export function checkOrigin(event: APIGatewayProxyEvent, allowedOrigins: readonly string[]): OriginCheck {
  const origin = headerValue(event, 'origin');
  if (origin === undefined) return { allowed: true, corsOrigin: null };
  return allowedOrigins.includes(origin) ? { allowed: true, corsOrigin: origin } : { allowed: false };
}

export function jsonResponse(
  statusCode: number,
  body: unknown,
  requestId: string,
  corsOrigin: string | null,
  cacheControl = 'no-store',
): APIGatewayProxyResult {
  const headers: Record<string, string> = {
    'Content-Type': 'application/json; charset=utf-8',
    'Cache-Control': cacheControl,
    'X-Content-Type-Options': 'nosniff',
    'x-request-id': requestId,
    Vary: 'Origin',
  };
  if (corsOrigin !== null) {
    headers['Access-Control-Allow-Origin'] = corsOrigin;
    headers['Access-Control-Expose-Headers'] = 'x-request-id';
  }
  return { statusCode, headers, body: JSON.stringify(body) };
}

export function errorResponse(statusCode: number, error: string, requestId: string, corsOrigin: string | null): APIGatewayProxyResult {
  return jsonResponse(statusCode, { error, requestId }, requestId, corsOrigin);
}

/** Request body as text. API Gateway base64-encodes it only for binary media types, which this API does not set. */
export function bodyText(event: APIGatewayProxyEvent): string | null {
  if (typeof event.body !== 'string') return null;
  return event.isBase64Encoded ? Buffer.from(event.body, 'base64').toString('utf8') : event.body;
}

export function isJsonContentType(event: APIGatewayProxyEvent): boolean {
  const type = headerValue(event, 'content-type');
  return type !== undefined && /^application\/json(\s*;.*)?$/i.test(type.trim());
}
