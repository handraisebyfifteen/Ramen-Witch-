import { Strings } from '../i18n/strings';
import { AppState, AdvancedBatchState } from '../store/types';
import { update } from '../store/store';
import { boneSwapAtH, canSwapBones, planFromState, porkSwapTotalHours } from '../store/planFromState';
import { BONE_SWAP, BoneSwapH, BoneSwapSoup, PRE_COOKS, STEAM } from '../data/methods';
import { chickenChintanPlan, kombuReplacementPlan, niboshiStagePlan, PorkPart, porkReverseSchedule, thickCutKatsuobushiCooling } from '../engine/advancedBatch';

const defaultAdvanced = (): AdvancedBatchState => ({
  chintanPrewarm: false, skimScum: 'skim', porkPreCook: 'blanch', chickenPreCook: 'steam', porkParts: ['leg'], porkFinishAtMin: 20 * 60, legHeadHours: 12,
  handBlenderFinish: false, katsuMethod: 'owner', niboshiMethod: 'clear', niboshiSoak: '30-minutes', niboshiStrength: 'light', niboshiSecondG: 0, kombuReplacementAmountsG: [], kombuMethod: 'heat', boneSwapAtH: {},
});
type NiboshiMethod = NonNullable<AdvancedBatchState['niboshiMethod']>;
type KombuMethod = NonNullable<AdvancedBatchState['kombuMethod']>;
/** A typed niboshi amount belongs to one method: switching starts the other from its own amount. */
const withoutNiboshi = (amountsG: AppState['plan']['amountsG']) => { const next = { ...(amountsG ?? {}) }; delete next.niboshi; return next; };
const allPorkParts: PorkPart[] = ['leg', 'head', 'chicken-feet', 'back-bones', 'niboshi'];
/** "HH:MM" on the clock. */
const clockText = (min: number) => {
  const value = ((min % 1440) + 1440) % 1440;
  return `${String(Math.floor(value / 60)).padStart(2, '0')}:${String(value % 60).padStart(2, '0')}`;
};
/** A clock time in the schedule. Starts before midnight say "the day before"; a pork schedule never ends on a later day. */
const timeText = (min: number, t: Strings) => (min < 0 ? t.dayBefore(clockText(min)) : clockText(min));

