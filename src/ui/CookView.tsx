import { useEffect, useRef, useState } from 'react';
import { boneSwapAtH, planFromState, porkSwapTotalHours } from '../store/planFromState';
import { BONE_SWAP } from '../data/methods';
import { localDate } from '../engine/date';
import { SoupKey, planBatchL } from '../engine/plan';
import { evaluateSession, proposeOverride } from '../engine/session';
import { boilTimerChoices, buildTimeline, extractionProgress, TimelineOpts, visibleSteps } from '../engine/timeline';
import { Strings } from '../i18n/strings';
import { update, uid } from '../store/store';
import { AppState, BodyNote, Session } from '../store/types';
import { LEADER, Say, WitchImage } from './art';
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
    return (
      <section>
        <h3>{t.pickSoup}</h3>
        {combo.parts.length === 0 && <p className="small">{t.pickWitchOnPlan}</p>}
        {combo.parts.filter((p) => !(shared && p.soup === 'chicken_paitan')).map((p) => (
          <button key={p.soup} onClick={() => setCook({ soup: p.soup, index: 0, timerStartedAt: null, everyH: null })}>
            {p.soup === 'pork' && shared ? t.sharedPotTitle : soupName(t, p.soup, plan.porkBones)}
          </button>
        ))}
      </section>
    );
  }

  if (soup === 'chicken_paitan' && shared) {
    return (
      <section>
        <h3>{t.soups[soup]}</h3>
        <p className="card">{t.chickenInPorkPot}</p>
        <button onClick={() => setCook({ soup: 'pork', index: 0, timerStartedAt: null, everyH: null })}>{t.openPorkPot}</button>
      </section>
    );
  }

  const partPlan = part?.plan ?? planBatchL(soup, plan.richness, finishedL, { overrides: book.overrides });
  const plannedL = part?.finishedL ?? finishedL;
  const shown = visibleSteps(steps, settings.assist);
  const prep = soup === 'pork' ? t.bonePrep[plan.porkBones ?? 'pork'] : t.prepFacts[soup];

  return (
    <section>
      <h3>{sharedHere ? t.sharedPotTitle : soupName(t, soup, plan.porkBones)}</h3>
      {prep && settings.assist !== 'minimal' && <p className="card small">{prep}</p>}
      <div className="card"><h3>{t.oil}</h3>
        {(soup === 'chicken_chintan' || soup === 'chicken_paitan' || soup === 'pork') && <p>{t.todayOil}</p>}
        <p className="small">{t.otherOilMethods}</p>
      </div>
      {plan.pot.type === 'pressure' && <p className="card" role="note">{t.pressureNote}</p>}
      <AdvancedBatchOptions t={t} state={state} editable={false} />
      {soup === 'katsuobushi' && (
        <div className="card">
          <KatsuCut t={t} thick={plan.thickCut} disabled={cook.index > 0 || timerRunning}
            onChange={(thickCut) => update((s) => ({ ...s, plan: { ...s.plan, thickCut } }))} />
        </div>
      )}
      {askTimers ? <TimerAsk t={t} choices={timerChoices} onPick={(everyH) => setCook({ everyH })} /> : <>
      <Cauldron progress={cook.index >= steps.length ? 1 : progress} label={t.progress} />
      <p className="small">{t.progress}: {Math.round((cook.index >= steps.length ? 1 : progress) * 100)}%</p>

      {step ? (
        <div className="card">
          <p className="small">{t.stepOf(cook.index + 1, steps.length)}</p>
          {settings.assist === 'minimal' ? (
            <>
              <p className="big">{step.params?.tempC && step.params.maxC ? t.minimalHeat(step.params.tempC, step.params.maxC) : step.params?.tempC ? `${step.params.tempC}°C ` : ''}{step.timerMin ? ` ${step.timerMin} ${t.minutes}` : ''}</p>
              {step.final && <Say witch={LEADER} t={t} costume={costume}>{t.leaderLine}</Say>}
            </>
          ) : (
            <>
              <p>{t.steps[step.key].text(step.params ?? {})}</p>
              {settings.assist === 'full'
                ? <Say witch={step.witch} t={t} costume={costume}>{t.steps[step.key].line}</Say>
                : <WitchImage witch={step.witch} t={t} costume={costume} mode="figure" size={72} />}
            </>
          )}
          {step.ghost && (
            <p className="ghost"><span className="deco">👻 </span>{step.ghost === 'topup' ? t.ghostTopup : t.ghostHeat}</p>
          )}
          {step.timerMin ? (
            <>
              <p className="big">{t.timerLeft}: {fmtClock(timerRunning ? leftSec : timerSec)}</p>
              {!timerRunning && <button onClick={() => setCook({ timerStartedAt: Date.now() })}>{t.startTimer}</button>}
              {timerOver && <p>{t.timerDone}</p>}
            </>
          ) : null}
          {askingEarly ? (
            <div className="confirm-early" role="alertdialog" aria-label={t.done}>
              <p>{timerRunning ? t.doneEarlyAsk(fmtClock(leftSec)) : t.doneEarlyNotStarted}</p>
              <div className="row">
                <button className="confirm" onClick={finishStep}>{t.doneEarlyConfirm}</button>
                <button onClick={() => setEarlyFor(null)}>{t.keepWaiting}</button>
              </div>
            </div>
          ) : (
            <button onClick={finishStep}>{step.timerMin ? t.done : t.next}</button>
          )}
        </div>
      ) : (
        <>
          <p className="card">{t.cookDone} {t.safety}</p>
          <RecordForm t={t} state={state} soup={soup} plannedL={plannedL} partPlan={partPlan} sharedPot={sharedHere && shared ? shared : undefined} boneSwap={swapH !== undefined} />
        </>
      )}

      {step && settings.assist !== 'minimal' && (
        <ol className="small">
          {shown.map((s) => (
            <li key={s.id} className={steps.indexOf(s) < cook.index ? 'doneStep' : steps.indexOf(s) === cook.index ? 'nowStep' : ''}>
              {t.steps[s.key].text(s.params ?? {})}
            </li>
          ))}
        </ol>
      )}
      </>}
      <button onClick={() => { setEarlyFor(null); setCook({ soup: null, index: 0, timerStartedAt: null, everyH: null }); }}>{t.resetCook}</button>
    </section>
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
