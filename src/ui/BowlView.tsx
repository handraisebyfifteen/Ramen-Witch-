import { useMemo, useState } from 'react';
import { TareType } from '../data/constants';
import { liquidWhenCold, OilFinish, OilKind, OilMethod, OIL_CHOICES, LIQUID_COLD_CHOICES } from '../data/oils';
import { oilGuideState, oilTeaspoons, OIL_GUIDE_ML, parseOilMl, SETS_WHEN_CHILLED } from '../engine/oil';
import { BASE_TARE_SHARE, tareMlFor, tareTarget } from '../engine/tareTarget';
import { parseDecimal } from '../engine/parseNumber';
import { NumberField } from './NumberField';
import { ALL_SALT_LEVELS, ALL_STRENGTHS, salinityDisplayState, SaltLevel, Strength, STRENGTH_BANDS } from '../data/strength';
import { firstCast, topUp } from '../engine/cast';
import { planFromState } from '../store/planFromState';
import { effectiveTareType } from '../engine/circle';
import { tarePageSalinity } from '../engine/exportText';
import { densityInUse } from '../engine/density';
import { finishedSalinity } from '../engine/salinity';
import { Strings } from '../i18n/strings';
import { newBowl, pickLevel, setBowlInputs } from '../store/bowl';
import { update } from '../store/store';
import { AppState, BowlSnapshot } from '../store/types';
import { LEADER, Say } from './art';
import { fmtSalinity, fmtVolumeL, fmtVolumeMl } from './format';

const DEFAULT_TARE_PCT: Record<TareType, number> = { shoyu: 16, shio: 18, miso: 12 };
export const BOWL_MIN_G = 250;
export const BOWL_MAX_G = 450;