export function AdvancedBatchOptions({ t, state, editable = true }: { t: Strings; state: AppState; editable?: boolean }) {
  const a = state.plan.advanced ?? defaultAdvanced();
  const combo = planFromState(state);
  const soups = state.plan.parts.map((p) => p.soup);
  const set = (patch: Partial<AdvancedBatchState>, planPatch: Partial<AppState['plan']> = {}) => update((s) => ({
    ...s, plan: { ...s.plan, ...planPatch, advanced: { ...(s.plan.advanced ?? defaultAdvanced()), ...patch } },
  }));
  const pork = porkReverseSchedule({ parts: a.porkParts, finishAtMin: a.porkFinishAtMin, legHeadHours: a.legHeadHours, handBlenderFinish: a.handBlenderFinish, totalHours: porkSwapTotalHours(state) });
  // Bone swap (owner, 2026-12-01): pork and chicken paitan in a pot of their own. The shared pot never swaps.
  const swapSoups = (['pork', 'chicken_paitan'] as const).filter((soup) => soups.includes(soup) && canSwapBones(state, soup));
  const setSwap = (soup: BoneSwapSoup, value: string) => {
    const next = { ...(a.boneSwapAtH ?? {}) };
    if (value === '') delete next[soup]; else next[soup] = Number(value) as BoneSwapH;
    set({ boneSwapAtH: next });
  };
  const niboshiPart = combo.parts.find((p) => p.soup === 'niboshi');
  const niboshiMethod: NiboshiMethod = a.niboshiMethod ?? 'clear';
  const niboshiTotal = niboshiPart?.plan.ingredient.kind === 'dashi' ? niboshiPart.plan.ingredient.g : 0;
  const niboshiFirst = Math.max(0.001, niboshiTotal - a.niboshiSecondG);
  const niboshi = niboshiPart ? niboshiStagePlan({ finishedL: niboshiPart.finishedL, firstStageG: niboshiFirst, secondStageG: a.niboshiSecondG, soak: a.niboshiSoak, strength: a.niboshiStrength }) : null;
  const kombuPart = combo.parts.find((p) => p.soup === 'kombu');
  const kombuMethod: KombuMethod = a.kombuMethod ?? 'heat';
  const replacementG = a.kombuReplacementAmountsG.reduce((sum, x) => sum + x, 0);
  const kombuTotal = kombuPart?.plan.ingredient.kind === 'dashi' ? kombuPart.plan.ingredient.g : 0;
  const kombuInitial = Math.max(0.001, kombuTotal - replacementG);
  const kombu = kombuPart ? kombuReplacementPlan(kombuInitial, a.kombuReplacementAmountsG, kombuPart.finishedL, state.plan.parts.length > 1) : null;
  const katsu = combo.parts.find((p) => p.soup === 'katsuobushi');
  const cooling = katsu && state.plan.thickCut ? thickCutKatsuobushiCooling(katsu.finishedL) : null;
  const chintan = chickenChintanPlan(a.chintanPrewarm);

  if (!soups.some((soup) => ['chicken_chintan', 'chicken_paitan', 'pork', 'niboshi', 'kombu', 'katsuobushi'].includes(soup))) return null;
  const preCookSelect = (label: string, value: 'blanch' | 'steam', key: 'porkPreCook' | 'chickenPreCook') => <label>{label}<select disabled={!editable} value={value} onChange={(e) => set({ [key]: e.target.value as 'blanch' | 'steam' })}>{PRE_COOKS.map((x) => <option key={x} value={x}>{t.preCookChoices[x]}</option>)}</select></label>;
  const porkPre = a.porkPreCook ?? 'blanch';
  const chickenPre = a.chickenPreCook ?? 'steam';
  return <details className="card" open={!editable}>
    <summary>{t.advancedBatch}</summary>
    {soups.includes('chicken_chintan') && <div className="item">
      <label className="check"><input disabled={!editable} type="checkbox" checked={a.chintanPrewarm} onChange={(e) => set({ chintanPrewarm: e.target.checked })} /> {t.optionalPrewarm}</label>
      <label>{t.skimChoice}<select disabled={!editable} value={a.skimScum} onChange={(e) => set({ skimScum: e.target.value as AdvancedBatchState['skimScum'] })}><option value="skim">{t.skimChoices.skim}</option><option value="leave">{t.skimChoices.leave}</option></select></label>
      <p className="small">{t.totalCookTime(t.fmtDuration(chintan.totalDurationMin))}</p>
    </div>}
    {(soups.includes('pork') || soups.includes('chicken_paitan')) && <div className="item">
      <h4>{t.preCook}</h4>
      {soups.includes('pork') && preCookSelect(t.preCookPork, porkPre, 'porkPreCook')}
      {soups.includes('chicken_paitan') && preCookSelect(t.preCookChicken, chickenPre, 'chickenPreCook')}
      {((soups.includes('pork') && porkPre === 'steam') || (soups.includes('chicken_paitan') && chickenPre === 'steam')) && <p className="small">{t.steamGuide(STEAM.minutes, STEAM.largeMinutes, STEAM.largeFromKg, STEAM.flipAtMin)}</p>}
    </div>}
    {swapSoups.length > 0 && <div className="item">
      <h4>{t.boneSwap}</h4>
      {swapSoups.map((soup) => <label key={soup}>{soup === 'pork' ? t.preCookPork : t.preCookChicken}<select disabled={!editable} value={String(a.boneSwapAtH?.[soup] ?? '')} onChange={(e) => setSwap(soup, e.target.value)}>
        <option value="">{t.boneSwapNone}</option>
        {BONE_SWAP.atHours.map((h) => <option key={h} value={String(h)}>{t.boneSwapAt(h, BONE_SWAP.totalHours)}</option>)}
      </select></label>)}
      <p className="small">{t.boneSwapNote}</p>
    </div>}
    {soups.includes('pork') && <div className="item">
      <h4>{t.porkParts}</h4>
      <div className="circle-role-options">{allPorkParts.map((part) => <label className="check" key={part}><input disabled={!editable} type="checkbox" checked={a.porkParts.includes(part)} onChange={() => {
        if (a.porkParts.includes(part) && a.porkParts.length === 1) return;
        set({ porkParts: a.porkParts.includes(part) ? a.porkParts.filter((x) => x !== part) : [...a.porkParts, part] });
      }} /> {t.porkPartNames[part]}</label>)}</div>
      <label>{t.finishTime}<input disabled={!editable} type="time" value={clockText(a.porkFinishAtMin)} onChange={(e) => { const [h, m] = e.target.value.split(':').map(Number); if (Number.isFinite(h + m)) set({ porkFinishAtMin: h * 60 + m }); }} /></label>
      {!boneSwapAtH(state, 'pork') && <label>{t.legHeadHours}<input disabled={!editable} type="number" min={10} max={14} step={1} value={a.legHeadHours} onChange={(e) => set({ legHeadHours: +e.target.value })} /></label>}
      {pork.calculated && <><p>{t.startAt(timeText(pork.startAtMin, t))}</p><p className="small">{t.totalCookTime(t.fmtDuration(pork.totalDurationMin))}</p><ul>{pork.additions.map((x) => <li key={x.part}>{t.addAt(t.porkPartNames[x.part], timeText(x.startAtMin, t))}</li>)}</ul></>}
      <label className="check"><input disabled={!editable} type="checkbox" checked={a.handBlenderFinish} onChange={(e) => set({ handBlenderFinish: e.target.checked })} /> {t.handBlenderFinish}</label>
      {a.handBlenderFinish && <p>{t.hotSplashWarning}</p>}
    </div>}
    {niboshiPart && <div className="item">
      <label>{t.niboshiMethod}<select disabled={!editable} value={niboshiMethod} onChange={(e) => set({ niboshiMethod: e.target.value as NiboshiMethod, niboshiSecondG: 0 }, { amountsG: withoutNiboshi(state.plan.amountsG) })}><option value="clear">{t.niboshiMethods.clear}</option><option value="blend">{t.niboshiMethods.blend}</option></select></label>
      {niboshiMethod === 'blend' ? <p className="small">{t.niboshiBlendGuide}</p> : <>
      <label>{t.niboshiSoak}<select disabled={!editable} value={a.niboshiSoak} onChange={(e) => set({ niboshiSoak: e.target.value as AdvancedBatchState['niboshiSoak'] })}><option value="30-minutes">{t.soak30}</option><option value="overnight-in-fridge">{t.soakFridge}</option></select></label>
      <label>{t.niboshiExtraction}<select disabled={!editable} value={a.niboshiStrength} onChange={(e) => set({ niboshiStrength: e.target.value as AdvancedBatchState['niboshiStrength'] })}><option value="light">{t.niboshiLight}</option><option value="strong">{t.niboshiStrong}</option></select></label>
      <label>{t.secondNiboshi}<input disabled={!editable} type="number" min={0} value={a.niboshiSecondG} onChange={(e) => { const second = Math.max(0, +e.target.value); const first = Math.max(0, niboshiTotal - a.niboshiSecondG); set({ niboshiSecondG: second }, { amountsG: { ...state.plan.amountsG, niboshi: first + second } }); }} /></label>
      {a.niboshiSecondG > 0 && <p>{t.secondNiboshiGuide}</p>}
      {niboshi?.calculated && <p className="small">{niboshi.totalG.toFixed(0)} g / {niboshi.gPerL.toFixed(0)} g/L / {niboshi.salinityPct.toFixed(2)}%</p>}
      </>}
    </div>}
    {kombuPart && <div className="item">
      <label>{t.kombuMethod}<select disabled={!editable} value={kombuMethod} onChange={(e) => set({ kombuMethod: e.target.value as KombuMethod, kombuReplacementAmountsG: [] })}><option value="heat">{t.kombuMethods.heat}</option><option value="cold">{t.kombuMethods.cold}</option></select></label>
      {kombuMethod === 'cold' ? <p className="small">{t.kombuColdGuide}</p> : <>
      <h4>{t.kombuReplacement}</h4>
      {a.kombuReplacementAmountsG.map((amount, index) => <label key={index}>{t.replacementAt(index + 1, (index + 1) * 90)}<input disabled={!editable} type="number" min={0.1} value={amount} onChange={(e) => { const values = [...a.kombuReplacementAmountsG]; values[index] = Math.max(.1, +e.target.value); set({ kombuReplacementAmountsG: values }); }} /></label>)}
      {editable && <button onClick={() => {
        const values = [...a.kombuReplacementAmountsG, 10];
        set({ kombuReplacementAmountsG: values });
      }}>{t.addReplacement}</button>}
      {kombu?.calculated && <><p className="small">{t.totalKombu(`${kombu.totalG.toFixed(0)} g / ${kombu.gPerL.toFixed(1)} g/L`)}</p>{kombu.tooStrong && <p>{t.kombuWarn}</p>}</>}
      </>}
    </div>}
    {katsu && state.plan.thickCut && <div className="item"><label>{t.katsuMethod}<select disabled={!editable} value={a.katsuMethod} onChange={(e) => set({ katsuMethod: e.target.value as AdvancedBatchState['katsuMethod'] })}><option value="owner">{t.katsuMethods.owner}</option><option value="simmer40">{t.katsuMethods.simmer40}</option></select></label>{a.katsuMethod === 'owner' && cooling?.calculated && <p>{cooling.cooling.method === 'room-temperature-while-steeping' ? t.coolingRoomKatsu : t.coolingActive}</p>}</div>}
  </details>;
}
