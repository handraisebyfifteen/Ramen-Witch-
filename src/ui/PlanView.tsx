import { PotType, POT_MAX_FILL, Richness } from '../data/constants';
import { comboName, planCombo } from '../engine/combo';
import { fitsPot, maxFillMl, potCapacityMl } from '../engine/pot';
import { hasRichness, requiredPotVolumeL, SOUP_KEYS, SoupKey } from '../engine/plan';
import { Strings } from '../i18n/strings';
import { update } from '../store/store';
import { AppState, PlanState } from '../store/types';
import { fmtVolumeL, fmtWeightG } from './format';

const clamp = (v: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, v));

export function setPlan(patch: Partial<PlanState>) {
  update((s) => ({ ...s, plan: { ...s.plan, ...patch } }));
}

export function PlanView({ t, state, go }: { t: Strings; state: AppState; go: (tab: 'cook') => void }) {
  const { plan, settings, book } = state;
  const units = settings.units;
  const bowlMl = clamp(plan.bowlMl, 300, 400);
  const bowls = Math.max(1, Math.round(plan.bowls));
  const finishedL = (bowls * bowlMl) / 1000;
  const combo = planCombo(plan.parts, plan.richness, finishedL, {
    overrides: book.overrides,
    kombuGPerL: plan.kombuGPerL ?? undefined,
  });
  const hasKombu = plan.parts.some((p) => p.soup === 'kombu');
  const hasKatsuo = plan.parts.some((p) => p.soup === 'katsuobushi');
  const showRichness = plan.parts.some((p) => hasRichness(p.soup) || p.soup === 'shellfish');
  const onlyShellfishRich = !plan.parts.some((p) => hasRichness(p.soup));
  const cap = potCapacityMl(plan.pot.diameter, plan.pot.depth);
  const free = SOUP_KEYS.filter((k) => !plan.parts.some((p) => p.soup === k));

  const setPart = (i: number, patch: Partial<{ soup: SoupKey; share: number }>) =>
    setPlan({ parts: plan.parts.map((p, j) => (j === i ? { ...p, ...patch } : p)) });

  return (
    <section>
      {plan.parts.map((p, i) => (
        <div key={i} className="row">
          <select value={p.soup} onChange={(e) => setPart(i, { soup: e.target.value as SoupKey })}>
            {SOUP_KEYS.filter((k) => k === p.soup || free.includes(k)).map((k) => <option key={k} value={k}>{t.soups[k]}</option>)}
          </select>
          {plan.parts.length > 1 && (
            <>
              <input aria-label={t.share} type="number" min={1} value={p.share} onChange={(e) => setPart(i, { share: Math.max(1, +e.target.value) })} />
              <button onClick={() => setPlan({ parts: plan.parts.filter((_, j) => j !== i) })}>{t.remove}</button>
            </>
          )}
        </div>
      ))}
      {free.length > 0 && (
        <button onClick={() => setPlan({ parts: [...plan.parts, { soup: free[0], share: 1 }] })}>+ {t.addWitch}</button>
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
          <input type="number" min={0} value={plan.kombuGPerL ?? ''} placeholder={plan.parts.length > 1 ? '10' : '20'}
            onChange={(e) => setPlan({ kombuGPerL: e.target.value === '' ? null : +e.target.value })} />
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

      <div className="card">
        <h3>{t.comboNames[comboName(plan.parts.length)]}</h3>
        {combo.synergy === 'strong' && <p className="small">{t.synergyStrong}</p>}
        {combo.synergy === 'light' && <p className="small">{t.synergyLight}</p>}
        <p>{t.finished}: <b>{fmtVolumeL(finishedL, units)}</b></p>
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
      {plan.parts.length > 1 && <><p className="small">{t.blendTip}</p><p className="small">{t.comboWays}</p></>}
      <p className="small">{t.tip}</p>
    </section>
  );
}

