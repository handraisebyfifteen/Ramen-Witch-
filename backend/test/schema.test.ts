import { describe, expect, it } from 'vitest';
import schema from '../../schema/label-analysis.v1.json';
import {
  LABEL_ANALYSIS_LIMITS,
  LABEL_ANALYSIS_SCHEMA_VERSION,
  LABEL_BASES,
  LABEL_CRESTS,
  LABEL_INGREDIENT_ROLES,
} from '../../schema/label-analysis.v1';
import { ALL_CRESTS } from '../../src/data/tareIngredients';
import { MODEL_OUTPUT_SCHEMA, checkModelOutput, isLabelAnalysisV1 } from '../src/analyze/schema';
import { validResult } from './helpers';

type Mutable = Record<string, any>;
const mutate = (change: (r: Mutable) => void): unknown => {
  const r = validResult() as Mutable;
  change(r);
  return r;
};

describe('label-analysis.v1 schema', () => {
  it('accepts a valid result, including nulls and empty lists', () => {
    expect(isLabelAnalysisV1(validResult())).toBe(true);
    expect(
      isLabelAnalysisV1(
        mutate((r) => {
          r.label = { basis: 'unknown', servingG: null, sodiumMg: null, saltEquivalentG: null };
          r.ingredients = [];
          r.warnings = [];
          r.detectedLanguages = [];
        }),
      ),
    ).toBe(true);
  });

  it('accepts every boundary value that is inside the range', () => {
    for (const change of [
      (r: Mutable) => (r.label.servingG = 5000),
      (r: Mutable) => (r.label.servingG = 0.001),
      (r: Mutable) => (r.label.sodiumMg = 0),
      (r: Mutable) => (r.label.sodiumMg = 100000),
      (r: Mutable) => (r.label.saltEquivalentG = 0),
      (r: Mutable) => (r.label.saltEquivalentG = 100),
      (r: Mutable) => (r.ingredients[0].confidence = 0),
      (r: Mutable) => (r.ingredients[0].confidence = 1),
      (r: Mutable) => (r.ingredients[0].sourceText = 'あ'.repeat(200)),
      (r: Mutable) => (r.ingredients[0].genericName = 'a'.repeat(80)),
      (r: Mutable) => (r.ingredients[0].evidence = 'e'.repeat(200)),
      (r: Mutable) => (r.ingredients = Array.from({ length: 60 }, () => r.ingredients[1])),
      (r: Mutable) => (r.warnings = Array.from({ length: 20 }, () => 'w')),
      (r: Mutable) => (r.detectedLanguages = ['zh-Hant', 'pt-BR', 'und']),
    ]) {
      expect(isLabelAnalysisV1(mutate(change)), change.toString()).toBe(true);
    }
  });

  const violations: [string, (r: Mutable) => void][] = [
    // enums and constants
    ['unknown basis', (r) => (r.label.basis = 'per100ml')],
    ['unknown role', (r) => (r.ingredients[0].roles = ['salt', 'oil'])],
    ['duplicate role', (r) => (r.ingredients[0].roles = ['salt', 'salt'])],
    ['unknown crest', (r) => (r.ingredients[0].crest = 'custom')],
    ['wrong schemaVersion', (r) => (r.schemaVersion = 'label-analysis.v2')],
    ['requiresManualReview false', (r) => (r.requiresManualReview = false)],
    ['requiresManualReview missing', (r) => delete r.requiresManualReview],
    // ranges
    ['servingG 0', (r) => (r.label.servingG = 0)],
    ['servingG over 5000', (r) => (r.label.servingG = 5000.01)],
    ['servingG negative', (r) => (r.label.servingG = -1)],
    ['sodiumMg negative', (r) => (r.label.sodiumMg = -0.1)],
    ['sodiumMg over 100000', (r) => (r.label.sodiumMg = 100001)],
    ['saltEquivalentG negative', (r) => (r.label.saltEquivalentG = -1)],
    ['saltEquivalentG over 100', (r) => (r.label.saltEquivalentG = 100.5)],
    ['confidence over 1', (r) => (r.ingredients[0].confidence = 1.01)],
    ['confidence negative', (r) => (r.ingredients[0].confidence = -0.01)],
    ['sourceText over 200', (r) => (r.ingredients[0].sourceText = 'x'.repeat(201))],
    ['sourceText empty', (r) => (r.ingredients[0].sourceText = '')],
    ['genericName over 80', (r) => (r.ingredients[0].genericName = 'x'.repeat(81))],
    ['genericName empty', (r) => (r.ingredients[0].genericName = '')],
    ['evidence over 200', (r) => (r.ingredients[0].evidence = 'x'.repeat(201))],
    ['61 ingredients', (r) => (r.ingredients = Array.from({ length: 61 }, () => r.ingredients[1]))],
    ['21 warnings', (r) => (r.warnings = Array.from({ length: 21 }, () => 'w'))],
    ['warning over 200', (r) => (r.warnings = ['x'.repeat(201)])],
    ['11 languages', (r) => (r.detectedLanguages = Array.from({ length: 11 }, () => 'ja'))],
    ['language not BCP-47 shaped', (r) => (r.detectedLanguages = ['Japanese'])],
    ['canonicalId with spaces', (r) => (r.ingredients[0].canonicalId = 'Soy Sauce')],
    // types
    ['sodiumMg as a string', (r) => (r.label.sodiumMg = '6789')],
    ['servingG missing', (r) => delete r.label.servingG],
    ['roles not a list', (r) => (r.ingredients[0].roles = 'salt')],
    ['label null', (r) => (r.label = null)],
    // extra fields at every level
    ['extra top-level field', (r) => (r.rawText = 'all the OCR text')],
    ['extra label field', (r) => (r.label.potassiumMg = 10)],
    ['extra ingredient field', (r) => (r.ingredients[0].brand = 'x')],
  ];
  for (const [name, change] of violations) {
    it(`rejects: ${name}`, () => {
      const value = mutate(change);
      expect(isLabelAnalysisV1(value)).toBe(false);
      expect(checkModelOutput(JSON.stringify(value))).toEqual({ ok: false, reason: 'OutputSchemaMismatch' });
    });
  }

  it('rejects anything that is not a JSON object', () => {
    expect(checkModelOutput('not json')).toEqual({ ok: false, reason: 'OutputNotJson' });
    expect(checkModelOutput('```json\n{}\n```')).toEqual({ ok: false, reason: 'OutputNotJson' });
    expect(checkModelOutput('[]')).toEqual({ ok: false, reason: 'OutputSchemaMismatch' });
    expect(checkModelOutput('null')).toEqual({ ok: false, reason: 'OutputSchemaMismatch' });
    expect(checkModelOutput(`"${'x'.repeat(200_001)}"`)).toEqual({ ok: false, reason: 'OutputTooLong' });
  });

  it('has additionalProperties false on every object', () => {
    const objects: Mutable[] = [];
    const walk = (node: unknown) => {
      if (Array.isArray(node)) node.forEach(walk);
      else if (node && typeof node === 'object') {
        const n = node as Mutable;
        if (n.type === 'object' || (Array.isArray(n.type) && n.type.includes('object'))) objects.push(n);
        Object.values(n).forEach(walk);
      }
    };
    walk(schema);
    expect(objects.length).toBe(3);
    for (const o of objects) expect(o.additionalProperties).toBe(false);
  });

  it('matches the TypeScript constants', () => {
    const s = schema as Mutable;
    const ing = s.properties.ingredients.items.properties;
    expect(s.properties.schemaVersion.const).toBe(LABEL_ANALYSIS_SCHEMA_VERSION);
    expect(s.properties.label.properties.basis.enum).toEqual([...LABEL_BASES]);
    expect(ing.roles.items.enum).toEqual([...LABEL_INGREDIENT_ROLES]);
    expect(ing.crest.enum).toEqual([...LABEL_CRESTS, null]);
    const L = LABEL_ANALYSIS_LIMITS;
    expect(s.properties.label.properties.servingG).toMatchObject({ exclusiveMinimum: L.servingG.exclusiveMin, maximum: L.servingG.max });
    expect(s.properties.label.properties.sodiumMg).toMatchObject({ minimum: L.sodiumMg.min, maximum: L.sodiumMg.max });
    expect(s.properties.label.properties.saltEquivalentG).toMatchObject({ minimum: L.saltEquivalentG.min, maximum: L.saltEquivalentG.max });
    expect(s.properties.ingredients.maxItems).toBe(L.ingredientsMax);
    expect(ing.sourceText.maxLength).toBe(L.sourceTextMaxLength);
    expect(ing.genericName.maxLength).toBe(L.genericNameMaxLength);
    expect(ing.evidence.maxLength).toBe(L.evidenceMaxLength);
    expect(ing.canonicalId.maxLength).toBe(L.canonicalIdMaxLength);
    expect(ing.roles.maxItems).toBe(L.rolesMax);
    expect(ing.confidence).toMatchObject({ minimum: L.confidence.min, maximum: L.confidence.max });
    expect(s.properties.warnings.maxItems).toBe(L.warningsMax);
    expect(s.properties.warnings.items.maxLength).toBe(L.warningMaxLength);
    expect(s.properties.detectedLanguages.maxItems).toBe(L.languagesMax);
    expect(s.properties.detectedLanguages.items.maxLength).toBe(L.languageTagMaxLength);
  });

  it('uses the same crest values as the app', () => {
    expect([...LABEL_CRESTS]).toEqual(ALL_CRESTS);
  });
});

