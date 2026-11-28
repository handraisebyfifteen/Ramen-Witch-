import { Buffer } from 'node:buffer';

export const DEFAULT_MAX_IMAGE_BYTES = 4 * 1024 * 1024;
export const IMAGE_MEDIA_TYPES = Object.freeze({
  'image/jpeg': 'jpeg',
  'image/png': 'png',
  'image/gif': 'gif',
  'image/webp': 'webp',
});

export const LABEL_BASES = Object.freeze([
  'salt_per_100g',
  'sodium_per_100g',
  'salt_per_serving',
  'sodium_per_serving',
  'unknown',
]);

export const INGREDIENT_ROLES = Object.freeze([
  'salt',
  'sweet',
  'extract',
  'acid',
  'oil',
  'body',
  'other',
]);

export const CRESTS = Object.freeze([
  'salt',
  'sweet',
  'extract',
  'acid',
  'oil',
  'body',
  'custom',
]);

const RESULT_KEYS = Object.freeze([
  'schemaVersion',
  'detectedLanguages',
  'label',
  'ingredients',
  'warnings',
  'requiresManualReview',
]);
const LABEL_KEYS = Object.freeze(['basis', 'servingG', 'sodiumMg', 'saltEquivalentG']);
const INGREDIENT_KEYS = Object.freeze([
  'sourceText',
  'canonicalId',
  'genericName',
  'roles',
  'crest',
  'color',
  'confidence',
  'evidence',
]);

export class PublicError extends Error {
  constructor(statusCode, code, message) {
    super(message);
    this.name = 'PublicError';
    this.statusCode = statusCode;
    this.code = code;
  }
}

function isPlainObject(value) {
  if (value === null || typeof value !== 'object' || Array.isArray(value)) return false;
  const prototype = Object.getPrototypeOf(value);
  return prototype === Object.prototype || prototype === null;
}

function assertExactKeys(value, expected, path) {
  if (!isPlainObject(value)) throw new Error(`${path} must be an object`);
  const actual = Object.keys(value).sort();
  const wanted = [...expected].sort();
  if (actual.length !== wanted.length || actual.some((key, index) => key !== wanted[index])) {
    throw new Error(`${path} has unknown or missing fields`);
  }
}

function assertString(value, path, maxLength, allowEmpty = false) {
  if (typeof value !== 'string' || (!allowEmpty && value.trim() === '') || value.length > maxLength) {
    throw new Error(`${path} must be a valid string`);
  }
}

function assertNullableNumber(value, path, minimum, maximum, exclusiveMinimum = false) {
  if (value === null) return;
  const belowMinimum = exclusiveMinimum ? value <= minimum : value < minimum;
  if (typeof value !== 'number' || !Number.isFinite(value) || belowMinimum || value > maximum) {
    throw new Error(`${path} is outside its allowed range`);
  }
}

function assertStringArray(value, path, allowedValues, maxItems, maxLength) {
  if (!Array.isArray(value) || value.length > maxItems) throw new Error(`${path} must be an array`);
  value.forEach((item, index) => {
    assertString(item, `${path}[${index}]`, maxLength);
    if (allowedValues && !allowedValues.includes(item)) throw new Error(`${path}[${index}] is not allowed`);
  });
}

function decodeBase64Strict(value, maxImageBytes) {
  if (typeof value !== 'string' || value.length === 0 || value.length > Math.ceil(maxImageBytes / 3) * 4 + 4) {
    throw new PublicError(400, 'INVALID_IMAGE', 'The image data is missing or too large.');
  }
  if (!/^[A-Za-z0-9+/]+={0,2}$/.test(value) || value.length % 4 !== 0) {
    throw new PublicError(400, 'INVALID_IMAGE', 'The image must be valid base64.');
  }
  const bytes = Buffer.from(value, 'base64');
  if (bytes.length === 0 || bytes.length > maxImageBytes) {
    throw new PublicError(400, 'INVALID_IMAGE', 'The image data is missing or too large.');
  }
  const canonicalInput = value.replace(/=+$/, '');
  if (bytes.toString('base64').replace(/=+$/, '') !== canonicalInput) {
    throw new PublicError(400, 'INVALID_IMAGE', 'The image must be valid base64.');
  }
  return bytes;
}

function hasExpectedSignature(bytes, format) {
  switch (format) {
    case 'jpeg':
      return bytes.length >= 3 && bytes[0] === 0xff && bytes[1] === 0xd8 && bytes[2] === 0xff;
    case 'png':
      return bytes.length >= 8 && bytes.subarray(0, 8).equals(Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]));
    case 'gif':
      return bytes.length >= 6 && ['GIF87a', 'GIF89a'].includes(bytes.subarray(0, 6).toString('ascii'));
    case 'webp':
      return bytes.length >= 12 && bytes.subarray(0, 4).toString('ascii') === 'RIFF' && bytes.subarray(8, 12).toString('ascii') === 'WEBP';
    default:
      return false;
  }
}

