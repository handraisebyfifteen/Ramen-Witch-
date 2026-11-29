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
import { TareView } from './TareView';

type Tab = 'plan' | 'cook' | 'tare' | 'bowl' | 'chashu' | 'guests' | 'book' | 'settings';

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
    // The cooking order: broth, tare, bowl; then the extras, the records and the settings.
    ['plan', t.tabPlan], ['cook', t.tabCook], ['tare', t.tabTare], ['bowl', t.tabBowl], ['chashu', t.tabChashu],
    ['guests', t.tabGuests], ['book', t.tabBook], ['settings', t.tabSettings],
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
      {tab === 'bowl' && <BowlView t={t} state={state} goTare={() => setTab('tare')} />}
      {tab === 'chashu' && <ChashuView t={t} state={state} />}
      {tab === 'tare' && <TareView t={t} state={state} goBowl={() => setTab('bowl')} />}
      {tab === 'book' && <BookView t={t} state={state} />}
      {tab === 'guests' && <GuestsView t={t} costume={theme === 'costume'} />}
      {tab === 'settings' && <SettingsView t={t} state={state} />}
    </main>
  );
}
