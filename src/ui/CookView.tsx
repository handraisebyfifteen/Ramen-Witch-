import { useEffect, useRef, useState, type CSSProperties } from 'react';
import { boneSwapAtH, planFromState, porkSwapTotalHours } from '../store/planFromState';
import { BONE_SWAP } from '../data/methods';
import { localDate } from '../engine/date';
import { SoupKey, planBatchL, witchOfSoup } from '../engine/plan';
import { evaluateSession, proposeOverride } from '../engine/session';
import { boilTimerChoices, buildTimeline, extractionProgress, TimelineOpts, visibleSteps } from '../engine/timeline';
import { Strings } from '../i18n/strings';
import { update, uid } from '../store/store';
import { AppState, BodyNote, Session } from '../store/types';
import { LEADER, Say, WitchImage } from './art';
import { WITCH_ACCENT } from './WitchSelect';
import { Cauldron, fmtClock, useNow } from './shared';
import { AdvancedBatchOptions } from './AdvancedBatchOptions';
import { KatsuCut } from './PlanView';
import { porkReverseSchedule } from '../engine/advancedBatch';
import type { SharedPot } from '../engine/sharedPot';
import { soupName } from './soupName';

export function CookView({ t, state }: { t: Strings; state: AppState }) {
  const { plan, cook, settings, book } = state;
  const now = useNow(500);
  const buzzed = useRef<string>('');
  // Finishing a timer step early takes two taps: Done, then the confirm button (the step id is remembered).
  const [earlyFor, setEarlyFor] = useState<string | null>(null);
  const combo = planFromState(state);
  const finishedL = combo.finishedL;

  const costume = settings.theme === 'costume';
  const soup = cook.soup;
  const part = soup ? combo.parts.find((p) => p.soup === soup) : undefined;
  const shared = combo.sharedPot;
  const sharedHere = soup === 'pork' && shared !== null;
  const advanced = plan.advanced;
  const porkSchedule = advanced ? porkReverseSchedule({ parts: advanced.porkParts, finishAtMin: advanced.porkFinishAtMin, legHeadHours: advanced.legHeadHours, handBlenderFinish: advanced.handBlenderFinish, totalHours: porkSwapTotalHours(state) }) : null;
  const swapH = boneSwapAtH(state, soup);
  const timelineOpts: TimelineOpts = {
    thickCutKatsuobushi: plan.thickCut, thickCutMethod: advanced?.katsuMethod, finishedL: part?.finishedL,
    chintanPrewarm: advanced?.chintanPrewarm,
    porkTotalMin: porkSchedule?.calculated ? porkSchedule.totalDurationMin : undefined,
    niboshiMethod: advanced?.niboshiMethod, niboshiSoak: advanced?.niboshiSoak, niboshiStrength: advanced?.niboshiStrength, niboshiSecondG: advanced?.niboshiSecondG, skimScum: advanced?.skimScum, kombuReplacementAmountsG: advanced?.kombuReplacementAmountsG, kombuMethod: advanced?.kombuMethod,
    preCook: soup === 'pork' ? advanced?.porkPreCook : soup === 'chicken_paitan' ? advanced?.chickenPreCook : undefined,
    bonesKg: part?.plan.ingredient.kind === 'bones' ? part.plan.ingredient.kg : undefined,
    chickenInPot: sharedHere && shared ? { afterMin: shared.chickenInAfterMin, chickenKg: shared.chickenKg, preCook: advanced?.chickenPreCook } : undefined,
    boneSwap: swapH ? { atMin: swapH * 60, totalMin: BONE_SWAP.totalHours * 60, kg: part?.plan.ingredient.kind === 'bones' ? part.plan.ingredient.kg : undefined } : undefined,
  };
  // The long boil's timer length is asked before the first step (owner, 2026-11-30). Only a real choice is asked.
  const timerChoices = soup ? boilTimerChoices(soup, timelineOpts) : [];
  const askTimers = timerChoices.length > 1 && cook.everyH == null && cook.index === 0 && cook.timerStartedAt === null;
  const steps = soup ? buildTimeline(soup, { ...timelineOpts, boilEveryMin: (cook.everyH ?? 1) * 60 }) : [];
  const step = steps[cook.index];
  const elapsedSec = cook.timerStartedAt === null ? 0 : (now - cook.timerStartedAt) / 1000;
  const timerSec = (step?.timerMin ?? 0) * 60;
  const leftSec = timerSec - elapsedSec;
  const timerRunning = cook.timerStartedAt !== null;
  const timerOver = timerRunning && leftSec <= 0;
  const progress = soup ? extractionProgress(steps, cook.index, elapsedSec / 60) : 0;

  useEffect(() => {
    if (timerOver && step && buzzed.current !== `${soup}${cook.index}`) {
      buzzed.current = `${soup}${cook.index}`;
      try { navigator.vibrate?.([200, 100, 200]); } catch { /* not supported */ }
    }
  }, [timerOver, step, soup, cook.index]);

  const setCook = (patch: Partial<AppState['cook']>) => update((s) => ({ ...s, cook: { ...s.cook, ...patch } }));
  const stepKey = `${soup}:${cook.index}`;
  const early = !!step?.timerMin && !timerOver;
  const askingEarly = early && earlyFor === stepKey;
  const finishStep = () => {
    if (early && !askingEarly) { setEarlyFor(stepKey); return; }
    setEarlyFor(null);
    setCook({ index: cook.index + 1, timerStartedAt: null });
  };

  if (!soup) {
    const pots = combo.parts.filter((p) => !(shared && p.soup === 'chicken_paitan'));
    return (
      <section className="cook">
        <h2>{t.pickSoup}</h2>
        <Say witch="chicken" t={t} costume={costume}>{t.emptyLines.cook}</Say>
        {combo.parts.length === 0 && <p className="small">{t.pickWitchOnPlan}</p>}
        <div className="pot-picks">
          {pots.map((p) => {
            const w = p.soup === 'pork' && shared ? 'pork' : witchOfSoup(p.soup);
            return (
              <button key={p.soup} type="button" className="pot-pick" style={{ '--accent': WITCH_ACCENT[w] } as CSSProperties}
                onClick={() => setCook({ soup: p.soup, index: 0, timerStartedAt: null, everyH: null })}>
                <WitchImage witch={w} t={t} mode="portrait" size={56} decorative />
                <span>{p.soup === 'pork' && shared ? t.sharedPotTitle : soupName(t, p.soup, plan.porkBones)}</span>
              </button>
            );
          })}
        </div>
      </section>
    );
  }

  if (soup === 'chicken_paitan' && shared) {
    return (
      <section className="cook">
        <h2>{t.soups[soup]}</h2>
        <p className="card">{t.chickenInPorkPot}</p>
        <button className="primary" onClick={() => setCook({ soup: 'pork', index: 0, timerStartedAt: null, everyH: null })}>{t.openPorkPot}</button>
      </section>
    );
  }

  const partPlan = part?.plan ?? planBatchL(soup, plan.richness, finishedL, { overrides: book.overrides });
  const plannedL = part?.finishedL ?? finishedL;
  // The count and the list use the same steps (owner, 2026-12-01: "Step 1 of 7" over a list of four read as a bug).
  // Below Full assist the hidden steps are the later hours of a long boil; they count as part of the step before them.
  const shown = visibleSteps(steps, settings.assist);
  const shownNow = shown.reduce((at, s, i) => (steps.indexOf(s) <= cook.index ? i : at), 0);
  const prep = soup === 'pork' ? t.bonePrep[plan.porkBones ?? 'pork'] : t.prepFacts[soup];
  const doneAll = cook.index >= steps.length;
  const pct = doneAll ? 1 : progress;
  // Thin or thick flakes are picked before the first step; after that the choice sits with the notes.
  const katsuFirst = soup === 'katsuobushi' && cook.index === 0 && !timerRunning;
  const katsu = soup === 'katsuobushi' && (
    <div className="card">
      <KatsuCut t={t} thick={plan.thickCut} disabled={cook.index > 0 || timerRunning}
        onChange={(thickCut) => update((s) => ({ ...s, plan: { ...s.plan, thickCut } }))} />
    </div>
  );

  return (
    <section className="cook">
      <div className="cook-head">
        <h2>{sharedHere ? t.sharedPotTitle : soupName(t, soup, plan.porkBones)}</h2>
        {!askTimers && <Cauldron progress={pct} label={t.progress} />}
      </div>
      {plan.pot.type === 'pressure' && <p className="card note" role="note">{t.pressureNote}</p>}
      {katsuFirst && katsu}
      {askTimers ? <TimerAsk t={t} choices={timerChoices} onPick={(everyH) => setCook({ everyH })} /> : <>

      {step ? (
        <div className="card step-card">
          <p className="step-count">{t.stepOf(shownNow + 1, shown.length)}</p>
          {settings.assist === 'minimal' ? (
            <>
              <p className="big">{step.params?.tempC && step.params.maxC ? t.minimalHeat(step.params.tempC, step.params.maxC) : step.params?.tempC ? `${step.params.tempC}°C ` : ''}{step.timerMin ? ` ${step.timerMin} ${t.minutes}` : ''}</p>
              {step.final && <Say witch={LEADER} t={t} costume={costume}>{t.leaderLine}</Say>}
            </>
          ) : (
            <>
              <p className="step-text">{t.steps[step.key].text(step.params ?? {})}</p>
              {/* The step's witch says her line at Standard too (owner, 2026-12-01); Full adds every step to the list. */}
              <Say witch={step.witch} t={t} costume={costume}>{t.steps[step.key].line}</Say>
            </>
          )}
          {step.ghost && (
            <p className="ghost"><span className="deco">👻 </span>{step.ghost === 'topup' ? t.ghostTopup : t.ghostHeat}</p>
          )}
          {step.timerMin ? (
            <TimerRing t={t} leftSec={timerRunning ? leftSec : timerSec} totalSec={timerSec} over={timerOver} />
          ) : null}
          {step.timerMin && !timerRunning ? <button className="primary" onClick={() => setCook({ timerStartedAt: Date.now() })}>{t.startTimer}</button> : null}
          {askingEarly ? (
            <div className="confirm-early" role="alertdialog" aria-label={t.done}>
              <p>{timerRunning ? t.doneEarlyAsk(fmtClock(leftSec)) : t.doneEarlyNotStarted}</p>
              <div className="row">
                <button className="confirm" onClick={finishStep}>{t.doneEarlyConfirm}</button>
                <button onClick={() => setEarlyFor(null)}>{t.keepWaiting}</button>
              </div>
            </div>
          ) : (
            <button className={!step.timerMin || timerOver ? 'primary' : undefined} onClick={finishStep}>{step.timerMin ? t.done : t.next}</button>
          )}
        </div>
      ) : (
        <>
          <p className="card">{t.cookDone} {t.safety}</p>
          <RecordForm t={t} state={state} soup={soup} plannedL={plannedL} partPlan={partPlan} sharedPot={sharedHere && shared ? shared : undefined} boneSwap={swapH !== undefined} />
        </>
      )}

      {step && settings.assist !== 'minimal' && (
        <ol className="route">
          {shown.map((s, i) => (
            <li key={s.id} className={i < shownNow ? 'doneStep' : i === shownNow ? 'nowStep' : ''}>
              {t.steps[s.key].text(s.params ?? {})}
            </li>
          ))}
        </ol>
      )}
      </>}

      <details className="card fold">
        <summary>{t.cookNotes}</summary>
        {prep && settings.assist !== 'minimal' && <p className="small">{prep}</p>}
        <h4>{t.oil}</h4>
        {(soup === 'chicken_chintan' || soup === 'chicken_paitan' || soup === 'pork') && <p>{t.todayOil}</p>}
        <p className="small">{t.otherOilMethods}</p>
        {!katsuFirst && katsu}
        <AdvancedBatchOptions t={t} state={state} editable={false} />
      </details>
      <button className="quiet" onClick={() => { setEarlyFor(null); setCook({ soup: null, index: 0, timerStartedAt: null, everyH: null }); }}>{t.resetCook}</button>
    </section>
  );
}

