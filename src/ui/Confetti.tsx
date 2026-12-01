import { useEffect, useMemo, useState, type CSSProperties } from 'react';
import { CELEBRATE_EVENT } from './MagicCircle';

/** Gold, white, orange, pink, violet; the rainbow adds red and light blue. Never green (the 2.0% warning colour). */
export const CONFETTI_COLORS = ['#f2c14e', '#fff6d8', '#e07a3f', '#ff7ac8', '#b08cff'];
export const CONFETTI_PRISM = ['#ff5a5a', '#9ad8ff', '#ffe066'];

function Pieces({ premium }: { premium: boolean }) {
  const pieces = useMemo(() => {
    const colors = premium ? [...CONFETTI_COLORS, ...CONFETTI_PRISM] : CONFETTI_COLORS;
    return Array.from({ length: premium ? 110 : 80 }, (_, i) => ({
      '--x': `${Math.random() * 100}vw`,
      '--dx': `${(Math.random() - 0.5) * 30}vw`,
      '--r': `${(Math.random() - 0.5) * 1440}deg`,
      '--d': `${Math.random() * 0.7}s`,
      '--dur': `${2.2 + Math.random() * 1.4}s`,
      '--w': `${6 + Math.random() * 6}px`,
      '--c': colors[i % colors.length],
    }) as CSSProperties);
  }, [premium]);
  return <div className={`confetti ${premium ? 'premium' : ''}`} aria-hidden="true">{pieces.map((style, i) => <i key={i} style={style} />)}</div>;
}

/** Confetti after a summon (owner, 2026-12-01). It belongs to the app, so it keeps falling over the Bowl tab. */
export function Confetti() {
  const [party, setParty] = useState<{ key: number; premium: boolean } | null>(null);
  useEffect(() => {
    let timer = 0;
    const on = (e: Event) => {
      if (window.matchMedia?.('(prefers-reduced-motion: reduce)').matches) return;
      setParty({ key: Date.now(), premium: !!(e as CustomEvent<{ premium?: boolean }>).detail?.premium });
      window.clearTimeout(timer);
      timer = window.setTimeout(() => setParty(null), 4200);
    };
    window.addEventListener(CELEBRATE_EVENT, on);
    return () => { window.removeEventListener(CELEBRATE_EVENT, on); window.clearTimeout(timer); };
  }, []);
  return party ? <Pieces key={party.key} premium={party.premium} /> : null;
}
