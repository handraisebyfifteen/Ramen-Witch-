import { useState, type ReactNode } from 'react';
import { BONE_KG_PER_L, DASHI_G_PER_L, PotType, POT_MAX_FILL, SHELLFISH_KG_PER_L } from '../data/constants';
import { exportChashu, exportOil, exportSession, exportSoup, exportTools } from '../engine/exportText';
import { OilFinish, OilKind, OilMethod } from '../data/oils';
import { parseOilMl, validOilMl } from '../engine/oil';
import { SOUP_KEYS, SoupKey } from '../engine/plan';
import { Strings } from '../i18n/strings';
import { uid, update } from '../store/store';
import { AppState, Book, SoupPage } from '../store/types';
import { checkProfile, deleteProfile, ProfileSource, saveProfile } from '../engine/ingredientProfile';
import { localDate } from '../engine/date';
import { LabelCalculator, LabelPhotoSlot } from './LabelCalculator';
import { LabelPhotoEntry } from './label/LabelPhotoEntry';
import { ExportButtons } from './shared';
import { Say } from './art';
import { NumberField } from './NumberField';
import { parseDecimal, parseSaltPct } from '../engine/parseNumber';

const edit = (fn: (b: Book) => Book) => update((s) => ({ ...s, book: fn(s.book) }));

function defaultPerL(soup: SoupKey): number {
  if (soup === 'chicken_chintan') return BONE_KG_PER_L.chicken_chintan.standard;
  if (soup === 'chicken_paitan') return BONE_KG_PER_L.chicken_paitan.standard;
  if (soup === 'pork') return BONE_KG_PER_L.pork.standard;
  if (soup === 'shellfish') return SHELLFISH_KG_PER_L.standard;
  if (soup === 'kombu') return DASHI_G_PER_L.kombuSolo;
  return DASHI_G_PER_L[soup];
}

/** Records: the pages and cooking logs the witches keep. Tares are built in the Tare tab; profiles and tools live in Settings. */
export function BookView({ t, state }: { t: Strings; state: AppState }) {
  const { book } = state;
  return (
    <section>
      <h2>{t.bookTitle}</h2>
      {book.sessions.length === 0 && <Say witch="shellfish" t={t}>{t.emptyLines.book}</Say>}
      <SoupSection t={t} book={book} />
      <details className="card" open>
        <summary>{t.sessionRecords}</summary>
        {book.sessions.length === 0 && <p className="small">{t.noItems}</p>}
        {book.sessions.map((s) => (
          <div key={s.id} className="item">
            <b>{s.date} {t.soups[s.soup]}</b>
            <pre className="small">{exportSession(s, t)}</pre>
            <ExportButtons t={t} text={exportSession(s, t)} name={`session-${s.date}`} />
            <button onClick={() => edit((b) => ({ ...b, sessions: b.sessions.filter((x) => x.id !== s.id) }))}>{t.delete}</button>
          </div>
        ))}
      </details>
      <OilSection t={t} book={book} />
      <details className="card">
        <summary>{t.chashuPages}</summary>
        {book.chashu.length === 0 && <p className="small">{t.noItems}</p>}
        {book.chashu.map((c) => (
          <div key={c.id} className="item">
            <pre className="small">{exportChashu(c, t)}</pre>
            <ExportButtons t={t} text={exportChashu(c, t)} name={`chashu-${c.name}`} />
            <button onClick={() => edit((b) => ({ ...b, chashu: b.chashu.filter((x) => x.id !== c.id) }))}>{t.delete}</button>
          </div>
        ))}
      </details>
    </section>
  );
}

/** Optional AI label reader in every "Calculate from label" form; renders nothing without VITE_LABEL_API_URL. */
export function LabelPhotoProvider({ lang, children }: { lang: AppState['settings']['lang']; children: ReactNode }) {
  return (
    <LabelPhotoSlot.Provider value={(api) => <LabelPhotoEntry lang={lang} onApply={api.apply} onManualFallback={api.manualFallback} onActiveChange={api.setPhotoActive} />}>
      {children}
    </LabelPhotoSlot.Provider>
  );
}

