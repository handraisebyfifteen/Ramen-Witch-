import { useState } from 'react';
import { EGG_BOIL_MIN } from '../data/methods';
import { Strings } from '../i18n/strings';
import { CountdownTimer } from './shared';

// Placeholder mascots: simple inline SVG, one still picture each, no dialogue.
const Mummy = () => (
  <svg viewBox="0 0 64 64" width="64" height="64" role="img" aria-label="mummy">
    <rect x="14" y="8" width="36" height="48" rx="14" fill="#f4f1ff" />
    <path d="M14 24h36M14 34h36M16 44h32" stroke="#b8b0d8" strokeWidth="3" />
    <circle cx="26" cy="20" r="3" fill="#14122b" /><circle cx="38" cy="20" r="3" fill="#14122b" />
  </svg>
);
const Pumpkin = () => (
  <svg viewBox="0 0 64 64" width="64" height="64" role="img" aria-label="jack-o'-lantern egg">
    <ellipse cx="32" cy="36" rx="24" ry="20" fill="#e8892b" />
    <rect x="29" y="10" width="6" height="9" fill="#5a4a2a" />
    <path d="M20 30l6 6h-12zM44 30l6 6h-12z" fill="#14122b" />
    <path d="M20 46q12 8 24 0" stroke="#14122b" strokeWidth="3" fill="none" />
    <circle cx="32" cy="38" r="5" fill="#f2c14e" />
  </svg>
);
const Bat = () => (
  <svg viewBox="0 0 64 64" width="64" height="64" role="img" aria-label="bat nori">
    <path d="M32 24L20 14L6 22L14 34L24 30L28 44L32 36L36 44L40 30L50 34L58 22L44 14Z" fill="#1c1b22" stroke="#f4f1ff" strokeWidth="1.5" />
    <circle cx="28" cy="26" r="2" fill="#f4f1ff" /><circle cx="36" cy="26" r="2" fill="#f4f1ff" />
  </svg>
);
const Ghost = () => (
  <svg viewBox="0 0 64 64" width="64" height="64" role="img" aria-label="ghost noodles">
    <path d="M14 56V28a18 18 0 0 1 36 0v28l-6-5-6 5-6-5-6 5-6-5z" fill="#f4f1ff" />
    <circle cx="26" cy="28" r="3" fill="#14122b" /><circle cx="38" cy="28" r="3" fill="#14122b" />
  </svg>
);

export function GuestsView({ t }: { t: Strings }) {
  const [pkgMin, setPkgMin] = useState(3);
  const g = t.guests;
  return (
    <section>
      <h2>{t.guestsTitle}</h2>
      <p className="small">{t.guestsIntro}</p>
      <div className="card"><Mummy /><h3>{g.chashu.name}</h3><p>{g.chashu.tip}</p></div>
      <div className="card"><Pumpkin /><h3>{g.egg.name}</h3><p>{g.egg.tip}</p>
        <p className="small">{t.eggBoil}: {EGG_BOIL_MIN} {t.minutes}</p>
        <CountdownTimer t={t} minutes={EGG_BOIL_MIN} />
      </div>
      <div className="card"><Bat /><h3>{g.nori.name}</h3><p>{g.nori.tip}</p></div>
      <div className="card"><Ghost /><h3>{g.noodles.name}</h3><p>{g.noodles.tip}</p>
        <label>{t.packageMin}<input type="number" min={0.5} step={0.5} value={pkgMin} onChange={(e) => setPkgMin(Math.max(0.5, +e.target.value))} /></label>
        <CountdownTimer key={pkgMin} t={t} minutes={pkgMin} />
      </div>
    </section>
  );
}
