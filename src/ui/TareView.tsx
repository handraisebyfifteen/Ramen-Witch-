import { useEffect, useRef, useState, type CSSProperties } from 'react';
import { LabelPhotoProvider } from './BookView';
import { TareType } from '../data/constants';
import { exportTare, pageWaveRise, tarePageSalinity } from '../engine/exportText';
import { Lang, Strings } from '../i18n/strings';
import { selectTareForBowl } from '../store/bowl';
import { uid, update } from '../store/store';
import { AppState, Book, TarePage } from '../store/types';
import { ALL_CRESTS, ALL_INGREDIENT_FORMS, ALL_INGREDIENT_ROLES, availableTareIngredients, Crest, enrichTareIngredient, IngredientForm, ingredientForm, IngredientRole, resolveIngredientMetadata, TareIngredientDefinition, TareIngredientKey } from '../data/tareIngredients';
import { checkProfile, IngredientProfile, labelPromptFor, linkSlot, profileFor, saveProfile, syncPages, TareSlot, unlinkSlot } from '../engine/ingredientProfile';
import { calibrateDensity, densityInUse, isUnusualDensity } from '../engine/density';
import { localDate } from '../engine/date';
import { LabelCalculator, LabelPhotoPatch } from './LabelCalculator';
import { effectiveTareType, resolveCircle } from '../engine/circle';
import { dilutionToTargetG } from '../engine/misoTare';
import { planFromState } from '../store/planFromState';
import { BASE_TARE_SHARE, tareMlFor, tareTarget } from '../engine/tareTarget';
import { fmtVolumeMl, fmtWeightG } from './format';
import { MagicCircle, safeCircleColor } from './MagicCircle';
import { ExportButtons } from './shared';
import { NumberField } from './NumberField';
import { parseDecimal, parseSaltPct } from '../engine/parseNumber';
import { outsideStandardRange, SALT_STANDARD_SOURCE, SALT_STANDARDS, standardRange, standardVariant } from '../data/saltStandards';

const parseGrams = (x: string) => { const v = parseDecimal(x); return v !== null && v >= 0 ? v : null; };

const edit = (fn: (b: Book) => Book) => update((s) => ({ ...s, book: fn(s.book) }));

/** The Tare tab: build a tare as a magic circle, keep your tare pages, and summon the bowl. */
export function TareView({ t, state, goBowl = () => {} }: { t: Strings; state: AppState; goBowl?: () => void }) {
  return (
    <LabelPhotoProvider lang={state.settings.lang}>
      <section>
        <h2>{t.tareTitle}</h2>
        <TareSection t={t} state={state} goBowl={goBowl} />
      </section>
    </LabelPhotoProvider>
  );
}

const emptyTareIngredient = (): TareSlot => ({ name: '', grams: 0, saltPct: 0 });
const emptyTarePage = (): TarePage => ({ id: '', name: '', type: 'shoyu', ingredients: [emptyTareIngredient()], finalG: null });

/** Which row has "Calculate from label" open, and whether it opened by itself (R1.5). */
type LabelOpen = { index: number; auto: boolean } | null;

