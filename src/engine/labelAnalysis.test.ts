import { describe, expect, it } from 'vitest';
import fc from 'fast-check';
import { LABEL_ANALYSIS_LIMITS, LABEL_BASES, LABEL_CRESTS, LABEL_INGREDIENT_ROLES } from '../../schema/label-analysis.v1';
import { ALL_CRESTS } from '../data/tareIngredients';
import { checkLabelAnalysis, circleRolesFrom, draftFromAnalysis, LABEL_ANALYSIS_SCHEMA, labelInputFromAnalysis, patchFromDraft } from './labelAnalysis';
import { validAnalysis } from './labelAnalysis.fixture';
import { convertLabel, saltPctForEntry } from './labelConversion';
import { assertSupportedSchema } from './schemaCheck';

type Mut = (v: ReturnType<typeof validAnalysis> & Record<string, unknown>) => void;
const rejected = (mutate: Mut) => {
  const v = validAnalysis() as ReturnType<typeof validAnalysis> & Record<string, unknown>;
  mutate(v);
  return !checkLabelAnalysis(JSON.parse(JSON.stringify(v))).ok;
};
const any = (x: unknown) => x as any;

describe('client validation of the Bedrock answer (same schema file as the server)', () => {
  it('accepts a valid answer', () => {
    expect(checkLabelAnalysis(validAnalysis())).toEqual({ ok: true, value: validAnalysis() });
  });

  it('rejects unknown enum values', () => {
    expect(rejected((v) => { any(v.label).basis = 'per100ml'; })).toBe(true);
    expect(rejected((v) => { any(v.ingredients[0]).roles = ['salt', 'oil']; })).toBe(true);
    expect(rejected((v) => { any(v.ingredients[0]).crest = 'salt'; })).toBe(true);
    expect(rejected((v) => { any(v.ingredients[0]).crest = 'custom'; })).toBe(true);
    expect(rejected((v) => { any(v).schemaVersion = 'label-analysis.v2'; })).toBe(true);
    expect(rejected((v) => { any(v).requiresManualReview = false; })).toBe(true);
  });

  it('rejects values out of range', () => {
    expect(rejected((v) => { v.label.servingG = 0; })).toBe(true);
    expect(rejected((v) => { v.label.servingG = 5000.1; })).toBe(true);
    expect(rejected((v) => { v.label.sodiumMg = -1; })).toBe(true);
    expect(rejected((v) => { v.label.saltEquivalentG = 100.01; })).toBe(true);
    expect(rejected((v) => { v.ingredients[0].confidence = 1.5; })).toBe(true);
    expect(rejected((v) => { v.ingredients[0].confidence = -0.1; })).toBe(true);
    expect(rejected((v) => { v.ingredients[0].sourceText = 'x'.repeat(201); })).toBe(true);
    expect(rejected((v) => { v.ingredients[0].sourceText = ''; })).toBe(true);
    expect(rejected((v) => { v.ingredients[0].canonicalId = 'Soy Sauce'; })).toBe(true);
    expect(rejected((v) => { v.ingredients[0].roles = ['salt', 'salt']; })).toBe(true);
    expect(rejected((v) => { v.detectedLanguages = ['<script>']; })).toBe(true);
    expect(rejected((v) => { v.warnings = Array(21).fill('w'); })).toBe(true);
    expect(rejected((v) => { v.ingredients = Array(61).fill(v.ingredients[0]); })).toBe(true);
  });

  it('rejects extra and missing fields at every level', () => {
    expect(rejected((v) => { v.extra = 1; })).toBe(true);
    expect(rejected((v) => { any(v.label).productName = 'Brand X'; })).toBe(true);
    expect(rejected((v) => { any(v.ingredients[0]).brand = 'Brand X'; })).toBe(true);
    expect(rejected((v) => { any(v.ingredients[0]).html = '<b>x</b>'; })).toBe(true);
    expect(rejected((v) => { delete any(v.label).sodiumMg; })).toBe(true);
    expect(rejected((v) => { delete any(v.ingredients[0]).evidence; })).toBe(true);
    expect(rejected((v) => { delete any(v).warnings; })).toBe(true);
  });

  it('rejects wrong types, including non-objects', () => {
    for (const bad of [null, [], 'text', 42, true]) expect(checkLabelAnalysis(bad).ok).toBe(false);
    expect(rejected((v) => { any(v.label).sodiumMg = '5700'; })).toBe(true);
    expect(rejected((v) => { any(v.ingredients[0]).confidence = null; })).toBe(true);
    expect(checkLabelAnalysis(JSON.parse('{"__proto__": {"x": 1}}')).ok).toBe(false);
  });

  it('a mutated valid answer is either rejected or still a valid answer (property)', () => {
    fc.assert(fc.property(fc.constantFrom('servingG', 'sodiumMg', 'saltEquivalentG'), fc.oneof(fc.double(), fc.constant(null), fc.string()), (key, value) => {
      const v = validAnalysis();
      (v.label as unknown as Record<string, unknown>)[key] = value;
      const r = checkLabelAnalysis(JSON.parse(JSON.stringify(v)));
      if (r.ok) {
        const n = r.value.label[key];
        expect(n === null || (typeof n === 'number' && Number.isFinite(n) && n >= 0)).toBe(true);
      }
    }));
  });

  it('enforces the same limits and enums as the shared schema .ts view', () => {
    const p = (LABEL_ANALYSIS_SCHEMA.properties as Record<string, Record<string, unknown>>);
    const ing = ((p.ingredients.items as Record<string, unknown>).properties as Record<string, Record<string, unknown>>);
    expect((p.label.properties as Record<string, Record<string, unknown>>).basis.enum).toEqual([...LABEL_BASES]);
    expect((ing.roles.items as Record<string, unknown>).enum).toEqual([...LABEL_INGREDIENT_ROLES]);
    expect(ing.crest.enum).toEqual([...LABEL_CRESTS, null]);
    expect([...LABEL_CRESTS]).toEqual(ALL_CRESTS);
    expect(p.ingredients.maxItems).toBe(LABEL_ANALYSIS_LIMITS.ingredientsMax);
    expect(p.warnings.maxItems).toBe(LABEL_ANALYSIS_LIMITS.warningsMax);
  });

  it('refuses a schema keyword it cannot enforce (fails closed)', () => {
    expect(() => assertSupportedSchema({ type: 'object', properties: { a: { type: 'string', format: 'email' } } })).toThrow(/format/);
    expect(() => assertSupportedSchema({ type: 'object', additionalProperties: true })).toThrow();
    expect(() => assertSupportedSchema({ $ref: 'https://example.com/x.json' })).toThrow();
  });
});

