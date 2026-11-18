import { REGIONS } from '../data/regions';
import { Lang, Strings } from '../i18n/strings';
import { update } from '../store/store';
import { AppState, Settings } from '../store/types';
import { Assist } from '../engine/timeline';
import { UnitSystem } from './format';

export function SettingsView({ t, state }: { t: Strings; state: AppState }) {
  const s = state.settings;
  const set = (p: Partial<Settings>) => update((x) => ({ ...x, settings: { ...x.settings, ...p } }));
  return (
    <section>
      <h2>{t.settingsTitle}</h2>
      <label>{t.language}
        <select value={s.lang} onChange={(e) => set({ lang: e.target.value as Lang })}>
          <option value="ja">日本語</option><option value="en">English</option>
        </select>
      </label>
      <label>{t.units}
        <select value={s.units} onChange={(e) => set({ units: e.target.value as UnitSystem })}>
          <option value="metric">{t.metric}</option><option value="us">{t.us}</option>
        </select>
      </label>
      <label>{t.region}
        <select value={s.region ?? ''} onChange={(e) => set({ region: e.target.value ? (e.target.value as Settings['region']) : null })}>
          <option value="">-</option>
          {Object.keys(REGIONS).map((r) => <option key={r} value={r}>{t.regions[r]}</option>)}
        </select>
      </label>
      <label>{t.assist}
        <select value={s.assist} onChange={(e) => set({ assist: e.target.value as Assist })}>
          <option value="full">{t.assistFull}</option><option value="standard">{t.assistStandard}</option><option value="minimal">{t.assistMinimal}</option>
        </select>
      </label>
      <label>{t.theme}
        <select value={s.theme} onChange={(e) => set({ theme: e.target.value as Settings['theme'] })}>
          <option value="costume">{t.themeCostume}</option><option value="plain">{t.themePlain}</option>
        </select>
      </label>
      <div className="card"><h3>{t.coreTip}</h3><p>{t.tip}</p><p className="small">{t.safety}</p></div>
    </section>
  );
}
