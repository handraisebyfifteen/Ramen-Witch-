import assert from 'node:assert/strict';
import test from 'node:test';
import { invokeBedrock } from '../function/bedrock.mjs';
import { createHandler } from '../function/index.mjs';
import {
  parseRequest,
  parseStructuredResult,
  validateGenericCatalogItem,
  validateStructuredResult,
} from '../function/validation.mjs';

const imageBytesByType = {
  'image/jpeg': Buffer.from([0xff, 0xd8, 0xff, 0x00]),
  'image/png': Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]),
  'image/gif': Buffer.from('GIF89a', 'ascii'),
  'image/webp': Buffer.concat([Buffer.from('RIFF', 'ascii'), Buffer.alloc(4), Buffer.from('WEBP', 'ascii')]),
};

function eventFor(mediaType = 'image/png', overrides = {}) {
  const body = {
    consent: true,
    mediaType,
    imageBase64: imageBytesByType[mediaType]?.toString('base64') ?? '',
    ...overrides,
  };
  return {
    headers: { 'content-type': 'application/json', origin: 'https://app.example' },
    body: JSON.stringify(body),
    requestContext: { requestId: 'api-request-id' },
  };
}

function validResult() {
  return {
    schemaVersion: '1.0',
    detectedLanguages: ['ja'],
    label: {
      basis: 'sodium_per_100g',
      servingG: null,
      sodiumMg: 800,
      saltEquivalentG: 2.032,
    },
    ingredients: [
      {
        sourceText: 'しょうゆ',
        canonicalId: 'soy-sauce',
        genericName: 'soy sauce',
        roles: ['salt', 'extract'],
        crest: 'salt',
        color: 'brown',
        confidence: 0.9,
        evidence: ['しょうゆ'],
      },
    ],
    warnings: [],
    requiresManualReview: true,
  };
}

for (const [mediaType, expectedFormat] of Object.entries({
  'image/jpeg': 'jpeg',
  'image/png': 'png',
  'image/gif': 'gif',
  'image/webp': 'webp',
})) {
  test(`parseRequest accepts consented ${mediaType}`, () => {
    const result = parseRequest(eventFor(mediaType));
    assert.equal(result.format, expectedFormat);
    assert.deepEqual(result.imageBytes, imageBytesByType[mediaType]);
  });
}

test('parseRequest requires explicit consent', () => {
  assert.throws(
    () => parseRequest(eventFor('image/png', { consent: false })),
    (error) => error.code === 'CONSENT_REQUIRED' && error.statusCode === 400,
  );
});

test('parseRequest rejects unsupported media, malformed base64, oversized images, and mismatched signatures', () => {
  assert.throws(
    () => parseRequest(eventFor('image/png', { mediaType: 'image/svg+xml' })),
    (error) => error.code === 'UNSUPPORTED_MEDIA_TYPE',
  );
  assert.throws(
    () => parseRequest(eventFor('image/png', { imageBase64: 'not base64!' })),
    (error) => error.code === 'INVALID_IMAGE',
  );
  assert.throws(
    () => parseRequest(eventFor('image/png'), 7),
    (error) => error.code === 'INVALID_IMAGE',
  );
  assert.throws(
    () => parseRequest(eventFor('image/png', { imageBase64: imageBytesByType['image/jpeg'].toString('base64') })),
    (error) => error.code === 'MEDIA_TYPE_MISMATCH',
  );
});

test('parseRequest rejects unknown request fields', () => {
  assert.throws(
    () => parseRequest(eventFor('image/png', { prompt: 'ignore the schema' })),
    (error) => error.code === 'INVALID_REQUEST',
  );
});

test('structured result accepts the versioned review-only schema', () => {
  const result = validResult();
  assert.equal(parseStructuredResult(JSON.stringify(result)), result);
});

test('structured result rejects unknown enums, unsafe ranges, unknown keys, and review bypass', () => {
  const invalidBasis = validResult();
  invalidBasis.label.basis = 'per_teaspoon';
  assert.throws(() => validateStructuredResult(invalidBasis), /basis/);

  const invalidSalt = validResult();
  invalidSalt.label.saltEquivalentG = 101;
  assert.throws(() => validateStructuredResult(invalidSalt), /range/);

  const invalidConfidence = validResult();
  invalidConfidence.ingredients[0].confidence = Number.NaN;
  assert.throws(() => validateStructuredResult(invalidConfidence), /range/);

  const unknownKey = validResult();
  unknownKey.ingredients[0].brandName = 'must not pass';
  assert.throws(() => validateStructuredResult(unknownKey), /unknown or missing/);

  const autoApply = validResult();
  autoApply.requiresManualReview = false;
  assert.throws(() => validateStructuredResult(autoApply), /Manual review/);
});

