import { readFileSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { LABEL_IMAGE_MAX_BYTES } from '../../schema/label-analysis.v1';
import { createAnalyzeHandler } from '../src/analyze/handler';
import { MODEL_OUTPUT_SCHEMA } from '../src/analyze/schema';
import { createConverseLabelReader } from '../src/bedrock/converseLabelReader';
import type { RequestLogEntry } from '../src/shared/log';
import {
  CONTEXT, JPEG_HEAD, ORIGIN, OTHER_ORIGIN, PNG_BYTES, WEBP_HEAD, analyzeBody, converseReply, eventFor, fakeConverse,
  fakeNow, parseBody, validResult,
} from './helpers';

const MODEL = 'jp.example.label-model-v1:0';

function setup(reply: Parameters<typeof fakeConverse>[0] = () => converseReply(JSON.stringify(validResult()))) {
  const bedrock = fakeConverse(reply);
  const logs: RequestLogEntry[] = [];
  const handler = createAnalyzeHandler({
    reader: createConverseLabelReader({ client: bedrock.client, modelId: MODEL }),
    allowedOrigins: [ORIGIN, 'http://localhost:5173'],
    log: (e) => logs.push(e),
    now: fakeNow(),
  });
  return { handler, bedrock, logs };
}

describe('POST /v1/labels/analyze: happy path', () => {
  it('returns the validated result with exact-origin CORS and a request ID', async () => {
    const { handler, bedrock, logs } = setup();
    const res = await handler(eventFor(analyzeBody()), CONTEXT);
    expect(res.statusCode).toBe(200);
    expect(parseBody(res)).toEqual(validResult());
    expect(res.headers).toMatchObject({
      'Access-Control-Allow-Origin': ORIGIN,
      'Cache-Control': 'no-store',
      'x-request-id': 'req-0001-test',
    });
    expect(bedrock.commands).toHaveLength(1);
    expect(logs).toEqual([{ requestId: 'req-0001-test', route: 'POST /v1/labels/analyze', status: 200, durationMs: 7, modelId: MODEL, errorName: undefined }]);
  });

  it('sends the image bytes, the model ID and the reduced schema to Converse', async () => {
    let seenBytes: Uint8Array | undefined;
    const { handler, bedrock } = setup((command) => {
      seenBytes = Uint8Array.from(command.input.messages?.[0].content?.[0].image?.source?.bytes ?? []);
      return converseReply(JSON.stringify(validResult()));
    });
    await handler(eventFor(analyzeBody()), CONTEXT);
    const input = bedrock.commands[0].input;
    expect(input.modelId).toBe(MODEL);
    expect(input.messages?.[0].content?.[0].image?.format).toBe('png');
    expect(Buffer.from(seenBytes!).equals(PNG_BYTES)).toBe(true);
    // No temperature or topP: current Claude models reject non-default sampling values.
    expect(input.inferenceConfig).toEqual({ maxTokens: 8000 });
    expect(input.additionalModelRequestFields).toBeUndefined();
    const format = input.outputConfig?.textFormat;
    expect(format?.type).toBe('json_schema');
    const jsonSchema = format?.structure && 'jsonSchema' in format.structure ? format.structure.jsonSchema : undefined;
    expect(JSON.parse(jsonSchema?.schema ?? '')).toEqual(MODEL_OUTPUT_SCHEMA);
  });

  it('sends the configured model-specific fields, such as the thinking setting', async () => {
    const bedrock = fakeConverse(() => converseReply(JSON.stringify(validResult())));
    const reader = createConverseLabelReader({ client: bedrock.client, modelId: MODEL, requestFields: { thinking: { type: 'between_tools' } } });
    await reader.readLabel({ bytes: Uint8Array.from(PNG_BYTES), mediaType: 'image/png' });
    expect(bedrock.commands[0].input.additionalModelRequestFields).toEqual({ thinking: { type: 'between_tools' } });
  });

  it('reads the answer from the text block and ignores reasoning blocks', async () => {
    const reply = converseReply(JSON.stringify(validResult()));
    reply.output!.message!.content = [{ reasoningContent: { reasoningText: { text: '', signature: 'sig' } } }, ...reply.output!.message!.content!];
    const { handler } = setup(() => reply);
    const res = await handler(eventFor(analyzeBody()), CONTEXT);
    expect(res.statusCode).toBe(200);
    expect(parseBody(res)).toEqual(validResult());
  });

  it('zeroes the image buffer after the model call', async () => {
    let bytes: Uint8Array | undefined;
    const { handler } = setup((command) => {
      bytes = command.input.messages?.[0].content?.[0].image?.source?.bytes;
      return converseReply(JSON.stringify(validResult()));
    });
    await handler(eventFor(analyzeBody()), CONTEXT);
    expect(bytes?.length).toBe(PNG_BYTES.length);
    expect(bytes?.every((b) => b === 0)).toBe(true);
  });

  it('accepts JPEG and WebP, and a request without Origin (no CORS headers)', async () => {
    const { handler } = setup();
    expect((await handler(eventFor(analyzeBody(JPEG_HEAD, 'image/jpeg')), CONTEXT)).statusCode).toBe(200);
    expect((await handler(eventFor(analyzeBody(WEBP_HEAD, 'image/webp')), CONTEXT)).statusCode).toBe(200);
    const res = await handler(eventFor(analyzeBody(), { origin: '' }), CONTEXT);
    expect(res.statusCode).toBe(200);
    expect(res.headers?.['Access-Control-Allow-Origin']).toBeUndefined();
  });

  it('accepts ingredient names such as hydrolyzed protein and vitamin C', async () => {
    const result = validResult();
    result.ingredients[1] = { ...result.ingredients[1], sourceText: 'たん白加水分解物', canonicalId: null, genericName: 'hydrolyzed vegetable protein', roles: ['umami'], crest: 'glutamate' };
    result.ingredients.push({ ...result.ingredients[1], sourceText: 'ビタミンC', genericName: 'vitamin C', roles: [], crest: null });
    const { handler } = setup(() => converseReply(JSON.stringify(result)));
    const res = await handler(eventFor(analyzeBody()), CONTEXT);
    expect(res.statusCode).toBe(200);
    expect(parseBody(res)).toEqual(result);
  });

  it('drops a warning that makes a health claim but keeps the rest', async () => {
    const result = validResult();
    result.warnings = ['Low sodium, good for your heart', 'Blurred bottom row'];
    const { handler } = setup(() => converseReply(JSON.stringify(result)));
    const res = await handler(eventFor(analyzeBody()), CONTEXT);
    expect(res.statusCode).toBe(200);
    expect(parseBody(res).warnings).toEqual(['Blurred bottom row']);
  });
});

describe('POST /v1/labels/analyze: requests that are refused', () => {
  const cases: [string, ReturnType<typeof eventFor>, number, string][] = [
    ['non-image media type', eventFor({ ...analyzeBody(), mediaType: 'application/pdf' }), 415, 'unsupported_media_type'],
    ['GIF (not accepted)', eventFor({ ...analyzeBody(), mediaType: 'image/gif' }), 415, 'unsupported_media_type'],
    ['bytes that are not the stated image type', eventFor(analyzeBody(Buffer.from('%PDF-1.7 hello'), 'image/png')), 415, 'unsupported_media_type'],
    ['JPEG bytes labelled PNG', eventFor(analyzeBody(JPEG_HEAD, 'image/png')), 415, 'unsupported_media_type'],
    ['missing consent', eventFor({ imageBase64: analyzeBody().imageBase64, mediaType: 'image/png' }), 400, 'consent_required'],
    ['consent false', eventFor({ ...analyzeBody(), consent: false }), 400, 'consent_required'],
    ['consent "true" as a string', eventFor({ ...analyzeBody(), consent: 'true' }), 400, 'consent_required'],
    ['an extra field', eventFor({ ...analyzeBody(), fileName: 'label.png' }), 400, 'invalid_request'],
    ['a data: URL instead of base64', eventFor({ ...analyzeBody(), imageBase64: `data:image/png;base64,${analyzeBody().imageBase64}` }), 400, 'invalid_request'],
    ['broken base64', eventFor({ ...analyzeBody(), imageBase64: 'abc' }), 400, 'invalid_request'],
    ['empty image', eventFor({ ...analyzeBody(), imageBase64: '' }), 400, 'invalid_request'],
    ['body that is not JSON', eventFor('{"imageBase64":', { raw: true }), 400, 'invalid_request'],
    ['JSON array body', eventFor([analyzeBody()]), 400, 'invalid_request'],
    ['no body', eventFor(undefined), 400, 'invalid_request'],
    ['wrong content type', eventFor(analyzeBody(), { contentType: 'text/plain' }), 400, 'invalid_request'],
  ];
  for (const [name, event, status, error] of cases) {
    it(`${name} → ${status} ${error}, and Bedrock is not called`, async () => {
      const { handler, bedrock } = setup();
      const res = await handler(event, CONTEXT);
      expect(res.statusCode).toBe(status);
      expect(parseBody(res)).toEqual({ error, requestId: 'req-0001-test' });
      expect(bedrock.commands).toHaveLength(0);
    });
  }

  it('an image one byte over the Bedrock limit → 413 image_too_large', async () => {
    const big = Buffer.alloc(LABEL_IMAGE_MAX_BYTES + 1);
    PNG_BYTES.copy(big);
    const { handler, bedrock } = setup();
    const res = await handler(eventFor(analyzeBody(big)), CONTEXT);
    expect(res.statusCode).toBe(413);
    expect(parseBody(res).error).toBe('image_too_large');
    expect(bedrock.commands).toHaveLength(0);
  });

  it('an image exactly at the limit is accepted', async () => {
    const exact = Buffer.alloc(LABEL_IMAGE_MAX_BYTES);
    PNG_BYTES.copy(exact);
    const { handler } = setup();
    expect((await handler(eventFor(analyzeBody(exact)), CONTEXT)).statusCode).toBe(200);
  });

  it('a browser origin outside the allowlist → 403 without CORS headers', async () => {
    const { handler, bedrock } = setup();
    const res = await handler(eventFor(analyzeBody(), { origin: OTHER_ORIGIN }), CONTEXT);
    expect(res.statusCode).toBe(403);
    expect(parseBody(res).error).toBe('origin_not_allowed');
    expect(res.headers?.['Access-Control-Allow-Origin']).toBeUndefined();
    expect(bedrock.commands).toHaveLength(0);
  });
});

describe('POST /v1/labels/analyze: model failures give 422 manual_fallback', () => {
  const bad = (change: (r: any) => void) => {
    const r = validResult() as any;
    change(r);
    return JSON.stringify(r);
  };
  const cases: [string, Parameters<typeof fakeConverse>[0], string][] = [
    ['invalid JSON', () => converseReply('{"schemaVersion": "label-analysis.v1", '), 'OutputNotJson'],
    ['prose around the JSON', () => converseReply(`Here you go: ${JSON.stringify(validResult())}`), 'OutputNotJson'],
    ['sodium out of range', () => converseReply(bad((r) => (r.label.sodiumMg = 250000))), 'OutputSchemaMismatch'],
    ['serving of 0 g', () => converseReply(bad((r) => (r.label.servingG = 0))), 'OutputSchemaMismatch'],
    ['confidence above 1', () => converseReply(bad((r) => (r.ingredients[0].confidence = 7))), 'OutputSchemaMismatch'],
    ['unknown role', () => converseReply(bad((r) => (r.ingredients[0].roles = ['salt', 'healthy']))), 'OutputSchemaMismatch'],
    ['unknown basis', () => converseReply(bad((r) => (r.label.basis = 'per100ml'))), 'OutputSchemaMismatch'],
    ['extra field', () => converseReply(bad((r) => (r.ocrText = 'full label text'))), 'OutputSchemaMismatch'],
    ['review bypass', () => converseReply(bad((r) => (r.requiresManualReview = false))), 'OutputSchemaMismatch'],
    ['brand as generic name', () => converseReply(bad((r) => (r.ingredients[0].genericName = 'Kikkoman soy sauce'))), 'OutputContentRejected'],
    ['company marker in generic name', () => converseReply(bad((r) => (r.ingredients[0].genericName = 'ヤマサ醤油株式会社'))), 'OutputContentRejected'],
    ['health claim as generic name', () => converseReply(bad((r) => (r.ingredients[0].genericName = 'healthy low-sodium salt'))), 'OutputContentRejected'],
    ['brand as canonical ID', () => converseReply(bad((r) => (r.ingredients[0].canonicalId = 'kikkoman-soy-sauce'))), 'OutputContentRejected'],
    ['truncated reply', () => converseReply(JSON.stringify(validResult()), 'max_tokens'), 'ModelReplyTruncated'],
    ['guardrail stop', () => converseReply('{}', 'guardrail_intervened'), 'ModelReplyRefused'],
    ['empty reply', () => converseReply(''), 'ModelReplyEmpty'],
    [
      'Bedrock throttling',
      () => {
        throw Object.assign(new Error('Too many requests for image 6789 of こいくちしょうゆ'), { name: 'ThrottlingException' });
      },
      'ThrottlingException',
    ],
    [
      'model not enabled',
      () => {
        throw Object.assign(new Error('You do not have access to the model'), { name: 'AccessDeniedException' });
      },
      'AccessDeniedException',
    ],
  ];
  for (const [name, reply, errorName] of cases) {
    it(`${name} → 422, error name ${errorName} in the log, no model text in the body`, async () => {
      const { handler, logs } = setup(reply);
      const res = await handler(eventFor(analyzeBody()), CONTEXT);
      expect(res.statusCode).toBe(422);
      expect(parseBody(res)).toEqual({ error: 'manual_fallback', requestId: 'req-0001-test' });
      expect(res.headers?.['Access-Control-Allow-Origin']).toBe(ORIGIN);
      expect(logs).toHaveLength(1);
      expect(logs[0]).toMatchObject({ status: 422, errorName });
    });
  }
});

// ── The label path never touches the shared catalog ──────────────────────────
const recorded = vi.hoisted(() => ({ dynamo: [] as string[] }));
vi.mock('@aws-sdk/client-dynamodb', async (importOriginal) => {
  const real = await importOriginal<Record<string, unknown>>();
  return {
    ...real,
    DynamoDBClient: vi.fn(function RecordingDynamoDBClient() {
      recorded.dynamo.push('new DynamoDBClient');
      return {
        send: () => {
          recorded.dynamo.push('send');
          throw new Error('DynamoDB must not be called from the analyze path');
        },
      };
    }),
  };
});

describe('the analyze handler never writes to IngredientCatalog', () => {
  afterEach(() => {
    vi.unstubAllEnvs();
    vi.restoreAllMocks();
  });

  it('the real Lambda entry point reads a label without creating or calling a DynamoDB client', async () => {
    const { BedrockRuntimeClient } = await import('@aws-sdk/client-bedrock-runtime');
    const send = vi
      .spyOn(BedrockRuntimeClient.prototype, 'send')
      .mockImplementation(async () => converseReply(JSON.stringify(validResult())) as never);
    vi.stubEnv('BEDROCK_MODEL_ID', MODEL);
    vi.stubEnv('ALLOWED_ORIGINS', ORIGIN);
    vi.stubEnv('CATALOG_TABLE_NAME', 'IngredientCatalog');
    const log = vi.spyOn(console, 'log').mockImplementation(() => {});
    const { handler } = await import('../src/analyze/handler');
    const res = await handler(eventFor(analyzeBody()), CONTEXT);
    expect(res.statusCode).toBe(200);
    expect(send).toHaveBeenCalledTimes(1);
    expect(recorded.dynamo).toEqual([]);
    expect(log).toHaveBeenCalledTimes(1);
  });

  it('the entry point passes BEDROCK_REQUEST_FIELDS to Converse, and refuses a bad value without logging it', async () => {
    const { BedrockRuntimeClient } = await import('@aws-sdk/client-bedrock-runtime');
    const send = vi
      .spyOn(BedrockRuntimeClient.prototype, 'send')
      .mockImplementation(async () => converseReply(JSON.stringify(validResult())) as never);
    const lines: string[] = [];
    vi.spyOn(console, 'log').mockImplementation((line: string) => void lines.push(line));
    vi.stubEnv('BEDROCK_MODEL_ID', MODEL);
    vi.stubEnv('ALLOWED_ORIGINS', ORIGIN);

    vi.resetModules();
    vi.stubEnv('BEDROCK_REQUEST_FIELDS', '{"temperature":0}');
    const bad = await import('../src/analyze/handler');
    const refused = await bad.handler(eventFor(analyzeBody()), CONTEXT);
    expect(refused.statusCode).toBe(500);
    expect(parseBody(refused)).toEqual({ error: 'internal_error', requestId: 'req-0001-test' });
    expect(send).not.toHaveBeenCalled();
    expect(JSON.parse(lines[0])).toMatchObject({ status: 500, errorName: 'BadRequestFields' });
    expect(lines[0]).not.toMatch(/temperature/);

    vi.resetModules();
    vi.stubEnv('BEDROCK_REQUEST_FIELDS', '{"thinking":{"type":"between_tools"}}');
    const good = await import('../src/analyze/handler');
    expect((await good.handler(eventFor(analyzeBody()), CONTEXT)).statusCode).toBe(200);
    expect(send).toHaveBeenCalledTimes(1);
    const command = send.mock.calls[0][0] as unknown as { input: { additionalModelRequestFields?: unknown } };
    expect(command.input.additionalModelRequestFields).toEqual({ thinking: { type: 'between_tools' } });
  });

  it('no module the analyze handler imports can reach DynamoDB, S3 or the file system', () => {
    const here = dirname(fileURLToPath(import.meta.url));
    const seen = new Set<string>();
    const bare = new Set<string>();
    const visit = (file: string) => {
      if (seen.has(file)) return;
      seen.add(file);
      const source = readFileSync(file, 'utf8');
      for (const [, typeOnly, spec] of source.matchAll(/^(?:import|export)(\s+type)?[^;]*?from\s+['"]([^'"]+)['"]/gm)) {
        if (typeOnly) continue;
        if (!spec.startsWith('.')) {
          bare.add(spec);
          continue;
        }
        const base = resolve(dirname(file), spec);
        if (base.endsWith('.json')) continue;
        visit(base.endsWith('.ts') ? base : `${base}.ts`);
      }
    };
    visit(join(here, '../src/analyze/handler.ts'));
    expect(seen.size).toBeGreaterThan(5);
    for (const spec of bare) {
      expect(spec, `analyze path imports ${spec}`).not.toMatch(/dynamodb|client-s3|lib-storage|^(node:)?fs|^(node:)?fs\/promises|^(node:)?os$/);
    }
    expect([...bare].sort()).toEqual(['@aws-sdk/client-bedrock-runtime', 'ajv/dist/2020']);
  });
});