export function parseRequest(event, maxImageBytes = DEFAULT_MAX_IMAGE_BYTES) {
  const contentType = event?.headers?.['content-type'] ?? event?.headers?.['Content-Type'];
  if (typeof contentType !== 'string' || contentType.split(';', 1)[0].trim().toLowerCase() !== 'application/json') {
    throw new PublicError(415, 'UNSUPPORTED_CONTENT_TYPE', 'Content-Type must be application/json.');
  }
  if (typeof event?.body !== 'string') {
    throw new PublicError(400, 'INVALID_REQUEST', 'A JSON request body is required.');
  }

  let bodyText;
  try {
    bodyText = event.isBase64Encoded ? Buffer.from(event.body, 'base64').toString('utf8') : event.body;
  } catch {
    throw new PublicError(400, 'INVALID_REQUEST', 'The request body is invalid.');
  }

  let body;
  try {
    body = JSON.parse(bodyText);
  } catch {
    throw new PublicError(400, 'INVALID_JSON', 'The request body must be valid JSON.');
  }

  try {
    assertExactKeys(body, ['consent', 'mediaType', 'imageBase64'], 'request');
  } catch {
    throw new PublicError(400, 'INVALID_REQUEST', 'The request fields are invalid.');
  }
  if (body.consent !== true) {
    throw new PublicError(400, 'CONSENT_REQUIRED', 'Explicit consent is required before sending a label image.');
  }
  const format = IMAGE_MEDIA_TYPES[body.mediaType];
  if (!format) {
    throw new PublicError(415, 'UNSUPPORTED_MEDIA_TYPE', 'Only JPEG, PNG, GIF, and WebP images are accepted.');
  }
  const imageBytes = decodeBase64Strict(body.imageBase64, maxImageBytes);
  if (!hasExpectedSignature(imageBytes, format)) {
    throw new PublicError(400, 'MEDIA_TYPE_MISMATCH', 'The image bytes do not match the declared media type.');
  }
  return { imageBytes, format, mediaType: body.mediaType };
}

export function parseStructuredResult(text) {
  if (typeof text !== 'string' || text.length === 0 || text.length > 256_000) {
    throw new Error('Bedrock returned no usable structured text');
  }
  let value;
  try {
    value = JSON.parse(text);
  } catch {
    throw new Error('Bedrock returned invalid JSON');
  }
  return validateStructuredResult(value);
}

export function validateStructuredResult(value) {
  assertExactKeys(value, RESULT_KEYS, 'result');
  if (value.schemaVersion !== '1.0') throw new Error('Unsupported result schema version');
  if (value.requiresManualReview !== true) throw new Error('Manual review must be required');

  assertStringArray(value.detectedLanguages, 'detectedLanguages', null, 20, 35);
  assertStringArray(value.warnings, 'warnings', null, 30, 500);

  assertExactKeys(value.label, LABEL_KEYS, 'label');
  if (!LABEL_BASES.includes(value.label.basis)) throw new Error('label.basis is not allowed');
  assertNullableNumber(value.label.servingG, 'label.servingG', 0, 100_000, true);
  assertNullableNumber(value.label.sodiumMg, 'label.sodiumMg', 0, 100_000);
  assertNullableNumber(value.label.saltEquivalentG, 'label.saltEquivalentG', 0, 100);

  if (!Array.isArray(value.ingredients) || value.ingredients.length > 100) {
    throw new Error('ingredients must be an array');
  }
  value.ingredients.forEach((ingredient, index) => {
    const path = `ingredients[${index}]`;
    assertExactKeys(ingredient, INGREDIENT_KEYS, path);
    assertString(ingredient.sourceText, `${path}.sourceText`, 1_000);
    if (ingredient.canonicalId !== null) assertString(ingredient.canonicalId, `${path}.canonicalId`, 128);
    assertString(ingredient.genericName, `${path}.genericName`, 200);
    assertStringArray(ingredient.roles, `${path}.roles`, INGREDIENT_ROLES, 7, 20);
    if (new Set(ingredient.roles).size !== ingredient.roles.length) throw new Error(`${path}.roles contains duplicates`);
    if (ingredient.crest !== null && !CRESTS.includes(ingredient.crest)) throw new Error(`${path}.crest is not allowed`);
    if (ingredient.color !== null) assertString(ingredient.color, `${path}.color`, 64);
    assertNullableNumber(ingredient.confidence, `${path}.confidence`, 0, 1);
    if (ingredient.confidence === null) throw new Error(`${path}.confidence is required`);
    assertStringArray(ingredient.evidence, `${path}.evidence`, null, 20, 500);
  });

  return value;
}

const FORBIDDEN_CATALOG_KEYS = /^(brand|brandName|product|productName|shop|shopName|store|manufacturer)$/i;

function assertNoForbiddenCatalogKeys(value, path = 'catalogItem') {
  if (Array.isArray(value)) {
    value.forEach((item, index) => assertNoForbiddenCatalogKeys(item, `${path}[${index}]`));
    return;
  }
  if (!isPlainObject(value)) return;
  for (const [key, child] of Object.entries(value)) {
    if (FORBIDDEN_CATALOG_KEYS.test(key)) throw new Error(`${path}.${key} is forbidden in the shared catalog`);
    assertNoForbiddenCatalogKeys(child, `${path}.${key}`);
  }
}

export function validateGenericCatalogItem(value) {
  assertNoForbiddenCatalogKeys(value);
  if (!isPlainObject(value)) throw new Error('catalogItem must be an object');
  assertString(value.canonicalId, 'catalogItem.canonicalId', 128);
  if (value.ownerApproved !== true) throw new Error('catalogItem must be owner approved');
  assertString(value.schemaVersion, 'catalogItem.schemaVersion', 32);
  return value;
}
