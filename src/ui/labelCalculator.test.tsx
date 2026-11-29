import { describe, expect, it, vi } from 'vitest';
import { renderToString } from 'react-dom/server';
import { STRINGS } from '../i18n/strings';
import { defaultState } from '../store/store';
import { exportTare, pageWaveRise } from '../engine/exportText';
import { TareView } from './TareView';
import { SettingsView } from './SettingsView';
import { checkPhotoPatch, initialLabelForm, LabelCalculator, labelFormView, LabelPhotoSlot, LabelPhotoSlotApi, stepText } from './LabelCalculator';
import { convertLabel } from '../engine/labelConversion';
import { TarePage } from '../store/types';

const en = STRINGS.en;
/** Server rendering splits text with comment markers; drop them so text can be matched. */
const html = (node: Parameters<typeof renderToString>[0]) => renderToString(node).replace(/<!-- -->/g, '');
const ja = STRINGS.ja;

describe('Calculate from label: the form', () => {
  it('shows nothing calculated until an amount is typed', () => {
    expect(labelFormView(initialLabelForm())).toEqual({ state: 'empty' });
  });

  it('text that is not a number is not calculated, never 0%', () => {
    const view = labelFormView({ ...initialLabelForm(), amountText: 'abc' });
    expect(view).toEqual({ state: 'result', result: { ok: false, reason: 'amount-invalid' }, applyPct: null });
  });

  it('accepts a full-width or comma decimal, and the value Apply puts in is the rounded value shown', () => {
    const view = labelFormView({ format: 'sodium-per-serving', unit: 'mg', amountText: '１０００', servingText: '18' });
    expect(view.state === 'result' && view.applyPct).toBe(14.11);
    const comma = labelFormView({ format: 'salt-per-100g', unit: 'g', amountText: '14,5', servingText: '' });
    expect(comma.state === 'result' && comma.applyPct).toBe(14.5);
  });

  it('a photo reading only fills the form fields', () => {
    expect(initialLabelForm({ format: 'sodium-per-100g', amount: 5700 })).toEqual({ format: 'sodium-per-100g', unit: 'mg', amountText: '5700', servingText: '' });
    expect(initialLabelForm({ format: 'bogus' as never, unit: 'kg' as never, amount: Number.NaN })).toEqual(initialLabelForm());
  });

  it('every step is written out in both languages', () => {
    const r = convertLabel({ format: 'sodium-per-serving', amount: 1000, unit: 'mg', servingG: 18 });
    if (!r.ok) throw new Error('expected a result');
    const lines = r.steps.map((s) => stepText(s, en));
    expect(lines).toEqual([
      'Label: sodium 1000 mg per serving',
      'Serving: 18 g',
      '1000 mg ÷ 1000 = 1 g',
      'Salt equivalent = sodium 1 g × 2.54 = 2.54 g',
      'Salt % = 2.54 g ÷ 18 g × 100 = 14.1111%',
    ]);
    expect(r.steps.map((s) => stepText(s, ja))[3]).toBe('食塩相当量 = ナトリウム 1 g × 2.54 = 2.54 g');
  });

  it('renders the source values, the formula and the result, and rendering never applies anything', () => {
    const onApply = vi.fn();
    const html = renderToString(<LabelCalculator t={en} onApply={onApply} onCancel={() => {}} initial={{ format: 'sodium-per-serving', amount: 1000, unit: 'mg', servingG: 18 }} />);
    expect(html).toContain('Label: sodium 1000 mg per serving');
    expect(html).toContain('× 2.54');
    expect(html).toContain('Salt %: 14.11%');
    expect(html).toContain(en.labelNothingYet);
    expect(onApply).not.toHaveBeenCalled();
  });

  it('a result outside 0-100% shows the reason and Apply stays disabled', () => {
    const html = renderToString(<LabelCalculator t={en} onApply={() => {}} onCancel={() => {}} initial={{ format: 'sodium-per-100g', amount: 50, unit: 'g' }} />);
    expect(html).toContain(en.labelReasons['out-of-range']);
    expect(html).toMatch(/<button type="button" disabled="">Apply<\/button>/);
  });

  it('has no photo button by default; the slot renders what session ③ passes, by prop or context', () => {
    const plain = renderToString(<LabelCalculator t={en} onApply={() => {}} onCancel={() => {}} />);
    expect(plain).not.toContain('label-photo-slot');
    const byProp = renderToString(<LabelCalculator t={en} onApply={() => {}} onCancel={() => {}} onReadPhoto={() => <button>photo</button>} />);
    expect(byProp).toContain('<div class="label-photo-slot"><button>photo</button></div>');
    const byContext = renderToString(<LabelPhotoSlot.Provider value={() => <span>ctx</span>}>
      <LabelCalculator t={en} onApply={() => {}} onCancel={() => {}} />
    </LabelPhotoSlot.Provider>);
    expect(byContext).toContain('<span>ctx</span>');
  });

  it('a photo result is checked again before it reaches the row (R5.4)', () => {
    expect(checkPhotoPatch({ saltPct: 12.5, roles: ['salt', 'extract', 'salt'], crest: 'glutamate' })).toEqual({ saltPct: 12.5, roles: ['salt', 'extract'], crest: 'glutamate' });
    expect(checkPhotoPatch({ saltPct: 100.5 })).toBeNull();
    expect(checkPhotoPatch({ saltPct: Number.NaN })).toBeNull();
    expect(checkPhotoPatch({ saltPct: 10, roles: ['umami'] })).toBeNull();
    expect(checkPhotoPatch({ crest: 'brand' })).toBeNull();
    expect(checkPhotoPatch({})).toBeNull();
    expect(checkPhotoPatch('12')).toBeNull();
  });

  it('the slot apply passes only a checked patch to the row; without a row handler only salt % goes to Apply', () => {
    let api: LabelPhotoSlotApi | null = null;
    const onPhotoApply = vi.fn();
    const onApply = vi.fn();
    renderToString(<LabelCalculator t={en} onApply={onApply} onPhotoApply={onPhotoApply} onCancel={() => {}} onReadPhoto={(a) => { api = a; return null; }} />);
    api!.apply({ saltPct: 200 });
    api!.apply({ saltPct: 12, crest: 'acid' });
    expect(onPhotoApply.mock.calls).toEqual([[{ saltPct: 12, crest: 'acid' }]]);
    expect(onApply).not.toHaveBeenCalled();
    renderToString(<LabelCalculator t={en} onApply={onApply} onCancel={() => {}} onReadPhoto={(a) => { api = a; return null; }} />);
    api!.apply({ saltPct: 9, roles: ['salt'] });
    expect(onApply.mock.calls).toEqual([[9]]);
  });
});

