import { createContext, ReactNode, useContext, useState } from 'react';
import { convertLabel, isServingFormat, isSodiumFormat, LABEL_FORMATS, LabelConversion, LabelFormat, LabelInput, LabelStep, LabelUnit, LABEL_UNITS, saltPctForEntry } from '../engine/labelConversion';
import { parseDecimal } from '../engine/parseNumber';
import { Strings } from '../i18n/strings';
import { ALL_CRESTS, ALL_INGREDIENT_ROLES, Crest, IngredientRole } from '../data/tareIngredients';

/**
 * Values read from a photo of the label. They only fill the form: the user still sees every value and the formula,
 * and nothing is stored until they tap Apply (bedrock-label-reader R2.7).
 */
export interface LabelReading {
  format?: LabelFormat;
  amount?: number;
  unit?: LabelUnit;
  servingG?: number;
}

/** A photo result the user has already confirmed in the photo flow's own review screen. */
export interface LabelPhotoPatch {
  saltPct?: number;
  roles?: IngredientRole[];
  crest?: Crest;
}

/** What the photo flow can do to the form it sits in. */
export interface LabelPhotoSlotApi {
  /** Put values read from the photo into this form. The user still checks them and taps Apply. */
  fill: (reading: LabelReading) => void;
  /**
   * Apply a confirmed photo result to the row this form belongs to (salt %, roles, crest), then close the form.
   * The patch is checked again here; a value outside the allowed range or list makes the whole call do nothing.
   */
  apply: (patch: LabelPhotoPatch) => void;
  /** The photo read failed or was declined: empty the manual form, show it again and keep it open. */
  manualFallback: () => void;
  /**
   * True while the photo flow shows its own screens (consent, crop, sending, confirm): the manual fields, result and
   * Apply/Cancel are hidden so the form has one Apply. False again on cancel, failure or after apply.
   */
  setPhotoActive: (active: boolean) => void;
}

/**
 * Slot for the photo reader (bedrock-label-reader task 7). It renders its own button and consent/crop/upload/confirm
 * flow inside this form. Pass it as the `onReadPhoto` prop, or once for every form with
 * `<LabelPhotoSlot.Provider value={(api) => ...}>`. Without either, the form shows no photo button.
 */
export type LabelPhotoSlotRender = (api: LabelPhotoSlotApi) => ReactNode;
export const LabelPhotoSlot = createContext<LabelPhotoSlotRender | null>(null);

/** Untrusted input check for a photo patch (R5.4): salt % finite 0-100, known roles and crest only. Null if anything is off. */
export function checkPhotoPatch(patch: unknown): LabelPhotoPatch | null {
  if (typeof patch !== 'object' || patch === null || Array.isArray(patch)) return null;
  const p = patch as Record<string, unknown>;
  const out: LabelPhotoPatch = {};
  if (p.saltPct !== undefined) {
    if (typeof p.saltPct !== 'number' || !Number.isFinite(p.saltPct) || p.saltPct < 0 || p.saltPct > 100) return null;
    out.saltPct = p.saltPct;
  }
  if (p.roles !== undefined) {
    if (!Array.isArray(p.roles) || !p.roles.every((r) => ALL_INGREDIENT_ROLES.includes(r as IngredientRole))) return null;
    out.roles = [...new Set(p.roles as IngredientRole[])];
  }
  if (p.crest !== undefined) {
    if (!ALL_CRESTS.includes(p.crest as Crest)) return null;
    out.crest = p.crest as Crest;
  }
  return Object.keys(out).length > 0 ? out : null;
}

const decimals = (v: number, max = 3) => String(Number(v.toFixed(max)));

/** One calculation line in the app language. */
export function stepText(step: LabelStep, t: Strings): string {
  switch (step.kind) {
    case 'label-amount': return t.labelStep.amount(t.labelNutrients[step.nutrient], decimals(step.amount), step.unit, t.labelBases[step.basis]);
    case 'serving': return t.labelStep.serving(decimals(step.servingG));
    case 'mg-to-g': return t.labelStep.mgToG(decimals(step.mg), decimals(step.g, 4));
    case 'sodium-to-salt': return t.labelStep.sodiumToSalt(decimals(step.sodiumG, 4), decimals(step.saltG, 4));
    case 'salt-pct-per-100g': return t.labelStep.per100g(decimals(step.saltG, 4), decimals(step.saltPct, 4));
    case 'salt-pct-per-serving': return t.labelStep.perServing(decimals(step.saltG, 4), decimals(step.servingG), decimals(step.saltPct, 4));
  }
}

export interface LabelFormState {
  format: LabelFormat;
  unit: LabelUnit;
  amountText: string;
  servingText: string;
}

const defaultUnit = (format: LabelFormat): LabelUnit => (isSodiumFormat(format) ? 'mg' : 'g');

export function initialLabelForm(reading?: LabelReading): LabelFormState {
  const format = reading?.format && LABEL_FORMATS.includes(reading.format) ? reading.format : 'salt-per-100g';
  return {
    format,
    unit: reading?.unit && LABEL_UNITS.includes(reading.unit) ? reading.unit : defaultUnit(format),
    amountText: reading?.amount !== undefined && Number.isFinite(reading.amount) ? String(reading.amount) : '',
    servingText: reading?.servingG !== undefined && Number.isFinite(reading.servingG) ? String(reading.servingG) : '',
  };
}

