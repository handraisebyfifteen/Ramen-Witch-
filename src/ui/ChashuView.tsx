import { useState } from 'react';
import { NIBUTA_BROTH_MIN, NIBUTA_TARE_MIN } from '../data/methods';
import { HeatLine, REGIONS, regionRule, RegionId } from '../data/regions';
import { chashuTareSaltPct, lineMet, Shape } from '../engine/chashu';
import { meatRegionLines, meatWaterBathPlan } from '../engine/meatChashu';
import { Strings } from '../i18n/strings';
import { regionGuess, uid, update } from '../store/store';
import { AppState, ChashuPage, TarePage } from '../store/types';
import { cToF } from '../engine/units';
import { parseLiquidRows } from '../engine/parseNumber';
import { TareType } from '../data/constants';
import { Say } from './art';

type Method = ChashuPage['method'];
/** Owner, 2026-11-30: the chashu screen offers pork and beef. Chicken is taken off (the method names are pork's). */
type ChashuMeat = 'pork' | 'beef';
/** Beef is roast only (owner, 2026-11-30): no braise, and always one block. */
const METHODS: Record<ChashuMeat, Method[]> = { pork: ['nibuta', 'lowtemp', 'yakibuta'], beef: ['lowtemp', 'yakibuta'] };
const REST_REGIONS: RegionId[] = ['US', 'AU'];

function fmtLine(l: HeatLine, t: Strings, us: boolean, rest: boolean): string {
  const temp = us ? `${cToF(l.tempC).toFixed(0)}°F (${l.tempC}°C)` : `${l.tempC}°C`;
  if (l.holdSec === 0) return temp;
  const dur = l.holdSec >= 60 ? `${l.holdSec / 60} ${t.minutes}` : `${l.holdSec} ${t.sec}`;
  return rest ? `${temp}, ${t.restNote} ${dur}` : `${temp} ${dur}`;
}