const fmt = (v: number, d = 2) => String(Number(v.toFixed(d)));

function OilSection({ t, book }: { t: Strings; book: Book }) {
  const [draft, setDraft] = useState<{ name: string; kind: OilKind; method: OilMethod; amountMl: number; finish: OilFinish }>({ name: '', kind: 'animal', method: 'render', amountMl: 5, finish: 'floated' });
  const add = () => {
    if (!validOilMl(draft.amountMl)) return;
    edit((b) => ({ ...b, oils: [{ id: uid(), ...draft, name: draft.name || t.oil }, ...b.oils] }));
    setDraft({ name: '', kind: 'animal', method: 'render', amountMl: 5, finish: 'floated' });
  };
  return (
    <details className="card">
      <summary>{t.oilPages}</summary>
      {book.oils.length === 0 && <p className="small">{t.noItems}</p>}
      {book.oils.map((o) => <div className="item" key={o.id}>
        <pre className="small">{exportOil(o, t)}</pre>
        <ExportButtons t={t} text={exportOil(o, t)} name={`oil-${o.name}`} />
        <button onClick={() => edit((b) => ({ ...b, oils: b.oils.filter((x) => x.id !== o.id) }))}>{t.delete}</button>
      </div>)}
      <h4>{t.addOil}</h4>
      <label>{t.name}<input value={draft.name} onChange={(e) => setDraft({ ...draft, name: e.target.value })} /></label>
      <label>{t.oilKind}<select value={draft.kind} onChange={(e) => setDraft({ ...draft, kind: e.target.value as OilKind })}>
        {(['animal', 'aroma'] as const).map((x) => <option key={x} value={x}>{t.oilKinds[x]}</option>)}</select></label>
      <label>{t.oilMethod}<select value={draft.method} onChange={(e) => setDraft({ ...draft, method: e.target.value as OilMethod })}>
        {(['from-broth', 'render', 'render-75', 'same-day-skim', 'water-clear', 'slow-infusion', 'infuse'] as const).map((x) => <option key={x} value={x}>{t.oilMethods[x]}</option>)}</select></label>
      <label>{t.oilFinish}<select value={draft.finish} onChange={(e) => setDraft({ ...draft, finish: e.target.value as OilFinish })}>{(['mixed', 'floated'] as const).map((x) => <option key={x} value={x}>{t.oilFinishes[x]}</option>)}</select></label>
      <label>{t.oilAmount} (ml)<NumberField value={String(draft.amountMl)} parse={parseOilMl} onCommit={(amountMl) => setDraft({ ...draft, amountMl })} invalidHint={t.oilAmountHint} /></label>
      <button onClick={add}>{t.save}</button>
    </details>
  );
}

type ProfileDraft = { id: string | null; name: string; saltText: string; densityText: string; checkedOn: string; source: ProfileSource };
const emptyProfileDraft = (): ProfileDraft => ({ id: null, name: '', saltText: '', densityText: '', checkedOn: localDate(), source: 'manual' });

