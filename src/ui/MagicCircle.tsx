import { useEffect, useId, useMemo, useRef, useState, type CSSProperties } from 'react';
import { Strength } from '../data/strength';
import { Crest, SweetIcon } from '../data/tareIngredients';
import { resolveCircle, ShioCircle, summonSpeedMultiplier, SUMMON_CHARGE_START_MS, SUMMON_DURATION_MS, SUMMON_REVEAL_MS } from '../engine/circle';
import { SoupKey, witchOfSoup } from '../engine/plan';
import { Strings } from '../i18n/strings';
import { TarePage } from '../store/types';
import { WitchImage } from './art';
import { WITCH_ACCENT } from './WitchSelect';

export type CirclePhase = 'idle' | 'summoning' | 'charging' | 'reveal' | 'complete';

interface Props {
  page: TarePage;
  strength: Strength;
  pairedSoups: SoupKey[];
  t: Strings;
  costume: boolean;
  canSummon?: boolean;
  /**
   * Whether Summon is off because the bowl is locked. Only then does the button say to start a new bowl; an empty
   * circle keeps the plain Summon label, disabled (owner, 2026-12-01). Defaults to `!canSummon`.
   */
  lockedByBowl?: boolean;
  onSummonComplete?: () => void;
  /** Tare salt % now and the band the Bowl tab asks for: drawn as a gauge ring around the circle. */
  gauge?: { nowPct: number; lowPct: number; highPct: number } | null;
  /** A ripple in the ingredient's colour each time something is tossed in. */
  pulse?: { key: number; color: string } | null;
}

const crestMark: Record<Crest, string> = {
  glutamate: 'G', inosinate: 'I', guanylate: 'Gu', succinate: 'S', acid: 'A', unknown: '?',
};
const sweetMark: Record<SweetIcon, string> = { 'rice-ear': '🌾', bee: '🐝', 'sugar-pot': '壺', plain: '•' };

/** When the ring changes colour during the summon: blue, red, gold. The charge starts at 8 s. */
const SUMMON_STAGE_MS = [2200, 4400, 6600] as const;
/** The rainbow without green: green stays the 2.0% warning. */
export const PRISM = ['#ff5fd2', '#ff5a5a', '#ffa53a', '#ffe066', '#ffffff', '#9ad8ff', '#b08cff', '#ff5fd2'];
/** Fired at the reveal; the app drops confetti over whatever tab comes next. */
export const CELEBRATE_EVENT = 'ramen-witch:celebrate';
const buzz = (pattern: number[]) => { try { navigator.vibrate?.(pattern); } catch { /* not supported */ } };

/** Gap between two circles going up: one after another when an extract adds two, a quick run on opening a page, a
 * slow volley at the summon (19 circles end well before the charge at 8 s). */
const FIREWORK_STEP_MS = { add: 420, open: 110, summon: 340 } as const;
const SPARKS = 16;
const SPARK_LEN = 46;

/** When each shio circle goes up. A circle keeps the delay it got when it first appeared, so a later render never
 * restarts or hides it; circles added together go up one after another. */
function useFireworkDelays(count: number): number[] {
  const delays = useRef(new Map<number, number>());
  const opened = useRef(false);
  for (const i of [...delays.current.keys()]) if (i >= count) delays.current.delete(i);
  const fresh = Array.from({ length: count }, (_, i) => i).filter((i) => !delays.current.has(i));
  fresh.forEach((i, n) => delays.current.set(i, opened.current ? n * FIREWORK_STEP_MS.add : i * FIREWORK_STEP_MS.open));
  useEffect(() => { opened.current = true; });
  return Array.from({ length: count }, (_, i) => delays.current.get(i) ?? 0);
}

