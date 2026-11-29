import { useEffect, useMemo, useRef, useState } from 'react';
import { Strength } from '../data/strength';
import { Crest, SweetIcon } from '../data/tareIngredients';
import { resolveCircle, summonSpeedMultiplier, SUMMON_CHARGE_START_MS, SUMMON_DURATION_MS, SUMMON_REVEAL_MS } from '../engine/circle';
import { SoupKey, witchOfSoup } from '../engine/plan';
import { Strings } from '../i18n/strings';
import { TarePage } from '../store/types';
import { WitchImage } from './art';

export type CirclePhase = 'idle' | 'summoning' | 'charging' | 'reveal' | 'complete';

interface Props {
  page: TarePage;
  strength: Strength;
  pairedSoups: SoupKey[];
  t: Strings;
  costume: boolean;
  canSummon?: boolean;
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

export function MagicCircle({ page, strength, pairedSoups, t, costume, canSummon = true, onSummonComplete, gauge, pulse }: Props) {
  const circle = useMemo(() => resolveCircle({ tareType: page.type, ingredients: page.ingredients, strength, pairedSoups, finalG: page.finalG }), [page, strength, pairedSoups]);
  const [phase, setPhase] = useState<CirclePhase>('idle');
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
  const summon = () => {
    if (!canSummon || phase === 'summoning' || phase === 'charging' || phase === 'reveal') return;
    clearTimers();
    if (reduce) { finish(); return; }
    setPhase('summoning');
    startMotion();
    timers.current.push(
      window.setTimeout(() => setPhase('charging'), SUMMON_CHARGE_START_MS),
      window.setTimeout(() => { setPhase('reveal'); timers.current.push(window.setTimeout(finish, SUMMON_REVEAL_MS)); }, SUMMON_DURATION_MS),
    );
  };

  const missing = (['salt', 'sweet', 'extract'] as const).filter((role) => !circle.roles[role]);
  const primarySoup = pairedSoups[0];
  const caster = primarySoup ? witchOfSoup(primarySoup) : 'katsuobushi';
  const phaseClass = phase === 'complete' ? 'complete' : phase;
  const summary = t.circleSummary(t.coreNames[circle.coreType], circle.sweetBeads.length, circle.extractContributions.length * 2);

  const gaugeState = gauge ? (gauge.nowPct < gauge.lowPct ? 'under' : gauge.nowPct > gauge.highPct ? 'over' : 'in') : null;

  return (
    <div className={`magic-circle-wrap ${costume ? 'costume' : 'plain'} ${phaseClass} ${gaugeState ? `gauge-${gaugeState}` : ''}`} data-core={circle.coreType} data-complete={circle.complete}>
      {pulse && <span key={pulse.key} className="pour-ripple" style={{ borderColor: pulse.color }} aria-hidden="true" />}
      {gaugeState === 'in' && <span key={`lock-${Math.round(gauge!.nowPct * 100)}`} className="gauge-lock" aria-hidden="true" />}
      <svg className={`magic-circle-svg ${circle.acidGlow ? 'acid-glow' : ''}`} viewBox="0 0 400 400" width="400" height="400" role="img" aria-label={`${t.magicCircle}: ${summary}`}>
        <title>{t.magicCircle}: {summary}</title>
        <circle className="circle-outer" cx="200" cy="200" r={circle.outerRadius} />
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
          {circle.core.type === 'shio' && circle.core.circles.map((item, index) => <circle key={index} className="core-line core-shio" cx={item.x} cy={item.y} r={item.radius} />)}
          {circle.core.type === 'miso' && <>
            <path className="core-triquetra-under" d={circle.core.path} />
            <path className="core-line core-miso" d={circle.core.path} />
          </>}
        </g>}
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
      {(phase === 'summoning' || phase === 'charging' || phase === 'reveal') && <div className="summon-caster">
        <WitchImage witch={caster} t={t} costume={costume} mode="figure" size={88} />
        <div className="bubble" data-placeholder="true">{t.summonChant(t.witches[caster])}</div>
      </div>}
      {onSummonComplete && <button type="button" className="summon-button" onClick={summon} disabled={!canSummon || phase === 'summoning' || phase === 'charging' || phase === 'reveal'}>
        {!canSummon ? t.summonLocked : phase === 'idle' || phase === 'complete' ? t.summon : t.summoning}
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
