import { METHOD } from '../data/methods';
import { PotType, POT_MAX_FILL, Richness } from '../data/constants';
import { STRENGTH_BANDS } from '../data/strength';
import { expectedBrix, levelOf, suggestAfterThin } from '../engine/richness';
import { boneSwapAtH, clampBowlMl, planFromState } from '../store/planFromState';
import { fitsPot, maxFillMl, potCapacityMl } from '../engine/pot';
import { boneKgPerL } from '../engine/batch';
import { hasRichness, recommendedPerL, requiredPotVolumeL, SoupKey, TYPEABLE, validTypedAmount, witchOfSoup } from '../engine/plan';
import { AmountUnit, gramsToUnitText, parseAmountToGrams } from '../engine/parseNumber';
import { NumberField } from './NumberField';
import { chickenPrepLeadMin, Witch6 } from '../engine/timeline';
import { pickedWitches, toggleWitchParts, WITCH_ACCENT, WitchSelect } from './WitchSelect';
import { Icon } from './icons';
import type { CSSProperties } from 'react';
import { AdvancedBatchOptions } from './AdvancedBatchOptions';
import { Strings } from '../i18n/strings';
import { update } from '../store/store';
import { AppState, PlanState } from '../store/types';
import { fmtVolumeL, fmtWeightG } from './format';
import { canSharePot, PORK_BONES, PorkBones, porkBoneKinds } from '../engine/sharedPot';
import { soupName } from './soupName';

const WA_DASHI: readonly SoupKey[] = ['kombu', 'katsuobushi', 'niboshi', 'shellfish'];
const ANIMAL: readonly SoupKey[] = ['chicken_chintan', 'chicken_paitan', 'pork'];

export function setPlan(patch: Partial<PlanState>) {
  update((s) => ({ ...s, plan: { ...s.plan, ...patch } }));
}

type FlowTab = 'plan' | 'cook' | 'tare' | 'bowl';

/** What the app does, in one line and four steps, at the top of the first screen (owner, 2026-12-01). */
function Flow({ t, go }: { t: Strings; go: (tab: Exclude<FlowTab, 'plan'>) => void }) {
  const label: Record<FlowTab, string> = { plan: t.tabPlan, cook: t.tabCook, tare: t.tabTare, bowl: t.tabBowl };
  return (
    <div className="flow">
      <p className="flow-lead">{t.flowLead}</p>
      <ol className="flow-steps">
        {(['plan', 'cook', 'tare', 'bowl'] as const).map((k) => {
          const body = <><Icon name={k} size={20} /><b>{label[k]}</b><small>{t.flowSteps[k]}</small></>;
          return (
            <li key={k}>
              {k === 'plan'
                ? <span className="flow-step on" aria-current="step">{body}</span>
                : <button type="button" className="flow-step" onClick={() => go(k)}>{body}</button>}
            </li>
          );
        })}
      </ol>
    </div>
  );
}

