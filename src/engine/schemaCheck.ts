// A small JSON Schema (2020-12) checker for the subset our API schemas use (bedrock-label-reader R5.4).
// Pure. The browser checks API responses against the very schema files the server uses, so the rules cannot drift.
// It fails closed: a schema that uses a keyword this file does not implement is rejected when it is loaded.

export type Schema = Record<string, unknown>;

const ANNOTATIONS = new Set(['$schema', '$id', 'title', 'description']);
const KEYWORDS = new Set([
  'type', 'const', 'enum', 'required', 'properties', 'additionalProperties', 'items', 'minItems', 'maxItems', 'uniqueItems',
  'minLength', 'maxLength', 'pattern', 'minimum', 'maximum', 'exclusiveMinimum', 'exclusiveMaximum', '$defs', '$ref',
]);

const isPlainObject = (v: unknown): v is Record<string, unknown> =>
  v !== null && typeof v === 'object' && !Array.isArray(v) && (Object.getPrototypeOf(v) === Object.prototype || Object.getPrototypeOf(v) === null);

/** Throws when the schema uses anything this checker cannot enforce. */
export function assertSupportedSchema(schema: unknown, root: unknown = schema, path = '#'): void {
  if (!isPlainObject(schema)) throw new Error(`${path}: schema must be an object`);
  for (const [key, value] of Object.entries(schema)) {
    if (ANNOTATIONS.has(key)) continue;
    if (!KEYWORDS.has(key)) throw new Error(`${path}: unsupported schema keyword ${key}`);
    if (key === 'additionalProperties' && value !== false) throw new Error(`${path}: only additionalProperties: false is supported`);
    if (key === '$ref') resolveRef(root as Schema, value);
    if (key === 'properties' || key === '$defs') {
      for (const [name, child] of Object.entries(value as Schema)) assertSupportedSchema(child, root, `${path}/${key}/${name}`);
    }
    if (key === 'items') assertSupportedSchema(value, root, `${path}/items`);
  }
}

/** Only local references into $defs ("#/$defs/name"). */
function resolveRef(root: Schema, ref: unknown): Schema {
  const match = typeof ref === 'string' ? /^#\/\$defs\/([A-Za-z0-9_-]+)$/.exec(ref) : null;
  const defs = root.$defs as Record<string, unknown> | undefined;
  const target = match && defs && Object.hasOwn(defs, match[1]) ? defs[match[1]] : undefined;
  if (!isPlainObject(target)) throw new Error(`unsupported or missing $ref ${String(ref)}`);
  return target;
}

function typeMatches(value: unknown, type: string): boolean {
  switch (type) {
    case 'null': return value === null;
    case 'string': return typeof value === 'string';
    case 'boolean': return typeof value === 'boolean';
    case 'number': return typeof value === 'number' && Number.isFinite(value);
    case 'integer': return typeof value === 'number' && Number.isInteger(value);
    case 'array': return Array.isArray(value);
    case 'object': return isPlainObject(value);
    default: return false;
  }
}

/** Every violation, by JSON pointer. Empty when the value conforms. */
export function schemaErrors(schema: Schema, value: unknown, root: Schema = schema, path = ''): string[] {
  if (typeof schema.$ref === 'string') return schemaErrors(resolveRef(root, schema.$ref), value, root, path);
  const errors: string[] = [];
  const at = path || '/';
  if ('type' in schema) {
    const types = Array.isArray(schema.type) ? schema.type as string[] : [schema.type as string];
    if (!types.some((type) => typeMatches(value, type))) return [`${at}: wrong type`];
  }
  if ('const' in schema && value !== schema.const) errors.push(`${at}: must be ${JSON.stringify(schema.const)}`);
  if (Array.isArray(schema.enum) && !schema.enum.some((option) => option === value)) errors.push(`${at}: not an allowed value`);
  if (typeof value === 'string') {
    const length = [...value].length;
    if (typeof schema.minLength === 'number' && length < schema.minLength) errors.push(`${at}: too short`);
    if (typeof schema.maxLength === 'number' && length > schema.maxLength) errors.push(`${at}: too long`);
    if (typeof schema.pattern === 'string' && !new RegExp(schema.pattern, 'u').test(value)) errors.push(`${at}: wrong format`);
  }
  if (typeof value === 'number') {
    if (typeof schema.minimum === 'number' && value < schema.minimum) errors.push(`${at}: below minimum`);
    if (typeof schema.maximum === 'number' && value > schema.maximum) errors.push(`${at}: above maximum`);
    if (typeof schema.exclusiveMinimum === 'number' && value <= schema.exclusiveMinimum) errors.push(`${at}: not above minimum`);
    if (typeof schema.exclusiveMaximum === 'number' && value >= schema.exclusiveMaximum) errors.push(`${at}: not below maximum`);
  }
  if (Array.isArray(value)) {
    if (typeof schema.minItems === 'number' && value.length < schema.minItems) errors.push(`${at}: too few items`);
    if (typeof schema.maxItems === 'number' && value.length > schema.maxItems) errors.push(`${at}: too many items`);
    if (schema.uniqueItems === true && new Set(value.map((item) => JSON.stringify(item))).size !== value.length) errors.push(`${at}: duplicate items`);
    if (isPlainObject(schema.items)) value.forEach((item, i) => errors.push(...schemaErrors(schema.items as Schema, item, root, `${path}/${i}`)));
  }
  if (isPlainObject(value)) {
    const properties = (schema.properties ?? {}) as Record<string, Schema>;
    for (const name of (schema.required ?? []) as string[]) if (!Object.hasOwn(value, name)) errors.push(`${path}/${name}: missing`);
    for (const [name, child] of Object.entries(value)) {
      if (Object.hasOwn(properties, name)) errors.push(...schemaErrors(properties[name], child, root, `${path}/${name}`));
      else if (schema.additionalProperties === false) errors.push(`${path}/${name}: unknown field`);
    }
  }
  return errors;
}

/** Parse a schema file's text and refuse it unless every keyword is enforceable here. */
export function loadSchema(text: string): Schema {
  const schema = JSON.parse(text) as Schema;
  assertSupportedSchema(schema);
  return schema;
}