/**
 * Shio core as fireworks (owner, 2026-12-01: 「花火みたいな感じは？ 円が一個ずつ咲いてくのもいい」). Each circle goes
 * up from the centre as a spark, bursts where it belongs, throws sparks and falling glitter, and its ring opens in
 * white and settles gold; one circle at a time. The bursts are drawn at full size outside the core's scale, so they
 * read even when the core is small. The summon fires every circle again, centre first, and ends with one big burst
 * from the centre. Nothing turns. Gold and white only: green stays the 2.0% warning.
 */
function ShioBursts({ circles, scale, delays, summoning }: { circles: ShioCircle[]; scale: number; delays: number[]; summoning: boolean }) {
  return (
    <g className="shio-bursts" aria-hidden="true">
      {circles.map((c, i) => {
        const t = summoning ? i * FIREWORK_STEP_MS.summon : delays[i];
        const x = 200 + (c.x - 200) * scale;
        const y = 200 + (c.y - 200) * scale;
        return (
          <g key={summoning ? `summon-${i}` : i} className="shio-fw" style={{ '--t': `${t}ms` } as CSSProperties}>
            {c.ring > 0 && <line className="fw-trail" x1={200} y1={200} x2={x} y2={y} pathLength={1} />}
            <circle className="fw-flash" cx={x} cy={y} r={9} />
            {Array.from({ length: SPARKS }, (_, k) => {
              const a = ((k * 360) / SPARKS + i * 11) * (Math.PI / 180);
              const len = SPARK_LEN * (k % 2 ? 0.72 : 1);
              return <line key={k} className={`fw-spark ${k % 2 ? 'alt' : ''}`} x1={x} y1={y} x2={x + Math.cos(a) * len} y2={y + Math.sin(a) * len} pathLength={1} />;
            })}
            {Array.from({ length: SPARKS / 2 }, (_, k) => {
              const a = (((k * 2 + 1) * 360) / SPARKS + i * 11) * (Math.PI / 180);
              return <circle key={`g${k}`} className="fw-glitter" cx={x + Math.cos(a) * SPARK_LEN * 0.95} cy={y + Math.sin(a) * SPARK_LEN * 0.95} r={1.8} />;
            })}
          </g>
        );
      })}
      {summoning && (
        <g className="shio-fw shio-finale" style={{ '--t': `${circles.length * FIREWORK_STEP_MS.summon + 300}ms` } as CSSProperties}>
          <circle className="fw-flash" cx={200} cy={200} r={22} />
          {Array.from({ length: 28 }, (_, k) => {
            const a = ((k * 360) / 28) * (Math.PI / 180);
            const len = k % 2 ? 120 : 160;
            return <line key={k} className={`fw-spark ${k % 2 ? 'alt' : ''}`} x1={200} y1={200} x2={200 + Math.cos(a) * len} y2={200 + Math.sin(a) * len} pathLength={1} />;
          })}
          {Array.from({ length: 14 }, (_, k) => {
            const a = (((k * 2 + 1) * 360) / 28) * (Math.PI / 180);
            return <circle key={`g${k}`} className="fw-glitter" cx={200 + Math.cos(a) * 150} cy={200 + Math.sin(a) * 150} r={2.4} />;
          })}
        </g>
      )}
    </g>
  );
}

/** Green is reserved for the 2.0% warning. A custom green is displayed as neutral purple on the circle. */
export function safeCircleColor(color: string): string {
  const match = /^#([0-9a-f]{2})([0-9a-f]{2})([0-9a-f]{2})$/i.exec(color);
  if (!match) return '#6d5a9c';
  const [r, g, b] = match.slice(1).map((part) => Number.parseInt(part, 16));
  return g > r * 1.08 && g > b * 1.08 ? '#6d5a9c' : color;
}

function useReducedMotion(): boolean {
  const [reduced, setReduced] = useState(false);
  useEffect(() => {
    const query = window.matchMedia('(prefers-reduced-motion: reduce)');
    const change = () => setReduced(query.matches);
    change();
    query.addEventListener?.('change', change);
    return () => query.removeEventListener?.('change', change);
  }, []);
  return reduced;
}

