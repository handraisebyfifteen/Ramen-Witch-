/**
 * The only logger the handlers use. It writes one JSON line per request with fixed metadata fields.
 * Nothing from the request or the model can reach it: every field is either a fixed route name,
 * a number, or a string that must match a narrow identifier pattern (anything else is replaced).
 * Error messages are never logged; only an error's class name, such as ThrottlingException.
 */

export type Route =
  | 'POST /v1/labels/analyze'
  | 'GET /v1/catalog'
  | 'GET /v1/me/profiles'
  | 'PUT /v1/me/profiles'
  | 'unknown';

export interface RequestLogEntry {
  requestId: string;
  route: Route;
  status: number;
  durationMs: number;
  modelId?: string;
  errorName?: string;
}

export type LogSink = (line: string) => void;
export type RequestLogger = (entry: RequestLogEntry) => void;

const REQUEST_ID = /^[A-Za-z0-9-]{1,128}$/;
const MODEL_ID = /^[A-Za-z0-9.:_/-]{1,200}$/;
const ERROR_NAME = /^[A-Za-z][A-Za-z0-9]{0,63}$/;
const ROUTES = new Set<Route>(['POST /v1/labels/analyze', 'GET /v1/catalog', 'GET /v1/me/profiles', 'PUT /v1/me/profiles']);

const safeInt = (n: number): number => (Number.isFinite(n) ? Math.max(0, Math.round(n)) : -1);

export function createRequestLogger(sink: LogSink = (line) => console.log(line)): RequestLogger {
  return (entry) => {
    const line: Record<string, string | number> = {
      requestId: REQUEST_ID.test(entry.requestId) ? entry.requestId : 'invalid',
      route: ROUTES.has(entry.route) ? entry.route : 'unknown',
      status: safeInt(entry.status),
      durationMs: safeInt(entry.durationMs),
    };
    if (entry.modelId !== undefined) line.modelId = MODEL_ID.test(entry.modelId) ? entry.modelId : 'invalid';
    if (entry.errorName !== undefined) line.errorName = ERROR_NAME.test(entry.errorName) ? entry.errorName : 'Error';
    sink(JSON.stringify(line));
  };
}

/** Class name of a thrown value, for the log. Never its message. */
export function errorNameOf(error: unknown): string {
  if (error && typeof error === 'object' && 'name' in error && typeof error.name === 'string') return error.name;
  return 'Error';
}
