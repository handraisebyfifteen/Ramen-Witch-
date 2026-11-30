import { describe, expect, it } from 'vitest';
import { renderToString } from 'react-dom/server';
import { STRINGS } from '../i18n/strings';
import { defaultState } from '../store/store';
import { ChashuView } from './ChashuView';

const esc = (x: string) => x.replace(/'/g, '&#x27;');
const state = (region: 'US' | 'JP' = 'US', bath = false) => {
  const s = defaultState();
  s.settings.region = region;
  s.book.tools.circulatingBath = bath;
  return s;
};

describe('chashu screen (owner, 2026-11-30)', () => {
  it('offers pork and beef, not chicken', () => {
    const html = renderToString(<ChashuView t={STRINGS.en} state={state()} />);
    expect(html).toContain('value="pork"');
    expect(html).toContain('value="beef"');
    expect(html).not.toContain('value="chicken"');
  });

  for (const lang of ['en', 'ja'] as const) {
    const t = STRINGS[lang];
    it(`${lang}: the meat is weighed, not measured`, () => {
      const html = renderToString(<ChashuView t={t} state={state('JP', true)} />);
      expect(html).toContain(esc(t.mass));
      expect(html).toContain('value="500"');
      expect(html).toContain(esc(t.massEstimate('block', '4.4')));
      expect(html).toContain('172');
    });

    it(`${lang}: nibuta cooks about an hour in a chintan pot, not a paitan, then in a 1:1:1 tare without bubbling`, () => {
      const html = renderToString(<ChashuView t={t} state={state('JP')} initialMethod="nibuta" />);
      expect(html).toContain(esc(t.braiseInBroth(60)));
      expect(html).toContain(esc(t.braiseNoPaitan));
      expect(html).toContain(esc(t.braiseInTare(30, '5')));
    });
  }

  it('ja: the nibuta steps: chintan, about an hour, 行ってこい, skim, measure the core, no paitan, 1:1:1', () => {
    const step = STRINGS.ja.braiseInBroth(60);
    for (const word of [/清湯/, /約60分\(目安\)/, /行ってこい/, /アク/, /中心温度を測り/]) expect(step).toMatch(word);
    expect(STRINGS.ja.braiseNoPaitan).toMatch(/白湯.*煮崩れ/);
    const tare = STRINGS.ja.braiseInTare(30, '5');
    for (const word of [/醤油・みりん・酒を1:1:1/, /約30分\(目安\)/, /塩分は醤油の3分の1ほど\(約5%\)/]) expect(tare).toMatch(word);
  });

  it('beef is roast only: no braise, no roll, no other beef style', () => {
    const html = renderToString(<ChashuView t={STRINGS.en} state={state()} initialMeat="beef" initialRoastConfirmed />);
    expect(html).not.toContain('value="nibuta"');
    expect(html).not.toContain(STRINGS.en.rollOption);
    expect(html).not.toContain(STRINGS.en.beefStyles.full);
    expect(html).toContain(STRINGS.en.roastBeef);
    expect(html).not.toContain(STRINGS.en.yakibuta);
  });

  it('roast beef lines show only after the cook confirms the roast conditions', () => {
    const before = renderToString(<ChashuView t={STRINGS.en} state={state()} initialMeat="beef" />);
    expect(before).toContain(esc(STRINGS.en.beefRoastOnly));
    expect(before).toContain(STRINGS.en.beefRoastNotMet);
    expect(before).not.toContain('54.4°C');
    expect(before).not.toContain(STRINGS.en.saveChashu);
    const after = renderToString(<ChashuView t={STRINGS.en} state={state()} initialMeat="beef" initialRoastConfirmed />);
    expect(after).toContain('54.4°C');
    expect(after).toContain(STRINGS.en.beefCoreRule);
    expect(after).not.toContain(STRINGS.en.beefRoastNotMet);
  });
});
