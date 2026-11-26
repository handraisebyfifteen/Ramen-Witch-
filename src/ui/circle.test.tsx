import { describe, expect, it } from 'vitest';
import { renderToString } from 'react-dom/server';
import { STRINGS } from '../i18n/strings';
import { defaultState } from '../store/store';
import { TarePage } from '../store/types';
import { BookView } from './BookView';
import { MagicCircle } from './MagicCircle';
import { exportTare } from '../engine/exportText';

const page = (type: TarePage['type']): TarePage => ({
  id: type, name: type, type, finalG: null,
  ingredients: [
    { name: type === 'miso' ? 'miso' : type === 'shoyu' ? 'soy sauce' : 'table salt', grams: 100, saltPct: 12 },
    { name: 'white sugar', grams: 25, saltPct: 0 },
    { name: 'sake', grams: 10, saltPct: 0 },
  ],
});

const render = (type: TarePage['type'], costume = true) => renderToString(
  <MagicCircle page={page(type)} strength="regular" pairedSoups={[]} t={STRINGS.en} costume={costume} />,
);

describe('MagicCircle SVG cores', () => {
  it('renders the original upright shoyu star, shio Seed/Flower and miso triquetra', () => {
    const shoyu = render('shoyu');
    const shio = render('shio');
    const miso = render('miso');
    expect(shoyu).toContain('data-core="shoyu"');
    expect(shoyu).toContain('core-shoyu');
    expect(shoyu).not.toMatch(/inverted|hexagram|triskele|interlocked/i);
    expect(shio).toContain('data-core="shio"');
    expect((shio.match(/core-line core-shio/g) ?? []).length).toBeGreaterThanOrEqual(7);
    expect(miso).toContain('data-core="miso"');
    expect(miso).toContain('core-miso');
    expect(miso).toContain('core-triquetra-under');
  });
  it('renders exactly 39 decorative sweet beads and two crests for one extract', () => {
    const html = render('shoyu');
    expect((html.match(/class="sweet-bead"/g) ?? [])).toHaveLength(39);
    // Soy sauce and sake are extract ingredients, so each has exactly two icons.
    expect((html.match(/class="extract-crest"/g) ?? [])).toHaveLength(4);
  });
  it('has an accessible name and decorative repeats do not repeat labels', () => {
    const html = render('shoyu');
    expect(html).toContain('role="img"');
    expect(html).toContain('aria-label="Tare magic circle:');
    expect(html).toContain('aria-hidden="true"');
  });
  it('plain theme keeps the static circle but does not add costume animation state', () => {
    const html = render('shoyu', false);
    expect(html).toContain('magic-circle-svg');
    expect(html).toContain('plain idle');
    expect(html).not.toContain('summon-veil');
  });
  it('incomplete is descriptive, not a warning and never green', () => {
    const incomplete: TarePage = { id: 'x', name: 'x', type: 'shio', ingredients: [{ name: 'table salt', grams: 100, saltPct: 99 }], finalG: null };
    const html = renderToString(<MagicCircle page={incomplete} strength="regular" pairedSoups={[]} t={STRINGS.en} costume />);
    expect(html).toContain(STRINGS.en.incompleteCircle);
    expect(html).toContain('class="circle-core');
    const noSalt: TarePage = { id: 'n', name: 'n', type: 'shio', ingredients: [{ name: 'white sugar', grams: 10, saltPct: 0 }], finalG: null };
    expect(renderToString(<MagicCircle page={noSalt} strength="regular" pairedSoups={[]} t={STRINGS.en} costume />)).not.toContain('class="circle-core'); // furnace appears only after salt
    expect(html).not.toMatch(/warning|poison|green|#0f0|#00ff00/i);
    const customGreen: TarePage = { id: 'g', name: 'g', type: 'shoyu', ingredients: [
      { name: 'custom salt', grams: 10, saltPct: 20, roles: ['salt', 'extract'], crest: 'unknown', color: '#00ff00' },
      { name: 'white sugar', grams: 2, saltPct: 0 },
    ], finalG: null };
    const greenHtml = renderToString(<MagicCircle page={customGreen} strength="regular" pairedSoups={[]} t={STRINGS.en} costume />);
    expect(greenHtml).not.toContain('#00ff00');
    expect(greenHtml).toContain('#6d5a9c');
  });
});

describe('Recipe Book circle integration', () => {
  it('shows a circle and Summon on each saved tare page and a live draft circle', () => {
    const state = defaultState();
    state.book.tares = [page('shoyu')];
    const html = renderToString(<BookView t={STRINGS.en} state={state} goBowl={() => {}} />);
    expect((html.match(/magic-circle-svg/g) ?? []).length).toBeGreaterThanOrEqual(2);
    expect(html).toContain(STRINGS.en.summon);
    expect(html).toContain(STRINGS.en.roles);
    expect(html).toContain(STRINGS.en.crest);
  });
  it('disables Summon while the current bowl is locked', () => {
    const state = defaultState();
    state.book.tares = [page('shoyu')];
    state.bowl.level = 5;
    const html = renderToString(<BookView t={STRINGS.en} state={state} goBowl={() => {}} />);
    expect(html).toContain(STRINGS.en.summonLocked);
    expect(html).toContain('disabled=""');
  });
  it('localized tare export includes roles and crest, with the same engine power', () => {
    const p = page('shoyu');
    const text = exportTare(p, STRINGS.en);
    expect(text).toContain('Roles: Salt core + Extract');
    expect(text).toContain('Crest: Glutamate');
    expect(text).toContain('Salinity (wand power):');
  });
});