export function BowlView({ t, state, goTare }: { t: Strings; state: AppState; goTare?: () => void }) {
  const { plan, book, settings, bowl: b } = state;
  const units = settings.units;
  const costume = settings.theme === 'costume';
  const [saved, setSaved] = useState(false);
  const set = (patch: Parameters<typeof setBowlInputs>[1]) => update((s) => setBowlInputs(s, patch));

  const locked = b.level !== null && b.snapshot !== null; // one taste, one top-up
  const page = b.tareId ? book.tares.find((p) => p.id === b.tareId) ?? null : null;
  const liveType = page ? effectiveTareType(page.type, page.ingredients) : b.tareType;
  const livePct = page ? tarePageSalinity(page) : b.tarePct;
  // The tare page's measured density when it has one, otherwise the starting value for the type (R4.3).
  const density = densityInUse(liveType, page?.density).gPerMl;
  const liveBowl = Math.min(BOWL_MAX_G, Math.max(BOWL_MIN_G, b.bowlG));

  const hasShellfish = plan.parts.some((p) => p.soup === 'shellfish');
  const liveRange = useMemo(() => planFromState(state).soupSalinity, [state]);

  // While locked, everything shown comes from the snapshot taken when the level was picked.
  const snap = locked ? b.snapshot : null;
  const tareType = snap ? snap.tareType : liveType;
  const tarePct = snap ? snap.tarePct : livePct;
  const bowlG = snap ? snap.bowlG : liveBowl;
  const range = snap ? { low: snap.soupLow, high: snap.soupHigh } : liveRange;
  const strength: Strength = snap ? (snap.strength ?? 'regular') : settings.strength;
  const cast = useMemo(
    () => firstCast({ bowlG, tarePct, soupLowPct: range.low, soupHighPct: range.high, tare: tareType, strength, density }),
    [bowlG, tarePct, range.low, range.high, tareType, strength, density],
  );
  const castMl = snap ? snap.castMl : cast.ok ? cast.ml : 0;
  const castG = snap ? snap.castG : cast.ok ? cast.grams : 0;
  const topG = snap ? snap.topG : 0;
  const topMl = snap ? snap.topMl : 0;
  const firstExpected = snap && snap.expectedLow !== undefined && snap.expectedHigh !== undefined
    ? { low: snap.expectedLow, high: snap.expectedHigh }
    : {
        low: finishedSalinity(castG, tarePct, bowlG - castG, range.low),
        high: finishedSalinity(castG, tarePct, bowlG - castG, range.high),
      };

  const pick = (level: SaltLevel) => {
    if (!cast.ok) return;
    const top = topUp({ bowlG, firstTareG: cast.grams, tarePct, soupHighPct: range.high, level, tare: tareType, strength, density });
    const snapshot: BowlSnapshot = {
      tareType, tarePct, bowlG, castMl: cast.ml, castG: cast.grams,
      topOk: top.ok, topMl: top.ok ? top.cast.ml : 0, topG: top.ok ? top.cast.grams : 0,
      capped: top.ok ? top.capped : false, checkTarePage: top.ok ? top.checkTarePage : false,
      soupLow: range.low, soupHigh: range.high, strength,
      expectedLow: cast.expected.low, expectedHigh: cast.expected.high,
    };
    update((s) => pickLevel(s, level, snapshot));
  };

  const soupG = bowlG - castG;
  const estLow = finishedSalinity(castG + topG, tarePct, soupG, range.low);
  const estHigh = finishedSalinity(castG + topG, tarePct, soupG, range.high);
  const display = salinityDisplayState(estLow, estHigh, strength);
  const inRange = display === 'inside';
  const warning = display === 'warning';
  const oilPage = b.oilId ? book.oils.find((x) => x.id === b.oilId) ?? null : null;
  const oilMl = oilPage?.amountMl ?? b.oilMl;
  const staff = book.tools.staffMl;
  const staffText = (ml: number) => (staff ? ` / ${t.perStaff((ml / staff).toFixed(2))}` : '');
  const calculated = locked ? true : cast.ok;
  const castError = cast.ok ? null : cast.reason;
  // Owner, 2026-11-29: with no tare yet, work back from the taste to the tare's salt %.
  const design = !locked && !page && b.tareMode === 'design';
  const baseTareMl = tareMlFor(bowlG, BASE_TARE_SHARE);
  const atBase = tareTarget({ bowlG, tareMl: baseTareMl, density, soupLowPct: range.low, soupHighPct: range.high, strength });

  const saveToSession = () => {
    if (!snap || b.level === null) return;
    update((s) => ({
      ...s,
      book: {
        ...s.book,
        sessions: s.book.sessions.map((x, i) => (i === 0 ? { ...x, strength, expectedLow: estLow, expectedHigh: estHigh, tasteLevel: b.level, toppedUp: snap.topG > 0 } : x)),
      },
    }));
    setSaved(true);
  };

  return (
    <section>
      <h2>{t.bowlTitle}</h2>
      <label>{t.strength}
        <select disabled={locked} value={strength} onChange={(e) => update((s) => ({ ...s, settings: { ...s.settings, strength: e.target.value as Strength } }))}>
          {ALL_STRENGTHS.map((x) => <option key={x} value={x}>{t.strengths[x]} ({t.strengthBands[x]})</option>)}
        </select>
      </label>
      <label>{t.bowlSize}<input disabled={locked} type="number" min={BOWL_MIN_G} max={BOWL_MAX_G} step={10} value={b.bowlG} onChange={(e) => set({ bowlG: +e.target.value })} /></label>
      <p className="small">{t.soup}: {!snap && plan.parts.length === 0 ? t.noWitchBroth : <>{plan.parts.map((p) => t.soups[p.soup]).join(' + ')} ({fmtSalinity(range.low)}〜{fmtSalinity(range.high)}%)</>}</p>
      <label>{t.tare}
        <select disabled={locked} value={page ? page.id : b.tareMode === 'manual' ? MANUAL : ''} onChange={(e) => {
          const v = e.target.value;
          set(v === '' ? { tareId: null, tareMode: 'design' } : v === MANUAL ? { tareId: null, tareMode: 'manual' } : { tareId: v });
        }}>
          <option value="">{t.tareDesign}</option>
          <option value={MANUAL}>{t.tareManual}</option>
          {book.tares.map((p) => <option key={p.id} value={p.id}>{p.name}</option>)}
        </select>
      </label>
      {!page && (
        <label>{t.type}
          <select disabled={locked} value={b.tareType} onChange={(e) => { const v = e.target.value as TareType; set({ tareType: v, tarePct: DEFAULT_TARE_PCT[v] }); }}>
            {(['shoyu', 'shio', 'miso'] as const).map((k) => <option key={k} value={k}>{t[k]}</option>)}
          </select>
        </label>
      )}
      {!page && b.tareMode === 'manual' && (
        <label>{t.tareSalinity}<input disabled={locked} type="number" min={2} max={30} step={0.5} value={b.tarePct} onChange={(e) => set({ tarePct: +e.target.value })} /></label>
      )}
      {page && <p className="small">{t.wandPower}: {tarePct.toFixed(2)}%</p>}
      {hasShellfish && tareType === 'shoyu' && <Say witch="shellfish" t={t} costume={costume}>{t.shellfishShoyuTip}</Say>}

      {design ? (
        <>
          <TareDesign t={t} state={state} bowlG={bowlG} strength={strength} range={range} density={density} goTare={goTare} set={set} />
          {/* Owner, 2026-11-30: while the tare is still being planned, the oil is planned too: which oil, chicken oil or an aroma oil. */}
          <OilStep t={t} state={state} locked={locked} oilMl={oilMl} set={set} planning />
        </>
      ) : !calculated ? (
        castError === 'no-room-for-tare' ? <NoRoomCard t={t} range={range} strength={strength} costume={costume} /> : (
          <div className="card">{castError === 'tare-too-weak' ? <p>{t.tareTooWeak}</p> : <p>{t.notCalculated}</p>}</div>
        )
      ) : (
        <>
          <div className={`bowl ${warning ? 'poison' : inRange ? 'gold' : ''}`}>
            <div className="circle" />
          </div>
          <div className="card">
            <h3>{t.strength}: {t.strengths[strength]} ({t.strengthBands[strength]})</h3>
            <p>{t.expectedRange(fmtSalinity(firstExpected.low), fmtSalinity(firstExpected.high), t.strengths[strength])}</p>
            <p className="small">{salinityDisplayState(firstExpected.low, firstExpected.high, strength) === 'inside' ? t.rangeInside : t.rangeNotInside}</p>
            {firstExpected.high >= 2 && <><p>{t.warningTwo}</p><Say witch="niboshi" t={t} costume={costume}>{t.niboshiWarning}</Say></>}
            <h3>{t.firstCast}</h3>
            <p className="big">{t.tareAmountOf(fmtVolumeMl(castMl, units), t[tareType])}</p>
            <p className="small">{t.tareAmountDetail(castG.toFixed(1), ((castG * tarePct) / 100).toFixed(1))}{staffText(castMl)}</p>
            <p className="small">{t.bowlSaltTotal(((bowlG * STRENGTH_BANDS[strength].low) / 100).toFixed(1), ((bowlG * STRENGTH_BANDS[strength].high) / 100).toFixed(1))}</p>
            {!locked && atBase.ok && !atBase.centered && (
              <p className="small">{t.atBaseShare(fmtVolumeMl(baseTareMl, units), ceil1(atBase.lowPct), floor1(atBase.highPct), tarePct.toFixed(2))}</p>
            )}
            <Say witch={LEADER} t={t} costume={costume}>{t.order}</Say>
          </div>

          <OilStep t={t} state={state} locked={locked} oilMl={oilMl} set={set} />
          <h3>{t.tasteOnce}</h3>
          <div className="levels">
            {ALL_SALT_LEVELS.map((l) => (
              <button key={l} disabled={locked} className={b.level === l ? 'on' : ''} onClick={() => pick(l)}>
                {l}. {t.levels[l]}<br /><small>{t.bandHint[l]}</small>
              </button>
            ))}
          </div>

          {snap && (
            <div className="card">
              <h3>{t.topUp}</h3>
              {!snap.topOk ? <p>{t.notCalculated}</p> : (
                <>
                  {snap.topG > 0 ? (
                    <>
                      <p className="big">{t.tareAmountOf(fmtVolumeMl(topMl, units), t[tareType])}</p>
                      <p className="small">{t.tareAmountDetail(topG.toFixed(1), ((topG * tarePct) / 100).toFixed(1))}{staffText(topMl)}</p>
                    </>
                  ) : <p>{t.noTopUp}</p>}
                  {snap.capped && <p>{t.cappedTwo}</p>}
                  {snap.checkTarePage && <p>{t.checkTare}</p>}
                  {b.level !== null && b.level >= (strength === 'regular' ? 5 : strength === 'firm' ? 6 : 7) && <Say witch={LEADER} t={t} costume={costume}>{t.saltNotRichness}</Say>}
                  <Say witch={LEADER} t={t} costume={costume}>{t.oneChance}</Say>
                  <p className="small">{t.expectedRange(fmtSalinity(estLow), fmtSalinity(estHigh), t.strengths[strength])}</p>
                  {warning ? <><p>{t.warningTwo}</p><Say witch="niboshi" t={t} costume={costume}>{t.niboshiWarning}</Say></> : <p className="small">{inRange ? t.rangeInside : t.salinityNeutral}</p>}
                  {book.sessions.length > 0 && (
                    <button disabled={saved} onClick={saveToSession}>{saved ? t.saved : t.saveToSession}</button>
                  )}
                </>
              )}
              <p className="small">{t.bowlLocked}</p>
              <button onClick={() => { update(newBowl); setSaved(false); }}>{t.newBowl}</button>
            </div>
          )}
        </>
      )}
    </section>
  );
}

