import Ajv2020 from 'ajv/dist/2020';
import catalogSchema from '../../../schema/ingredient-catalog.v1.json';
import type { CatalogItemV1, CatalogResponseV1 } from '../../../schema/ingredient-catalog.v1';
import { hasBrandWords, hasHealthWords } from '../domain/contentRules';

const ajv = new Ajv2020({ strict: true, allErrors: false });
ajv.addSchema(catalogSchema);
const validateItem = ajv.compile<CatalogItemV1>({ $ref: `${catalogSchema.$id}#/$defs/item` });
const validateDocument = ajv.compile<CatalogResponseV1>({ $ref: catalogSchema.$id });

/** Every string in an item, keys included, for the brand and health checks. */
export function stringsOf(value: unknown, out: string[] = []): string[] {
  if (typeof value === 'string') out.push(value);
  else if (Array.isArray(value)) for (const v of value) stringsOf(v, out);
  else if (value && typeof value === 'object') {
    for (const [k, v] of Object.entries(value)) {
      out.push(k);
      stringsOf(v, out);
    }
  }
  return out;
}

/**
 * An item may be served only if it matches the schema and has no brand, product, company or
 * health wording in any key or value. The `source` field is exempt from the health check
 * because it names documents, not foods.
 */
export function isPublishableItem(item: unknown): item is CatalogItemV1 {
  if (!validateItem(item)) return false;
  if (stringsOf(item).some(hasBrandWords)) return false;
  const withoutSource: Partial<CatalogItemV1> = { ...item };
  delete withoutSource.source;
  return !stringsOf(withoutSource).some(hasHealthWords);
}

export function isCatalogDocument(value: unknown): value is CatalogResponseV1 {
  return validateDocument(value);
}
