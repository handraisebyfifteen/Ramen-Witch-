import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { createAnalyzeHandler } from '../src/analyze/handler';
import { createConverseLabelReader } from '../src/bedrock/converseLabelReader';
import { createCatalogHandler } from '../src/catalog/handler';
import { createProfilesHandler } from '../src/profiles/handler';
import { createRequestLogger } from '../src/shared/log';
import seed from '../seed/catalog.v1.json';
import { CONTEXT, ORIGIN, PNG_BYTES, SECRET, analyzeBody, converseReply, eventFor, fakeConverse, fakeNow, validResult } from './helpers';

/**
 * Captures everything the handlers write: the request logger's sink and every console method.
 * Then checks that no image bytes, label text, ingredient names or label numbers appear.
 */
let lines: string[] = [];
let consoleCalls: unknown[][] = [];

beforeEach(() => {
  lines = [];
  consoleCalls = [];
  for (const method of ['log', 'info', 'warn', 'error', 'debug', 'trace'] as const) {
    vi.spyOn(console, method).mockImplementation((...args: unknown[]) => {
      consoleCalls.push(args);
    });
  }
});
afterEach(() => vi.restoreAllMocks());

const logger = createRequestLogger((line) => lines.push(line));
const imageBase64 = Buffer.from(PNG_BYTES).toString('base64');

/** Strings and numbers that must never reach a log. */
const FORBIDDEN = [
  imageBase64,
  imageBase64.slice(0, 24),
  SECRET.sourceText,
  'こいくちしょうゆ',
  SECRET.genericName,
  'sugar',
  '砂糖',
  SECRET.evidence,
  SECRET.warning,
  String(SECRET.sodiumMg),
  String(SECRET.saltEquivalentG),
  String(SECRET.servingG),
  'Too many requests',
  'secret model text',
];

function expectClean() {
  const all = [...lines, ...consoleCalls.map((args) => args.map(String).join(' '))].join('\n');
  for (const needle of FORBIDDEN) expect(all, `log contains "${needle}"`).not.toContain(needle);
  for (const line of lines) {
    const entry = JSON.parse(line) as Record<string, unknown>;
    expect(Object.keys(entry).every((k) => ['requestId', 'route', 'status', 'durationMs', 'modelId', 'errorName'].includes(k))).toBe(true);
    // The only numbers are the status code and the duration.
    for (const [key, value] of Object.entries(entry)) {
      if (typeof value === 'number') expect(['status', 'durationMs']).toContain(key);
    }
  }
  expect(consoleCalls).toEqual([]);
}

function analyzeWith(reply: Parameters<typeof fakeConverse>[0]) {
  return createAnalyzeHandler({
    reader: createConverseLabelReader({ client: fakeConverse(reply).client, modelId: 'jp.example.label-model-v1:0' }),
    allowedOrigins: [ORIGIN],
    log: logger,
    now: fakeNow(),
  });
}

