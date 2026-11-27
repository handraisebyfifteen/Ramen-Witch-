import { useState } from 'react';
import { BONE_KG_PER_L, DASHI_G_PER_L, PotType, POT_MAX_FILL, SHELLFISH_KG_PER_L, TareType } from '../data/constants';
import { exportChashu, exportOil, exportSession, exportSoup, exportTare, exportTools, pageWaveRise, tarePageSalinity } from '../engine/exportText';
import { OilFinish, OilKind, OilMethod } from '../data/oils';
import { parseOilWaves, validOilMl } from '../engine/oil';
import { SOUP_KEYS, SoupKey } from '../engine/plan';
import { Strings } from '../i18n/strings';
import { selectTareForBowl } from '../store/bowl';
import { uid, update } from '../store/store';
import { AppState, Book, SoupPage, TarePage } from '../store/types';
import { ALL_CRESTS, ALL_INGREDIENT_ROLES, availableTareIngredients, Crest, enrichTareIngredient, IngredientRole, resolveIngredientMetadata, TareIngredient, TareIngredientKey } from '../data/tareIngredients';
import { effectiveTareType } from '../engine/circle';
import { MagicCircle, safeCircleColor } from './MagicCircle';
import { ExportButtons } from './shared';
import { NumberField } from './NumberField';
import { parseDecimal, parseSaltPct } from '../engine/parseNumber';

const parseGrams = (x: string) => { const v = parseDecimal(x); return v !== null && v >= 0 ? v : null; };

const edit = (fn: (b: Book) => Book) => update((s) => ({ ...s, book: fn(s.book) }));

function defaultPerL(soup: SoupKey): number {
  if (soup === 'chicken_chintan') return BONE_KG_PER_L.chicken_chintan.standard;
  if (soup === 'chicken_paitan') return BONE_KG_PER_L.chicken_paitan.standard;
  if (soup === 'pork') return BONE_KG_PER_L.pork.standard;
  if (soup === 'shellfish') return SHELLFISH_KG_PER_L.standard;
  if (soup === 'kombu') return DASHI_G_PER_L.kombuSolo;
  return DASHI_G_PER_L[soup];
}

export function BookView({ t, state, goBowl = () => {} }: { t: Strings; state: AppState; goBowl?: () => void }) {
  const { book } = state;
  return (
    <section>
      <h2>{t.bookTitle}</h2>
      <TareSection t={t} state={state} goBowl={goBowl} />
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
      <ToolsSection t={t} book={book} />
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
      <label>{t.oilAmount} ({t.waves})<NumberField value={String(draft.amountMl / 5)} parse={parseOilWaves} onCommit={(amountMl) => setDraft({ ...draft, amountMl })} invalidHint={t.amountInvalid} /></label>
      <button onClick={add}>{t.save}</button>
    </details>
  );
}

const emptyTareIngredient = (): TareIngredient => ({ name: '', grams: 0, saltPct: 0 });
const emptyTarePage = (): TarePage => ({ id: '', name: '', type: 'shoyu', ingredients: [emptyTareIngredient()], finalG: null });

function TareSection({ t, state, goBowl }: { t: Strings; state: AppState; goBowl: () => void }) {
  const { book, settings, plan, bowl } = state;
  const pairedSoups = plan.parts.map((part) => part.soup);
  const [draft, setDraft] = useState<TarePage>(emptyTarePage);
  const available = availableTareIngredients(settings.useUmamiProducts);
  const [catalogKey, setCatalogKey] = useState<TareIngredientKey>('table-salt');
  const setRow = (i: number, patch: Partial<TareIngredient>) => {
    const ingredients = draft.ingredients.map((row, j) => (j === i ? { ...row, ...patch } : row));
    setDraft({ ...draft, type: effectiveTareType(draft.type, ingredients), ingredients });
  };
  const normalized = (page: TarePage): TarePage => {
    const ingredients = page.ingredients.map(enrichTareIngredient);
    return { ...page, type: effectiveTareType(page.type, ingredients), ingredients };
  };
  const add = () => {
    const page = normalized({ ...draft, id: uid(), name: draft.name || t.tare });
    edit((b) => ({ ...b, tares: [page, ...b.tares] }));
    setDraft(emptyTarePage());
  };
  const useForBowl = (page: TarePage) => {
    update((s) => selectTareForBowl(s, page));
    goBowl();
  };
  return (
    <details className="card" open>
      <summary>{t.tarePages}</summary>
      {book.tares.length === 0 && <p className="small">{t.noItems}</p>}
      {book.tares.map((page) => {
        const effective = effectiveTareType(page.type, page.ingredients);
        return <div key={page.id} className="item tare-page">
          <h3>{page.name} ({t[effective]})</h3>
          <MagicCircle page={page} strength={settings.strength} pairedSoups={pairedSoups} t={t} costume={settings.theme === 'costume'}
            canSummon={bowl.level === null} onSummonComplete={() => useForBowl(page)} />
          <p className="small">{t.wandPower}: {tarePageSalinity(page).toFixed(2)}% / {t.riseOneWave} {pageWaveRise(page).toFixed(2)} {t.points}</p>
          <pre className="small">{exportTare(page, t)}</pre>
          <ExportButtons t={t} text={exportTare(page, t)} name={`tare-${page.name}`} />
          <button onClick={() => useForBowl(page)} disabled={bowl.level !== null}>{t.useForBowl}</button>
          <button onClick={() => edit((b) => ({ ...b, tares: b.tares.filter((x) => x.id !== page.id) }))}>{t.delete}</button>
        </div>;
      })}
      <h3>{t.addTare}</h3>
      <div className="tare-builder">
        <div className="tare-circle-preview">
          <MagicCircle page={draft} strength={settings.strength} pairedSoups={pairedSoups} t={t} costume={settings.theme === 'costume'} />
          <p className="small">{t.sweetGuide}</p>
          <p className="small">{t.wandPower}: {tarePageSalinity(draft).toFixed(2)}%</p>
        </div>
        <div className="tare-side-panel">
          <label>{t.name}<input value={draft.name} onChange={(e) => setDraft({ ...draft, name: e.target.value })} /></label>
          <label>{t.type}
            <select value={draft.type} onChange={(e) => setDraft({ ...draft, type: effectiveTareType(e.target.value as TareType, draft.ingredients) })}>
              {(['shoyu', 'shio', 'miso'] as const).map((key) => <option key={key} value={key}>{t[key]}</option>)}
            </select>
          </label>
          <label>{t.ingredientCatalog}<select value={catalogKey} onChange={(e) => setCatalogKey(e.target.value as TareIngredientKey)}>
            {available.map((item) => <option key={item.key} value={item.key}>{t.ingredientNames[item.key]}</option>)}
          </select></label>
          <button type="button" onClick={() => {
            const item = available.find((candidate) => candidate.key === catalogKey) ?? available[0];
            if (!item) return;
            const ingredient: TareIngredient = { name: item.aliases[0], grams: 0, saltPct: 0, roles: [...item.roles], crest: item.crest, color: item.color };
            const ingredients = [...draft.ingredients.filter((row) => row.name.trim() !== ''), ingredient];
            setDraft({ ...draft, type: effectiveTareType(draft.type, ingredients), ingredients });
          }}>{t.addFromCatalog}</button>
          {!settings.useUmamiProducts && <p className="small">{t.noUmamiProductsNote}</p>}
          {draft.ingredients.map((row, index) => <TareIngredientEditor key={index} ingredient={row} tareType={effectiveTareType(draft.type, draft.ingredients)} t={t} onChange={(patch) => setRow(index, patch)} />)}
          <button onClick={() => setDraft({ ...draft, ingredients: [...draft.ingredients, emptyTareIngredient()] })}>{t.addRow}</button>
          <label>{t.finalWeight}<input type="number" min={0} value={draft.finalG ?? ''} onChange={(e) => setDraft({ ...draft, finalG: e.target.value === '' ? null : +e.target.value })} /></label>
          <button onClick={add}>{t.save}</button>
        </div>
      </div>
    </details>
  );
}