describe('schema sent to Bedrock', () => {
  const keywords = new Set<string>();
  const walk = (node: unknown, inProperties = false) => {
    if (Array.isArray(node)) node.forEach((n) => walk(n));
    else if (node && typeof node === 'object') {
      for (const [k, v] of Object.entries(node)) {
        if (!inProperties) keywords.add(k);
        walk(v, k === 'properties' && !inProperties);
      }
    }
  };
  walk(MODEL_OUTPUT_SCHEMA);

  it('uses only keywords that Structured Outputs supports', () => {
    for (const unsupported of ['minimum', 'maximum', 'exclusiveMinimum', 'minLength', 'maxLength', 'maxItems', 'uniqueItems', '$schema', '$id']) {
      expect(keywords.has(unsupported), unsupported).toBe(false);
    }
    expect([...keywords].every((k) => ['type', 'properties', 'required', 'additionalProperties', 'items', 'enum', 'const', 'description', 'pattern', 'title'].includes(k))).toBe(true);
  });

  it('keeps the structure, enums and required lists of the full schema', () => {
    const m = MODEL_OUTPUT_SCHEMA as Mutable;
    const s = schema as Mutable;
    expect(m.required).toEqual(s.required);
    expect(m.additionalProperties).toBe(false);
    expect(m.properties.label.properties.basis.enum).toEqual(s.properties.label.properties.basis.enum);
    expect(m.properties.ingredients.items.required).toEqual(s.properties.ingredients.items.required);
    expect(m.properties.ingredients.items.properties.crest.enum).toEqual(s.properties.ingredients.items.properties.crest.enum);
    expect(m.properties.requiresManualReview.const).toBe(true);
  });

  it('stays inside the documented limits: no optional properties, at most 16 union types', () => {
    let unions = 0;
    const visit = (node: Mutable) => {
      if (node.properties) {
        expect(Object.keys(node.properties).sort()).toEqual([...node.required].sort());
        for (const sub of Object.values(node.properties) as Mutable[]) visit(sub);
      }
      if (Array.isArray(node.type)) unions += 1;
      if (node.items) visit(node.items);
    };
    visit(MODEL_OUTPUT_SCHEMA as Mutable);
    expect(unions).toBeLessThanOrEqual(16);
  });

  it('is a schema the full validator would also accept (only removals)', () => {
    expect(isLabelAnalysisV1(validResult())).toBe(true);
    expect(JSON.stringify(MODEL_OUTPUT_SCHEMA).length).toBeLessThan(JSON.stringify(schema).length);
  });
});