function TareSection({ t, state, goBowl }: { t: Strings; state: AppState; goBowl: () => void }) {
  const { book, settings, plan, bowl } = state;
  const profiles = book.ingredients;
  const pairedSoups = plan.parts.map((part) => part.soup);
  const [rawDraft, setDraft] = useState<TarePage>(emptyTarePage);
  // Linked rows always show their profile's current salt % (a profile may change while the page is open).
  const draft = syncPages([rawDraft], profiles)[0];
  const [editingId, setEditingId] = useState<string | null>(null);
  const [labelOpen, setLabelOpen] = useState<LabelOpen>(null);
  // Rows whose salt % was applied from a label in this editor, so "Save as profile" records the right source.
  const [fromLabel, setFromLabel] = useState<ReadonlySet<number>>(new Set());
  const builderRef = useRef<HTMLHeadingElement>(null);
  const available = availableTareIngredients(settings.useUmamiProducts);
  const circleRef = useRef<HTMLDivElement>(null);
  // On a phone the chips sit below the circle. While the circle is off screen a small gauge floats above the tab bar,
  // and poured chips fly to it, so every tap shows where the salt % went (owner, 2026-12-01: 「ちゃんと動いてない」).
  const hudRef = useRef<HTMLDivElement>(null);
  const [circleSeen, setCircleSeen] = useState(true);
  useEffect(() => {
    // The gauge shows once most of the circle has scrolled up under the app bar. Above the circle are the saved
    // pages, which this gauge is not about, so it stays hidden there. A scroll listener, not an IntersectionObserver:
    // a jump from below the circle to above it crosses no threshold and would leave the gauge stale.
    let frame = 0;
    const check = () => {
      frame = 0;
      const r = circleRef.current?.getBoundingClientRect();
      if (r) setCircleSeen(r.bottom - r.height * 0.35 > 72);
    };
    const onScroll = () => { if (!frame) frame = requestAnimationFrame(check); };
    check();
    window.addEventListener('scroll', onScroll, { passive: true });
    window.addEventListener('resize', onScroll);
    return () => { window.removeEventListener('scroll', onScroll); window.removeEventListener('resize', onScroll); cancelAnimationFrame(frame); };
  }, []);
  const [flyers, setFlyers] = useState<Flyer[]>([]);
  const [pulse, setPulse] = useState<{ key: number; color: string } | null>(null);
  const setRows = (ingredients: TareSlot[]) => setDraft({ ...draft, type: effectiveTareType(draft.type, ingredients), ingredients });
  const setRow = (i: number, patch: Partial<TareSlot>) => setRows(draft.ingredients.map((row, j) => (j === i ? { ...row, ...patch } : row)));
  const replaceRow = (i: number, row: TareSlot) => setRows(draft.ingredients.map((old, j) => (j === i ? row : old)));
  const markLabel = (i: number, on: boolean) => setFromLabel((set) => {
    const next = new Set(set);
    if (on) next.add(i); else next.delete(i);
    return next;
  });
  const normalized = (page: TarePage): TarePage => {
    const ingredients = page.ingredients.map(enrichTareIngredient);
    return syncPages([{ ...page, type: effectiveTareType(page.type, ingredients), ingredients }], profiles)[0];
  };
  const reset = () => { setDraft(emptyTarePage()); setEditingId(null); setLabelOpen(null); setFromLabel(new Set()); };
  const save = (): TarePage => {
    let page: TarePage;
    if (editingId && book.tares.some((p) => p.id === editingId)) {
      page = normalized({ ...draft, id: editingId, name: draft.name || t.tare });
      const saved = page;
      edit((b) => ({ ...b, tares: b.tares.map((p) => (p.id === editingId ? saved : p)) }));
    } else {
      page = normalized({ ...draft, id: uid(), name: draft.name || t.tare });
      const saved = page;
      edit((b) => ({ ...b, tares: [saved, ...b.tares] }));
    }
    reset();
    return page;
  };
  const startEdit = (page: TarePage) => {
    setDraft(structuredClone(page));
    setEditingId(page.id);
    setLabelOpen(null);
    setFromLabel(new Set());
    builderRef.current?.scrollIntoView?.({ behavior: 'smooth', block: 'start' });
  };
  const useForBowl = (page: TarePage) => {
    update((s) => selectTareForBowl(s, page));
    goBowl();
  };
  const applyLabel = (index: number, saltPct: number) => {
    const row = draft.ingredients[index];
    const profile = row ? profileFor(row, profiles) : undefined;
    if (profile) edit((b) => saveProfile(b, { ...profile, saltPct, source: 'label', checkedOn: localDate() }));
    setRow(index, { saltPct, saltStandard: undefined });
    markLabel(index, true);
    setLabelOpen(null);
  };
  /** A photo result confirmed in the photo flow: one update for the row, and its profile when it uses one. */
  const applyPhoto = (index: number, patch: LabelPhotoPatch) => {
    const row = draft.ingredients[index];
    if (!row) return;
    const profile = profileFor(row, profiles);
    if (patch.saltPct !== undefined && profile) edit((b) => saveProfile(b, { ...profile, saltPct: patch.saltPct as number, source: 'label', checkedOn: localDate() }));
    setRow(index, patch.saltPct !== undefined ? { ...patch, saltStandard: undefined } : patch);
    if (patch.saltPct !== undefined) markLabel(index, true);
    setLabelOpen(null);
  };
  const saveRowAsProfile = (index: number) => {
    const row = draft.ingredients[index];
    if (!row) return;
    const checked = checkProfile({
      id: uid(), name: row.name, saltPct: row.saltPct, densityGPerMl: null,
      source: fromLabel.has(index) ? 'label' : 'manual', checkedOn: localDate(),
    });
    if (!checked.ok) return;
    edit((b) => saveProfile(b, checked.profile));
    replaceRow(index, linkSlot(row, checked.profile));
  };
  /** Toss an ingredient into the circle: add it (linked to a saved profile of the same name) or pour one more step. */
  const pour = (item: TareIngredientDefinition, from: HTMLElement | null) => {
    const { first, step } = pourSteps(item.key);
    const at = draft.ingredients.findIndex((row) => row.name.trim() !== '' && resolveIngredientMetadata(row).definitionKey === item.key);
    if (at >= 0) {
      setRow(at, { grams: round1(draft.ingredients[at].grams + step) });
    } else {
      // The salt % starts at the food table's value for the usual kind; the label on the bottle replaces it.
      const std = standardVariant(item.key);
      const base: TareSlot = { name: t.ingredientNames[item.key] ?? item.aliases[0], grams: first, saltPct: std?.saltPct ?? 0, roles: [...item.roles], crest: item.crest, color: item.color,
        ...(std ? { saltStandard: std.id } : {}) };
      const profile = profiles.find((p) => resolveIngredientMetadata({ name: p.name }).definitionKey === item.key);
      const ingredient = profile ? linkSlot(base, profile) : base;
      const kept = draft.ingredients.map((row, i) => ({ row, i })).filter(({ row }) => row.name.trim() !== '');
      const ingredients = [...kept.map(({ row }) => row), ingredient];
      // Blank rows are dropped, so row numbers move; carry the "from a label" marks along.
      setFromLabel(new Set(kept.flatMap(({ i }, j) => (fromLabel.has(i) ? [j] : []))));
      setRows(ingredients);
      // Placing a variable-salt ingredient opens the label form by itself (R1.5).
      setLabelOpen(!profile && labelPromptFor(ingredient) === 'open' ? { index: ingredients.length - 1, auto: true } : null);
    }
    const color = safeCircleColor(item.color);
    setPulse({ key: Date.now(), color });
    const target = ((!circleSeen && hudRef.current) || circleRef.current)?.getBoundingClientRect();
    const chip = from?.getBoundingClientRect();
    if (target && chip && !window.matchMedia?.('(prefers-reduced-motion: reduce)').matches) {
      const id = Date.now() + Math.random();
      const fly: Flyer = { id, x: chip.left + chip.width / 2, y: chip.top + chip.height / 2, dx: target.left + target.width / 2 - (chip.left + chip.width / 2), dy: target.top + target.height / 2 - (chip.top + chip.height / 2), color, label: t.ingredientNames[item.key] ?? item.aliases[0] };
      setFlyers((list) => [...list, fly]);
      window.setTimeout(() => setFlyers((list) => list.filter((x) => x.id !== id)), 700);
    }
  };
  const removeRow = (index: number) => {
    const ingredients = draft.ingredients.filter((_, i) => i !== index);
    setRows(ingredients.length ? ingredients : [emptyTareIngredient()]);
    setFromLabel(new Set([...fromLabel].filter((i) => i !== index).map((i) => (i > index ? i - 1 : i))));
    setLabelOpen(null);
  };

  // The target from the Bowl tab: this taste, this much tare per bowl -> this tare salt %.
  const draftType = effectiveTareType(draft.type, draft.ingredients);
  const bowlG = Math.min(450, Math.max(250, bowl.bowlG));
  const tareMl = tareMlFor(bowlG, bowl.tareShare > 0 ? bowl.tareShare : BASE_TARE_SHARE);
  const range = planFromState(state).soupSalinity;
  const target = tareTarget({ bowlG, tareMl, density: densityInUse(draftType, draft.density).gPerMl, soupLowPct: range.low, soupHighPct: range.high, strength: settings.strength });
  const nowPct = tarePageSalinity(draft);
  const gauge = target.ok ? { nowPct, lowPct: target.lowPct, highPct: target.highPct } : null;
  const gaugeState = !gauge ? null : nowPct < gauge.lowPct ? 'under' : nowPct > gauge.highPct ? 'over' : 'in';
  const saltPctMissing = draft.ingredients.some((row) => row.grams > 0 && row.saltPct === 0 && row.profileId === undefined
    && resolveIngredientMetadata(row).roles.includes('salt'));
  const hasIngredients = draft.ingredients.some((row) => row.name.trim() !== '' && row.grams > 0);
  const misoLines = misoHintLines(t, draft, target.ok ? target : null, nowPct, settings.units, settings.lang);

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
          <DensityCalibrationForm t={t} page={page} />
          <pre className="small">{exportTare(page, t)}</pre>
          <ExportButtons t={t} text={exportTare(page, t)} name={`tare-${page.name}`} />
          <button onClick={() => useForBowl(page)} disabled={bowl.level !== null}>{t.useForBowl}</button>
          <button onClick={() => startEdit(page)}>{t.editTare}</button>
          <button onClick={() => edit((b) => ({ ...b, tares: b.tares.filter((x) => x.id !== page.id) }))}>{t.delete}</button>
        </div>;
      })}
      <h3 ref={builderRef}>{editingId ? t.editingTare(draft.name || t.tare) : t.addTare}</h3>
      <div className="tare-builder">
        <div className="tare-circle-preview">
          {target.ok && <p className="tare-target">{t.gaugeTarget(fmtVolumeMl(tareMl, settings.units), t.strengths[settings.strength], ceil1(target.lowPct), floor1(target.highPct))}</p>}
          <div ref={circleRef}>
            <MagicCircle page={draft} strength={settings.strength} pairedSoups={pairedSoups} t={t} costume={settings.theme === 'costume'}
              gauge={gauge} pulse={pulse}
              canSummon={bowl.level === null && hasIngredients} lockedByBowl={bowl.level !== null} onSummonComplete={() => useForBowl(save())} />
          </div>
          <div className={`gauge-readout ${gaugeState ?? ''}`} aria-live="polite">
            <b>{t.gaugeNow(nowPct.toFixed(2))}</b>
            {gaugeState === 'under' && <span>{saltPctMissing ? t.gaugeNeedSaltPct : t.gaugeUnder}</span>}
            {gaugeState === 'in' && <span>{t.gaugeIn}</span>}
            {gaugeState === 'over' && <span>{t.gaugeOver}</span>}
          </div>
          {misoLines.length > 0 && (
            <div className="plain-note miso-hints" aria-live="polite">
              {misoLines.map((line) => <p className="small" key={line}>{line}</p>)}
            </div>
          )}
          <p className="small">{t.sweetGuide}</p>
        </div>
        <div className="tare-side-panel">
          <PourPalette t={t} items={available} onPour={pour} />
          {!settings.useUmamiProducts && <p className="small">{t.noUmamiProductsNote}</p>}
          {draft.ingredients.map((row, index) => <TareIngredientEditor key={index} ingredient={row} tareType={effectiveTareType(draft.type, draft.ingredients)} t={t} lang={settings.lang}
            profiles={profiles}
            label={labelOpen?.index === index ? labelOpen : null}
            onOpenLabel={() => setLabelOpen({ index, auto: false })}
            onCloseLabel={() => setLabelOpen(null)}
            onApplyLabel={(saltPct) => applyLabel(index, saltPct)}
            onApplyPhoto={(patch) => applyPhoto(index, patch)}
            onNameDone={() => {
              if (labelOpen === null && row.saltPct === 0 && labelPromptFor(row) === 'open') setLabelOpen({ index, auto: true });
            }}
            onSaveAsProfile={() => saveRowAsProfile(index)}
            onRemove={() => removeRow(index)}
            onChange={(patch) => { if (patch.saltPct !== undefined) markLabel(index, false); setRow(index, patch); }}
            onReplace={(next) => replaceRow(index, next)} />)}
          <button type="button" onClick={() => setDraft({ ...draft, ingredients: [...draft.ingredients, emptyTareIngredient()] })}>{t.addRow}</button>
          <div className="row tare-meta">
            <label>{t.name}<input value={draft.name} onChange={(e) => setDraft({ ...draft, name: e.target.value })} /></label>
            <label>{t.type}
              <select value={draft.type} onChange={(e) => setDraft({ ...draft, type: effectiveTareType(e.target.value as TareType, draft.ingredients) })}>
                {(['shoyu', 'shio', 'miso'] as const).map((key) => <option key={key} value={key}>{t[key]}</option>)}
              </select>
            </label>
          </div>
          <label>{t.finalWeight}<input type="number" min={0} value={draft.finalG ?? ''} onChange={(e) => setDraft({ ...draft, finalG: e.target.value === '' ? null : +e.target.value })} /></label>
          <button className="primary" onClick={() => { save(); }}>{editingId ? t.saveTareChanges : t.save}</button>
          {editingId && <button type="button" onClick={reset}>{t.cancelEdit}</button>}
        </div>
      </div>
      {!circleSeen && (
        <div ref={hudRef} className={`pour-hud ${gaugeState ?? ''}`} aria-hidden="true">
          <MiniGauge key={pulse?.key} nowPct={nowPct} lowPct={gauge?.lowPct ?? null} highPct={gauge?.highPct ?? null} />
          <span className="pour-hud-text">
            <b>{t.gaugeNow(nowPct.toFixed(2))}</b>
            {target.ok && <small>{t.gaugeRange(ceil1(target.lowPct), floor1(target.highPct))}</small>}
          </span>
        </div>
      )}
      {flyers.map((f) => (
        <span key={f.id} className="pour-flyer" aria-hidden="true"
          style={{ left: f.x, top: f.y, background: f.color, '--dx': `${f.dx}px`, '--dy': `${f.dy}px` } as CSSProperties}>{f.label}</span>
      ))}
    </details>
  );
}

