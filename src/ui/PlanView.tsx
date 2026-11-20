import { PotType, POT_MAX_FILL, Richness } from '../data/constants';
import { comboName, planCombo } from '../engine/combo';
import { fitsPot, maxFillMl, potCapacityMl } from '../engine/pot';
import { hasRichness, requiredPotVolumeL, SoupKey, witchOfSoup } from '../engine/plan';
import { Witch6 } from '../engine/timeline';
import { GroupImage, WitchImage } from './art';
import { Strings } from '../i18n/strings';
import { update } from '../store/store';
import { AppState, PlanState } from '../store/types';
import { fmtVolumeL, fmtWeightG } from './format';

const WITCHES: Witch6[] = ['katsuobushi', 'chicken', 'pork', 'kombu', 'shellfish', 'niboshi'];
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

