import { useEffect, useState } from 'react';
import { Lang, STRINGS } from '../i18n/strings';
import { BowlView } from './BowlView';
import { PlanView } from './PlanView';
import { UnitSystem } from './format';

function load<T extends string>(key: string, fallback: T, ok: readonly T[]): T {
  const v = localStorage.getItem(key) as T | null;
  return v && ok.includes(v) ? v : fallback;
}

export function App() {
  const [lang, setLang] = useState<Lang>(() =>
    load<Lang>('lang', navigator.language.startsWith('ja') ? 'ja' : 'en', ['ja', 'en']));
  const [units, setUnits] = useState<UnitSystem>(() => load<UnitSystem>('units', 'metric', ['metric', 'us']));
  const [tab, setTab] = useState<'plan' | 'bowl'>('plan');
  const t = STRINGS[lang];

  useEffect(() => { localStorage.setItem('lang', lang); document.documentElement.lang = lang; }, [lang]);
  useEffect(() => { localStorage.setItem('units', units); }, [units]);

  return (
    <main>
      <header>
        <h1>{t.title}</h1>
        <div className="settings">
          <select aria-label={t.language} value={lang} onChange={(e) => setLang(e.target.value as Lang)}>
            <option value="ja">日本語</option><option value="en">English</option>
          </select>
          <select aria-label={t.units} value={units} onChange={(e) => setUnits(e.target.value as UnitSystem)}>
            <option value="metric">{t.metric}</option><option value="us">{t.us}</option>
          </select>
        </div>
      </header>
      <nav>
        <button className={tab === 'plan' ? 'on' : ''} onClick={() => setTab('plan')}>{t.tabPlan}</button>
        <button className={tab === 'bowl' ? 'on' : ''} onClick={() => setTab('bowl')}>{t.tabBowl}</button>
      </nav>
      {tab === 'plan' ? <PlanView t={t} units={units} /> : <BowlView t={t} units={units} />}
    </main>
  );
}