describe('log redaction: label reading', () => {
  it('a successful read logs metadata only', async () => {
    const res = await analyzeWith(() => converseReply(JSON.stringify(validResult())))(eventFor(analyzeBody()), CONTEXT);
    expect(res.statusCode).toBe(200);
    expect(lines).toHaveLength(1);
    expect(JSON.parse(lines[0])).toEqual({
      requestId: 'req-0001-test',
      route: 'POST /v1/labels/analyze',
      status: 200,
      durationMs: 7,
      modelId: 'jp.example.label-model-v1:0',
    });
    expectClean();
  });

  it('a Bedrock error with label data in its message logs only the error class name', async () => {
    const handler = analyzeWith(() => {
      throw Object.assign(new Error(`Too many requests: ${SECRET.sourceText} ${SECRET.sodiumMg} ${imageBase64}`), { name: 'ThrottlingException' });
    });
    expect((await handler(eventFor(analyzeBody()), CONTEXT)).statusCode).toBe(422);
    expect(JSON.parse(lines[0]).errorName).toBe('ThrottlingException');
    expectClean();
  });

  it('an error whose name carries data is logged as a plain "Error"', async () => {
    const handler = analyzeWith(() => {
      throw Object.assign(new Error('x'), { name: `Bad ${SECRET.genericName} ${SECRET.sodiumMg}` });
    });
    await handler(eventFor(analyzeBody()), CONTEXT);
    expect(JSON.parse(lines[0]).errorName).toBe('Error');
    expectClean();
  });

  it('invalid model output (with label text and numbers in it) logs only the rejection reason', async () => {
    const result = validResult() as any;
    result.label.sodiumMg = 250000;
    result.extra = 'secret model text';
    const handler = analyzeWith(() => converseReply(JSON.stringify(result)));
    expect((await handler(eventFor(analyzeBody()), CONTEXT)).statusCode).toBe(422);
    expect(JSON.parse(lines[0]).errorName).toBe('OutputSchemaMismatch');
    expectClean();
  });

  it('refused requests log metadata only', async () => {
    const handler = analyzeWith(() => converseReply('{}'));
    await handler(eventFor({ ...analyzeBody(), consent: false }), CONTEXT);
    await handler(eventFor({ ...analyzeBody(), mediaType: 'image/gif' }), CONTEXT);
    await handler(eventFor(`{"imageBase64":"${imageBase64}","note":"${SECRET.sourceText}"`, { raw: true }), CONTEXT);
    expect(lines.map((l) => JSON.parse(l).status)).toEqual([400, 415, 400]);
    expectClean();
  });
});

describe('log redaction: catalog and profiles', () => {
  it('catalog requests log metadata only', async () => {
    const handler = createCatalogHandler({ store: { listAll: async () => seed.items }, allowedOrigins: [ORIGIN], log: logger, now: fakeNow() });
    await handler(eventFor(undefined, { method: 'GET', query: { since: '0' } }), CONTEXT);
    expect(JSON.parse(lines[0])).toMatchObject({ route: 'GET /v1/catalog', status: 200 });
    expectClean();
  });

  it('profile sync logs neither the user ID nor the profiles', async () => {
    const handler = createProfilesHandler({
      store: { get: async () => undefined, put: async () => true },
      allowedOrigins: [ORIGIN],
      log: logger,
      now: fakeNow(),
    });
    const event = eventFor({ schemaVersion: 'user-profiles.v1', baseRevision: 0, profiles: [{ name: SECRET.sourceText, saltPct: SECRET.saltEquivalentG }] }, { method: 'PUT' });
    (event.requestContext as any).authorizer = { claims: { sub: 'user-sub-abcdef' } };
    expect((await handler(event, CONTEXT)).statusCode).toBe(200);
    expect(lines.join('\n')).not.toContain('user-sub-abcdef');
    expectClean();
  });
});

describe('the request logger itself', () => {
  it('replaces anything that is not a plain identifier', () => {
    const out: string[] = [];
    const log = createRequestLogger((l) => out.push(l));
    log({
      requestId: `id ${SECRET.sourceText}`,
      route: 'POST /v1/labels/analyze; rm' as any,
      status: Number.NaN,
      durationMs: -5,
      modelId: `model "${SECRET.genericName}" ${'x'.repeat(300)}`,
      errorName: `Throttling ${SECRET.sodiumMg}`,
    });
    expect(JSON.parse(out[0])).toEqual({ requestId: 'invalid', route: 'unknown', status: -1, durationMs: 0, modelId: 'invalid', errorName: 'Error' });
  });

  it('writes no fields beyond the fixed set, whatever it is given', () => {
    const out: string[] = [];
    createRequestLogger((l) => out.push(l))({ requestId: 'a', route: 'GET /v1/catalog', status: 200, durationMs: 1, body: 'x' } as any);
    expect(Object.keys(JSON.parse(out[0]))).toEqual(['requestId', 'route', 'status', 'durationMs']);
  });
});