export function PlanView({ t, state, go }: { t: Strings; state: AppState; go: (tab: Exclude<FlowTab, 'plan'>) => void }) {
  const { plan, settings, book } = state;
  const units = settings.units;
  const bowlMl = clampBowlMl(plan.bowlMl);
  const combo = planFromState(state);
  const finishedL = combo.finishedL;
  const hasKombu = plan.parts.some((p) => p.soup === 'kombu');
  const hasInosinate = plan.parts.some((p) => ['chicken_chintan', 'chicken_paitan', 'pork', 'katsuobushi', 'niboshi'].includes(p.soup));
  const noTareRoom = !hasInosinate && combo.soupSalinity.high >= STRENGTH_BANDS[settings.strength].high;
  const hasKatsuo = plan.parts.some((p) => p.soup === 'katsuobushi');
  const showRichness = plan.parts.some((p) => hasRichness(p.soup) || p.soup === 'shellfish');
  const onlyShellfishRich = !plan.parts.some((p) => hasRichness(p.soup));
  const cap = potCapacityMl(plan.pot.diameter, plan.pot.depth);
  const costume = settings.theme === 'costume';
  const soups = plan.parts.map((p) => p.soup);
  const porkBones: PorkBones = plan.porkBones ?? 'pork';
  const waCount = soups.filter((soup) => WA_DASHI.includes(soup)).length;
  const hasAnimal = soups.some((soup) => ANIMAL.includes(soup));
  const shared = combo.sharedPot;
  const bonesText = (kg: number) => {
    const split = porkBoneKinds(porkBones, kg);
    return porkBones === 'pork-beef' ? ` (${t.porkBeefSplit(fmtWeightG(split.porkKg * 1000, units), fmtWeightG(split.beefKg * 1000, units))})` : '';
  };
  const toggleWitch = (w: Witch6) => setPlan({ parts: toggleWitchParts(plan.parts, w) });

  const setPart = (i: number, patch: Partial<{ soup: SoupKey; share: number }>) =>
    setPlan({ parts: plan.parts.map((p, j) => (j === i ? { ...p, ...patch } : p)) });

  const select = <WitchSelect t={t} costume={costume} picked={pickedWitches(plan.parts)} onToggle={toggleWitch} />;
  // No witch picked: there is no broth to plan yet, so only the character select shows.
  if (plan.parts.length === 0) return <section><Flow t={t} go={go} />{select}<p className="small">{t.pickWitchFirst}</p></section>;

  return (
    <section>
      <Flow t={t} go={go} />
      {select}
      {plan.parts.some((p) => witchOfSoup(p.soup) === 'chicken') && (
        <label>{t.chickenStyle}
          <select value={plan.parts.find((p) => witchOfSoup(p.soup) === 'chicken')?.soup} onChange={(e) => {
            const i = plan.parts.findIndex((p) => witchOfSoup(p.soup) === 'chicken');
            setPart(i, { soup: e.target.value as SoupKey });
          }}>
            <option value="chicken_chintan">{t.soups.chicken_chintan}</option>
            <option value="chicken_paitan">{t.soups.chicken_paitan}</option>
          </select>
        </label>
      )}
      {soups.includes('pork') && (
        <label>{t.porkBones}
          <select value={porkBones} onChange={(e) => setPlan({ porkBones: e.target.value as PorkBones })}>
            {PORK_BONES.map((bones) => <option key={bones} value={bones}>{t.porkBonesNames[bones]}</option>)}
          </select>
          {porkBones !== 'pork' && <span className="small">{t.beefSameAsPork}</span>}
        </label>
      )}
      {canSharePot(soups) && (
        <label className="check"><input type="checkbox" checked={plan.sharePot === true} onChange={(e) => setPlan({ sharePot: e.target.checked })} /> {t.sharePot}</label>
      )}
      {soups.includes('pork') && soups.includes('chicken_chintan') && <p className="small">{t.sharedPotNoChintan}</p>}
      {plan.parts.length > 1 && plan.parts.map((p, i) => (
        <label key={p.soup}>{soupName(t, p.soup, porkBones)}: {t.share}
          <input type="number" min={1} value={p.share} onChange={(e) => setPart(i, { share: Math.max(1, +e.target.value) })} />
        </label>
      ))}

      {showRichness && (
        <label>{t.richness}
          <select value={plan.richness} onChange={(e) => setPlan({ richness: e.target.value as Richness })}>
            {(onlyShellfishRich ? (['light', 'standard'] as const) : (['light', 'standard', 'rich'] as const)).map((r) => <option key={r} value={r}>{t[r]}</option>)}
          </select>
        </label>
      )}
      {hasKombu && (
        <label>{t.kombuAmount}
          <NumberField value={validTypedAmount(plan.kombuGPerL) ? String(plan.kombuGPerL) : ''} placeholder={plan.parts.length > 1 ? '10' : '20'}
            parse={(x) => parseAmountToGrams(x, 'g')} onCommit={(v) => setPlan({ kombuGPerL: v })} invalidHint={t.amountInvalid} />
          {plan.kombuGPerL !== null && <button type="button" onClick={() => setPlan({ kombuGPerL: null })}>{t.resetAmount}</button>}
        </label>
      )}
      {hasKatsuo && (
        <KatsuCut t={t} thick={plan.thickCut} onChange={(thickCut) => setPlan({ thickCut })} />
      )}
      <label>{t.bowls}<input type="number" min={1} value={plan.bowls} onChange={(e) => setPlan({ bowls: +e.target.value })} /></label>
      <label>{t.brothPerBowl}<input type="number" min={300} max={400} step={10} value={plan.bowlMl} onChange={(e) => setPlan({ bowlMl: +e.target.value })} /></label>

      <details className="card fold">
        <summary>{t.potTitle}<span className="fold-sub">{t.potSummary(t[plan.pot.type], plan.pot.diameter, plan.pot.depth)}</span></summary>
        {book.tools.pots.length > 0 && (
          <label>{t.savedPots}
            <select value="" onChange={(e) => {
              const pot = book.tools.pots.find((x) => x.id === e.target.value);
              if (pot) setPlan({ pot: { type: pot.type, diameter: pot.diameter, depth: pot.depth, makerLineMl: plan.pot.makerLineMl } });
            }}>
              <option value="">{t.manualPot}</option>
              {book.tools.pots.map((x) => <option key={x.id} value={x.id}>{x.name}</option>)}
            </select>
          </label>
        )}
        <label>{t.potType}
          <select value={plan.pot.type} onChange={(e) => setPlan({ pot: { ...plan.pot, type: e.target.value as PotType } })}>
            {(Object.keys(POT_MAX_FILL) as PotType[]).map((p) => <option key={p} value={p}>{t[p]}</option>)}
          </select>
        </label>
        <label>{t.diameter}<input type="number" min={1} value={plan.pot.diameter} onChange={(e) => setPlan({ pot: { ...plan.pot, diameter: +e.target.value } })} /></label>
        <label>{t.depth}<input type="number" min={1} value={plan.pot.depth} onChange={(e) => setPlan({ pot: { ...plan.pot, depth: +e.target.value } })} /></label>
        {plan.pot.type === 'pressure' && (
          <label>{t.makerLine}
            <input type="number" min={0} value={plan.pot.makerLineMl ?? ''} onChange={(e) => setPlan({ pot: { ...plan.pot, makerLineMl: e.target.value === '' ? null : +e.target.value } })} />
            <span className="small">{t.makerLineHint}</span>
          </label>
        )}
      </details>

      <p className="core-message">{t.moreIsRicher}</p>
      {/* The combo name is on the team line above; this card leads with the amount (owner, 2026-12-01). */}
      <div className="card summary">
        <p className="stat"><span>{t.finished}</span><b>{fmtVolumeL(finishedL, units)}</b></p>
        {combo.synergy === 'strong' && <p className="small">{t.synergyStrong}</p>}
        {combo.synergy === 'light' && <p className="small">{t.synergyLight}</p>}
        {hasAnimal && waCount > 0 && <p className="small">{t.animalWaSeparate}</p>}
        {waCount > 1 && <p className="small">{t.waDashiStock}</p>}
        {/* Owner decision 2026-11-24: plain guidance, never green and never "use less shellfish". */}
        {noTareRoom && <div className="plain-note">
          <p>{t.noTarePlan}</p>
          <p className="small">{t.addInosinate}</p>
          {!hasKombu && <p className="small">{settings.useUmamiProducts ? t.addGlutamate : t.addGlutamateDried}</p>}
        </div>}
      </div>

      {shared && (() => {
        const fit = fitsPot(plan.pot.type, cap, shared.requiredPotVolumeL * 1000, plan.pot.makerLineMl);
        return (
          <div className="card shared-pot part" style={{ '--accent': WITCH_ACCENT.pork } as CSSProperties}>
            <h3>{t.sharedPotTitle} ({fmtVolumeL(shared.finishedL, units)})</h3>
            <p>{shared.chickenInAfterMin > 0 ? t.chickenInAfter(t.fmtDuration(shared.chickenInAfterMin)) : t.chickenInAtStart}</p>
            <p className="small">{t.chickenTimeGuide}</p>
            <p>{t.porkBonesNames[porkBones]}: <b>{fmtWeightG(shared.porkKg * 1000, units)}</b>{bonesText(shared.porkKg)}</p>
            <p>{t.chickenBones}: <b>{fmtWeightG(shared.chickenKg * 1000, units)}</b></p>
            <p className="small">{t.chickenPrepFirst(t.fmtDuration(chickenPrepLeadMin(plan.advanced?.chickenPreCook, shared.chickenKg)))}</p>
            <p>{t.startWater}: <b>{fmtVolumeL(shared.startWaterL, units)}</b></p>
            <p>{t.chickenWater}: <b>{fmtVolumeL(shared.chickenWaterL, units)}</b></p>
            <p>{t.needVolume}: <b>{fmtVolumeL(shared.requiredPotVolumeL, units)}</b></p>
            <p className="small">{t.coverNote}</p>
            <p className="small">{fit.fits ? t.fits : fit.suggestion === 'two-batches' ? t.twoBatches : t.largerPot}
              {' '}({fmtVolumeL(maxFillMl(plan.pot.type, cap, plan.pot.makerLineMl) / 1000, units)})</p>
            <button className="primary" onClick={() => {
              update((s) => ({ ...s, cook: { soup: 'pork', index: 0, timerStartedAt: null, everyH: null } }));
              go('cook');
            }}>{t.goCook}</button>
          </div>
        );
      })()}

      {combo.parts.map((part) => {
        const ing = part.plan.ingredient;
        const inShared = shared?.soups.includes(part.soup) ?? false;
        // Blended niboshi: water just covers it and the grams are the cook's own (owner, 2026-12-01).
        const blend = part.plan.waterToCover === true;
        // Bone swap (owner, 2026-12-01): the new bones weigh the same as the first.
        const swapH = boneSwapAtH(state, part.soup);
        const need = requiredPotVolumeL(part.plan);
        const fit = fitsPot(plan.pot.type, cap, need * 1000, plan.pot.makerLineMl);
        return (
          <div className="card part" key={part.soup} style={{ '--accent': WITCH_ACCENT[witchOfSoup(part.soup)] } as CSSProperties}>
            <h3>{soupName(t, part.soup, porkBones)}{combo.parts.length > 1 ? ` (${fmtVolumeL(part.finishedL, units)})` : ''}</h3>
            <p>{ing.kind === 'bones' ? t.bones : ing.kind === 'shellfish' ? t.shellOn : t.dashiMat}:{' '}
              <b>{fmtWeightG(ing.kind === 'dashi' ? ing.g : ing.kg * 1000, units)}</b>{part.soup === 'pork' && ing.kind === 'bones' ? bonesText(ing.kg) : ''}</p>
            {swapH && ing.kind === 'bones' && <p>{t.swapBonesLine(swapH)}: <b>{fmtWeightG(ing.kg * 1000, units)}</b></p>}
            {blend ? <>
              <p>{t.startWater}: <b>{t.waterToCover}</b></p>
              <p className="small">{t.blendTarget(fmtVolumeL(part.finishedL, units))}</p>
            </> : inShared ? <p className="small">{t.inSharedPot}</p> : <>
              <p>{t.startWater}: <b>{fmtVolumeL(part.plan.waterL, units)}</b></p>
              <p>{t.needVolume}: <b>{fmtVolumeL(need, units)}</b></p>
            </>}
            {TYPEABLE.includes(part.soup) && (
              <AmountInput t={t} units={units} soup={part.soup} grams={ing.kind === 'dashi' ? ing.g : ing.kg * 1000} typed={part.plan.typed}
                onChange={(g) => setPlan({ amountsG: { ...(plan.amountsG ?? {}), [part.soup]: g } })}
                onReset={() => {
                  const next = { ...(plan.amountsG ?? {}) }; delete next[part.soup];
                  setPlan({ amountsG: next, ...(part.soup === 'niboshi' && plan.advanced ? { advanced: { ...plan.advanced, niboshiSecondG: 0 } } : {}), ...(part.soup === 'kombu' && plan.advanced ? { advanced: { ...plan.advanced, kombuReplacementAmountsG: [] } } : {}) });
                }} />
            )}
            {TYPEABLE.includes(part.soup) && !blend && (
              <RichnessInfo t={t} units={units} soup={part.soup} perL={part.plan.perL} kg={ing.kind === 'dashi' ? null : ing.kg}
                richness={plan.richness} typed={part.plan.typed} bowlMl={bowlMl} />
            )}
            {(() => {
              const last = book.sessions.find((x) => x.soup === part.soup);
              const recommended = recommendedPerL(part.soup, plan.richness, book.overrides, plan.parts.length > 1);
              const next = last?.body === 'thin' && last.usedPerL ? suggestAfterThin(last.usedPerL, recommended) : null;
              if (blend || !next || !last?.usedPerL || !TYPEABLE.includes(part.soup)) return null;
              const perLText = (v: number) => (ing.kind === 'dashi' ? fmtWeightG(v, units) : fmtWeightG(v * 1000, units));
              return (
                <div className="card">
                  <p className="small">{t.thinLastTime(perLText(last.usedPerL), perLText(next))}</p>
                  <button onClick={() => setPlan({ amountsG: { ...(plan.amountsG ?? {}), [part.soup]: next * part.finishedL * (ing.kind === 'dashi' ? 1 : 1000) } })}>{t.useSuggestion}</button>
                </div>
              );
            })()}
            {ing.kind === 'bones' && !inShared && <p className="small">{t.coverNote}</p>}
            {part.kombuTooStrong && <p>{t.kombuWarn}</p>}
            {!inShared && <>
              {!blend && <p className="small">{fit.fits ? t.fits : fit.suggestion === 'two-batches' ? t.twoBatches : t.largerPot}
                {' '}({fmtVolumeL(maxFillMl(plan.pot.type, cap, plan.pot.makerLineMl) / 1000, units)})</p>}
              <button className="primary" onClick={() => {
                update((s) => ({ ...s, cook: { soup: part.soup, index: 0, timerStartedAt: null, everyH: null } }));
                go('cook');
              }}>{t.goCook}</button>
            </>}
          </div>
        );
      })}
      {plan.pot.type === 'pressure' && <p className="small">{t.pressureNote}</p>}
      {plan.parts.length > 1 && <><p className="small">{t.noFixedRatio}</p><p className="small">{t.comboWays}</p></>}
      <AdvancedBatchOptions t={t} state={state} />
      <p className="small">{t.tip}</p>
    </section>
  );
}