/** Saved ingredient profiles (R3.4). Editing one updates every tare page slot that uses it. */
export function ProfileSection({ t, book }: { t: Strings; book: Book }) {
  const [draft, setDraft] = useState<ProfileDraft>(emptyProfileDraft);
  const [labelOpen, setLabelOpen] = useState(false);
  const [invalid, setInvalid] = useState(false);
  const save = () => {
    const density = draft.densityText.trim() === '' ? null : parseDecimal(draft.densityText) ?? Number.NaN;
    const checked = checkProfile({
      id: draft.id ?? uid(), name: draft.name, saltPct: parseSaltPct(draft.saltText) ?? Number.NaN,
      densityGPerMl: density, source: draft.source, checkedOn: draft.checkedOn,
    });
    if (!checked.ok) { setInvalid(true); return; }
    edit((b) => saveProfile(b, checked.profile));
    setDraft(emptyProfileDraft());
    setLabelOpen(false);
    setInvalid(false);
  };
  return (
    <details className="card">
      <summary>{t.profilesTitle}</summary>
      <p className="small">{t.profilesIntro}</p>
      {book.ingredients.length === 0 && <p className="small">{t.noItems}</p>}
      {book.ingredients.map((p) => <div key={p.id} className="item">
        <b>{p.name}</b>: {fmt(p.saltPct)}%{p.densityGPerMl !== null && <>, {fmt(p.densityGPerMl, 3)} g/ml</>}
        <p className="small">{t.profileSource}: {t.profileSources[p.source]} / {t.profileCheckedOn}: {p.checkedOn}</p>
        <button onClick={() => {
          setDraft({ id: p.id, name: p.name, saltText: String(p.saltPct), densityText: p.densityGPerMl === null ? '' : String(p.densityGPerMl), checkedOn: p.checkedOn, source: p.source });
          setLabelOpen(false);
          setInvalid(false);
        }}>{t.editProfile}</button>
        <button onClick={() => edit((b) => deleteProfile(b, p.id))}>{t.delete}</button>
      </div>)}
      <h4>{draft.id ? t.editProfile : t.newProfile}</h4>
      <label>{t.name}<input value={draft.name} onChange={(e) => setDraft({ ...draft, name: e.target.value })} /></label>
      <div className="row">
        <label>{t.saltPct}<input type="text" inputMode="decimal" value={draft.saltText}
          onChange={(e) => setDraft({ ...draft, saltText: e.target.value, source: 'manual' })} /></label>
        <button type="button" className="label-calc-open" aria-expanded={labelOpen} onClick={() => setLabelOpen(!labelOpen)}>{t.labelCalc}</button>
      </div>
      {labelOpen && <LabelCalculator t={t} onCancel={() => setLabelOpen(false)} onApply={(saltPct) => {
        setDraft({ ...draft, saltText: String(saltPct), source: 'label', checkedOn: localDate() });
        setLabelOpen(false);
      }} />}
      <p className="small">{t.profileSource}: {t.profileSources[draft.source]}</p>
      <label>{t.profileDensity}<input type="text" inputMode="decimal" value={draft.densityText} onChange={(e) => setDraft({ ...draft, densityText: e.target.value })} /></label>
      <label>{t.profileCheckedOn}<input type="date" value={draft.checkedOn} onChange={(e) => setDraft({ ...draft, checkedOn: e.target.value })} /></label>
      {invalid && <p className="small" role="status">{t.profileInvalid}</p>}
      <button onClick={save}>{draft.id ? t.updateProfile : t.addProfile}</button>
      {draft.id && <button type="button" onClick={() => { setDraft(emptyProfileDraft()); setLabelOpen(false); setInvalid(false); }}>{t.cancelEdit}</button>}
    </details>
  );
}

function SoupSection({ t, book }: { t: Strings; book: Book }) {
  const copy = (soup: SoupKey) =>
    edit((b) => ({ ...b, soups: [{ id: uid(), name: t.soups[soup], soup, richness: 'standard', perL: defaultPerL(soup), note: '' }, ...b.soups] }));
  const patch = (id: string, p: Partial<SoupPage>) => edit((b) => ({ ...b, soups: b.soups.map((x) => (x.id === id ? { ...x, ...p } : x)) }));
  const unit = (soup: SoupKey) => (['chicken_chintan', 'chicken_paitan', 'pork', 'shellfish'].includes(soup) ? 'kg' : 'g');
  return (
    <details className="card">
      <summary>{t.soupPages}</summary>
      {SOUP_KEYS.map((k) => (
        <div key={k} className="item">
          <b>{t.defaultPage}: {t.soups[k]}</b>
          <p className="small">{t.perLiter}: {defaultPerL(k)} {unit(k)}</p>
          <button onClick={() => copy(k)}>{t.copyEdit}</button>
        </div>
      ))}
      {book.soups.map((p) => (
        <div key={p.id} className="item">
          <label>{t.name}<input value={p.name} onChange={(e) => patch(p.id, { name: e.target.value })} /></label>
          <label>{t.perLiter} ({unit(p.soup)})<input type="number" step="any" min={0} value={p.perL} onChange={(e) => patch(p.id, { perL: Math.max(0, +e.target.value) })} /></label>
          <label>{t.note}<textarea rows={2} value={p.note} onChange={(e) => patch(p.id, { note: e.target.value })} /></label>
          <ExportButtons t={t} text={exportSoup(p, t)} name={`broth-${p.name}`} />
          <button onClick={() => edit((b) => ({ ...b, soups: b.soups.filter((x) => x.id !== p.id) }))}>{t.delete}</button>
        </div>
      ))}
    </details>
  );
}