function TareIngredientEditor({ ingredient, tareType, t, onChange }: { ingredient: TareIngredient; tareType: TareType; t: Strings; onChange: (patch: Partial<TareIngredient>) => void }) {
  const meta = resolveIngredientMetadata(ingredient);
  const roles = ingredient.roles ?? meta.roles;
  const toggleRole = (role: IngredientRole) => {
    const next = roles.includes(role) ? roles.filter((item) => item !== role) : [...roles, role];
    onChange({ roles: next, crest: next.includes('extract') ? (ingredient.crest ?? meta.crest ?? 'unknown') : undefined });
  };
  return <fieldset className="tare-ingredient-editor">
    <legend>{ingredient.name || t.ingredientRow}</legend>
    <input aria-label={t.ingredientRow} placeholder={t.ingredientRow} value={ingredient.name} onChange={(e) => onChange({ name: e.target.value })} />
    <div className="row">
      <NumberField ariaLabel={t.grams} placeholder={t.grams} value={String(ingredient.grams)} parse={parseGrams} onCommit={(grams) => onChange({ grams })} />
      <NumberField ariaLabel={t.saltPct} placeholder={t.saltPct} value={String(ingredient.saltPct)} parse={parseSaltPct} onCommit={(saltPct) => onChange({ saltPct })} invalidHint={t.saltPctInvalid} />
    </div>
    <span className="small">{t.roles}</span>
    <div className="circle-role-options">{ALL_INGREDIENT_ROLES.map((role) => <label className="check" key={role}>
      <input type="checkbox" checked={roles.includes(role)} onChange={() => toggleRole(role)} /> {t.circleRoles[role]}
    </label>)}</div>
    {roles.includes('extract') && <label>{t.crest}<select value={ingredient.crest ?? meta.crest ?? 'unknown'} onChange={(e) => onChange({ crest: e.target.value as Crest })}>
      {ALL_CRESTS.map((crest) => <option key={crest} value={crest}>{t.crestNames[crest]}</option>)}
    </select></label>}
    <label>{t.ingredientColor}<input type="color" value={safeCircleColor(ingredient.color ?? meta.color)} onChange={(e) => onChange({ color: safeCircleColor(e.target.value) })} /></label>
    {tareType === 'shio' && <>
      <label className="check"><input type="checkbox" checked={ingredient.carrierLiquidMl !== undefined} onChange={(e) => onChange({ carrierLiquidMl: e.target.checked ? 0 : undefined })} /> {t.shioCarrier}</label>
      {ingredient.carrierLiquidMl !== undefined && <label>{t.carrierLiquidMl}<input type="number" min={0} step="any" value={ingredient.carrierLiquidMl} onChange={(e) => onChange({ carrierLiquidMl: Math.max(0, +e.target.value) })} /></label>}
    </>}
    <button type="button" onClick={() => onChange({ roles: undefined, crest: undefined, color: undefined })}>{t.inferFromName}</button>
  </fieldset>;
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
          <ExportButtons t={t} text={exportSoup(p, t)} name={`soup-${p.name}`} />
          <button onClick={() => edit((b) => ({ ...b, soups: b.soups.filter((x) => x.id !== p.id) }))}>{t.delete}</button>
        </div>
      ))}
    </details>
  );
}

function ToolsSection({ t, book }: { t: Strings; book: Book }) {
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
