import { useState } from 'react';
import { THICK_PIECE_CM } from '../data/methods';
import { HeatLine, REGIONS, regionRule, RegionId } from '../data/regions';
import { heatingMinutes, lineMet, Shape } from '../engine/chashu';
import { BeefPreparation, meatRegionLines, meatWaterBathPlan, normalizeBeefStyle } from '../engine/meatChashu';
import { BeefStyle, Meat } from '../data/meatRegions';
import { Strings } from '../i18n/strings';
import { regionGuess, uid, update } from '../store/store';
import { AppState, ChashuPage, TarePage } from '../store/types';
import { cToF } from '../engine/units';
import { parseLiquidRows } from '../engine/parseNumber';
import { TareType } from '../data/constants';

type Method = ChashuPage['method'];
const REST_REGIONS: RegionId[] = ['US', 'AU'];

function fmtLine(l: HeatLine, t: Strings, us: boolean, rest: boolean): string {
  const temp = us ? `${cToF(l.tempC).toFixed(0)}°F (${l.tempC}°C)` : `${l.tempC}°C`;
  if (l.holdSec === 0) return temp;
  const dur = l.holdSec >= 60 ? `${l.holdSec / 60} ${t.minutes}` : `${l.holdSec} ${t.sec}`;
  return rest ? `${temp}, ${t.restNote} ${dur}` : `${temp} ${dur}`;
}