function OilStep({ t, state, locked, oilMl, set, planning = false }: {
  t: Strings; state: AppState; locked: boolean; oilMl: number;
  /** On the tare design screen: the card is about which oil to get ready, with the amount for the plan's bowls. */
  planning?: boolean;
  set: (p: Parameters<typeof setBowlInputs>[1]) => void;
}) {
  const b = state.bowl;
  const cold = b.coldSoup;
  const page = b.oilId ? state.book.oils.find((x) => x.id === b.oilId) ?? null : null;
  const kind = page?.kind ?? b.oilKind;
  const canTakeToday = state.plan.parts.some((p) => p.soup === 'chicken_chintan' || p.soup === 'chicken_paitan' || p.soup === 'pork');
  const method = page?.method ?? (b.oilMethod === 'from-broth' && !canTakeToday ? 'render' : b.oilMethod);
  const allMethods: OilMethod[] = canTakeToday ? ['from-broth', 'render', 'render-75', 'same-day-skim', 'water-clear', 'slow-infusion', 'infuse'] : ['render', 'render-75', 'water-clear', 'slow-infusion', 'infuse'];
  // Owner, 2026-11-30: a cold soup never takes oil that sets, so only plant oil that stays liquid is offered.
  const methods = cold ? allMethods.filter(liquidWhenCold) : allMethods;
  const setsWhenChilled = state.plan.parts.some((p) => SETS_WHEN_CHILLED.includes(p.soup));
  const guideState = oilGuideState(oilMl);
  const setCold = (on: boolean) => {
    if (!on) { set({ coldSoup: false }); return; }
    const choice = LIQUID_COLD_CHOICES.find((x) => x.id === b.oilName && liquidWhenCold(b.oilMethod)) ?? LIQUID_COLD_CHOICES[0];
    set({ coldSoup: true, oilKind: choice.kind, oilName: choice.id, oilMethod: choice.method });
  };
  return (
    <div className="card oil-step">
      <h3>{planning ? t.oilPlanTitle : t.oil}</h3>
      <p className="small">{planning ? t.oilPlanIntro : t.oilIntro}</p>
      <label className="check"><input type="checkbox" checked={cold} disabled={locked} onChange={(e) => setCold(e.target.checked)} /> {t.coldSoup}</label>
      {cold && <p className="small">{t.coldSoupOil}</p>}
      {cold && setsWhenChilled && <p className="small">{t.coldRichBroth}</p>}
      <label>{t.oilPages}
        <select disabled={locked} value={b.oilId ?? ''} onChange={(e) => set({ oilId: e.target.value || null })}>
          <option value="">{t.manual}</option>
          {state.book.oils.map((x) => <option key={x.id} value={x.id}>{x.name}</option>)}
        </select>
      </label>
      {!page && <>
        <label>{t.oilKind}<select disabled={locked} value={kind} onChange={(e) => { const kind = e.target.value as OilKind; const first = OIL_CHOICES.find((x) => x.kind === kind)!; set({ oilKind: kind, oilName: first.id, oilMethod: first.method }); }}>
          {(['animal', 'aroma'] as const).map((x) => <option key={x} value={x} disabled={cold && x === 'animal'}>{t.oilKinds[x]}</option>)}
        </select></label>
        <label>{t.name}<select disabled={locked} value={b.oilName} onChange={(e) => {
          const choice = OIL_CHOICES.find((x) => x.id === e.target.value);
          set({ oilName: e.target.value, oilKind: choice?.kind ?? b.oilKind, oilMethod: choice?.method ?? b.oilMethod });
        }}>{OIL_CHOICES.filter((x) => x.kind === kind).map((x) => <option key={x.id} value={x.id}>{t.oilChoices[x.id]}</option>)}</select></label>
        <label>{t.oilMethod}<select disabled={locked} value={method} onChange={(e) => set({ oilMethod: e.target.value as OilMethod })}>
          {methods.map((x) => <option key={x} value={x}>{t.oilMethods[x]}</option>)}</select></label>
      </>}
      {cold && page && !liquidWhenCold(page.method) && <p className="small" role="status">{t.coldSoupPageNotPlant}</p>}
      <label>{t.oilFinish}<select disabled={locked || !!page} value={page?.finish ?? b.oilFinish} onChange={(e) => set({ oilFinish: e.target.value as OilFinish })}>{(['mixed', 'floated'] as const).map((x) => <option key={x} value={x}>{t.oilFinishes[x]}</option>)}</select></label>
      <label>{t.oilAmount} (ml)
        <NumberField disabled={locked || !!page} value={String(oilMl)} parse={parseOilMl} onCommit={(ml) => set({ oilMl: ml })} invalidHint={t.oilAmountHint} />
      </label>
      <p className="big">{fmtVolumeMl(oilMl, state.settings.units)}{oilMl > 0 && ` (${t.teaspoons(oilTeaspoons(oilMl))})`}</p>
      <p className="small">{t.oilGuide(String(OIL_GUIDE_ML.low), String(OIL_GUIDE_ML.high))}</p>
      {guideState !== 'inside' && <p className="small" role="status">{{ none: t.oilNone, below: t.oilBelowGuide, above: t.oilAboveGuide }[guideState]}</p>}
      {planning && state.plan.bowls > 0 && oilMl > 0 && <p className="small">{t.oilBatch(state.plan.bowls, fmtVolumeMl(oilMl * state.plan.bowls, state.settings.units))}</p>}
      {!planning && <p>{t.oilOrder}</p>}
    </div>
  );
}

