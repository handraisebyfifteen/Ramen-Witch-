import { useState } from 'react';
import { REGIONS } from '../data/regions';
import { applyBackup, createBackup, parseBackup } from '../engine/backup';
import { Lang, Strings } from '../i18n/strings';
import { update } from '../store/store';
import { AppState, Settings } from '../store/types';
import { Assist } from '../engine/timeline';
import { UnitSystem } from './format';
import { ALL_STRENGTHS, Strength } from '../data/strength';
import { LabelPhotoProvider, ProfileSection, ToolsSection } from './BookView';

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
      <label>{t.strength}
        <select value={s.strength} onChange={(e) => set({ strength: e.target.value as Strength })}>
          {ALL_STRENGTHS.map((x) => <option key={x} value={x}>{t.strengths[x]} ({t.strengthBands[x]})</option>)}
        </select>
      </label>
      <label>{t.umamiProducts}
        <select value={s.useUmamiProducts ? 'use' : 'avoid'} onChange={(e) => set({ useUmamiProducts: e.target.value === 'use' })}>
          <option value="use">{t.useUmamiProducts}</option><option value="avoid">{t.avoidUmamiProducts}</option>
        </select>
      </label>
      {!s.useUmamiProducts && <p className="small">{t.noUmamiProductsNote}</p>}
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
      {/* Set once and reused: the ingredients' salt % and the spoons, ladle and pots. */}
      <LabelPhotoProvider lang={s.lang}>
        <ProfileSection t={t} book={state.book} />
      </LabelPhotoProvider>
      <ToolsSection t={t} book={state.book} />
      <BackupCard t={t} state={state} />
      <div className="card"><h3>{t.coreTip}</h3><p>{t.tip}</p><p className="small">{t.safety}</p></div>
    </section>
  );
}

function BackupCard({ t, state }: { t: Strings; state: AppState }) {
  const [msg, setMsg] = useState('');

  const save = async () => {
    const file = new File([createBackup(state)], 'ramen-witch-backup.json', { type: 'application/json' });
    try {
      if (navigator.canShare?.({ files: [file] })) { await navigator.share({ files: [file] }); return; } // phone share sheet
    } catch (e) {
      if (e instanceof DOMException && e.name === 'AbortError') return; // the user closed the share sheet
      // Any other failure: fall through to the download so the user still gets the file.
    }
    const url = URL.createObjectURL(file);
    const a = document.createElement('a');
    a.href = url;
    a.download = file.name;
    a.click();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  };

  const load = async (f: File | undefined) => {
    if (!f) return;
    const text = f.size > 2_000_000 ? 'x'.repeat(2_000_001) : await f.text();
    const r = parseBackup(text);
    if (!r.ok) { setMsg(t.backupErrors[r.reason]); return; }
    if (!window.confirm(t.backupConfirm)) return;
    update((s) => applyBackup(s, r.data));
    setMsg(t.backupDone);
  };

  return (
    <div className="card">
      <h3>{t.backupTitle}</h3>
      <p className="small">{t.backupNote}</p>
      <button onClick={save}>{t.backupExport}</button>
      <label>{t.backupImport}
        <input type="file" accept="application/json,.json" onChange={(e) => { void load(e.target.files?.[0]); e.target.value = ''; }} />
      </label>
      {msg && <p role="status">{msg}</p>}
    </div>
  );
}
