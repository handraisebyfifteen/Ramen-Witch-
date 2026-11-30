import { useState, type CSSProperties } from 'react';
import { ComboPart, comboName } from '../engine/combo';
import { SoupKey, witchOfSoup } from '../engine/plan';
import { buildTimeline, totalTimerMin, Witch6 } from '../engine/timeline';
import { Strings } from '../i18n/strings';
import { WitchImage } from './art';

export const WITCHES: Witch6[] = ['katsuobushi', 'chicken', 'pork', 'kombu', 'shellfish', 'niboshi'];

/** Stage light per witch, taken from her robe. None is green: green stays the 2.0% warning colour (fixed rule 13). */
export const WITCH_ACCENT: Record<Witch6, string> = {
  katsuobushi: '#c0582f',
  chicken: '#e4b864',
  pork: '#e07a3f',
  kombu: '#8a74c9',
  shellfish: '#5b8ed6',
  niboshi: '#9aa3b5',
};

const SOUPS_OF: Record<Witch6, SoupKey[]> = {
  katsuobushi: ['katsuobushi'], chicken: ['chicken_chintan', 'chicken_paitan'], pork: ['pork'],
  kombu: ['kombu'], shellfish: ['shellfish'], niboshi: ['niboshi'],
};

/** Timer total of each broth's default cooking guide, so the stat comes from the engine, not from new numbers. */
const TIMER_MIN = Object.fromEntries(
  (Object.values(SOUPS_OF).flat()).map((soup) => [soup, totalTimerMin(buildTimeline(soup))]),
) as Record<SoupKey, number>;
const MAX_MIN = Math.max(...Object.values(TIMER_MIN));
/** Gauge width in %, on a log scale so a two-minute steep and an eight-hour boil both read. */
const gauge = (min: number) => Math.max(6, Math.round((100 * Math.log1p(min)) / Math.log1p(MAX_MIN)));

/**
 * Plan page witch picker, laid out like a fighting-game character select: a big stage for the witch in focus,
 * a row of portrait tiles, and the team line-up with the combo name. Tapping a tile adds or removes that witch.
 */
export function WitchSelect({ t, costume, picked, onToggle }: {
  t: Strings; costume: boolean; picked: Witch6[];
  /** Adds or removes a witch. Every witch can leave, so the team can be empty (owner, 2026-11-30). */
  onToggle: (w: Witch6) => void;
}) {
  const [focus, setFocus] = useState<Witch6>(picked[0] ?? WITCHES[0]);
  const order = picked.indexOf(focus);
  const profile = t.witchProfiles[focus];
  const soups = SOUPS_OF[focus];
  // Shellfish has no timed step since 2026-11-30 (lifted out at the boil), so it reads "No timer", not "0 min".
  const timerOf = (soup: SoupKey) => (TIMER_MIN[soup] > 0 ? t.fmtDuration(TIMER_MIN[soup]) : t.csNoTimer);
  const timerText = soups.map((soup) => (soups.length > 1 ? `${t.chickenStyleShort[soup]} ${timerOf(soup)}` : timerOf(soup)));

  const preview = (w: Witch6) => { if (w !== focus) setFocus(w); };
  const pick = (w: Witch6) => { setFocus(w); onToggle(w); };
  const accent = (w: Witch6) => ({ '--accent': WITCH_ACCENT[w] }) as CSSProperties;

  return (
    <div className={`char-select ${costume ? 'costume' : 'plain'}`}>
      <h3 className="cs-title">{t.pickWitches}</h3>
      <div className={`cs-stage ${order >= 0 ? 'picked' : ''}`} style={accent(focus)}>
        <div className="cs-figure" key={`${focus}-${order >= 0}`}>
          <WitchImage witch={focus} t={t} mode="figure" size={250} />
        </div>
        {order >= 0 && <span className="cs-flash" key={`flash-${focus}-${picked.length}`} aria-hidden="true" />}
        <div className="cs-plate" key={`plate-${focus}`}>
          <span className="cs-role">{profile.role}</span>
          <h4 className="cs-name">{t.witches[focus]}</h4>
          <span className={`cs-entry ${order >= 0 ? 'on' : ''}`}>{order >= 0 ? t.csEntry(order + 1) : t.csNotPicked}</span>
          <dl className="cs-stats">
            <dt>{t.csExtract}</dt><dd>{profile.extract}</dd>
            <dt>{t.csUmami}</dt><dd>{profile.umami}</dd>
            <dt>{t.csTimer}</dt>
            <dd>
              <span className="cs-gauge" aria-hidden="true"><i style={{ width: `${gauge(Math.max(...soups.map((s) => TIMER_MIN[s])))}%` }} /></span>
              {timerText.map((x, i) => <span key={x}>{i > 0 && ' / '}<span className="cs-nowrap">{x}</span></span>)}
            </dd>
          </dl>
          <div className="bubble cs-line" data-placeholder="true">{t.witchSelectLines[focus]}</div>
        </div>
      </div>

      <div className="cs-grid" role="group" aria-label={t.pickWitches}>
        {WITCHES.map((w) => {
          const n = picked.indexOf(w);
          return (
            <button key={w} type="button" aria-pressed={n >= 0} style={accent(w)}
              className={`cs-tile ${n >= 0 ? 'on' : ''} ${w === focus ? 'focus' : ''}`}
              onClick={() => pick(w)} onMouseEnter={() => preview(w)} onFocus={() => preview(w)}>
              <span className="cs-tile-art"><WitchImage witch={w} t={t} mode="portrait" size={96} /></span>
              <span className="cs-tile-name" aria-hidden="true">{t.witchShort[w]}</span>
              {n >= 0 && <span className="cs-badge" aria-hidden="true">{n + 1}</span>}
            </button>
          );
        })}
      </div>

      <div className="cs-team">
        <span className="cs-combo">{picked.length > 0 ? t.comboNames[comboName(picked.length)] : t.csNoTeam}</span>
        <span className="cs-team-members">
          {picked.map((w) => <WitchImage key={w} witch={w} t={t} mode="figure" size={56} lazy decorative />)}
        </span>
      </div>
    </div>
  );
}

/** The witches in the plan, in the order they were picked. */
export const pickedWitches = (parts: { soup: SoupKey }[]): Witch6[] => parts.map((p) => witchOfSoup(p.soup));

/**
 * Tapping a tile: a picked witch leaves, any other joins at the end. The last witch can leave too, so the team can be
 * empty (owner, 2026-11-30). The chicken joins as chintan.
 */
export function toggleWitchParts(parts: ComboPart[], w: Witch6): ComboPart[] {
  return parts.some((p) => witchOfSoup(p.soup) === w)
    ? parts.filter((p) => witchOfSoup(p.soup) !== w)
    : [...parts, { soup: w === 'chicken' ? 'chicken_chintan' : (w as SoupKey), share: 1 }];
}