const MANUAL = '__manual';
const ceil1 = (v: number) => (Math.ceil(v * 10 - 1e-9) / 10).toFixed(1);
const floor1 = (v: number) => (Math.floor(v * 10 + 1e-9) / 10).toFixed(1);

/** The broth alone reaches the band's top: no tare fits (owner decision 2026-11-24). */
function NoRoomCard({ t, range, strength, costume }: { t: Strings; range: { low: number; high: number }; strength: Strength; costume: boolean }) {
  return (
    <div className={`card ${range.high >= 2 ? 'salinity-warning' : ''}`}>
      <p>{t.noTareRoom(fmtSalinity(range.low), fmtSalinity(range.high), t.strengths[strength], t.strengthBands[strength])}</p>
      {range.high >= 2 && <><p>{t.warningTwo}</p><Say witch="niboshi" t={t} costume={costume}>{t.niboshiWarning}</Say></>}
    </div>
  );
}

/** No tare yet: how much salt the bowl needs, and how salty the tare must be at this amount per bowl. */
function TareDesign({ t, state, bowlG, strength, range, density, goTare, set }: {
  t: Strings; state: AppState; bowlG: number; strength: Strength; range: { low: number; high: number }; density: number;
  goTare?: () => void; set: (p: Parameters<typeof setBowlInputs>[1]) => void;
}) {
  const units = state.settings.units;
  const share = state.bowl.tareShare > 0 ? state.bowl.tareShare : BASE_TARE_SHARE;
  const tareMl = tareMlFor(bowlG, share);
  const r = tareTarget({ bowlG, tareMl, density, soupLowPct: range.low, soupHighPct: range.high, strength });
  if (!r.ok && r.reason === 'no-room-for-tare') return <NoRoomCard t={t} range={range} strength={strength} costume={state.settings.theme === 'costume'} />;
  const g = (v: number) => v.toFixed(1);
  const bowls = state.plan.bowls;
  const batchMl = bowls * tareMl;
  return (
    <div className="card tare-design">
      <h3>{t.saltNeedTitle}</h3>
      {r.ok && <>
        <p>{t.saltTotal(fmtVolumeMl(bowlG, units), t.strengths[strength], t.strengthBands[strength], g(r.budget.totalLowG), g(r.budget.totalHighG))}</p>
        <p>{r.centered
          ? t.saltFromBrothOne(g(r.budget.brothLowG), g(r.budget.brothHighG), g(r.tareSaltLowG))
          : t.saltFromBroth(g(r.budget.brothLowG), g(r.budget.brothHighG), g(r.tareSaltLowG), g(r.tareSaltHighG))}</p>
      </>}
      <label>{t.tarePerBowl}
        <NumberField value={String(tareMl)} parse={(x) => { const v = parseDecimal(x); return v !== null && v > 0 && v < bowlG ? v : null; }}
          onCommit={(ml) => set({ tareShare: ml / bowlG })} invalidHint={t.amountInvalid} />
        <span className="small">{t.tareShareHint((share * 100).toFixed(1))}</span>
      </label>
      {r.ok ? <>
        <p className="big">{r.centered ? t.tareNeedsPctOne(fmtVolumeMl(tareMl, units), r.lowPct.toFixed(1)) : t.tareNeedsPct(fmtVolumeMl(tareMl, units), ceil1(r.lowPct), floor1(r.highPct))}</p>
        {r.tooSalty && <p>{t.tareTooSalty}</p>}
        {bowls > 0 && <p className="small">{t.tareBatch(bowls, batchMl >= 1000 ? fmtVolumeL(batchMl / 1000, units) : fmtVolumeMl(batchMl, units))}</p>}
      </> : <p>{t.notCalculated}</p>}
      <p className="small">{t.tareBuildHint}</p>
      {goTare && <button type="button" onClick={goTare}>{t.goBuildTare}</button>}
    </div>
  );
}