export function ToolsSection({ t, book }: { t: Strings; book: Book }) {
  const [spoon, setSpoon] = useState({ name: '', ml: 5 });
  const [pot, setPot] = useState<{ name: string; type: PotType; diameter: number; depth: number }>({ name: '', type: 'stock', diameter: 30, depth: 30 });
  const tools = book.tools;
  return (
    <details className="card">
      <summary>{t.toolsPage}</summary>
      <h4>{t.spoons}</h4>
      {tools.spoons.map((s) => (
        <div key={s.id} className="row">{s.name}: {s.ml} ml
          <button onClick={() => edit((b) => ({ ...b, tools: { ...b.tools, spoons: b.tools.spoons.filter((x) => x.id !== s.id) } }))}>{t.delete}</button>
        </div>
      ))}
      <div className="row">
        <input aria-label={t.name} placeholder={t.name} value={spoon.name} onChange={(e) => setSpoon({ ...spoon, name: e.target.value })} />
        <input aria-label={t.ml} type="number" min={0} value={spoon.ml} onChange={(e) => setSpoon({ ...spoon, ml: +e.target.value })} />
        <button onClick={() => { if (spoon.ml > 0) edit((b) => ({ ...b, tools: { ...b.tools, spoons: [...b.tools.spoons, { id: uid(), ...spoon }] } })); }}>{t.addSpoon}</button>
      </div>
      <label>{t.staff}<input type="number" min={0} value={tools.staffMl ?? ''} onChange={(e) => edit((b) => ({ ...b, tools: { ...b.tools, staffMl: e.target.value === '' ? null : +e.target.value } }))} /></label>
      <label className="check"><input type="checkbox" checked={!!tools.circulatingBath} onChange={(e) => edit((b) => ({ ...b, tools: { ...b.tools, circulatingBath: e.target.checked } }))} /> {t.circulatingBathTool}</label>
      <h4>{t.pots}</h4>
      {tools.pots.map((p) => (
        <div key={p.id} className="row">{p.name}: {t[p.type]} {p.diameter} x {p.depth} cm
          <button onClick={() => edit((b) => ({ ...b, tools: { ...b.tools, pots: b.tools.pots.filter((x) => x.id !== p.id) } }))}>{t.delete}</button>
        </div>
      ))}
      <input aria-label={t.name} placeholder={t.name} value={pot.name} onChange={(e) => setPot({ ...pot, name: e.target.value })} />
      <select value={pot.type} onChange={(e) => setPot({ ...pot, type: e.target.value as PotType })}>
        {(Object.keys(POT_MAX_FILL) as PotType[]).map((p) => <option key={p} value={p}>{t[p]}</option>)}
      </select>
      <div className="row">
        <input aria-label={t.diameter} type="number" min={1} value={pot.diameter} onChange={(e) => setPot({ ...pot, diameter: +e.target.value })} />
        <input aria-label={t.depth} type="number" min={1} value={pot.depth} onChange={(e) => setPot({ ...pot, depth: +e.target.value })} />
      </div>
      <button onClick={() => { if (pot.diameter > 0 && pot.depth > 0) edit((b) => ({ ...b, tools: { ...b.tools, pots: [...b.tools.pots, { id: uid(), ...pot, name: pot.name || t[pot.type] }] } })); }}>{t.addPot}</button>
      <ExportButtons t={t} text={exportTools(tools, t)} name="tools" />
    </details>
  );
}