/** The form's input to `convertLabel`. Text that is not a number becomes NaN so it is "not calculated", never 0. */
export function labelInputOf(form: LabelFormState): LabelInput {
  const amount = parseDecimal(form.amountText) ?? Number.NaN;
  const serving = parseDecimal(form.servingText);
  return { format: form.format, unit: form.unit, amount, servingG: serving ?? undefined };
}

/** What the form shows: nothing yet, a reason, or the result with its steps and the exact value Apply would put in. */
export function labelFormView(form: LabelFormState): { state: 'empty' } | { state: 'result'; result: LabelConversion; applyPct: number | null } {
  if (form.amountText.trim() === '') return { state: 'empty' };
  const result = convertLabel(labelInputOf(form));
  return { state: 'result', result, applyPct: result.ok ? saltPctForEntry(result.saltPct) : null };
}

export function LabelCalculator({ t, onApply, onPhotoApply, onCancel, onReadPhoto, initial, note }: {
  t: Strings;
  /** Called only from the Apply button, with the rounded salt % shown in the form. */
  onApply: (saltPct: number, input?: LabelInput) => void;
  /** A confirmed photo result for the row. Without it, only a photo salt % is used, through `onApply`. */
  onPhotoApply?: (patch: LabelPhotoPatch) => void;
  onCancel: () => void;
  /** Photo reader slot (see `LabelPhotoSlotRender`). Falls back to the `LabelPhotoSlot` context. */
  onReadPhoto?: LabelPhotoSlotRender;
  initial?: LabelReading;
  /** Extra line under the title, for example why the form opened by itself. */
  note?: string;
}) {
  const [form, setForm] = useState<LabelFormState>(() => initialLabelForm(initial));
  const [photoActive, setPhotoActive] = useState(false);
  const contextSlot = useContext(LabelPhotoSlot);
  const photoSlot = onReadPhoto ?? contextSlot;
  const view = labelFormView(form);
  // A photo reading replaces only the values it has; the rest of the form stays as the user left it.
  const fill = (reading: LabelReading) => setForm((current) => {
    const next = initialLabelForm({ ...reading, format: reading.format ?? current.format });
    return {
      format: next.format,
      unit: reading.unit !== undefined || reading.format !== undefined ? next.unit : current.unit,
      amountText: reading.amount !== undefined ? next.amountText : current.amountText,
      servingText: reading.servingG !== undefined ? next.servingText : current.servingText,
    };
  });
  const photoApi: LabelPhotoSlotApi = {
    fill,
    apply: (patch) => {
      const checked = checkPhotoPatch(patch);
      if (!checked) return;
      if (onPhotoApply) onPhotoApply(checked);
      else if (checked.saltPct !== undefined) onApply(checked.saltPct);
    },
    manualFallback: () => { setForm(initialLabelForm()); setPhotoActive(false); },
    setPhotoActive,
  };
  const serving = isServingFormat(form.format);
  return (
    <div className="label-calc" role="group" aria-label={t.labelCalcTitle}>
      <h4>{t.labelCalcTitle}</h4>
      {note && <p className="small">{note}</p>}
      {photoSlot && <div className="label-photo-slot">{photoSlot(photoApi)}</div>}
      {!photoActive && <>
        <label>{t.labelFormat}
          <select value={form.format} onChange={(e) => {
            const format = e.target.value as LabelFormat;
            setForm({ ...form, format, unit: defaultUnit(format) });
          }}>
            {LABEL_FORMATS.map((f) => <option key={f} value={f}>{t.labelFormats[f]}</option>)}
          </select>
        </label>
        <div className="row">
          <label>{t.labelAmount}
            <input type="text" inputMode="decimal" value={form.amountText} onChange={(e) => setForm({ ...form, amountText: e.target.value })} />
          </label>
          <label>{t.labelUnit}
            <select value={form.unit} onChange={(e) => setForm({ ...form, unit: e.target.value as LabelUnit })}>
              {LABEL_UNITS.map((u) => <option key={u} value={u}>{u}</option>)}
            </select>
          </label>
        </div>
        {serving && <label>{t.labelServing}
          <input type="text" inputMode="decimal" value={form.servingText} onChange={(e) => setForm({ ...form, servingText: e.target.value })} />
        </label>}
        <div className="label-calc-result" aria-live="polite">
          {view.state === 'empty' && <p className="small">{t.labelEnterAmount}</p>}
          {view.state === 'result' && !view.result.ok && <p>{t.labelReasons[view.result.reason]}</p>}
          {view.state === 'result' && view.result.ok && <>
            <ol className="label-steps small">{view.result.steps.map((step, i) => <li key={i}>{stepText(step, t)}</li>)}</ol>
            <p className="big">{t.labelResult(String(view.applyPct))}</p>
            <p className="small">{t.labelRounded}</p>
          </>}
        </div>
        <p className="small">{t.labelNothingYet}</p>
        <div className="row">
          <button type="button" disabled={view.state !== 'result' || view.applyPct === null}
            onClick={() => { if (view.state === 'result' && view.applyPct !== null) onApply(view.applyPct, labelInputOf(form)); }}>{t.labelApply}</button>
          <button type="button" onClick={onCancel}>{t.labelCancel}</button>
        </div>
      </>}
    </div>
  );
}