const fmt = (v: number, d = 2) => String(Number(v.toFixed(d)));

/** The floating gauge's ring: the same scale as the circle's target ring, small. */
function MiniGauge({ nowPct, lowPct, highPct }: { nowPct: number; lowPct: number | null; highPct: number | null }) {
  const r = 15;
  const c = 2 * Math.PI * r;
  const max = Math.max(20, (highPct ?? 0) * 1.5);
  const len = (pct: number) => (Math.min(max, Math.max(0, pct)) / max) * c;
  return (
    <svg className="mini-gauge" viewBox="0 0 40 40" width="40" height="40">
      <circle className="mini-track" cx="20" cy="20" r={r} />
      {lowPct !== null && highPct !== null && <circle className="mini-zone" cx="20" cy="20" r={r} transform="rotate(-90 20 20)"
        strokeDasharray={`${len(highPct) - len(lowPct)} ${c}`} strokeDashoffset={-len(lowPct)} />}
      <circle className="mini-fill" cx="20" cy="20" r={r} transform="rotate(-90 20 20)" strokeDasharray={`${len(nowPct)} ${c}`} />
    </svg>
  );
}

/**
 * Owner, 2026-11-29: a miso tare is a blend. The lines under the circle for a miso core: nothing there to dissolve
 * the paste, solids to grind, and, when it is saltier than the Bowl tab's target, about how much salt-free liquid
 * brings it to the middle of the target (worked back from the finished bowl). Hints only, never a judgment.
 */