/** The step timer as a ring that empties as the time runs out. */
function TimerRing({ t, leftSec, totalSec, over }: { t: Strings; leftSec: number; totalSec: number; over: boolean }) {
  const r = 52;
  const c = 2 * Math.PI * r;
  const frac = totalSec > 0 ? Math.min(1, Math.max(0, leftSec / totalSec)) : 0;
  return (
    <div className={`timer ${over ? 'over' : ''}`}>
      <svg viewBox="0 0 120 120" width="132" height="132" aria-hidden="true">
        <circle className="timer-track" cx="60" cy="60" r={r} />
        <circle className="timer-fill" cx="60" cy="60" r={r} transform="rotate(-90 60 60)" strokeDasharray={`${frac * c} ${c}`} />
      </svg>
      <p className="timer-read"><small>{t.timerLeft}</small><b>{fmtClock(leftSec)}</b></p>
      {over && <p className="timer-done">{t.timerDone}</p>}
    </div>
  );
}

/** Asked before the first step: how long each long-boil timer runs (owner, 2026-11-30). */
function TimerAsk({ t, choices, onPick }: {
  t: Strings; choices: ReturnType<typeof boilTimerChoices>; onPick: (everyH: number) => void;
}) {
  return (
    <div className="card">
      <h3>{t.timerAsk}</h3>
      <p className="small">{t.timerAskHint}</p>
      {choices.map(({ everyH, timersMin }) => {
        const even = timersMin.every((min) => min === timersMin[0]);
        return (
          <button key={everyH} type="button" onClick={() => onPick(everyH)}>
            {t.timerChoice(t.fmtDuration(even ? timersMin[0] : everyH * 60), timersMin.length, even)}
          </button>
        );
      })}
    </div>
  );
}

