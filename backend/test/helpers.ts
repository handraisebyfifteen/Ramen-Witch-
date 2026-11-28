import type { APIGatewayProxyEvent } from 'aws-lambda';
import type { ConverseCommand, ConverseCommandOutput } from '@aws-sdk/client-bedrock-runtime';
import type { LabelAnalysisV1 } from '../../schema/label-analysis.v1';

export const ORIGIN = 'https://handraisebyfifteen.github.io';
export const OTHER_ORIGIN = 'https://evil.example';

/** A valid 1×1 PNG. */
export const PNG_BYTES = Buffer.from(
  'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8BQDwAEhQGAhKmMIQAAAABJRU5ErkJggg==',
  'base64',
);
export const JPEG_HEAD = Buffer.from([0xff, 0xd8, 0xff, 0xe0, 0x00, 0x10, 0x4a, 0x46, 0x49, 0x46]);
export const WEBP_HEAD = Buffer.concat([Buffer.from('RIFF'), Buffer.from([0x24, 0, 0, 0]), Buffer.from('WEBPVP8 ')]);

/**
 * Label values chosen so a leak is easy to spot in logs: none of these strings or numbers
 * can come from metadata (status codes, the fake clock's durations, request IDs).
 */
export const SECRET = {
  sourceText: 'こいくちしょうゆ（大豆・小麦を含む）',
  genericName: 'soy sauce',
  evidence: '原材料名：こいくちしょうゆ、砂糖',
  sodiumMg: 6789,
  saltEquivalentG: 17.24,
  servingG: 345,
  warning: 'Table partly hidden by a fold',
};

export function validResult(): LabelAnalysisV1 {
  return {
    schemaVersion: 'label-analysis.v1',
    detectedLanguages: ['ja', 'en'],
    label: { basis: 'perServing', servingG: SECRET.servingG, sodiumMg: SECRET.sodiumMg, saltEquivalentG: SECRET.saltEquivalentG },
    ingredients: [
      {
        sourceText: SECRET.sourceText,
        canonicalId: 'soy-sauce',
        genericName: SECRET.genericName,
        roles: ['salt', 'umami'],
        crest: 'glutamate',
        confidence: 0.92,
        evidence: SECRET.evidence,
      },
      {
        sourceText: '砂糖',
        canonicalId: 'white-sugar',
        genericName: 'sugar',
        roles: ['sweet'],
        crest: null,
        confidence: 0.88,
        evidence: '砂糖',
      },
    ],
    warnings: [SECRET.warning],
    requiresManualReview: true,
  };
}

export function eventFor(
  body: unknown,
  { origin = ORIGIN, contentType = 'application/json', method = 'POST', raw = false, query = null as Record<string, string> | null } = {},
): APIGatewayProxyEvent {
  const headers: Record<string, string> = {};
  if (origin) headers.Origin = origin;
  if (contentType) headers['Content-Type'] = contentType;
  return {
    body: body === undefined ? null : raw ? (body as string) : JSON.stringify(body),
    headers,
    multiValueHeaders: {},
    httpMethod: method,
    isBase64Encoded: false,
    path: '/labels/analyze',
    pathParameters: null,
    queryStringParameters: query,
    multiValueQueryStringParameters: null,
    stageVariables: null,
    resource: '/labels/analyze',
    requestContext: { requestId: 'req-0001-test' } as APIGatewayProxyEvent['requestContext'],
  };
}

export function analyzeBody(bytes: Uint8Array = PNG_BYTES, mediaType = 'image/png') {
  return { imageBase64: Buffer.from(bytes).toString('base64'), mediaType, consent: true };
}

export const CONTEXT = { awsRequestId: 'lambda-req-0001' };

export function converseReply(text: string, stopReason: ConverseCommandOutput['stopReason'] = 'end_turn'): ConverseCommandOutput {
  return {
    $metadata: {},
    stopReason,
    output: { message: { role: 'assistant', content: [{ text }] } },
    usage: { inputTokens: 1, outputTokens: 1, totalTokens: 2 },
    metrics: { latencyMs: 1 },
  } as ConverseCommandOutput;
}

/** A fake Converse client that records every command and answers with `reply`. */
export function fakeConverse(reply: (command: ConverseCommand) => Promise<ConverseCommandOutput> | ConverseCommandOutput) {
  const commands: ConverseCommand[] = [];
  return {
    commands,
    client: {
      async send(command: ConverseCommand) {
        commands.push(command);
        return reply(command);
      },
    },
  };
}

/** A clock that advances 7 ms per call, so every logged duration is 7. */
export function fakeNow(): () => number {
  let t = 1_000;
  return () => (t += 7);
}

export function parseBody(result: { body: string }): Record<string, unknown> {
  return JSON.parse(result.body) as Record<string, unknown>;
}