export function misoHintLines(
  t: Strings, draft: TarePage, target: { lowPct: number; highPct: number } | null, nowPct: number,
  units: 'metric' | 'us', lang: Lang,
): string[] {
  const hints = resolveCircle({ tareType: draft.type, ingredients: draft.ingredients, strength: 'regular' }).misoDissolve;
  if (!hints) return [];
  const lines: string[] = [];
  if (hints.needsLiquid) lines.push(t.misoAlone);
  const whole = hints.wholeIndexes.map((i) => draft.ingredients[i]?.name.trim() ?? '').filter((name) => name !== '');
  if (whole.length > 0) lines.push(t.misoWhole(whole.join(lang === 'ja' ? '、' : ', ')));
  if (target && nowPct > target.highPct) {
    const tareG = draft.finalG !== null && draft.finalG > 0 ? draft.finalG : draft.ingredients.reduce((sum, row) => sum + Math.max(0, row.grams), 0);
    const midPct = (target.lowPct + target.highPct) / 2;
    const addG = dilutionToTargetG((nowPct / 100) * tareG, tareG, midPct);
    if (addG !== null && addG > 0) lines.push(t.misoDilute(fmtWeightG(addG, units), midPct.toFixed(1)));
  }
  return lines;
}

function TareIngredientEditor({ ingredient, tareType, t, lang, profiles, label, onOpenLabel, onCloseLabel, onApplyLabel, onApplyPhoto, onNameDone, onSaveAsProfile, onChange, onReplace, onRemove }: {
  ingredient: TareSlot; tareType: TareType; t: Strings; lang: Lang; profiles: readonly IngredientProfile[];
  label: LabelOpen; onOpenLabel: () => void; onCloseLabel: () => void; onApplyLabel: (saltPct: number) => void;
  onApplyPhoto: (patch: LabelPhotoPatch) => void;
  onNameDone: () => void; onSaveAsProfile: () => void;
  onChange: (patch: Partial<TareSlot>) => void; onReplace: (row: TareSlot) => void; onRemove: () => void;
}) {
  const meta = resolveIngredientMetadata(ingredient);
  const roles = ingredient.roles ?? meta.roles;
  const profile = profileFor(ingredient, profiles);
  const prompt = labelPromptFor(ingredient);
  const { step } = pourSteps(meta.definitionKey);
  const salty = roles.includes('salt');
  const standard = meta.definitionKey ? SALT_STANDARDS[meta.definitionKey] : undefined;
  const stdNow = ingredient.saltStandard ? standardVariant(meta.definitionKey, ingredient.saltStandard) : undefined;
  const range = standardRange(meta.definitionKey);
  // Owner, 2026-11-29: the cook knows whether an ingredient the catalog does not know dissolves.
  const form = ingredientForm(ingredient);
  const askForm = tareType === 'miso' && form === undefined && ingredient.name.trim() !== '';
  const toggleRole = (role: IngredientRole) => {
    const next = roles.includes(role) ? roles.filter((item) => item !== role) : [...roles, role];
    onChange({ roles: next, crest: next.includes('extract') ? (ingredient.crest ?? meta.crest ?? 'unknown') : undefined });
  };
  return <fieldset className="tare-ingredient-editor">
    <div className="ingredient-head">
      <span className="ingredient-dot" style={{ background: safeCircleColor(ingredient.color ?? meta.color) }} aria-hidden="true" />
      <input aria-label={t.ingredientRow} placeholder={t.ingredientRow} value={ingredient.name} onChange={(e) => onChange({ name: e.target.value })} onBlur={onNameDone} />
      <button type="button" className="ingredient-remove" aria-label={t.delete} onClick={onRemove}>×</button>
    </div>
    <div className="pour-row">
      <button type="button" aria-label={`${t.grams} -${step}`} onClick={() => onChange({ grams: Math.max(0, round1(ingredient.grams - step)) })}>−{step}</button>
      <label className="pour-grams">{t.grams}
        <NumberField ariaLabel={t.grams} value={String(ingredient.grams)} parse={parseGrams} onCommit={(grams) => onChange({ grams })} />
      </label>
      <button type="button" aria-label={`${t.grams} +${step}`} onClick={() => onChange({ grams: round1(ingredient.grams + step) })}>＋{step}</button>
    </div>
    <div className="row salt-row">
      <label>{t.saltPct}
        <NumberField ariaLabel={t.saltPct} value={String(ingredient.saltPct)} parse={parseSaltPct} onCommit={(saltPct) => onChange({ saltPct, saltStandard: undefined })} invalidHint={t.saltPctInvalid}
          disabled={profile !== undefined} />
      </label>
      <button type="button" className="label-calc-open" aria-expanded={label !== null} onClick={label ? onCloseLabel : onOpenLabel}>{t.labelCalc}</button>
    </div>
    {!profile && standard && (
      <label className="salt-standard">{t.saltStandardKind}
        <select value={ingredient.saltStandard ?? ''} onChange={(e) => {
          const kind = standardVariant(meta.definitionKey, e.target.value);
          if (kind) onChange({ saltPct: kind.saltPct, saltStandard: kind.id });
        }}>
          {!ingredient.saltStandard && <option value="">{t.saltLabelValue}</option>}
          {standard.variants.map((x) => <option key={x.id} value={x.id}>{x.names[lang]} ({x.saltPct}%)</option>)}
        </select>
      </label>
    )}
    {!profile && stdNow && <p className="small salt-hint">{t.saltStandardNote(stdNow.names[lang], String(stdNow.saltPct), SALT_STANDARD_SOURCE[lang])}</p>}
    {!profile && !stdNow && range && outsideStandardRange(meta.definitionKey, ingredient.saltPct) && ingredient.saltPct > 0 && (
      <p className="small salt-hint" role="status">{t.saltOutOfRange(ingredient.name, String(range.low), String(range.high))}</p>
    )}
    {salty && ingredient.saltPct === 0 && !profile && !stdNow && <p className="small salt-hint">{t.saltPctFromLabel}</p>}
    {profiles.length > 0 && <label>{t.profileSlot}
      <select value={profile?.id ?? ''} onChange={(e) => {
        const chosen = profiles.find((p) => p.id === e.target.value);
        onReplace(chosen ? linkSlot(ingredient, chosen) : unlinkSlot(ingredient));
      }}>
        <option value="">{t.profileNone}</option>
        {profiles.map((p) => <option key={p.id} value={p.id}>{p.name} ({fmt(p.saltPct)}%)</option>)}
      </select>
    </label>}
    {profile && <p className="small">{t.profileLinked(fmt(profile.saltPct), t.profileSources[profile.source], profile.checkedOn)}
      {profile.densityGPerMl !== null && ingredient.grams > 0 && <> {fmt(profile.densityGPerMl, 3)} g/ml, {t.approxMl(fmt(ingredient.grams / profile.densityGPerMl, 1))}</>}</p>}
    {!label && !profile && prompt === 'offer' && ingredient.saltPct === 0 &&
      <button type="button" className="link" onClick={onOpenLabel}>{t.labelOffer}</button>}
    {label && <LabelCalculator t={t} onApply={onApplyLabel} onPhotoApply={onApplyPhoto} onCancel={onCloseLabel}
      note={[label.auto ? t.labelVaries : '', profile ? t.labelUpdatesProfile(profile.name) : ''].filter(Boolean).join(' ') || undefined} />}
    <details className="ingredient-more" open={askForm ? true : undefined}>
      <summary>{t.ingredientMore}</summary>
      {!profile && ingredient.name.trim() !== '' && <button type="button" onClick={onSaveAsProfile}>{t.profileFromSlot}</button>}
      <span className="small">{t.roles}</span>
      <div className="circle-role-options">{ALL_INGREDIENT_ROLES.map((role) => <label className="check" key={role}>
        <input type="checkbox" checked={roles.includes(role)} onChange={() => toggleRole(role)} /> {t.circleRoles[role]}
      </label>)}</div>
      {roles.includes('extract') && <label>{t.crest}<select value={ingredient.crest ?? meta.crest ?? 'unknown'} onChange={(e) => onChange({ crest: e.target.value as Crest })}>
        {ALL_CRESTS.map((crest) => <option key={crest} value={crest}>{t.crestNames[crest]}</option>)}
      </select></label>}
      <label>{t.ingredientColor}<input type="color" value={safeCircleColor(ingredient.color ?? meta.color)} onChange={(e) => onChange({ color: safeCircleColor(e.target.value) })} /></label>
      {tareType === 'miso' && <label>{t.ingredientForm}
        <select value={form ?? ''} onChange={(e) => onChange({ form: e.target.value === '' ? undefined : e.target.value as IngredientForm })}>
          <option value="">{t.formUnknown}</option>
          {ALL_INGREDIENT_FORMS.map((item) => <option key={item} value={item}>{t.ingredientForms[item]}</option>)}
        </select>
      </label>}
      {tareType === 'shio' && <>
        <label className="check"><input type="checkbox" checked={ingredient.carrierLiquidMl !== undefined} onChange={(e) => onChange({ carrierLiquidMl: e.target.checked ? 0 : undefined })} /> {t.shioCarrier}</label>
        {ingredient.carrierLiquidMl !== undefined && <label>{t.carrierLiquidMl}<input type="number" min={0} step="any" value={ingredient.carrierLiquidMl} onChange={(e) => onChange({ carrierLiquidMl: Math.max(0, +e.target.value) })} /></label>}
      </>}
      <button type="button" onClick={() => onChange({ roles: undefined, crest: undefined, color: undefined, form: undefined })}>{t.inferFromName}</button>
    </details>
  </fieldset>;
}

