import { useEffect, useState } from 'react';
import { STRINGS } from '../i18n/strings';
import { useAppState } from '../store/store';
import { BookView } from './BookView';
import { BowlView } from './BowlView';
import { ChashuView } from './ChashuView';
import { CookView } from './CookView';
import { GuestsView } from './GuestsView';
import { PlanView } from './PlanView';
import { SettingsView } from './SettingsView';

type Tab = 'plan' | 'cook' | 'bowl' | 'chashu' | 'book' | 'guests' | 'settings';

export function App() {
  const state = useAppState();
  const [tab, setTab] = useState<Tab>('plan');
  const { lang, theme } = state.settings;
  const t = STRINGS[lang];

  useEffect(() => {
    document.documentElement.lang = lang;
    document.documentElement.dataset.theme = theme;
  }, [lang, theme]);

  const tabs: [Tab, string][] = [
    ['plan', t.tabPlan], ['cook', t.tabCook], ['bowl', t.tabBowl], ['chashu', t.tabChashu],
    ['book', t.tabBook], ['guests', t.tabGuests], ['settings', t.tabSettings],
  ];

  return (
    <main>
      <header><h1>{t.title}</h1></header>
      <nav>
        {tabs.map(([k, label]) => (
          <button key={k} className={tab === k ? 'on' : ''} onClick={() => setTab(k)}>{label}</button>
        ))}
      </nav>
      {tab === 'plan' && <PlanView t={t} state={state} go={setTab} />}
      {tab === 'cook' && <CookView t={t} state={state} />}
      {tab === 'bowl' && <BowlView t={t} state={state} />}
      {tab === 'chashu' && <ChashuView t={t} state={state} />}
      {tab === 'book' && <BookView t={t} state={state} goBowl={() => setTab('bowl')} />}
      {tab === 'guests' && <GuestsView t={t} />}
      {tab === 'settings' && <SettingsView t={t} state={state} />}
    </main>
  );
}