export function MagicCircle({ page, strength, pairedSoups, t, costume, canSummon = true, lockedByBowl, onSummonComplete, gauge, pulse }: Props) {
  const circle = useMemo(() => resolveCircle({ tareType: page.type, ingredients: page.ingredients, strength, pairedSoups, finalG: page.finalG }), [page, strength, pairedSoups]);
  const [phase, setPhase] = useState<CirclePhase>('idle');
  // The summon show (owner, 2026-12-01: 「もっと全体的に派手にパチンコの確定演出みたいな」): the ring climbs blue → red →
  // gold, then the confirm slams in. Gold and white, plus a prism with no green when the tare is on target.
  const [stage, setStage] = useState(0);
  const wrapRef = useRef<HTMLDivElement>(null);
  const prismId = `prism-${useId().replace(/[^a-zA-Z0-9_-]/g, '')}`;
  const timers = useRef<number[]>([]);
  const frame = useRef<number | null>(null);
  const sweetRotor = useRef<SVGGElement>(null);
  const extractRotor = useRef<SVGGElement>(null);
  const motion = useRef({ last: 0, start: 0, sweet: 0, extract: 0 });
  const prefersReducedMotion = useReducedMotion();
  const reduce = prefersReducedMotion;
  const clearTimers = () => {
    timers.current.forEach(window.clearTimeout); timers.current = [];
    if (frame.current !== null) window.cancelAnimationFrame(frame.current);
    frame.current = null;
  };
  useEffect(() => clearTimers, []);

  const finish = () => {
    clearTimers();
    setStage(0);
    setPhase('complete');
    timers.current.push(window.setTimeout(() => onSummonComplete?.(), 0));
  };
  const startMotion = () => {
    const start = performance.now();
    motion.current = { last: start, start, sweet: 0, extract: 0 };
    const step = (now: number) => {
      const state = motion.current;
      const dt = Math.min(0.05, (now - state.last) / 1000);
      state.last = now;
      const multiplier = summonSpeedMultiplier(now - state.start);
      state.sweet = (state.sweet + 12 * multiplier * dt) % 360;
      state.extract = (state.extract + 36 * multiplier * dt) % 360;
      if (sweetRotor.current) sweetRotor.current.style.transform = `rotate(${state.sweet}deg)`;
      if (extractRotor.current) extractRotor.current.style.transform = `rotate(${state.extract}deg)`;
      frame.current = window.requestAnimationFrame(step);
    };
    frame.current = window.requestAnimationFrame(step);
  };
  // Shio (owner, 2026-12-01): nothing turns. The Flower of Life opens from the centre as it grows, and at the summon
  // its circles light up ring by ring. The core keeps its place, orientation and size (owner, 2026-11-24).
  const still = circle.coreType === 'shio';
  const fireworkDelays = useFireworkDelays(circle.core.type === 'shio' && circle.roles.salt ? circle.core.circles.length : 0);
  const summon = () => {
    if (!canSummon || phase === 'summoning' || phase === 'charging' || phase === 'reveal') return;
    clearTimers();
    if (reduce) { finish(); return; }
    setPhase('summoning');
    setStage(0);
    wrapRef.current?.scrollIntoView?.({ block: 'center', behavior: 'smooth' });
    buzz([20]);
    if (!still) startMotion();
    const confirmedPremium = premium;
    timers.current.push(
      window.setTimeout(() => { setStage(1); buzz([25]); }, SUMMON_STAGE_MS[0]),
      window.setTimeout(() => { setStage(2); buzz([25, 50, 25]); }, SUMMON_STAGE_MS[1]),
      window.setTimeout(() => setStage(3), SUMMON_STAGE_MS[2]),
      window.setTimeout(() => { setPhase('charging'); buzz([40, 60, 40, 60, 160]); }, SUMMON_CHARGE_START_MS),
      window.setTimeout(() => {
        setPhase('reveal');
        // Confetti lives in the app, so it keeps falling on the Bowl tab the summon opens.
        window.dispatchEvent(new CustomEvent(CELEBRATE_EVENT, { detail: { premium: confirmedPremium } }));
        timers.current.push(window.setTimeout(finish, SUMMON_REVEAL_MS));
      }, SUMMON_DURATION_MS),
    );
  };

  const missing = (['salt', 'sweet', 'extract'] as const).filter((role) => !circle.roles[role]);
  const primarySoup = pairedSoups[0];
  const caster = primarySoup ? witchOfSoup(primarySoup) : 'katsuobushi';
  const phaseClass = phase === 'complete' ? 'complete' : phase;
  const summary = t.circleSummary(t.coreNames[circle.coreType], circle.sweetBeads.length, circle.extractContributions.length * 2);

  const gaugeState = gauge ? (gauge.nowPct < gauge.lowPct ? 'under' : gauge.nowPct > gauge.highPct ? 'over' : 'in') : null;
  /** A complete circle on target (or a saved page, which has no target ring) gets the rainbow confirm. */
  const premium = circle.complete && (gaugeState === null || gaugeState === 'in');
  // The moment the tare lands on target, the circle calls it (a reach, before the summon's confirm).
  const lastGauge = useRef(gaugeState);
  const [lockKey, setLockKey] = useState(0);
  useEffect(() => {
    if (gaugeState === 'in' && lastGauge.current !== null && lastGauge.current !== 'in') setLockKey(Date.now());
    lastGauge.current = gaugeState;
  }, [gaugeState]);
  const live = phase === 'summoning' || phase === 'charging' || phase === 'reveal';
  const finale = phase === 'charging' || phase === 'reveal';
  const chant = (still ? t.summonChantShio : t.summonChant)(t.witches[caster]);

  return (
    <div ref={wrapRef} className={`magic-circle-wrap ${costume ? 'costume' : 'plain'} ${phaseClass} ${gaugeState ? `gauge-${gaugeState}` : ''} ${live && premium ? 'premium' : ''}`}
      data-core={circle.coreType} data-complete={circle.complete} data-stage={phase === 'summoning' ? stage : finale ? 3 : 0}>
      {pulse && <span key={pulse.key} className="pour-ripple" style={{ borderColor: pulse.color }} aria-hidden="true" />}
      {gaugeState === 'in' && <span key={`lock-${Math.round(gauge!.nowPct * 100)}`} className="gauge-lock" aria-hidden="true" />}
      {lockKey > 0 && phase === 'idle' && <span key={lockKey} className="lock-tag" aria-hidden="true">{t.gaugeLockTag}</span>}
      <svg className={`magic-circle-svg ${circle.acidGlow ? 'acid-glow' : ''}`} viewBox="0 0 400 400" width="400" height="400" role="img" aria-label={`${t.magicCircle}: ${summary}`}>
        <title>{t.magicCircle}: {summary}</title>
        {finale && premium && <defs>
          {/* User space, not the bounding box: a straight ray has no width, and a box gradient would leave it unpainted. */}
          <linearGradient id={prismId} gradientUnits="userSpaceOnUse" x1="0" y1="0" x2="400" y2="400">
            {PRISM.map((color, i) => <stop key={i} offset={i / (PRISM.length - 1)} stopColor={color} />)}
            <animateTransform attributeName="gradientTransform" type="rotate" from="0 200 200" to="360 200 200" dur="2s" repeatCount="indefinite" />
          </linearGradient>
        </defs>}
        {finale && <g className="charge-rays" aria-hidden="true">
          {Array.from({ length: 24 }, (_, k) => <line key={k} x1="200" y1="200" x2="200" y2={k % 2 ? 6 : -30} transform={`rotate(${k * 15} 200 200)`}
            style={premium ? { stroke: `url(#${prismId})` } : undefined} />)}
        </g>}
        <circle className="circle-outer" cx="200" cy="200" r={circle.outerRadius} style={finale && premium ? { stroke: `url(#${prismId})` } : undefined} />
        {gauge && <GaugeRing r={circle.outerRadius + 11} {...gauge} />}
        {circle.sweetBeads.length > 0 && <g ref={sweetRotor} className="circle-sweet-rotor" aria-hidden="true">
          <circle className="circle-sweet-band" cx="200" cy="200" r="112" />
          {circle.sweetBeads.map((bead, index) => <g key={index} transform={`translate(${bead.x} ${bead.y})`}>
            <circle r={bead.markRadius + 6} fill={safeCircleColor(bead.color)} className="sweet-bead" />
            <text className="sweet-bead-mark" textAnchor="middle" dominantBaseline="central">{sweetMark[bead.icon]}</text>
          </g>)}
        </g>}
        <g ref={extractRotor} className="circle-extract-rotor" aria-hidden="true">
          {circle.extractContributions.flatMap((contribution) => contribution.icons.map((icon) =>
            <g key={`${contribution.source}-${contribution.sourceIndex}-${icon.iconIndex}`} transform={`translate(${icon.x} ${icon.y})`}>
              <circle r={icon.markRadius + 7} fill={safeCircleColor(contribution.color)} className="extract-crest" />
              <text className="extract-crest-mark" textAnchor="middle" dominantBaseline="central">{crestMark[contribution.crest]}</text>
              <title>{contribution.name}: {t.crestNames[contribution.crest]}</title>
            </g>,
          ))}
        </g>
        {circle.roles.salt && <g className="circle-core circle-core-boom" data-core={circle.coreType} aria-hidden="true" transform={`translate(200 200) scale(${circle.coreScale}) translate(-200 -200)`}>
          {circle.core.type === 'shoyu' && <polyline className="core-line core-shoyu" points={circle.core.points.map((point) => `${point.x},${point.y}`).join(' ')} />}
          {circle.core.type === 'shio' && circle.core.circles.map((c, i) => <circle key={phase !== 'idle' ? `summon-${i}` : i} className="core-line core-shio shio-petal"
            cx={c.x} cy={c.y} r={c.radius} style={{ '--t': `${phase !== 'idle' ? i * FIREWORK_STEP_MS.summon : fireworkDelays[i]}ms` } as CSSProperties} />)}
          {circle.core.type === 'miso' && <>
            <path className="core-triquetra-under" d={circle.core.path} />
            <path className="core-line core-miso" d={circle.core.path} />
          </>}
        </g>}
        {circle.roles.salt && circle.core.type === 'shio' && <ShioBursts circles={circle.core.circles} scale={circle.coreScale} delays={fireworkDelays} summoning={phase !== 'idle'} />}
        {(phase === 'reveal' || phase === 'complete') && <>
          <g className="summon-rays" aria-hidden="true">{Array.from({ length: 18 }, (_, index) => <line key={index} x1="200" y1="200" x2="200" y2="35" transform={`rotate(${index * 20} 200 200)`} />)}</g>
          <circle className="summon-shock" cx="200" cy="200" r="45" aria-hidden="true" />
          <g className="summon-particles" aria-hidden="true">{Array.from({ length: 18 }, (_, index) => {
            const angle = index * 20 * Math.PI / 180;
            return <circle key={index} className={index % 2 ? 'particle-white' : 'particle-gold'} cx={200 + Math.cos(angle) * 125} cy={200 + Math.sin(angle) * 125} r={index % 3 === 0 ? 4 : 2.5} style={{ animationDelay: `${(index % 6) * 0.035}s` }} />;
          })}</g>
          <g className="summoned-bowl" aria-hidden="true"><path d="M125 180 L275 180 Q267 272 200 280 Q133 272 125 180 Z" /><ellipse cx="200" cy="180" rx="75" ry="18" /></g>
        </>}
      </svg>
      <div className="circle-status" aria-live="polite">
        <b>{circle.complete ? t.completeCircle : t.incompleteCircle}</b>
        {!circle.complete && <span>{t.missingCircleParts(missing.map((role) => t.circleRoles[role]).join(', '))}</span>}
        {circle.umamiPair && <span>{t.umamiPair}</span>}
        {circle.acidGlow && <span>{t.acidGlow}</span>}
        {circle.sweetRatioPct !== null && <span>{t.shioSweetRatio(circle.sweetRatioPct.toFixed(0))}</span>}
      </div>
      {live && <>
        <p className="visually-hidden" aria-live="polite">{chant}</p>
        <div className="summon-dim" aria-hidden="true" />
        {phase === 'summoning' && <div className="summon-cutin" aria-hidden="true" style={{ '--accent': WITCH_ACCENT[caster] } as CSSProperties}>
          <span className="summon-cutin-band" />
          <WitchImage witch={caster} t={t} costume={costume} mode="figure" size={250} decorative />
          <p className="summon-cutin-text" data-placeholder="true">{chant}</p>
        </div>}
        {phase === 'summoning' && stage > 0 && <span key={`flash-${stage}`} className={`summon-flash stage-${stage}`} aria-hidden="true" />}
        {phase === 'summoning' && (stage === 1 || stage === 2) && <p key={`tag-${stage}`} className={`summon-tag stage-${stage}`} aria-hidden="true">{stage === 1 ? t.summonChance : t.summonHot}</p>}
        {finale && <div className={`summon-slam-box ${premium ? 'premium' : ''}`} aria-hidden="true">
          {/* The band is its own element: behind a text-clipped rainbow, a pseudo-element would paint over the colours. */}
          <span className="summon-slam-band" />
          {/* The rainbow runs letter by letter (solid colours, so it shows on every browser; no green). */}
          <p className={`summon-slam ${premium ? 'premium' : ''}`}>{premium
            ? [...t.summonConfirmPremium].map((ch, i) => <span key={i} style={{ '--i': i } as CSSProperties}>{ch}</span>)
            : t.summonConfirm}</p>
        </div>}
      </>}
      {onSummonComplete && <button type="button" className="summon-button" onClick={summon} disabled={!canSummon || phase === 'summoning' || phase === 'charging' || phase === 'reveal'}>
        {lockedByBowl ?? !canSummon ? t.summonLocked : phase === 'idle' || phase === 'complete' ? t.summon : t.summoning}
      </button>}
      {phase === 'reveal' && <div className="summon-veil" aria-hidden="true" />}
    </div>
  );
}