interface Flyer { id: number; x: number; y: number; dx: number; dy: number; color: string; label: string }

const round1 = (v: number) => Math.round(v * 10) / 10;
const ceil1 = (v: number) => (Math.ceil(v * 10 - 1e-9) / 10).toFixed(1);
const floor1 = (v: number) => (Math.floor(v * 10 + 1e-9) / 10).toFixed(1);

/** Grams for the first toss and for each further pour. A convenience for the buttons, not a recipe. */
function pourSteps(key: TareIngredientKey | undefined): { first: number; step: number } {
  switch (key) {
    case 'table-salt': case 'mineral-salt': case 'white-sugar': case 'unrefined-sweetener': return { first: 10, step: 5 };
    case 'msg': return { first: 2, step: 1 };
    case 'kombu': case 'katsuobushi': case 'niboshi': case 'dried-mushroom': case 'dashi-pack': return { first: 10, step: 5 };
    case undefined: return { first: 10, step: 10 };
    default: return { first: 50, step: 10 };
  }
}

/** Ingredient chips grouped by their part of the circle. Tap one to toss it in; tap again to pour more. */
function PourPalette({ t, items, onPour }: { t: Strings; items: readonly TareIngredientDefinition[]; onPour: (item: TareIngredientDefinition, from: HTMLElement | null) => void }) {
  const groups: IngredientRole[] = ['salt', 'sweet', 'extract'];
  // Ponzu-type seasonings and dashi packs carry only a little salt (brief 6.5): they sit with the extracts.
  const groupOf = (item: TareIngredientDefinition): IngredientRole => (item.key === 'acid-seasoning' || item.key === 'dashi-pack' ? 'extract'
    : item.roles.includes('salt') ? 'salt' : item.roles.includes('sweet') ? 'sweet' : 'extract');
  return (
    <div className="pour-palette">
      <h4>{t.pourTitle}</h4>
      <p className="small">{t.pourHint}</p>
      {groups.map((group) => (
        <div key={group} className={`pour-group pour-${group}`}>
          <span className="pour-group-name">{t.circleRoles[group]}</span>
          <div className="pour-chips">
            {items.filter((item) => groupOf(item) === group).map((item) => (
              <button key={item.key} type="button" value={item.key} className="pour-chip"
                style={{ '--chip': safeCircleColor(item.color) } as CSSProperties}
                onClick={(e) => onPour(item, e.currentTarget)}>
                <i aria-hidden="true" />{t.ingredientNames[item.key]}
              </button>
            ))}
          </div>
        </div>
      ))}
    </div>
  );
}

