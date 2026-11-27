import { PotType, POT_MAX_FILL, Richness } from '../data/constants';
import { STRENGTH_BANDS } from '../data/strength';
import { comboName } from '../engine/combo';
import { expectedBrix, levelOf, suggestAfterThin } from '../engine/richness';
import { clampBowlMl, planFromState } from '../store/planFromState';
import { fitsPot, maxFillMl, potCapacityMl } from '../engine/pot';
import { boneKgPerL } from '../engine/batch';
import { hasRichness, recommendedPerL, requiredPotVolumeL, SoupKey, TYPEABLE, validTypedAmount, witchOfSoup } from '../engine/plan';
import { AmountUnit, gramsToUnitText, parseAmountToGrams } from '../engine/parseNumber';
import { NumberField } from './NumberField';
import { Witch6 } from '../engine/timeline';
import { GroupImage, WitchImage } from './art';
import { AdvancedBatchOptions } from './AdvancedBatchOptions';
import { Strings } from '../i18n/strings';
import { update } from '../store/store';
import { AppState, PlanState } from '../store/types';
import { fmtVolumeL, fmtWeightG } from './format';

const WITCHES: Witch6[] = ['katsuobushi', 'chicken', 'pork', 'kombu', 'shellfish', 'niboshi'];

export function setPlan(patch: Partial<PlanState>) {
  update((s) => ({ ...s, plan: { ...s.plan, ...patch } }));
}