/**
 * The target ring around the circle (owner, 2026-11-29): the gold arc is the salt % the Bowl tab asks for,
 * the bright arc is the tare's salt % now. Starts at the top and runs clockwise. Never green.
 */
function GaugeRing({ r, nowPct, lowPct, highPct }: { r: number; nowPct: number; lowPct: number; highPct: number }) {
  const max = Math.max(20, highPct * 1.5);
  const c = 2 * Math.PI * r;
  const len = (pct: number) => (Math.min(max, Math.max(0, pct)) / max) * c;
  const deg = (Math.min(max, Math.max(0, nowPct)) / max) * 360;
  return (
    <g className="gauge-ring" aria-hidden="true">
      <circle className="gauge-track" cx="200" cy="200" r={r} />
      <circle className="gauge-zone" cx="200" cy="200" r={r} transform="rotate(-90 200 200)"
        strokeDasharray={`${len(highPct) - len(lowPct)} ${c}`} strokeDashoffset={-len(lowPct)} />
      <circle className="gauge-fill" cx="200" cy="200" r={r} transform="rotate(-90 200 200)" strokeDasharray={`${len(nowPct)} ${c}`} />
      <g className="gauge-spark-turn" style={{ transform: `rotate(${deg}deg)` }}>
        <circle className="gauge-spark" cx="200" cy={200 - r} r="5" />
      </g>
    </g>
  );
}