describe('mapping to the app', () => {
  it('prefers the printed salt equivalent, then sodium, and keeps the basis', () => {
    expect(labelInputFromAnalysis({ basis: 'per100g', servingG: null, sodiumMg: 5700, saltEquivalentG: 14.5 }))
      .toEqual({ format: 'salt-per-100g', amount: 14.5, unit: 'g', servingG: undefined });
    expect(labelInputFromAnalysis({ basis: 'perServing', servingG: 18, sodiumMg: 1000, saltEquivalentG: null }))
      .toEqual({ format: 'sodium-per-serving', amount: 1000, unit: 'mg', servingG: 18 });
    expect(labelInputFromAnalysis({ basis: 'unknown', servingG: null, sodiumMg: 1000, saltEquivalentG: 2.5 })).toBeNull();
    expect(labelInputFromAnalysis({ basis: 'per100g', servingG: null, sodiumMg: null, saltEquivalentG: null })).toBeNull();
  });

  it('keeps a printed figure with an unknown basis, unticked and without a format', () => {
    const a = validAnalysis();
    a.label = { basis: 'unknown', servingG: null, sodiumMg: 2400, saltEquivalentG: null };
    const draft = draftFromAnalysis(a);
    expect(draft).toMatchObject({ useFigures: false, format: null, amount: 2400, unit: 'mg' });
    expect(patchFromDraft({ ...draft, useFigures: true })).toEqual({ ok: false, reason: 'salt-not-calculated' });
    expect(patchFromDraft({ ...draft, useFigures: true, format: 'sodium-per-100g' })).toMatchObject({ ok: true, patch: { saltPct: 6.1 } });
  });

  it('maps taste roles onto the circle roles (acid and umami sit on the circle as extracts)', () => {
    expect(circleRolesFrom(['umami', 'salt'])).toEqual(['salt', 'extract']);
    expect(circleRolesFrom(['acid'])).toEqual(['extract']);
    expect(circleRolesFrom(['sweet'])).toEqual(['sweet']);
    expect(circleRolesFrom([])).toEqual([]);
  });

  it('keeps an unknown ingredient as the nameless crest and never marks it', () => {
    const draft = draftFromAnalysis(validAnalysis());
    const unknown = draft.ingredients[2];
    expect(unknown).toMatchObject({ include: true, roles: ['extract'], crest: 'unknown' });
    expect(Object.keys(unknown).sort()).toEqual(['confidence', 'crest', 'evidence', 'genericName', 'include', 'roles', 'sourceText']);
  });

  it('starts with every value ticked and the most confident named crest for the row', () => {
    const draft = draftFromAnalysis(validAnalysis());
    expect(draft.useFigures).toBe(true);
    expect(draft.ingredients.every((i) => i.include)).toBe(true);
    expect(draft.rowCrest).toBe('glutamate');
    expect(draft.ingredients[1].crest).toBeUndefined(); // sugar: sweet only, no crest
  });

  it('builds the row patch from what is ticked; the salt % is the one the manual form would store', () => {
    const draft = draftFromAnalysis(validAnalysis());
    const r = patchFromDraft(draft);
    const expected = convertLabel({ format: 'salt-per-100g', amount: 14.5, unit: 'g' });
    expect(expected.ok).toBe(true);
    expect(r).toEqual({ ok: true, patch: { saltPct: saltPctForEntry(expected.ok ? expected.saltPct : 0), roles: ['salt', 'sweet', 'extract'], crest: 'glutamate' } });

    const figuresOnly = patchFromDraft({ ...draft, ingredients: draft.ingredients.map((i) => ({ ...i, include: false })) });
    expect(figuresOnly).toEqual({ ok: true, patch: { saltPct: 14.5 } });
    const rolesOnly = patchFromDraft({ ...draft, useFigures: false, ingredients: [draft.ingredients[1]] });
    expect(rolesOnly).toEqual({ ok: true, patch: { roles: ['sweet'] } });
  });

  it('refuses a salt % the app would refuse, and an empty selection', () => {
    const draft = draftFromAnalysis(validAnalysis());
    expect(patchFromDraft({ ...draft, format: 'salt-per-serving', servingG: 5, amount: 14.5 })).toEqual({ ok: false, reason: 'salt-not-calculated' });
    expect(patchFromDraft({ ...draft, amount: null })).toEqual({ ok: false, reason: 'salt-not-calculated' });
    expect(patchFromDraft({ ...draft, format: null })).toEqual({ ok: false, reason: 'salt-not-calculated' });
    expect(patchFromDraft({ ...draft, useFigures: false, ingredients: [] })).toEqual({ ok: false, reason: 'nothing-selected' });
  });
});