export function ChashuView({ t, state, initialMeat = 'pork', initialBeefStyle = 'roast' }: { t: Strings; state: AppState; initialMeat?: Meat; initialBeefStyle?: BeefStyle }) {
  const { settings } = state;
  const us = settings.units === 'us';
  const [pick, setPick] = useState<RegionId>(regionGuess());
  const [meat, setMeat] = useState<Meat>(initialMeat);
  const [beefStyle, setBeefStyle] = useState<BeefStyle>(initialBeefStyle);
  const [beefPreparation, setBeefPreparation] = useState<BeefPreparation>({ intactWholeMuscle: true, surfaceHeatedFirst: true });
  const [method, setMethod] = useState<Method>('lowtemp');
  const [shape, setShape] = useState<Shape>('block');
  const [cm, setCm] = useState(3);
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
  const normalizedBeefStyle = normalizeBeefStyle(beefStyle, { ...beefPreparation, rolled: shape === 'roll' || method === 'nibuta' });
  const lines = meatRegionLines(meat, region, shape, normalizedBeefStyle, beefPreparation);
  const thick = cm >= THICK_PIECE_CM;
  const bath = meatWaterBathPlan({ meat, regionId: region, shape, thicknessCm: cm, beefStyle: normalizedBeefStyle, beefPreparation });
  const heat = heatingMinutes(shape, cm);
  const met = lineMet(lines, coreNow, heldMin * 60);

  const save = () => {
    const targetLine = method === 'lowtemp' && bath.ok ? bath.plan.targetLine : met ?? lines[0];
    const page: ChashuPage = {
      id: uid(), name: name || t.chashuTitle, meat, beefStyle: meat === 'beef' ? normalizedBeefStyle : undefined,
      beefRoastConfirmed: meat === 'beef' && normalizedBeefStyle === 'roast' ? true : undefined,
      method, shape, thicknessCm: cm, targetC: targetLine?.tempC ?? null,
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
      <label>{t.meat}<select value={meat} onChange={(e) => setMeat(e.target.value as Meat)}>
        {(['pork', 'chicken', 'beef'] as const).map((item) => <option key={item} value={item}>{t.meats[item]}</option>)}
      </select></label>
      {meat === 'beef' && <div className="card">
        <label>{t.beefStyle}<select value={beefStyle} onChange={(e) => setBeefStyle(e.target.value as BeefStyle)}>
          {(['roast', 'full'] as const).map((item) => <option key={item} value={item}>{t.beefStyles[item]}</option>)}
        </select></label>
        {beefStyle === 'roast' && <>
          <label className="check"><input type="checkbox" checked={beefPreparation.intactWholeMuscle !== false} onChange={(e) => setBeefPreparation({ ...beefPreparation, intactWholeMuscle: e.target.checked })} /> {t.beefIntact}</label>
          <label className="check"><input type="checkbox" checked={beefPreparation.surfaceHeatedFirst !== false} onChange={(e) => setBeefPreparation({ ...beefPreparation, surfaceHeatedFirst: e.target.checked })} /> {t.beefSurfaceFirst}</label>
          <label className="check"><input type="checkbox" checked={!!beefPreparation.tied} onChange={(e) => setBeefPreparation({ ...beefPreparation, tied: e.target.checked })} /> {t.beefTied}</label>
          <label className="check"><input type="checkbox" checked={!!beefPreparation.tenderized} onChange={(e) => setBeefPreparation({ ...beefPreparation, tenderized: e.target.checked })} /> {t.beefTenderized}</label>
          <label className="check"><input type="checkbox" checked={!!beefPreparation.injected} onChange={(e) => setBeefPreparation({ ...beefPreparation, injected: e.target.checked })} /> {t.beefInjected}</label>
          <label className="check"><input type="checkbox" checked={!!beefPreparation.preMarinated} onChange={(e) => setBeefPreparation({ ...beefPreparation, preMarinated: e.target.checked })} /> {t.beefPreMarinated}</label>
          {normalizedBeefStyle === 'full' && <p>{t.beefStyleChanged}</p>}
        </>}
        <p className="small">{t.beefCoreRule}</p>
      </div>}
      {meat === 'chicken' && <p className="card">{t.chickenCoreRule}</p>}
      <label>{t.method}
        <select value={method} onChange={(e) => setMethod(e.target.value as Method)}>
          <option value="nibuta">{t.nibuta}</option>
          <option value="lowtemp">{t.lowtemp}</option>
          <option value="yakibuta">{t.yakibuta}</option>
        </select>
      </label>
      {/* Owner, 2026-11-29: chashu is a block by default. Rolling is an exception the cook opts into. */}
      <div className="thickness-field">
        <BlockDiagram roll={shape === 'roll'} />
        <label>{t.thickness}<input type="number" min={0} step={0.5} value={cm} onChange={(e) => setCm(+e.target.value)} /></label>
      </div>
      <p className="small">{shape === 'roll' ? t.rollMeasure : t.blockFirst}</p>
      <label className="check"><input type="checkbox" checked={shape === 'roll'} onChange={(e) => setShape(e.target.checked ? 'roll' : 'block')} /> {t.rollOption}</label>
      <label className="check"><input type="checkbox" checked={fridge} onChange={(e) => setFridge(e.target.checked)} /> {t.fromFridge}</label>
      {meat === 'pork' && shape === 'roll' && (
        <p className="small">{rule.rolledLines ? t.rolledAU : rule.rolledNeedsOwnerReview ? t.rolledReview : ''}</p>
      )}

      <div className="card">
        <h3>{t.lines}</h3>
        <ul>{lines.map((l) => <li key={l.tempC}>{fmtLine(l, t, us, (meat === 'pork' || (meat === 'beef' && normalizedBeefStyle === 'full')) && REST_REGIONS.includes(region as RegionId))}</li>)}</ul>
        <p className="small">{t.holdAfterCore}</p>
      </div>

      {method === 'nibuta' && (
        <div className="card">
          <p>{t.braiseTemp}</p>
          {(thick || meat === 'chicken') && <p>{meat === 'chicken' ? t.chickenEveryPiece : t.braiseCheck}</p>}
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

      <p className="card">{t.chashuCool}</p>
      <label>{t.name}<input value={name} onChange={(e) => { setName(e.target.value); setSavedMsg(false); }} /></label>
      <button disabled={savedMsg} onClick={save}>{savedMsg ? t.saved : t.saveChashu}</button>
    </section>
  );
}

/** Which side to measure: the thinnest side of a block, or the diameter of a roll's cut face. */
function BlockDiagram({ roll }: { roll: boolean }) {
  return (
    <svg className="block-diagram" viewBox="0 0 120 80" width="120" height="80" aria-hidden="true">
      {roll ? (
        <>
          <path d="M38 16 H100 A12 26 0 0 1 100 68 H38 Z" className="meat-side" />
          <line x1="62" y1="16" x2="62" y2="68" className="twine" /><line x1="84" y1="16" x2="84" y2="68" className="twine" />
          <ellipse cx="38" cy="42" rx="15" ry="26" className="meat-face" />
          <path d="M38 42 a2.5 3 0 1 1 5 0 a5 7 0 1 1 -10 0 a7.5 11 0 1 1 15 0 a10 15.5 0 1 1 -20 0" className="meat-fat thin" />
          <line x1="12" y1="16" x2="12" y2="68" className="measure" />
          <path d="M8 20 L12 14 L16 20 M8 64 L12 70 L16 64" className="measure" />
        </>
      ) : (
        <>
          <path d="M22 30 L42 16 H108 L88 30 Z" className="meat-top" />
          <path d="M88 30 L108 16 V50 L88 64 Z" className="meat-side" />
          <rect x="22" y="30" width="66" height="34" className="meat-face" />
          <line x1="28" y1="40" x2="82" y2="40" className="meat-fat" /><line x1="28" y1="52" x2="82" y2="52" className="meat-fat" />
          <line x1="12" y1="30" x2="12" y2="64" className="measure" />
          <path d="M8 34 L12 28 L16 34 M8 60 L12 66 L16 60" className="measure" />
        </>
      )}
    </svg>
  );
}
