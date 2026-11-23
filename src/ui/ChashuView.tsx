import { useState } from 'react';
import { THICK_PIECE_CM } from '../data/methods';
import { HeatLine, REGIONS, regionRule, RegionId } from '../data/regions';
import { heatingMinutes, lineMet, regionLines, Shape, waterBathPlan } from '../engine/chashu';
import { Strings } from '../i18n/strings';
import { regionGuess, uid, update } from '../store/store';
import { AppState, ChashuPage, TarePage } from '../store/types';
import { cToF } from '../engine/units';
import { parseLiquidRows } from '../engine/parseNumber';
import { TareType } from '../data/constants';

type Method = ChashuPage['method'];
const REST_REGIONS: RegionId[] = ['US', 'AU'];

function fmtLine(l: HeatLine, region: string, t: Strings, us: boolean): string {
  const temp = us ? `${cToF(l.tempC).toFixed(0)}°F (${l.tempC}°C)` : `${l.tempC}°C`;
  if (l.holdSec === 0) return temp;
  const dur = l.holdSec >= 60 ? `${l.holdSec / 60} ${t.minutes}` : `${l.holdSec} ${t.sec}`;
  return REST_REGIONS.includes(region as RegionId) ? `${temp}, ${t.restNote} ${dur}` : `${temp} ${dur}`;
}

export function ChashuView({ t, state }: { t: Strings; state: AppState }) {
  const { settings } = state;
  const us = settings.units === 'us';
  const [pick, setPick] = useState<RegionId>(regionGuess());
  const [method, setMethod] = useState<Method>('lowtemp');
  const [shape, setShape] = useState<Shape>('block');
  const [cm, setCm] = useState(3);
  const [fridge, setFridge] = useState(true);
  const [hasBath, setHasBath] = useState(false);
  const [coreNow, setCoreNow] = useState(0);
  const [heldMin, setHeldMin] = useState(0);
  const [name, setName] = useState('');
  const [savedMsg, setSavedMsg] = useState(false);
  const [liqError, setLiqError] = useState<number[] | null>(null);
  const [liq, setLiq] = useState<{ name: string; finalG: number; rows: string; type: TareType }>({ name: '', finalG: 0, rows: '', type: 'shoyu' });

  if (settings.region === null) {
    return (
      <section>
        <p>{t.confirmRegion}</p>
        <select value={pick} onChange={(e) => setPick(e.target.value as RegionId)}>
          {Object.keys(REGIONS).map((r) => <option key={r} value={r}>{t.regions[r]}</option>)}
        </select>
        <button onClick={() => update((s) => ({ ...s, settings: { ...s.settings, region: pick } }))}>{t.confirm}</button>
      </section>
    );
  }

  const region = settings.region;
  const rule = regionRule(region);
  const lines = regionLines(region, shape);
  const thick = cm >= THICK_PIECE_CM;
  const bath = waterBathPlan(region, shape, cm);
  const heat = heatingMinutes(shape, cm);
  const met = lineMet(lines, coreNow, heldMin * 60);

  const save = () => {
    const page: ChashuPage = {
      id: uid(), name: name || t.chashuTitle, method, shape, thicknessCm: cm,
      targetC: method === 'lowtemp' && bath.ok ? bath.plan.targetC : null,
      bathC: method === 'lowtemp' && bath.ok ? bath.plan.bathC : null,
      totalMin: method === 'lowtemp' && bath.ok ? bath.plan.totalMinutes : null,
      note: '',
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
      <label>{t.method}
        <select value={method} onChange={(e) => setMethod(e.target.value as Method)}>
          <option value="nibuta">{t.nibuta}</option>
          <option value="lowtemp">{t.lowtemp}</option>
          <option value="yakibuta">{t.yakibuta}</option>
        </select>
      </label>
      <label>{t.shape}
        <select value={shape} onChange={(e) => setShape(e.target.value as Shape)}>
          <option value="block">{t.block}</option>
          <option value="roll">{t.roll}</option>
        </select>
      </label>
      <label>{t.thickness}<input type="number" min={0} step={0.5} value={cm} onChange={(e) => setCm(+e.target.value)} /></label>
      <label className="check"><input type="checkbox" checked={fridge} onChange={(e) => setFridge(e.target.checked)} /> {t.fromFridge}</label>
      {shape === 'roll' && (
        <p className="small">{rule.rolledLines ? t.rolledAU : rule.rolledNeedsOwnerReview ? t.rolledReview : ''}</p>
      )}

      <div className="card">
        <h3>{t.lines}</h3>
        <ul>{lines.map((l) => <li key={l.tempC}>{fmtLine(l, region, t, us)}</li>)}</ul>
        <p className="small">{t.holdAfterCore}</p>
      </div>

      {method === 'nibuta' && (
        <div className="card">
          <p>{t.braiseTemp}</p>
          {thick && <p>{t.braiseCheck}</p>}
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
          {!hasBath ? <p>{t.noBath}</p> : !bath.ok || !heat.ok ? <p>{t.notCalc}</p> : (
            <>
              <p>{t.coreTarget}: <b>{us ? `${cToF(bath.plan.targetC).toFixed(0)}°F` : `${bath.plan.targetC}°C`}</b></p>
              <p>{t.bathTemp}: <b>{us ? `${cToF(bath.plan.bathC).toFixed(0)}°F` : `${bath.plan.bathC}°C`}</b></p>
              <p>{t.heatingTime}: {Math.round(bath.plan.heatingMinutes)} {t.minutes}</p>
              <p>{t.holdTime}: {Math.round(bath.plan.holdMinutes * 10) / 10} {t.minutes}</p>
              <p className="big">{t.totalTime}: {Math.round(bath.plan.totalMinutes)} {t.minutes}</p>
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

      <label>{t.name}<input value={name} onChange={(e) => { setName(e.target.value); setSavedMsg(false); }} /></label>
      <button disabled={savedMsg} onClick={save}>{savedMsg ? t.saved : t.saveChashu}</button>
    </section>
  );
}
