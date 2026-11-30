import { useState, type CSSProperties, type ReactElement } from 'react';
import { EGG_BOIL_MIN, EGG_STIR_MIN } from '../data/methods';
import { Strings } from '../i18n/strings';
import { GroupImage } from './art';
import { CountdownTimer } from './shared';

// Placeholder mascots: simple inline SVG, one still picture each, no dialogue.
const Mummy = ({ size = 64 }: { size?: number }) => (
  <svg viewBox="0 0 64 64" width={size} height={size} role="img" aria-label="mummy">
    <rect x="14" y="8" width="36" height="48" rx="14" fill="#f4f1ff" />
    <path d="M14 24h36M14 34h36M16 44h32" stroke="#b8b0d8" strokeWidth="3" />
    <circle cx="26" cy="20" r="3" fill="#14122b" /><circle cx="38" cy="20" r="3" fill="#14122b" />
  </svg>
);
const Pumpkin = ({ size = 64 }: { size?: number }) => (
  <svg viewBox="0 0 64 64" width={size} height={size} role="img" aria-label="jack-o'-lantern egg">
    <ellipse cx="32" cy="36" rx="24" ry="20" fill="#e8892b" />
    <rect x="29" y="10" width="6" height="9" fill="#5a4a2a" />
    <path d="M20 30l6 6h-12zM44 30l6 6h-12z" fill="#14122b" />
    <path d="M20 46q12 8 24 0" stroke="#14122b" strokeWidth="3" fill="none" />
    <circle cx="32" cy="38" r="5" fill="#f2c14e" />
  </svg>
);
const Bat = ({ size = 64 }: { size?: number }) => (
  <svg viewBox="0 0 64 64" width={size} height={size} role="img" aria-label="bat nori">
    <path d="M32 24L20 14L6 22L14 34L24 30L28 44L32 36L36 44L40 30L50 34L58 22L44 14Z" fill="#1c1b22" stroke="#f4f1ff" strokeWidth="1.5" />
    <circle cx="28" cy="26" r="2" fill="#f4f1ff" /><circle cx="36" cy="26" r="2" fill="#f4f1ff" />
  </svg>
);
const Ghost = ({ size = 64 }: { size?: number }) => (
  <svg viewBox="0 0 64 64" width={size} height={size} role="img" aria-label="ghost noodles">
    <path d="M14 56V28a18 18 0 0 1 36 0v28l-6-5-6 5-6-5-6 5-6-5z" fill="#f4f1ff" />
    <circle cx="26" cy="28" r="3" fill="#14122b" /><circle cx="38" cy="28" r="3" fill="#14122b" />
  </svg>
);

type Guest = 'chashu' | 'egg' | 'nori' | 'noodles';
const GUESTS: Guest[] = ['chashu', 'egg', 'nori', 'noodles'];
const ART: Record<Guest, (p: { size?: number }) => ReactElement> = { chashu: Mummy, egg: Pumpkin, nori: Bat, noodles: Ghost };
/** Stage light per guest. No green (fixed rule 13). */
const ACCENT: Record<Guest, string> = { chashu: '#d8cfea', egg: '#e8892b', nori: '#8a74c9', noodles: '#f4f1ff' };

/** The guests as a roster screen: a stage for the guest in focus and a row of tiles. */
export function GuestsView({ t, costume }: { t: Strings; costume: boolean }) {
  const [pkgMin, setPkgMin] = useState(3);
  const [focus, setFocus] = useState<Guest>('chashu');
  const g = t.guests;
  const Art = ART[focus];
  const accent = (k: Guest) => ({ '--accent': ACCENT[k] }) as CSSProperties;
  return (
    <section>
      <GroupImage t={t} costume={costume} />
      <h2>{costume ? t.guestsTitle : t.guestsTitlePlain}</h2>
      <p className="small">{costume ? t.guestsIntro : t.guestsIntroPlain}</p>
      <div className={`char-select guest-select ${costume ? 'costume' : 'plain'}`}>
        {/* The guests' costumes are the Halloween part: the grimoire theme shows the toppings by name only. */}
        <div className="cs-stage picked" style={accent(focus)}>
          {costume && <div className="cs-figure guest-figure" key={focus}><Art size={150} /></div>}
          <div className="cs-plate" key={`plate-${focus}`}>
            {costume && <span className="cs-role">{g[focus].costume}</span>}
            <h3 className="cs-name">{costume ? g[focus].name : g[focus].short}</h3>
            <p className="cs-tip">{g[focus].tip}</p>
          </div>
        </div>
        {/* Both timers stay mounted, so a running one keeps counting while another guest is in focus. */}
        <div className="card" hidden={focus !== 'egg'}>
          <p className="small">{t.eggBoil}: {EGG_BOIL_MIN} {t.minutes}</p>
          <ol className="small egg-steps">
            <li>{t.eggSteps.lower}</li>
            <li>{t.eggSteps.stir(EGG_STIR_MIN.from, EGG_STIR_MIN.to)}</li>
            <li>{t.eggSteps.cool(EGG_BOIL_MIN)}</li>
          </ol>
          <CountdownTimer t={t} minutes={EGG_BOIL_MIN} />
        </div>
        <div className="card" hidden={focus !== 'noodles'}>
          <label>{t.packageMin}<input type="number" min={0.5} step={0.5} value={pkgMin} onChange={(e) => setPkgMin(Math.max(0.5, +e.target.value))} /></label>
          <CountdownTimer key={pkgMin} t={t} minutes={pkgMin} />
        </div>
        <div className="cs-grid guest-grid" role="group" aria-label={t.guestsTitle}>
          {GUESTS.map((k) => {
            const TileArt = ART[k];
            return (
              <button key={k} type="button" aria-pressed={k === focus} style={accent(k)}
                className={`cs-tile ${k === focus ? 'focus' : ''}`} onClick={() => setFocus(k)}>
                {costume && <span className="cs-tile-art"><TileArt size={56} /></span>}
                <span className="cs-tile-name">{g[k].short}</span>
              </button>
            );
          })}
        </div>
      </div>
    </section>
  );
}
