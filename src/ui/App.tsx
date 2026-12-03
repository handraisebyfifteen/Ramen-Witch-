import { useEffect, useState } from 'react';
import { STRINGS } from '../i18n/strings';
import { useAppState } from '../store/store';
import { ArtTheme } from './art';
import { BookView } from './BookView';
import { BowlView } from './BowlView';
import { ChashuView } from './ChashuView';
import { Confetti } from './Confetti';
import { CookView } from './CookView';
import { GuestsView } from './GuestsView';
import { Icon, LogoMark } from './icons';
import { PlanView } from './PlanView';
import { SettingsView } from './SettingsView';
import { TareView } from './TareView';

export type Tab = 'plan' | 'cook' | 'tare' | 'bowl' | 'chashu' | 'guests' | 'book' | 'settings';
/** The cooking order sits in the tab bar; the extras, the records and the settings open from More (owner, 2026-12-01). */
const MAIN: Tab[] = ['plan', 'cook', 'tare', 'bowl'];
const EXTRA: Tab[] = ['chashu', 'guests', 'book', 'settings'];

export function App() {
  const state = useAppState();
  const [tab, setTabState] = useState<Tab>('plan');
  const [moreOpen, setMoreOpen] = useState(false);
  const { lang, theme } = state.settings;
  const t = STRINGS[lang];

  useEffect(() => {
    document.documentElement.lang = lang;
    document.documentElement.dataset.theme = theme;
  }, [lang, theme]);

  useEffect(() => {
    if (!moreOpen) return;
    const onKey = (e: KeyboardEvent) => { if (e.key === 'Escape') setMoreOpen(false); };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [moreOpen]);

  const setTab = (next: Tab) => {
    setMoreOpen(false);
    setTabState(next);
    window.scrollTo({ top: 0 });
  };

  const label: Record<Tab, string> = {
    plan: t.tabPlan, cook: t.tabCook, tare: t.tabTare, bowl: t.tabBowl,
    chashu: t.tabChashu, guests: t.tabGuests, book: t.tabBook, settings: t.tabSettings,
  };
  const extraOn = EXTRA.includes(tab);

  return (
    <ArtTheme.Provider value={theme}>
    <div className="app">
      <header className="appbar">
        <LogoMark />
        <div className="appbar-text">
          <h1>{t.title}</h1>
          <p className="tagline">{t.tagline}</p>
        </div>
      </header>
      <main>
        {tab === 'plan' && <PlanView t={t} state={state} go={setTab} />}
        {tab === 'cook' && <CookView t={t} state={state} />}
        {tab === 'bowl' && <BowlView t={t} state={state} goTare={() => setTab('tare')} />}
        {tab === 'chashu' && <ChashuView t={t} state={state} />}
        {tab === 'tare' && <TareView t={t} state={state} goBowl={() => setTab('bowl')} />}
        {tab === 'book' && <BookView t={t} state={state} />}
        {tab === 'guests' && <GuestsView t={t} costume={theme === 'costume'} />}
        {tab === 'settings' && <SettingsView t={t} state={state} />}
      </main>

      {moreOpen && (
        <div className="sheet-backdrop" onClick={() => setMoreOpen(false)}>
          <div className="sheet" role="dialog" aria-modal="true" aria-label={t.tabMore} onClick={(e) => e.stopPropagation()}>
            <span className="sheet-grip" aria-hidden="true" />
            {EXTRA.map((k) => (
              <button key={k} type="button" className={`sheet-item ${tab === k ? 'on' : ''}`} onClick={() => setTab(k)}>
                <Icon name={k} />
                <span><b>{label[k]}</b><small>{t.moreDesc[k]}</small></span>
              </button>
            ))}
          </div>
        </div>
      )}

      <Confetti />
      <nav className="tabbar" aria-label={t.title}>
        {MAIN.map((k, i) => (
          <button key={k} type="button" className={tab === k ? 'on' : ''} aria-current={tab === k ? 'page' : undefined} onClick={() => setTab(k)}>
            <Icon name={k} />
            <span><i aria-hidden="true">{i + 1}</i>{label[k]}</span>
          </button>
        ))}
        <button type="button" className={extraOn || moreOpen ? 'on' : ''} aria-expanded={moreOpen} aria-haspopup="dialog"
          onClick={() => setMoreOpen(!moreOpen)}>
          <Icon name={extraOn && !moreOpen ? tab : 'more'} />
          <span>{extraOn ? label[tab] : t.tabMore}</span>
        </button>
      </nav>
    </div>
    </ArtTheme.Provider>
  );
}