describe('Tare tab page: label button, profiles and density', () => {
  const page: TarePage = {
    id: 'm', name: 'miso tare', type: 'miso', finalG: null,
    ingredients: [{ name: 'miso', grams: 100, saltPct: 12, roles: ['salt', 'extract'], crest: 'glutamate', color: '#a85b32' }, { name: 'white sugar', grams: 20, saltPct: 0 }],
  };

  it('every salt % row has "Calculate from label", and the profile section is there', () => {
    const html = renderToString(<TareView t={en} state={defaultState()} />);
    expect(html).toContain(en.labelCalc);
    // Profiles moved to Settings with the tools (owner, 2026-11-29).
    expect(renderToString(<SettingsView t={en} state={defaultState()} />)).toContain(en.profilesTitle);
  });

  it('a page without a measurement shows the starting density; a measured page shows and exports its own', () => {
    const s = defaultState();
    s.book.tares = [page];
    expect(html(<TareView t={en} state={s} />)).toContain(`${en.densityTitle}: 1.2 g/ml`);
    expect(exportTare(page, en)).toContain('Density: 1.2 g/ml (starting value)');
    const measured = { ...page, density: { gPerMl: 1.25, volumeMl: 100, weightG: 125, measuredOn: '2026-11-28' } };
    s.book.tares = [measured];
    expect(html(<TareView t={en} state={s} />)).toContain(`${en.densityTitle}: 1.25 g/ml`);
    expect(exportTare(measured, en)).toContain('Density: 1.25 g/ml (measured on 2026-11-28: 100 ml = 125 g)');
    expect(pageWaveRise(measured)).toBeGreaterThan(pageWaveRise(page));
  });

  it('each row can choose a saved profile, listed with its salt %', () => {
    const s = defaultState();
    s.book.ingredients = [{ id: 'p', name: 'red miso', saltPct: 12.5, densityGPerMl: null, source: 'label', checkedOn: '2026-11-28' }];
    s.book.tares = [{ ...page, ingredients: [{ ...page.ingredients[0], profileId: 'p' }] }];
    const out = html(<TareView t={en} state={s} />);
    expect(out).toContain(en.profileNone);
    expect(out).toContain('red miso (12.5%)');
  });
});

describe('photo slot: one Apply on screen while the photo flow is active', () => {
  it('setPhotoActive(true) hides the manual fields, result and buttons; the slot stays', () => {
    let switched = false;
    const out = html(<LabelCalculator t={en} onApply={() => {}} onCancel={() => {}} initial={{ format: 'salt-per-100g', amount: 12 }}
      onReadPhoto={(api) => { if (!switched) { switched = true; api.setPhotoActive(true); } return <button>confirm photo</button>; }} />);
    expect(out).toContain('<button>confirm photo</button>');
    expect(out).not.toContain(en.labelFormat);
    expect(out).not.toContain('Salt %: 12%');
    expect(out).not.toContain('>Apply<');
    expect(out).not.toContain('>Cancel<');
  });

  it('without it, the manual form shows under the slot as before', () => {
    const out = html(<LabelCalculator t={en} onApply={() => {}} onCancel={() => {}} initial={{ format: 'salt-per-100g', amount: 12 }} onReadPhoto={() => <button>photo</button>} />);
    expect(out).toContain(en.labelFormat);
    expect(out).toContain('Salt %: 12%');
    expect(out).toContain('>Apply<');
  });
});
