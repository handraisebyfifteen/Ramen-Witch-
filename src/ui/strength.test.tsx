import { describe, expect, it } from 'vitest';
import { renderToString } from 'react-dom/server';
import { ALL_STRENGTHS, Strength } from '../data/strength';
import { firstCast } from '../engine/cast';
import { STRINGS } from '../i18n/strings';
import { pickLevel } from '../store/bowl';
import { defaultState } from '../store/store';
import { BowlSnapshot } from '../store/types';
import { BowlView } from './BowlView';
import { SettingsView } from './SettingsView';

const esc = (s: string) => s.replace(/&/g, '&amp;').replace(/'/g, '&#x27;').replace(/"/g, '&quot;').replace(/</g, '&lt;');
function snap(strength: Strength, brothLow: number, brothHigh: number): BowlSnapshot {
  const c = firstCast({ bowlG: 350, tarePct: 16, soupLowPct: brothLow, soupHighPct: brothHigh, tare: 'shoyu', strength });
  if (!c.ok) throw new Error('not calculated');
  return {
    tareType: 'shoyu', tarePct: 16, bowlG: 350, castMl: c.ml, castG: c.grams,
    topOk: true, topMl: 0, topG: 0, capped: false, checkTarePage: false,
    soupLow: brothLow, soupHigh: brothHigh, strength, expectedLow: c.expected.low, expectedHigh: c.expected.high,
  };
}

describe('strength settings and expected range (brief v3.0)', () => {
  for (const lang of ['en', 'ja'] as const) {
    const t = STRINGS[lang];
    it(`${lang}: settings offers Regular, Firm and Strong with their fixed bands`, () => {
      const html = renderToString(<SettingsView t={t} state={defaultState()} />);
      for (const x of ALL_STRENGTHS) {
        expect(html).toContain(`value="${x}"`);
        expect(html).toContain(esc(t.strengthBands[x]));
      }
    });
    it(`${lang}: Bowl shows a numeric expected range and selected strength`, () => {
      const s = defaultState(); s.settings.strength = 'firm'; s.bowl.tareMode = 'manual';
      const html = renderToString(<BowlView t={t} state={s} />);
      expect(html).toContain(esc(t.strengths.firm));
      expect(html).toMatch(/1\.\d\d%/);
      expect(html).toContain(esc(t.rangeInside));
    });
  }
  it('a locked bowl keeps its strength when the setting changes', () => {
    let s = pickLevel(defaultState(), 4, snap('regular', 0, 0.1));
    s = { ...s, settings: { ...s.settings, strength: 'strong' } };
    const html = renderToString(<BowlView t={STRINGS.en} state={s} />);
    expect(html).toContain(STRINGS.en.strengths.regular);
    expect(html).not.toContain(`${STRINGS.en.strengths.strong} (<!-- -->${STRINGS.en.strengthBands.strong}`);
  });
});

describe('green only at the 2.0% warning line', () => {
  for (const lang of ['en', 'ja'] as const) {
    const t = STRINGS[lang];
    it(`${lang}: below 0.8% is neutral, not green`, () => {
      const s = pickLevel(defaultState(), 4, { ...snap('regular', 0, 0.1), castMl: 0, castG: 0, expectedLow: 0, expectedHigh: 0.1 });
      const html = renderToString(<BowlView t={t} state={s} />);
      expect(html).not.toContain('poison');
      expect(html).not.toContain(esc(t.warningTwo));
      expect(html).toContain(esc(t.salinityNeutral));
    });
    it(`${lang}: 2.0% shows green and the niboshi witch line, and does not block the bowl`, () => {
      const s = pickLevel(defaultState(), 7, { tareType: 'shoyu', tarePct: 16, bowlG: 350, castMl: 0, castG: 0, topOk: true, topMl: 0, topG: 0, capped: false, checkTarePage: false, soupLow: 2, soupHigh: 2, strength: 'strong', expectedLow: 2, expectedHigh: 2 });
      const html = renderToString(<BowlView t={t} state={s} />);
      expect(html).toContain('poison');
      expect(html).toContain(esc(t.warningTwo));
      expect(html).toContain(esc(t.niboshiWarning));
      expect(html).toContain(esc(t.newBowl));
    });
    it(`${lang}: 1.99% is not green`, () => {
      const s = pickLevel(defaultState(), 7, { tareType: 'shoyu', tarePct: 16, bowlG: 350, castMl: 0, castG: 0, topOk: true, topMl: 0, topG: 0, capped: false, checkTarePage: false, soupLow: 1.9, soupHigh: 1.99, strength: 'strong', expectedLow: 1.9, expectedHigh: 1.99 });
      expect(renderToString(<BowlView t={t} state={s} />)).not.toContain('poison');
    });
  }
});

import { fmtSalinity } from './format';
import { CookView } from './CookView';
describe('v3 display and migration regressions', () => {
  it('just below 2.0% never displays as 2.00% without a warning', () => {
    expect(fmtSalinity(1.99)).toBe('1.99');
    expect(fmtSalinity(1.994)).toBe('1.99');
    expect(fmtSalinity(1.995)).toBe('1.99');
    expect(fmtSalinity(1.9978)).toBe('1.99');
    expect(fmtSalinity(1.9999)).toBe('1.99');
    expect(fmtSalinity(2)).toBe('2.00');
  });
  it('exactly 2.0% is warning, never "inside Strong"', () => {
    const c = firstCast({ bowlG: 350, tarePct: 16, soupLowPct: 2, soupHighPct: 2, tare: 'shoyu', strength: 'strong' });
    expect(c).toEqual({ ok: false, reason: 'no-room-for-tare' });
  });
  it('an old locked v2 bowl keeps its own cast-derived range and defaults to Regular', () => {
    const old: BowlSnapshot = {
      tareType: 'shoyu', tarePct: 16, bowlG: 350, castMl: 15, castG: 17.25, topOk: true, topMl: 0, topG: 0,
      capped: false, checkTarePage: false, soupLow: 0, soupHigh: 0.1,
    };
    let s = pickLevel(defaultState(), 5, old);
    s = { ...s, settings: { ...s.settings, strength: 'strong' } };
    const html = renderToString(<BowlView t={STRINGS.en} state={s} />);
    expect(html).toContain('Regular');
    expect(html).toContain('0.78%-0.88%'); // from the stored 15 ml, not a recomputed v3 Strong cast
    expect(html).toContain('15 ml');
  });
  it('Minimal assist shows chintan 85°C, 93°C maximum and never rolling', () => {
    const s = defaultState(); s.settings.assist = 'minimal'; s.cook = { soup: 'chicken_chintan', index: 1, timerStartedAt: null };
    const html = renderToString(<CookView t={STRINGS.en} state={s} />);
    expect(html).toContain('85°C');
    expect(html).toContain('93°C maximum');
    expect(html).toContain('never a rolling boil');
  });
});

describe('owner first-cast examples (2026-11-24)', () => {
  it('Strong + shellfish 1.0 kg/L recommends 22.5 ml and shows 1.99%, not 2.00% or green', () => {
    const s = defaultState(); s.bowl.tareMode = 'manual';
    s.settings.strength = 'strong';
    s.plan.parts = [{ soup: 'shellfish', share: 1 }];
    s.plan.bowls = 1; s.plan.bowlMl = 350; s.plan.amountsG = { shellfish: 350 };
    const html = renderToString(<BowlView t={STRINGS.en} state={s} />);
    expect(html).toContain('22.5 ml');
    expect(html).toContain('1.99%');
    expect(html).not.toContain('2.00%');
    expect(html).not.toContain('poison');
  });
  it('a tare at the band lower edge names the weak-tare reason', () => {
    const s = defaultState(); s.bowl.tareMode = 'manual'; s.bowl.tarePct = 0.8;
    const html = renderToString(<BowlView t={STRINGS.en} state={s} />);
    expect(html).toContain(STRINGS.en.tareTooWeak);
    expect(html).not.toContain(STRINGS.en.notCalculated);
  });
});
