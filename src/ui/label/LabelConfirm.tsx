// Confirmation form for a label read from a photo (bedrock-label-reader R2.7). Every value is shown, editable and can be
// unticked. Text from the model is rendered as React text only, never as HTML.

import { useState } from 'react';
import { ALL_CRESTS, ALL_INGREDIENT_ROLES, Crest, IngredientRole } from '../../data/tareIngredients';
import { draftConversion, LabelDraft, patchFromDraft } from '../../engine/labelAnalysis';
import { isServingFormat, isSodiumFormat, LABEL_FORMATS, LABEL_UNITS, LabelFormat, LabelUnit, saltPctForEntry } from '../../engine/labelConversion';
import { parseDecimal } from '../../engine/parseNumber';
import type { LabelStrings } from '../../i18n/labelStrings';
import type { Strings } from '../../i18n/strings';
import { stepText } from '../LabelCalculator';
import { setIngredientCrest, setIngredientRoles, toggleIngredient } from './flow';

const numText = (v: number | null) => (v === null ? '' : String(v));

export function LabelConfirm({ t, s, draft, error, onChange, onApply, onCancel }: {
  t: Strings;
  s: LabelStrings;
  draft: LabelDraft;
  error?: 'salt-not-calculated' | 'nothing-selected';
  onChange: (draft: LabelDraft) => void;
  onApply: () => void;
  onCancel: () => void;
}) {
  const [amountText, setAmountText] = useState(numText(draft.amount));
  const [servingText, setServingText] = useState(numText(draft.servingG));
  const conversion = draftConversion(draft);
  const preview = patchFromDraft(draft);
  const rowRoles = preview.ok ? preview.patch.roles : undefined;
  const setFormat = (format: LabelFormat) => onChange({ ...draft, format, unit: isSodiumFormat(format) ? 'mg' : 'g' });

  return (
    <div className="label-confirm" role="group" aria-label={s.confirmTitle}>
      <h4>{s.confirmTitle}</h4>
      <p className="small">{s.confirmNote}</p>

      <fieldset>
        <legend>{s.figures}</legend>
        <label className="check"><input type="checkbox" checked={draft.useFigures} onChange={(e) => onChange({ ...draft, useFigures: e.target.checked })} /> {s.useFigures}</label>
        {draft.format === null && <p className="small">{draft.amount === null ? s.noFigures : s.pickFormat}</p>}
        <label>{t.labelFormat}
          <select value={draft.format ?? ''} disabled={!draft.useFigures} onChange={(e) => setFormat(e.target.value as LabelFormat)}>
            {draft.format === null && <option value="">—</option>}
            {LABEL_FORMATS.map((f) => <option key={f} value={f}>{t.labelFormats[f]}</option>)}
          </select>
        </label>
        <div className="row">
          <label>{t.labelAmount}
            <input type="text" inputMode="decimal" value={amountText} disabled={!draft.useFigures}
              onChange={(e) => { setAmountText(e.target.value); onChange({ ...draft, amount: parseDecimal(e.target.value) }); }} />
          </label>
          <label>{t.labelUnit}
            <select value={draft.unit} disabled={!draft.useFigures} onChange={(e) => onChange({ ...draft, unit: e.target.value as LabelUnit })}>
              {LABEL_UNITS.map((u) => <option key={u} value={u}>{u}</option>)}
            </select>
          </label>
        </div>
        {draft.format !== null && isServingFormat(draft.format) && <label>{t.labelServing}
          <input type="text" inputMode="decimal" value={servingText} disabled={!draft.useFigures}
            onChange={(e) => { setServingText(e.target.value); onChange({ ...draft, servingG: parseDecimal(e.target.value) }); }} />
        </label>}
        {draft.useFigures && conversion && !conversion.ok && <p>{t.labelReasons[conversion.reason]}</p>}
        {draft.useFigures && conversion?.ok && <>
          <ol className="label-steps small">{conversion.steps.map((step, i) => <li key={i}>{stepText(step, t)}</li>)}</ol>
          <p className="big">{t.labelResult(String(saltPctForEntry(conversion.saltPct)))}</p>
          <p className="small">{t.labelRounded}</p>
        </>}
      </fieldset>

      <fieldset>
        <legend>{s.ingredients}</legend>
        {draft.ingredients.length === 0 && <p className="small">{s.noIngredients}</p>}
        <ul className="label-ingredients">
          {draft.ingredients.map((item, index) => (
            <li key={index} className={item.include ? '' : 'excluded'}>
              <label className="check"><input type="checkbox" checked={item.include} onChange={(e) => onChange(toggleIngredient(draft, index, e.target.checked))} /> <b>{item.genericName}</b></label>
              <p className="small">{s.fromLabel}: {item.sourceText}</p>
              {item.evidence !== '' && <p className="small">{s.evidence}: <q>{item.evidence}</q></p>}
              <p className="small">{s.confidence(String(Math.round(item.confidence * 100)))}</p>
              <div className="circle-role-options">{ALL_INGREDIENT_ROLES.map((role) => (
                <label className="check" key={role}>
                  <input type="checkbox" disabled={!item.include} checked={item.roles.includes(role)}
                    onChange={() => onChange(setIngredientRoles(draft, index, toggleRole(item.roles, role)))} /> {t.circleRoles[role]}
                </label>
              ))}</div>
              {item.roles.includes('extract') && <label>{t.crest}
                <select value={item.crest ?? 'unknown'} disabled={!item.include} onChange={(e) => onChange(setIngredientCrest(draft, index, e.target.value as Crest))}>
                  {ALL_CRESTS.map((crest) => <option key={crest} value={crest}>{t.crestNames[crest]}</option>)}
                </select>
              </label>}
              {item.roles.includes('extract') && (item.crest ?? 'unknown') === 'unknown' && <p className="small">{s.namelessCrest}</p>}
            </li>
          ))}
        </ul>
      </fieldset>

      <fieldset>
        <legend>{s.rowResult}</legend>
        {rowRoles
          ? <p className="small">{s.rowRoles}: {rowRoles.map((role) => t.circleRoles[role]).join(' / ')}</p>
          : <p className="small">{s.rowUnchanged}</p>}
        {rowRoles?.includes('extract') && <label>{s.rowCrest}
          <select value={draft.rowCrest} onChange={(e) => onChange({ ...draft, rowCrest: e.target.value as Crest })}>
            {ALL_CRESTS.map((crest) => <option key={crest} value={crest}>{t.crestNames[crest]}</option>)}
          </select>
        </label>}
      </fieldset>

      {draft.warnings.length > 0 && <div className="small">
        <b>{s.warnings}</b>
        <ul>{draft.warnings.map((w, i) => <li key={i}>{w}</li>)}</ul>
      </div>}
      {draft.detectedLanguages.length > 0 && <p className="small">{s.languages}: {draft.detectedLanguages.join(', ')}</p>}

      {error && <p role="alert">{error === 'salt-not-calculated' ? s.saltNotCalculated : s.nothingSelected}</p>}
      <p className="small">{t.labelNothingYet}</p>
      <div className="row">
        <button type="button" onClick={onApply}>{s.apply}</button>
        <button type="button" onClick={onCancel}>{s.cancel}</button>
      </div>
    </div>
  );
}

const toggleRole = (roles: readonly IngredientRole[], role: IngredientRole): IngredientRole[] =>
  ALL_INGREDIENT_ROLES.filter((r) => (r === role ? !roles.includes(r) : roles.includes(r)));