export function ChashuView({ t, state, initialMeat = 'pork', initialRoastConfirmed = false, initialMethod = 'lowtemp' }: {
  t: Strings; state: AppState; initialMeat?: ChashuMeat; initialRoastConfirmed?: boolean; initialMethod?: Method;
}) {
  const { settings } = state;
  const us = settings.units === 'us';
  const [pick, setPick] = useState<RegionId>(regionGuess());
  const [meat, setMeat] = useState<ChashuMeat>(initialMeat);
  const [roastConfirmed, setRoastConfirmed] = useState(initialRoastConfirmed);
  const [methodPick, setMethod] = useState<Method>(initialMethod);
  const [shapePick, setShape] = useState<Shape>('block');
  const [grams, setGrams] = useState(500);
  const [fridge, setFridge] = useState(true);
  const [hasBath, setHasBath] = useState(!!state.book.tools.circulatingBath);
  const [coreNow, setCoreNow] = useState(0);
  const [heldMin, setHeldMin] = useState(0);
  const [name, setName] = useState('');
  const [savedMsg, setSavedMsg] = useState(false);
  const [liqError, setLiqError] = useState<number[] | null>(null);
  const [liq, setLiq] = useState<{ name: string; finalG: number; rows: string; type: TareType }>({ name: '', finalG: 0, rows: '', type: 'shoyu' });

  if (settings.region === null) {
    return (
      <section>
        <h2>{t.chashuTitle}</h2>
        <Say witch="pork" t={t}>{t.emptyLines.chashu}</Say>
        <p>{t.confirmRegion}</p>
        <select value={pick} onChange={(e) => setPick(e.target.value as RegionId)}>
          {Object.keys(REGIONS).map((r) => <option key={r} value={r}>{t.regions[r]}</option>)}
        </select>
        <button className="primary" onClick={() => update((s) => ({ ...s, settings: { ...s.settings, region: pick } }))}>{t.confirm}</button>
      </section>
    );
  }

  const region = settings.region;
  const rule = regionRule(region);
  const beef = meat === 'beef';
  const method: Method = METHODS[meat].includes(methodPick) ? methodPick : 'lowtemp';
  const shape: Shape = beef ? 'block' : shapePick;
  // Roast beef lines are shown only once the cook confirms an intact, seared whole-muscle block.
  const ready = !beef || roastConfirmed;
  const lines = meatRegionLines(meat, region, shape, 'roast');
  const bath = meatWaterBathPlan({ meat, regionId: region, shape, massG: grams, beefStyle: 'roast' });
  const met = lineMet(lines, coreNow, heldMin * 60);

  const save = () => {
    const targetLine = method === 'lowtemp' && bath.ok ? bath.plan.targetLine : met ?? lines[0];
    const page: ChashuPage = {
      id: uid(), name: name || t.chashuTitle, meat, beefStyle: beef ? 'roast' : undefined,
      beefRoastConfirmed: beef ? true : undefined,
      method, shape, massG: grams, targetC: targetLine?.tempC ?? null,
      bathC: method === 'lowtemp' && bath.ok ? bath.plan.bathC : null,
      totalMin: method === 'lowtemp' && bath.ok ? bath.plan.totalMinutes : null,
      holdSec: targetLine?.holdSec ?? null, note: '',
    };
    update((s) => ({ ...s, book: { ...s.book, chashu: [page, ...s.book.chashu] } }));
    setSavedMsg(true);
  };

  const saveLiquid = () => {
    const r = parseLiquidRows(liq.rows);
    if (!r.ok) { setLiqError(r.badLines); return; }
    setLiqError(null);
    const page: TarePage = { id: uid(), name: liq.name || t.saveLiquid, type: liq.type, ingredients: r.ingredients, finalG: liq.finalG > 0 ? liq.finalG : null };
    update((s) => ({ ...s, book: { ...s.book, tares: [page, ...s.book.tares] } }));
  };

  return (
    <section>
      <p className="small">{t.regions[region]}. {t.rulesChange}</p>
      <label>{t.meat}<select value={meat} onChange={(e) => setMeat(e.target.value as ChashuMeat)}>
        {(['pork', 'beef'] as const).map((item) => <option key={item} value={item}>{t.meats[item]}</option>)}
      </select></label>
      {beef && <div className="card">
        <p>{t.beefRoastOnly}</p>
        <label className="check"><input type="checkbox" checked={roastConfirmed} onChange={(e) => setRoastConfirmed(e.target.checked)} /> {t.beefRoastConfirm}</label>
        {!roastConfirmed && <p className="small">{t.beefRoastNotMet}</p>}
        <p className="small">{t.beefCoreRule}</p>
      </div>}
      {ready && <>
        <label>{t.method}
          <select value={method} onChange={(e) => setMethod(e.target.value as Method)}>
            {METHODS[meat].map((m) => <option key={m} value={m}>{beef && m === 'yakibuta' ? t.roastBeef : t[m]}</option>)}
          </select>
        </label>
        {/* Owner, 2026-11-30: the meat is weighed, not measured. 2026-11-29: a block by default; rolling is opt-in, pork only. */}
        <label>{t.mass}<input type="number" min={0} step="any" value={grams} onChange={(e) => setGrams(+e.target.value)} /></label>
        {!beef && <>
          <p className="small">{t.blockFirst}</p>
          <label className="check"><input type="checkbox" checked={shape === 'roll'} onChange={(e) => setShape(e.target.checked ? 'roll' : 'block')} /> {t.rollOption}</label>
        </>}
        <label className="check"><input type="checkbox" checked={fridge} onChange={(e) => setFridge(e.target.checked)} /> {t.fromFridge}</label>
        {shape === 'roll' && (
          <p className="small">{rule.rolledLines ? t.rolledAU : rule.rolledNeedsOwnerReview ? t.rolledReview : ''}</p>
        )}

        <div className="card">
          <h3>{t.lines}</h3>
          <ul>{lines.map((l) => <li key={l.tempC}>{fmtLine(l, t, us, !beef && REST_REGIONS.includes(region as RegionId))}</li>)}</ul>
          <p className="small">{t.holdAfterCore}</p>
        </div>

        {method === 'nibuta' && (
          <div className="card">
            {/* Owner, 2026-11-30: 行ってこい. About an hour in a chintan pot, core measured; then a 1:1:1 tare without bubbling. */}
            <p>{t.braiseInBroth(NIBUTA_BROTH_MIN)}</p>
            <p className="small">{t.braiseNoPaitan}</p>
            <p>{t.braiseInTare(NIBUTA_TARE_MIN, Math.round(chashuTareSaltPct()).toString())}</p>
            <h3>{t.saveLiquid}</h3>
            <label>{t.type}
              <select value={liq.type} onChange={(e) => setLiq({ ...liq, type: e.target.value as TareType })}>
                {(['shoyu', 'shio', 'miso'] as const).map((k) => <option key={k} value={k}>{t[k]}</option>)}
              </select>
            </label>
            <label>{t.liquidName}<input value={liq.name} onChange={(e) => setLiq({ ...liq, name: e.target.value })} /></label>
            <label>{t.liquidIngredients}<textarea rows={4} value={liq.rows} placeholder="shoyu, 200, 16" onChange={(e) => setLiq({ ...liq, rows: e.target.value })} /></label>
            <label>{t.liquidFinal}<input type="number" min={0} value={liq.finalG} onChange={(e) => setLiq({ ...liq, finalG: +e.target.value })} /></label>
            <button onClick={saveLiquid}>{t.save}</button>
            {liqError && <p className="small" role="status">{liqError.length ? t.liquidRowsInvalid(liqError.join(', ')) : t.liquidRowsEmpty}</p>}
          </div>
        )}

        {method === 'lowtemp' && (
          <div className="card">
            <label className="check"><input type="checkbox" checked={hasBath} onChange={(e) => setHasBath(e.target.checked)} /> {t.needBath}</label>
            {!hasBath ? <p>{beef ? t.noBathBeef : t.noBath}</p> : !bath.ok ? <p>{beef ? t.notCalcBeef : t.notCalc}</p> : (
              <>
                <p>{t.coreTarget}: <b>{us ? `${cToF(bath.plan.targetC).toFixed(0)}°F` : `${bath.plan.targetC}°C`}</b></p>
                <p>{t.bathTemp}: <b>{us ? `${cToF(bath.plan.bathC).toFixed(0)}°F` : `${bath.plan.bathC}°C`}</b></p>
                <p>{t.heatingTime}: {Math.round(bath.plan.heatingMinutes)} {t.minutes}</p>
                <p>{t.holdTime}: {Math.round(bath.plan.holdMinutes * 10) / 10} {t.minutes}</p>
                <p className="big">{t.totalTime}: {Math.round(bath.plan.totalMinutes)} {t.minutes}</p>
                <p className="small">{t.massEstimate(shape, (Math.round(bath.plan.estimatedCm * 10) / 10).toString())}</p>
                {!fridge && <p className="small">{t.notFridgeNote}</p>}
                <p className="small">{t.needThermometer} {t.holdAfterCore}</p>
              </>
            )}
          </div>
        )}

        {method === 'yakibuta' && (
          <div className="card">
            <p>{t.yakiRules}</p>
            <p className="small">{t.needThermometer}</p>
            <label>{t.coreNow}<input type="number" value={coreNow} onChange={(e) => setCoreNow(+e.target.value)} /></label>
            <label>{t.heldMin}<input type="number" min={0} step={0.5} value={heldMin} onChange={(e) => setHeldMin(+e.target.value)} /></label>
            <p className="big">{met ? t.lineMetMsg : t.lineNotMet}</p>
          </div>
        )}

        <p className="card">{t.chashuCool}</p>
        <label>{t.name}<input value={name} onChange={(e) => { setName(e.target.value); setSavedMsg(false); }} /></label>
        <button disabled={savedMsg} onClick={save}>{savedMsg ? t.saved : t.saveChashu}</button>
      </>}
    </section>
  );
}
