import { useMemo, useState } from 'react';
import { SaltLevel, SALINITY_MAX, SALINITY_MIN, TareType } from '../data/constants';
import { firstCast, topUp } from '../engine/cast';
import { SOUP_KEYS, SoupKey, planBatch } from '../engine/plan';
import { checkRange, finishedSalinity } from '../engine/salinity';
import { Strings } from '../i18n/strings';
import { fmtVolumeMl, fmtWaves, UnitSystem } from './format';

const DEFAULT_TARE_PCT: Record<TareType, number> = { shoyu: 16, shio: 18, miso: 12 };

export function BowlView({ t, units }: { t: Strings; units: UnitSystem }) {
  const [tare, setTare] = useState<TareType>('shoyu');
  const [tarePct, setTarePct] = useState(16);
  const [soup, setSoup] = useState<SoupKey>('chicken_chintan');
  const [bowl, setBowl] = useState(350);
  const [level, setLevel] = useState<SaltLevel | null>(null);

  const range = useMemo(() => planBatch(soup, 'standard', 1, 350).soupSalinity, [soup]);
  const validTare = tarePct > range.high + 1;
  const cast = useMemo(
    () => (validTare ? firstCast({ bowlG: bowl, tarePct, soupHighPct: range.high, tare }) : null),
    [validTare, bowl, tarePct, range.high, tare],
  );
  const top = useMemo(
    () => (cast && level
      ? topUp({ bowlG: bowl, firstTareG: cast.grams, tarePct, soupLowPct: range.low, level, tare })
      : null),
    [cast, level, bowl, tarePct, range.low, tare],
  );

  // Estimated final salinity at both soup bounds.
  const tareG = (cast?.grams ?? 0) + (top?.cast.grams ?? 0);
  const soupG = bowl - (cast?.grams ?? 0);
  const estLow = finishedSalinity(tareG, tarePct, soupG, range.low);
  const estHigh = finishedSalinity(tareG, tarePct, soupG, range.high);
  const mid = (estLow + estHigh) / 2;
  const inRange = checkRange(estLow) === 'in' && checkRange(estHigh) === 'in';
  // Before tasting, the first cast aims at 1.0%.
  const show = cast !== null;

  const pick = (l: SaltLevel) => { if (level === null) setLevel(l); };

  return (
    <section>
      <label>{t.tare}
        <select value={tare} onChange={(e) => { const v = e.target.value as TareType; setTare(v); setTarePct(DEFAULT_TARE_PCT[v]); setLevel(null); }}>
          {(['shoyu', 'shio', 'miso'] as const).map((k) => <option key={k} value={k}>{t[k]}</option>)}
        </select>
      </label>
      <label>{t.tareSalinity}<input type="number" min={2} max={30} step={0.5} value={tarePct} onChange={(e) => { setTarePct(+e.target.value); setLevel(null); }} /></label>
      <label>{t.soup}
        <select value={soup} onChange={(e) => { setSoup(e.target.value as SoupKey); setLevel(null); }}>
          {SOUP_KEYS.map((k) => <option key={k} value={k}>{t.soups[k]}</option>)}
        </select>
      </label>
      <label>{t.bowlSize}<input type="number" min={300} max={450} step={10} value={bowl} onChange={(e) => { setBowl(+e.target.value); setLevel(null); }} /></label>

      {show && cast && (
        <>
          <div className={`bowl ${level === null ? '' : inRange ? 'gold' : 'poison'}`}>
            <div className="circle" />
          </div>
          <div className="card">
            <h3>{t.firstCast}</h3>
            <p className="big">{t.wavesOf(fmtWaves(cast.ml), t[tare])}</p>
            <p className="small">{fmtVolumeMl(cast.ml, units)} / {cast.grams.toFixed(1)} g</p>
            <p className="small">{t.order}</p>
          </div>

          <h3>{t.tasteOnce}</h3>
          <div className="levels">
            {([1, 2, 3, 4, 5] as SaltLevel[]).map((l) => (
              <button key={l} disabled={level !== null} className={level === l ? 'on' : ''} onClick={() => pick(l)}>
                {l}. {t.levels[l]}<br /><small>{t.bandHint[l]}</small>
              </button>
            ))}
          </div>

          {level !== null && top && (
            <div className="card">
              <h3>{t.topUp}</h3>
              {top.cast.grams > 0 ? (
                <>
                  <p className="big">{t.wavesOf(fmtWaves(top.cast.ml), t[tare])}</p>
                  <p className="small">{fmtVolumeMl(top.cast.ml, units)} / {top.cast.grams.toFixed(1)} g</p>
                </>
              ) : <p>{t.noTopUp}</p>}
              {top.capped && <p>{t.capped}</p>}
              {top.checkTarePage && <p>{t.checkTare}</p>}
              <p className="small">{t.oneChance}</p>
              <p className="small">
                {t.estimate}: {mid.toFixed(2)}% ({SALINITY_MIN}-{SALINITY_MAX}%). {inRange ? t.glowOk : t.glowOut}
              </p>
              <button onClick={() => setLevel(null)}>{t.reset}</button>
            </div>
          )}
        </>
      )}
    </section>
  );
}
