import { describe, expect, it } from 'vitest';
import { renderToString } from 'react-dom/server';
import { STRINGS } from '../i18n/strings';
import { defaultState } from '../store/store';
import { TareView } from './TareView';
import { MagicCircle } from './MagicCircle';
import { SettingsView } from './SettingsView';
import { PlanView } from './PlanView';
import { TarePage } from '../store/types';

const base = (ingredients: TarePage['ingredients']): TarePage => ({ id: 't', name: 't', type: 'shio', ingredients, finalG: null });

describe('v3.3 circle character', () => {
  it('drawn core grows with salt share while outer radius stays the same', () => {
    const low = renderToString(<MagicCircle page={base([{ name: 'table salt', grams: 10, saltPct: 99 }, { name: 'mirin', grams: 90, saltPct: 0 }])} strength="firm" pairedSoups={[]} t={STRINGS.en} costume />);
    const high = renderToString(<MagicCircle page={base([{ name: 'table salt', grams: 90, saltPct: 99 }, { name: 'mirin', grams: 10, saltPct: 0 }])} strength="firm" pairedSoups={[]} t={STRINGS.en} costume />);
    expect(low).toContain('scale(0.49)');
    expect(high).toContain('scale(0.81)');
    expect(low).toContain('r="180"');
    expect(high).toContain('r="180"');
  });
  it('shows shio sweet ratio from marked carrier-liquid ml as a guide only', () => {
    const page = base([{ name: 'clam stock', grams: 300, saltPct: 0, carrierLiquidMl: 300 }, { name: 'table salt', grams: 20, saltPct: 99 }, { name: 'mirin', grams: 100, saltPct: 0 }]);
    const html = renderToString(<MagicCircle page={page} strength="regular" pairedSoups={[]} t={STRINGS.en} costume />);
    expect(html).toContain(STRINGS.en.shioSweetRatio('33'));
    expect(html).not.toMatch(/warning|wrong|fail/i);
  });
});

describe('neutral MSG/dashi-pack setting', () => {
  it('defaults to Use, persists in Settings UI, and filters only catalog offers', () => {
    const use = defaultState();
    let html = renderToString(<SettingsView t={STRINGS.en} state={use} />);
    expect(html).toContain('value="use" selected=""');
    html = renderToString(<TareView t={STRINGS.en} state={use} />);
    expect(html).toContain('value="msg"');
    expect(html).toContain('value="dashi-pack"');

    const avoid = defaultState(); avoid.settings.useUmamiProducts = false;
    html = renderToString(<SettingsView t={STRINGS.en} state={avoid} />);
    expect(html).toContain(STRINGS.en.noUmamiProductsNote);
    html = renderToString(<TareView t={STRINGS.en} state={avoid} />);
    expect(html).not.toContain('value="msg"');
    expect(html).not.toContain('value="dashi-pack"');
    expect(html).toContain('value="kombu"');
    expect(html).toContain('value="dried-mushroom"');
  });
});

describe('do-not-use guidance stays neutral', () => {
  it('does not recommend MSG on the Plan screen', () => {
    const s = defaultState(); s.settings.useUmamiProducts = false; s.plan.parts = [{ soup: 'shellfish', share: 1 }]; s.plan.bowls = 1; s.plan.bowlMl = 350; s.plan.amountsG = { shellfish: 600 };
    const book = renderToString(<TareView t={STRINGS.en} state={s} />);
    expect(book).not.toContain('value="msg"');
    const plan = renderToString(<PlanView t={STRINGS.en} state={s} go={() => {}} />);
    expect(plan).toContain(STRINGS.en.addGlutamateDried);
    expect(plan).not.toContain(STRINGS.en.addGlutamate);
  });
});