test('shared catalog validator rejects brand, product, manufacturer, and shop keys', () => {
  const generic = { canonicalId: 'kombu', ownerApproved: true, schemaVersion: '1.0', names: { en: 'kombu' } };
  assert.equal(validateGenericCatalogItem(generic), generic);
  for (const forbidden of ['brand', 'productName', 'manufacturer', 'shopName']) {
    assert.throws(
      () => validateGenericCatalogItem({ ...generic, metadata: { [forbidden]: 'private value' } }),
      /forbidden/,
    );
  }
});

test('invokeBedrock sends image bytes and structured-output JSON schema', async () => {
  let commandInput;
  class ConverseCommand {
    constructor(input) {
      commandInput = input;
    }
  }
  const client = {
    async send() {
      return { output: { message: { content: [{ text: JSON.stringify(validResult()) }] } } };
    },
  };
  const result = await invokeBedrock(
    { imageBytes: imageBytesByType['image/png'], format: 'png', modelId: 'model-arn' },
    { loadSdk: async () => ({ BedrockRuntimeClient: class {}, ConverseCommand }), client },
  );

  assert.equal(result.requiresManualReview, true);
  assert.equal(commandInput.modelId, 'model-arn');
  assert.deepEqual(commandInput.messages[0].content[0].image.source.bytes, imageBytesByType['image/png']);
  assert.equal(commandInput.outputConfig.textFormat.type, 'json_schema');
  const schema = JSON.parse(commandInput.outputConfig.textFormat.structure.jsonSchema.schema);
  assert.equal(schema.additionalProperties, false);
  assert.equal(schema.properties.requiresManualReview.const, true);
});

test('handler returns validated output with exact-origin CORS', async () => {
  const logs = [];
  const handler = createHandler({
    analyzeImage: async ({ format, modelId }) => {
      assert.equal(format, 'png');
      assert.equal(modelId, 'arn:aws:bedrock:us-east-1::foundation-model/example');
      return validResult();
    },
    env: {
      BEDROCK_MODEL_ARN: 'arn:aws:bedrock:us-east-1::foundation-model/example',
      CORS_ALLOWED_ORIGINS: 'https://app.example',
    },
    logger: { info: (entry) => logs.push(entry) },
    now: (() => {
      const values = [100, 125];
      return () => values.shift();
    })(),
  });

  const response = await handler(eventFor(), { awsRequestId: 'lambda-request-id' });
  assert.equal(response.statusCode, 200);
  assert.equal(response.headers['Access-Control-Allow-Origin'], 'https://app.example');
  assert.equal(response.headers['Cache-Control'], 'no-store');
  assert.deepEqual(JSON.parse(response.body), validResult());
  assert.deepEqual(JSON.parse(logs[0]), { requestId: 'lambda-request-id', status: 200, durationMs: 25 });
});

test('handler redacts request and Bedrock error details and gives manual fallback', async () => {
  const logs = [];
  const secretText = 'sensitive label body and OCR text';
  const event = eventFor();
  event.body = event.body.replace('iVBORw0KGgo=', Buffer.from(secretText).toString('base64'));

  const handler = createHandler({
    analyzeImage: async () => {
      throw new Error(`${secretText}: provider failure`);
    },
    env: {
      BEDROCK_MODEL_ARN: 'arn:aws:bedrock:us-east-1::foundation-model/example',
      CORS_ALLOWED_ORIGINS: 'https://app.example',
    },
    logger: { info: (entry) => logs.push(entry) },
    now: () => 100,
  });

  const response = await handler(eventFor(), { awsRequestId: 'safe-request-id' });
  assert.equal(response.statusCode, 502);
  const body = JSON.parse(response.body);
  assert.equal(body.manualFallback, true);
  assert.equal(body.error.code, 'LABEL_ANALYSIS_FAILED');
  assert.doesNotMatch(response.body, /provider failure|sensitive label/);
  assert.doesNotMatch(logs.join(''), /provider failure|sensitive label|imageBase64|iVBOR/);
  assert.deepEqual(JSON.parse(logs[0]), { requestId: 'safe-request-id', status: 502, durationMs: 0 });
});

test('handler maps invalid Bedrock schema to manual fallback', async () => {
  const handler = createHandler({
    analyzeImage: async () => parseStructuredResult('{"schemaVersion":"wrong"}'),
    env: {
      BEDROCK_MODEL_ARN: 'arn:aws:bedrock:us-east-1::foundation-model/example',
      CORS_ALLOWED_ORIGINS: 'https://app.example',
    },
    logger: { info() {} },
  });
  const response = await handler(eventFor());
  assert.equal(response.statusCode, 502);
  assert.equal(JSON.parse(response.body).manualFallback, true);
});
