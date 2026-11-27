import { describe, expect, it } from 'vitest';
import { renderToString } from 'react-dom/server';
import { STRINGS } from '../i18n/strings';
import { defaultState } from '../store/store';
import { ChashuView } from './ChashuView';

const state = () => { const s = defaultState(); s.settings.region = 'US'; return s; };
describe('v3.3 meat-specific chashu screen', () => {
  it('chicken uses the chicken table and requires a core check', () => {
    const html = renderToString(<ChashuView t={STRINGS.en} state={state()} initialMeat="chicken" />);
    expect(html).toContain('73.9°C');
    expect(html).not.toContain('62.8°C');
    expect(html).toContain(STRINGS.en.chickenCoreRule);
  });
  it('Canada chicken uses pieces 74°C, never whole-bird 82°C', () => {
    const s = state(); s.settings.region = 'CA';
    const html = renderToString(<ChashuView t={STRINGS.en} state={s} initialMeat="chicken" />);
    expect(html).toContain('74°C');
    expect(html).not.toContain('82°C');
  });
  it('US intact beef roast shows table A down to 54.4°C and full style shows table B', () => {
    const roast = renderToString(<ChashuView t={STRINGS.en} state={state()} initialMeat="beef" initialBeefStyle="roast" />);
    const full = renderToString(<ChashuView t={STRINGS.en} state={state()} initialMeat="beef" initialBeefStyle="full" />);
    expect(roast).toContain('54.4°C');
    expect(roast).toContain(STRINGS.en.beefCoreRule);
    expect(full).toContain('62.8°C');
    expect(full).not.toContain('54.4°C');
  });
  it('offers all three meats', () => {
    const html = renderToString(<ChashuView t={STRINGS.en} state={state()} />);
    for (const meat of ['pork', 'chicken', 'beef']) expect(html).toContain(`value="${meat}"`);
  });
});