function RecordForm({ t, state, soup, plannedL: partPlannedL, partPlan, sharedPot, boneSwap = false }: {
  t: Strings; state: AppState; soup: SoupKey; plannedL: number; partPlan: ReturnType<typeof planBatchL>;
  /** Pork and chicken paitan in one pot: the record covers the whole pot and teaches no amounts. */
  sharedPot?: SharedPot;
  /** A bone swap used the bones twice: the record counts both and teaches no amounts. */
  boneSwap?: boolean;
}) {
  const { plan } = state;
  const ing = partPlan.ingredient;
  const plannedL = sharedPot ? sharedPot.finishedL : partPlannedL;
  const planned = sharedPot ? sharedPot.porkKg + sharedPot.chickenKg : ing.kind === 'dashi' ? ing.g : ing.kg * (boneSwap ? 2 : 1);
  const [actualMl, setActualMl] = useState(Math.round(plannedL * 1000));
  const [waterMl, setWaterMl] = useState(Math.round((sharedPot ? sharedPot.startWaterL + sharedPot.chickenWaterL : partPlan.waterL) * 1000));
  const [brix, setBrix] = useState('');
  const [waterType, setWaterType] = useState<Session['waterType']>('tap');
  const [hardness, setHardness] = useState('');
  const [potName, setPotName] = useState('');
  const [used, setUsed] = useState(Math.round(planned * 100) / 100);
  const [body, setBody] = useState<BodyNote | ''>('');
  const [savedId, setSavedId] = useState<string | null>(null);

  const result = evaluateSession({ soup, plannedL, actualL: actualMl / 1000, ingredientAmount: used, brix: brix ? +brix : undefined });
  // Blended niboshi has no g/L starting value to replace (owner, 2026-12-01), and its record must not move the clear broth's.
  const blend = partPlan.waterToCover === true;
  const noLearning = blend || boneSwap;
  const proposal = sharedPot || noLearning ? null : proposeOverride(soup, plan.richness, result, plan.parts.length > 1);
  const hasActual = result.actualKgPerL !== null || result.actualGPerL !== null;
  const approved = proposal ? state.book.overrides[proposal.key] === proposal.value : false;

  const save = () => {
    const id = uid();
    const rec: Session = {
      id, date: localDate(), soup, richness: plan.richness, potName,
      plannedL, actualL: actualMl / 1000, waterL: waterMl / 1000, brix: brix ? +brix : null,
      waterType, hardness: hardness ? +hardness : null, tasteLevel: null, toppedUp: null,
      strength: state.settings.strength,
      expectedLow: null,
      expectedHigh: null,
      body: body || null,
      usedPerL: !sharedPot && !noLearning && actualMl > 0 && used > 0 ? used / (actualMl / 1000) : null,
    };
    update((s) => ({ ...s, book: { ...s.book, sessions: [rec, ...s.book.sessions] } }));
    setSavedId(id);
  };

  return (
    <div>
      <h3>{t.record}</h3>
      <label>{t.actualVolume}<input type="number" value={actualMl} onChange={(e) => setActualMl(+e.target.value)} /></label>
      <label>{t.actualWater}<input type="number" value={waterMl} onChange={(e) => setWaterMl(+e.target.value)} /></label>
      <label>{t.ingredientUsed} ({ing.kind === 'dashi' ? 'g' : 'kg'})<input type="number" step="any" value={used} onChange={(e) => setUsed(+e.target.value)} /></label>
      <label>{t.brix}<input type="number" step="any" value={brix} onChange={(e) => setBrix(e.target.value)} /></label>
      <label>{t.waterType}
        <select value={waterType} onChange={(e) => setWaterType(e.target.value as Session['waterType'])}>
          {(['tap', 'soft', 'hard', 'filtered'] as const).map((w) => <option key={w} value={w}>{t.waterTypes[w]}</option>)}
        </select>
      </label>
      <label>{t.hardness}<input type="number" step="any" value={hardness} onChange={(e) => setHardness(e.target.value)} /></label>
      <label>{t.potName}<input value={potName} onChange={(e) => setPotName(e.target.value)} /></label>
      <label>{t.bodyNote}
        <select value={body} onChange={(e) => setBody(e.target.value as BodyNote | '')}>
          <option value="">{t.none}</option>
          {(['thin', 'right', 'heavy'] as const).map((b) => <option key={b} value={b}>{t.bodyNames[b]}</option>)}
        </select>
      </label>
      {body === 'thin' && <p className="small">{t.thinNext}</p>}

      <div className="card">
        <h3>{t.extracted}</h3>
        <p>{t.ratioText(Math.round(result.volumeRatio * 100))}</p>
        {result.actualKgPerL !== null && <p className="small">{t.actualPerL(`${result.actualKgPerL.toFixed(3)} kg`)}</p>}
        {result.actualGPerL !== null && <p className="small">{t.actualPerL(`${result.actualGPerL.toFixed(1)} g`)}</p>}
        {result.brixKgPerL !== null && <p className="small">{t.brixCompare(result.brixKgPerL.toFixed(2))}</p>}
        {sharedPot && <p className="small">{t.sharedRecordNote}</p>}
        {hasActual && !proposal && !sharedPot && !noLearning && <p className="small">{t.proposalRejected}</p>}
        {proposal && (
          <>
            <p className="small">{t.proposal(String(proposal.value))}</p>
            {approved ? <p className="small">{t.approved}</p> : (
              <button onClick={() => update((s) => ({ ...s, book: { ...s.book, overrides: { ...s.book.overrides, [proposal.key]: proposal.value } } }))}>{t.approve}</button>
            )}
          </>
        )}
      </div>
      <button disabled={savedId !== null} onClick={save}>{savedId ? t.saved : t.save}</button>
    </div>
  );
}
