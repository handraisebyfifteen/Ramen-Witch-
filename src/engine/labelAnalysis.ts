// Client-side check of a label-analysis response, and its mapping to the app's own inputs (bedrock-label-reader R2.7, R5.4).
// Pure: no React, no I/O. The response is untrusted input. It is checked against the same JSON schema file the server
// uses (schemaCheck.ts), so the two cannot drift. Nothing here applies anything: it only builds suggestions
// and, from what the user confirmed, a patch that the caller still has to apply.

import schemaText from '../../schema/label-analysis.v1.json?raw';
import type { LabelAnalysisV1, LabelIngredientRole } from '../../schema/label-analysis.v1';
import { ALL_CRESTS, ALL_INGREDIENT_ROLES, Crest, IngredientRole, ingredientDefinitionForName } from '../data/tareIngredients';
import { convertLabel, LabelConversion, LabelFormat, LabelInput, LabelUnit, saltPctForEntry } from './labelConversion';
import { parseSaltPct } from './parseNumber';
import { loadSchema, Schema, schemaErrors } from './schemaCheck';

export const LABEL_ANALYSIS_SCHEMA: Schema = loadSchema(schemaText);

export type LabelAnalysisCheck = { ok: true; value: LabelAnalysisV1 } | { ok: false; errors: string[] };

/** The response, checked against label-analysis.v1 exactly as the server checks it. */
export function checkLabelAnalysis(value: unknown): LabelAnalysisCheck {
  const errors = schemaErrors(LABEL_ANALYSIS_SCHEMA, value);
  return errors.length === 0 ? { ok: true, value: value as LabelAnalysisV1 } : { ok: false, errors };
}

// ---------- mapping to the app ----------

/** The label figures as a conversion input, or null when the basis is unknown or no salt figure was read. */
export function labelInputFromAnalysis(label: LabelAnalysisV1['label']): LabelInput | null {
  if (label.basis === 'unknown') return null;
  const serving = label.basis === 'perServing';
  const servingG = serving && label.servingG !== null ? label.servingG : undefined;
  // Salt equivalent wins when both are printed: it is the figure itself, with no ×2.54 step.
  if (label.saltEquivalentG !== null) {
    return { format: serving ? 'salt-per-serving' : 'salt-per-100g', amount: label.saltEquivalentG, unit: 'g', servingG };
  }
  if (label.sodiumMg !== null) {
    return { format: serving ? 'sodium-per-serving' : 'sodium-per-100g', amount: label.sodiumMg, unit: 'mg', servingG };
  }
  return null;
}

/**
 * The response's taste roles as the circle's roles. The circle has salt, sweet and extract only; acid and umami
 * ingredients sit on the circle as extracts (their crest says which). Unknown role names cannot occur after the check.
 */
export function circleRolesFrom(roles: readonly LabelIngredientRole[]): IngredientRole[] {
  const mapped = new Set<IngredientRole>(roles.map((role) => (role === 'salt' || role === 'sweet' ? role : 'extract')));
  return ALL_INGREDIENT_ROLES.filter((role) => mapped.has(role));
}

export interface IngredientSuggestion {
  include: boolean;
  sourceText: string;
  genericName: string;
  roles: IngredientRole[];
  /** Only for extracts. An ingredient nobody recognized keeps the nameless crest; it is never called wrong. */
  crest?: Crest;
  confidence: number;
  evidence: string;
}

export interface LabelDraft {
  /** Whether the salt figures are used at all. */
  useFigures: boolean;
  format: LabelFormat | null;
  amount: number | null;
  unit: LabelUnit;
  servingG: number | null;
  ingredients: IngredientSuggestion[];
  /** The one crest the row gets when its roles include extract. */
  rowCrest: Crest;
  warnings: string[];
  detectedLanguages: string[];
}

/** Everything the confirmation form starts from. Each value stays editable and can be unticked. */
export function draftFromAnalysis(analysis: LabelAnalysisV1): LabelDraft {
  const input = labelInputFromAnalysis(analysis.label);
  const ingredients: IngredientSuggestion[] = analysis.ingredients.map((item) => {
    const roles = circleRolesFrom(item.roles);
    const known = item.crest ?? ingredientDefinitionForName(item.genericName)?.crest;
    return {
      include: true,
      sourceText: item.sourceText,
      genericName: item.genericName,
      roles,
      crest: roles.includes('extract') ? (known && ALL_CRESTS.includes(known) ? known : 'unknown') : undefined,
      confidence: item.confidence,
      evidence: item.evidence,
    };
  });
  // With an unknown basis the printed figure is still offered; only the format is left for the user to choose.
  const { label } = analysis;
  const printed = label.saltEquivalentG !== null ? { amount: label.saltEquivalentG, unit: 'g' as const }
    : label.sodiumMg !== null ? { amount: label.sodiumMg, unit: 'mg' as const } : null;
  return {
    useFigures: input !== null,
    format: input?.format ?? null,
    amount: input?.amount ?? printed?.amount ?? null,
    unit: input?.unit ?? printed?.unit ?? 'g',
    servingG: input?.servingG ?? analysis.label.servingG ?? null,
    ingredients,
    rowCrest: suggestedRowCrest(ingredients),
    warnings: [...analysis.warnings],
    detectedLanguages: [...analysis.detectedLanguages],
  };
}

/** The most confident named crest among the ticked extracts, else the nameless crest. */
export function suggestedRowCrest(ingredients: readonly IngredientSuggestion[]): Crest {
  const named = ingredients
    .filter((item) => item.include && item.crest && item.crest !== 'unknown')
    .sort((a, b) => b.confidence - a.confidence);
  return named[0]?.crest ?? 'unknown';
}

/** The conversion of the draft's figures, or null while the figures are not in use or incomplete. */
export function draftConversion(draft: LabelDraft): LabelConversion | null {
  if (!draft.useFigures || draft.format === null || draft.amount === null) return null;
  return convertLabel({ format: draft.format, amount: draft.amount, unit: draft.unit, servingG: draft.servingG ?? undefined });
}

/** What Apply may change on the one ingredient row. Nothing else is touched. */
export interface LabelPhotoPatch {
  saltPct?: number;
  roles?: IngredientRole[];
  crest?: Crest;
}

export type ApplyResult = { ok: true; patch: LabelPhotoPatch } | { ok: false; reason: 'salt-not-calculated' | 'nothing-selected' };

/** The row patch from what the user confirmed. The salt % still has to pass the app's own salt-% check. */
export function patchFromDraft(draft: LabelDraft): ApplyResult {
  const patch: LabelPhotoPatch = {};
  if (draft.useFigures) {
    const conversion = draftConversion(draft);
    // The same check a typed salt % goes through (parseSaltPct: finite, 0-100).
    // Rounded as the manual form rounds it, so a photo and a typed label give the same stored value.
    const entry = conversion?.ok ? saltPctForEntry(conversion.saltPct) : null;
    const checked = entry === null ? null : parseSaltPct(entry.toFixed(2));
    if (checked === null) return { ok: false, reason: 'salt-not-calculated' };
    patch.saltPct = checked;
  }
  const included = draft.ingredients.filter((item) => item.include);
  if (included.length > 0) {
    const roles = new Set(included.flatMap((item) => item.roles));
    patch.roles = ALL_INGREDIENT_ROLES.filter((role) => roles.has(role));
    if (roles.has('extract')) patch.crest = ALL_CRESTS.includes(draft.rowCrest) ? draft.rowCrest : 'unknown';
  }
  return Object.keys(patch).length > 0 ? { ok: true, patch } : { ok: false, reason: 'nothing-selected' };
}