/** Density calibration on a saved tare page (R4.2): known ml + measured g → g/ml, stored with the date. */
function DensityCalibrationForm({ t, page }: { t: Strings; page: TarePage }) {
  const [volumeText, setVolumeText] = useState('');
  const [weightText, setWeightText] = useState('');
  const inUse = densityInUse(page.type, page.density);
  const volume = parseDecimal(volumeText);
  const weight = parseDecimal(weightText);
  const typed = volumeText.trim() !== '' || weightText.trim() !== '';
  const result = typed ? calibrateDensity(volume ?? Number.NaN, weight ?? Number.NaN, localDate()) : null;
  const setDensity = (density: TarePage['density']) => edit((b) => ({
    ...b,
    tares: b.tares.map((p) => {
      if (p.id !== page.id) return p;
      if (density) return { ...p, density };
      const { density: _old, ...rest } = p;
      void _old;
      return rest;
    }),
  }));
  return (
    <details className="density-calibration">
      <summary>{t.densityTitle}: {fmt(inUse.gPerMl, 3)} g/ml</summary>
      <p className="small">{inUse.source === 'calibrated'
        ? t.densityCalibrated(fmt(inUse.gPerMl, 3), fmt(inUse.calibration.volumeMl, 1), fmt(inUse.calibration.weightG, 1), inUse.calibration.measuredOn)
        : t.densityFallback(fmt(inUse.gPerMl), t[inUse.tareType])}</p>
      <div className="row">
        <label>{t.densityVolume}<input type="text" inputMode="decimal" value={volumeText} onChange={(e) => setVolumeText(e.target.value)} /></label>
        <label>{t.densityWeight}<input type="text" inputMode="decimal" value={weightText} onChange={(e) => setWeightText(e.target.value)} /></label>
      </div>
      {result && !result.ok && <p className="small" role="status">{t.densityInvalid}</p>}
      {result?.ok && <>
        <p>{t.densityPreview(fmt(result.calibration.weightG, 1), fmt(result.calibration.volumeMl, 1), fmt(result.calibration.gPerMl, 3))}</p>
        {isUnusualDensity(result.calibration.gPerMl) && <p className="small">{t.densityUnusual}</p>}
      </>}
      <div className="row">
        <button type="button" disabled={!result?.ok} onClick={() => {
          if (!result?.ok) return;
          setDensity(result.calibration);
          setVolumeText('');
          setWeightText('');
        }}>{t.densitySave}</button>
        {page.density && <button type="button" onClick={() => setDensity(undefined)}>{t.densityClear}</button>}
      </div>
    </details>
  );
}

