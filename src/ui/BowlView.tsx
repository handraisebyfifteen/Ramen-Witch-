import { useMemo, useState } from 'react';
import { SaltLevel, SALINITY_MAX, SALINITY_MIN, TareType } from '../data/constants';
import { firstCast, topUp } from '../engine/cast';
import { planCombo } from '../engine/combo';
import { tarePageSalinity } from '../engine/exportText';
import { checkRange, finishedSalinity } from '../engine/salinity';
import { Strings } from '../i18n/strings';
import { newBowl, pickLevel, setBowlInputs } from '../store/bowl';
import { update } from '../store/store';
import { AppState, BowlSnapshot } from '../store/types';
import { LEADER, Say } from './art';
import { fmtVolumeMl, fmtWaves } from './format';

const DEFAULT_TARE_PCT: Record<TareType, number> = { shoyu: 16, shio: 18, miso: 12 };
export const BOWL_MIN_G = 250;
export const BOWL_MAX_G = 450;

export function BowlView({ t, state }: { t: Strings; state: AppState }) {
  const { plan, book, settings, bowl: b } = state;
  const units = settings.units;
  const costume = settings.theme === 'costume';
  const [saved, setSaved] = useState(false);
  const set = (patch: Parameters<typeof setBowlInputs>[1]) => update((s) => setBowlInputs(s, patch));

  const locked = b.level !== null && b.snapshot !== null; // one taste, one top-up
  const page = b.tareId ? book.tares.find((p) => p.id === b.tareId) ?? null : null;
  const liveType = page ? page.type : b.tareType;
  const livePct = page ? tarePageSalinity(page) : b.tarePct;
  const liveBowl = Math.min(BOWL_MAX_G, Math.max(BOWL_MIN_G, b.bowlG));

  const finishedL = (plan.bowls * Math.min(400, Math.max(300, plan.bowlMl))) / 1000;
  const liveRange = useMemo(
    () => planCombo(plan.parts, plan.richness, finishedL, { overrides: book.overrides, kombuGPerL: plan.kombuGPerL ?? undefined }).soupSalinity,
    [plan, finishedL, book.overrides],
  );

  // While locked, everything shown comes from the snapshot taken when the level was picked.
  const snap = locked ? b.snapshot : null;
  const tareType = snap ? snap.tareType : liveType;
  const tarePct = snap ? snap.tarePct : livePct;
  const bowlG = snap ? snap.bowlG : liveBowl;
  const range = snap ? { low: snap.soupLow, high: snap.soupHigh } : liveRange;

  const cast = useMemo(() => firstCast({ bowlG, tarePct, soupHighPct: range.high, tare: tareType }), [bowlG, tarePct, range.high, tareType]);
  const castMl = snap ? snap.castMl : cast.ok ? cast.ml : 0;
  const castG = snap ? snap.castG : cast.ok ? cast.grams : 0;
  const topG = snap ? snap.topG : 0;
  const topMl = snap ? snap.topMl : 0;

  const pick = (level: SaltLevel) => {
    if (!cast.ok) return;
    const top = topUp({ bowlG, firstTareG: cast.grams, tarePct, soupHighPct: range.high, level, tare: tareType });
    const snapshot: BowlSnapshot = {
      tareType, tarePct, bowlG, castMl: cast.ml, castG: cast.grams,
      topOk: top.ok, topMl: top.ok ? top.cast.ml : 0, topG: top.ok ? top.cast.grams : 0,
      capped: top.ok ? top.capped : false, checkTarePage: top.ok ? top.checkTarePage : false,
      soupLow: range.low, soupHigh: range.high,
    };
    update((s) => pickLevel(s, level, snapshot));
  };

  const soupG = bowlG - castG;
  const estLow = finishedSalinity(castG + topG, tarePct, soupG, range.low);
  const estHigh = finishedSalinity(castG + topG, tarePct, soupG, range.high);
  const mid = (estLow + estHigh) / 2;
  const inRange = checkRange(estLow) === 'in' && checkRange(estHigh) === 'in';
  const staff = book.tools.staffMl;
  const staffText = (ml: number) => (staff ? ` / ${t.perStaff((ml / staff).toFixed(2))}` : '');
  const calculated = locked ? true : cast.ok;

  const saveToSession = () => {
    if (!snap || b.level === null) return;
    update((s) => ({
      ...s,
      book: {
        ...s.book,
        sessions: s.book.sessions.map((x, i) => (i === 0 ? { ...x, tasteLevel: b.level, toppedUp: snap.topG > 0 } : x)),
      },
    }));
    setSaved(true);
  };

  return (
    <section>
      <label>{t.tare}
        <select disabled={locked} value={b.tareId ?? ''} onChange={(e) => set({ tareId: e.target.value || null })}>
          <option value="">{t.manual}</option>
          {book.tares.map((p) => <option key={p.id} value={p.id}>{p.name}</option>)}
        </select>
      </label>
      {!page && (
        <>
          <label>{t.type}
            <select disabled={locked} value={b.tareType} onChange={(e) => { const v = e.target.value as TareType; set({ tareType: v, tarePct: DEFAULT_TARE_PCT[v] }); }}>
              {(['shoyu', 'shio', 'miso'] as const).map((k) => <option key={k} value={k}>{t[k]}</option>)}
            </select>
          </label>
          <label>{t.tareSalinity}<input disabled={locked} type="number" min={2} max={30} step={0.5} value={b.tarePct} onChange={(e) => set({ tarePct: +e.target.value })} /></label>
        </>
      )}
      {page && <p className="small">{t.wandPower}: {tarePct.toFixed(2)}%</p>}
      <p className="small">{t.soup}: {plan.parts.map((p) => t.soups[p.soup]).join(' + ')}</p>
      <label>{t.bowlSize}<input disabled={locked} type="number" min={BOWL_MIN_G} max={BOWL_MAX_G} step={10} value={b.bowlG} onChange={(e) => set({ bowlG: +e.target.value })} /></label>

      {!calculated ? <p className="card">{t.notCalculated}</p> : (
        <>
          <div className={`bowl ${!locked ? '' : inRange ? 'gold' : 'poison'}`}>
            <div className="circle" />
          </div>
          <div className="card">
            <h3>{t.firstCast}</h3>
            <p className="big">{t.wavesOf(fmtWaves(castMl), t[tareType])}</p>
            <p className="small">{fmtVolumeMl(castMl, units)} / {castG.toFixed(1)} g{staffText(castMl)}</p>
            <Say witch={LEADER} t={t} costume={costume}>{t.order}</Say>
          </div>

          <h3>{t.tasteOnce}</h3>
          <div className="levels">
            {([1, 2, 3, 4, 5] as SaltLevel[]).map((l) => (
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
                      <p className="big">{t.wavesOf(fmtWaves(topMl), t[tareType])}</p>
                      <p className="small">{fmtVolumeMl(topMl, units)} / {topG.toFixed(1)} g{staffText(topMl)}</p>
                    </>
                  ) : <p>{t.noTopUp}</p>}
                  {snap.capped && <p>{t.capped}</p>}
                  {snap.checkTarePage && <p>{t.checkTare}</p>}
                  <Say witch={LEADER} t={t} costume={costume}>{t.oneChance}</Say>
                  <p className="small">
                    {t.estimate}: {mid.toFixed(2)}% ({SALINITY_MIN}-{SALINITY_MAX}%). {inRange ? t.glowOk : t.glowOut}
                  </p>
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