const isHeavy = (soup: SoupKey) => soup === 'chicken_chintan' || soup === 'chicken_paitan' || soup === 'pork' || soup === 'shellfish';

/** The amount, typed in display units and stored in g. No upper cap (brief 7.4). */
function AmountInput({ t, units, soup, grams, typed, onChange, onReset }: {
  t: Strings; units: 'metric' | 'us'; soup: SoupKey; grams: number; typed: boolean; onChange: (g: number) => void; onReset: () => void;
}) {
  const heavy = isHeavy(soup);
  const unit: AmountUnit = units === 'us' ? (heavy ? 'lb' : 'oz') : heavy ? 'kg' : 'g';
  return (
    <label>{t.amountLabel(unit)}
      <NumberField value={gramsToUnitText(grams, unit)} parse={(x) => parseAmountToGrams(x, unit)} onCommit={onChange} invalidHint={t.amountInvalid} />
      <span className="small">{t.amountHint}</span>
      {typed && <button type="button" onClick={onReset}>{t.resetAmount}</button>}
    </label>
  );
}

/** Where the amount sits: per liter, level, expected Brix, and the volume at the chosen level. */
function RichnessInfo({ t, units, soup, perL, kg, richness, typed, bowlMl }: {
  t: Strings; units: 'metric' | 'us'; soup: SoupKey; perL: number; kg: number | null; richness: Richness; typed: boolean; bowlMl: number;
}) {
  const level = levelOf(soup, perL);
  const brix = expectedBrix(soup, perL);
  const perLText = kg === null ? fmtWeightG(perL, units) : fmtWeightG(perL * 1000, units);
  const bone = soup === 'chicken_chintan' || soup === 'chicken_paitan' || soup === 'pork';
  const atLevelL = typed && bone && kg !== null ? kg / boneKgPerL(soup, richness) : null;
  return (
    <div className="small">
      <p>{t.perLiterNow(perLText)}</p>
      {level && <p>{t.levelNow(t.levelNames[level])}</p>}
      {brix !== null && <p>{t.expectedBrixText(brix.toFixed(1))}</p>}
      {atLevelL !== null && (
        <p>{t.volumeAtLevel(t.levelNames[soup === 'chicken_chintan' ? 'standard' : richness], fmtVolumeL(atLevelL, units), Math.floor((atLevelL * 1000) / bowlMl))}</p>
      )}
    </div>
  );
}

/**
 * Owner, 2026-11-30: thin flakes go into boiling water and the heat goes off before it boils again; thick-cut flakes
 * go in, stay 5 minutes on low heat, and steep off the heat until the broth cools. The cut is a plain choice with its
 * method, on the Plan tab and before cooking starts.
 */
export function KatsuCut({ t, thick, onChange, disabled }: { t: Strings; thick: boolean; onChange: (thick: boolean) => void; disabled?: boolean }) {
  return (
    <label>{t.katsuCut}
      <select disabled={disabled} value={thick ? 'thick' : 'thin'} onChange={(e) => onChange(e.target.value === 'thick')}>
        <option value="thin">{t.katsuCuts.thin(METHOD.katsuobushi.thinMin)}</option>
        <option value="thick">{t.katsuCuts.thick(METHOD.katsuobushi.thickLowMin)}</option>
      </select>
    </label>
  );
}