export function PlanView({ t, state, go }: { t: Strings; state: AppState; go: (tab: 'cook') => void }) {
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
  const toggleWitch = (w: Witch6) => {
    const has = plan.parts.some((p) => witchOfSoup(p.soup) === w);
    if (has) {
      if (plan.parts.length > 1) setPlan({ parts: plan.parts.filter((p) => witchOfSoup(p.soup) !== w) });
    } else {
      setPlan({ parts: [...plan.parts, { soup: w === 'chicken' ? 'chicken_chintan' : (w as SoupKey), share: 1 }] });
    }
  };

  const setPart = (i: number, patch: Partial<{ soup: SoupKey; share: number }>) =>
    setPlan({ parts: plan.parts.map((p, j) => (j === i ? { ...p, ...patch } : p)) });

  return (
    <section>
      <GroupImage t={t} costume={costume} />
      <h3>{t.pickWitches}</h3>
      <div className="witch-cards">
        {WITCHES.map((w) => {
          const on = plan.parts.some((p) => witchOfSoup(p.soup) === w);
          return (
            <button key={w} type="button" aria-pressed={on} className={`witch-card ${on ? 'on' : ''}`} onClick={() => toggleWitch(w)}>
              <WitchImage witch={w} t={t} costume={costume} mode="portrait" size={88} />
              <span>{t.witches[w]}</span>
            </button>
          );
        })}
      </div>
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
      {plan.parts.length > 1 && plan.parts.map((p, i) => (
        <label key={p.soup}>{t.soups[p.soup]}: {t.share}
          <input type="number" min={1} value={p.share} onChange={(e) => setPart(i, { share: Math.max(1, +e.target.value) })} />
        </label>
      ))}
      {plan.parts.length > 1 && costume && (
        <div className="combo-strip" aria-label={t.comboNames[comboName(plan.parts.length)]}>
          {plan.parts.map((p) => <WitchImage key={p.soup} witch={witchOfSoup(p.soup)} t={t} costume mode="figure" size={72} lazy decorative />)}
        </div>
      )}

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
        <label className="check"><input type="checkbox" checked={plan.thickCut} onChange={(e) => setPlan({ thickCut: e.target.checked })} /> {t.thickCut}</label>
      )}
      <label>{t.bowls}<input type="number" min={1} value={plan.bowls} onChange={(e) => setPlan({ bowls: +e.target.value })} /></label>
      <label>{t.brothPerBowl}<input type="number" min={300} max={400} step={10} value={plan.bowlMl} onChange={(e) => setPlan({ bowlMl: +e.target.value })} /></label>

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

      <p className="core-message">{t.moreIsRicher}</p>
      <div className="card">
        <h3>{t.comboNames[comboName(plan.parts.length)]}</h3>
        {combo.synergy === 'strong' && <p className="small">{t.synergyStrong}</p>}
        {combo.synergy === 'light' && <p className="small">{t.synergyLight}</p>}
        <p>{t.finished}: <b>{fmtVolumeL(finishedL, units)}</b></p>
        {/* Owner decision 2026-11-24: plain guidance, never green and never "use less shellfish". */}
        {noTareRoom && <div className="plain-note">
          <p>{t.noTarePlan}</p>
          <p className="small">{t.addInosinate}</p>
          {!hasKombu && <p className="small">{settings.useUmamiProducts ? t.addGlutamate : t.addGlutamateDried}</p>}
        </div>}
      </div>

      {combo.parts.map((part) => {
        const ing = part.plan.ingredient;
        const need = requiredPotVolumeL(part.plan);
        const fit = fitsPot(plan.pot.type, cap, need * 1000, plan.pot.makerLineMl);
        return (
          <div className="card" key={part.soup}>
            <h3>{t.soups[part.soup]}{combo.parts.length > 1 ? ` (${fmtVolumeL(part.finishedL, units)})` : ''}</h3>
            <p>{ing.kind === 'bones' ? t.bones : ing.kind === 'shellfish' ? t.shellOn : t.dashiMat}:{' '}
              <b>{fmtWeightG(ing.kind === 'dashi' ? ing.g : ing.kg * 1000, units)}</b></p>
            <p>{t.startWater}: <b>{fmtVolumeL(part.plan.waterL, units)}</b></p>
            <p>{t.needVolume}: <b>{fmtVolumeL(need, units)}</b></p>
            {TYPEABLE.includes(part.soup) && (
              <AmountInput t={t} units={units} soup={part.soup} grams={ing.kind === 'dashi' ? ing.g : ing.kg * 1000} typed={part.plan.typed}
                onChange={(g) => setPlan({ amountsG: { ...(plan.amountsG ?? {}), [part.soup]: g } })}
                onReset={() => {
                  const next = { ...(plan.amountsG ?? {}) }; delete next[part.soup];
                  setPlan({ amountsG: next, ...(part.soup === 'niboshi' && plan.advanced ? { advanced: { ...plan.advanced, niboshiSecondG: 0 } } : {}), ...(part.soup === 'kombu' && plan.advanced ? { advanced: { ...plan.advanced, kombuReplacementAmountsG: [] } } : {}) });
                }} />
            )}
            {TYPEABLE.includes(part.soup) && (
              <RichnessInfo t={t} units={units} soup={part.soup} perL={part.plan.perL} kg={ing.kind === 'dashi' ? null : ing.kg}
                richness={plan.richness} typed={part.plan.typed} bowlMl={bowlMl} />
            )}
            {(() => {
              const last = book.sessions.find((x) => x.soup === part.soup);
              const recommended = recommendedPerL(part.soup, plan.richness, book.overrides, plan.parts.length > 1);
              const next = last?.body === 'thin' && last.usedPerL ? suggestAfterThin(last.usedPerL, recommended) : null;
              if (!next || !last?.usedPerL || !TYPEABLE.includes(part.soup)) return null;
              const perLText = (v: number) => (ing.kind === 'dashi' ? fmtWeightG(v, units) : fmtWeightG(v * 1000, units));
              return (
                <div className="card">
                  <p className="small">{t.thinLastTime(perLText(last.usedPerL), perLText(next))}</p>
                  <button onClick={() => setPlan({ amountsG: { ...(plan.amountsG ?? {}), [part.soup]: next * part.finishedL * (ing.kind === 'dashi' ? 1 : 1000) } })}>{t.useSuggestion}</button>
                </div>
              );
            })()}
            {ing.kind === 'bones' && <p className="small">{t.coverNote}</p>}
            {part.kombuTooStrong && <p>{t.kombuWarn}</p>}
            <p className="small">{fit.fits ? t.fits : fit.suggestion === 'two-batches' ? t.twoBatches : t.largerPot}
              {' '}({fmtVolumeL(maxFillMl(plan.pot.type, cap, plan.pot.makerLineMl) / 1000, units)})</p>
            <button onClick={() => {
              update((s) => ({ ...s, cook: { soup: part.soup, index: 0, timerStartedAt: null } }));
              go('cook');
            }}>{t.goCook}</button>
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
