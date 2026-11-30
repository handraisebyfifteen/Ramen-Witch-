import { describe, expect, it } from 'vitest';
import { renderToString } from 'react-dom/server';
import { STRINGS } from '../i18n/strings';
import { defaultState } from '../store/store';
import { planFromState } from '../store/planFromState';
import { createBackup, parseBackup } from '../engine/backup';
import { planBatchL, SoupKey } from '../engine/plan';
import { buildTimeline, totalTimerMin } from '../engine/timeline';
import { CookView } from './CookView';
import { PlanView } from './PlanView';
import { fmtVolumeL, fmtWeightG } from './format';

const esc = (s: string) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;').replace(/'/g, '&#x27;');

const blendState = (parts: { soup: SoupKey; share: number }[] = [{ soup: 'niboshi', share: 1 }]) => {
  const s = defaultState();
  s.plan.parts = parts;
  s.plan.advanced!.niboshiMethod = 'blend';
  return s;
};

describe('blended niboshi: water to cover, blend it all, no straining (owner, 2026-12-01)', () => {
  it('the steps: heads and guts off, cover and soak overnight, blend, keep cold; no timer and no heat', () => {
    // The clear broth's soak, extraction and second addition do not apply.
    const steps = buildTimeline('niboshi', { niboshiMethod: 'blend', niboshiSoak: '30-minutes', niboshiStrength: 'strong', niboshiSecondG: 20 });
    expect(steps.map((s) => s.key)).toEqual(['nbPrep', 'nbCover', 'nbBlend', 'nbKeepCold']);
    expect(totalTimerMin(steps)).toBe(0);
    expect(steps.some((s) => s.ghost === 'heat')).toBe(false);
    expect(steps[steps.length - 1].final).toBe(true);
    expect(STRINGS.ja.steps.nbPrep.text(steps[0].params ?? {})).not.toContain('煮すぎる');
    expect(buildTimeline('niboshi').map((s) => s.key)).toEqual(['nbPrep', 'nbSoak', 'nbSimmer', 'nbStrain']);
  });

  it('the salt stays in, so the broth counts like the shellfish broth; the grams start at 200 g/L (owner left it to Claude)', () => {
    const blend = planBatchL('niboshi', 'standard', 1.2, { niboshiBlend: true });
    expect(blend.soupSalinity).toEqual(planBatchL('shellfish', 'standard', 1.2).soupSalinity);
    expect(blend.ingredient.kind === 'dashi' && blend.ingredient.g).toBeCloseTo(240, 10);
    expect(blend).toMatchObject({ perL: 200, typed: false, waterL: 0, waterToCover: true });
    expect(planBatchL('niboshi', 'standard', 1.2, { niboshiBlend: true, amountG: 300 })).toMatchObject({ ingredient: { kind: 'dashi', g: 300 }, perL: 250, typed: true });
    expect(planBatchL('niboshi', 'standard', 1.2).soupSalinity).toEqual({ low: 0.2, high: 0.2 });
  });

  it('combined cold with an animal broth, three to one, the bowl salinity weighs it by volume', () => {
    const s = blendState([{ soup: 'chicken_chintan', share: 3 }, { soup: 'niboshi', share: 1 }]);
    const shell = planBatchL('shellfish', 'standard', 1).soupSalinity;
    const range = planFromState(s).soupSalinity;
    expect(range.low).toBeCloseTo((0 * 3 + shell.low) / 4, 10);
    expect(range.high).toBeCloseTo((0.1 * 3 + shell.high) / 4, 10);
  });

  for (const lang of ['ja', 'en'] as const) {
    const t = STRINGS[lang];
    it(`${lang}: Plan says water to cover, gives the grams, and shows the method choice`, () => {
      const s = blendState();
      const html = renderToString(<PlanView t={t} state={s} go={() => {}} />);
      const finishedL = planFromState(s).parts[0].finishedL;
      expect(html).toContain(esc(t.waterToCover));
      expect(html).toContain(esc(fmtWeightG(200 * finishedL, s.settings.units)));
      expect(html).toContain(esc(t.blendTarget(fmtVolumeL(finishedL, s.settings.units))));
      expect(html).toContain(esc(t.niboshiMethods.blend));
      expect(html).toContain(esc(t.niboshiBlendGuide));
      expect(html).not.toContain(esc(t.needVolume));
      expect(html).not.toContain(esc(t.niboshiSoak));
      s.plan.amountsG = { niboshi: 300 };
      const typed = renderToString(<PlanView t={t} state={s} go={() => {}} />);
      expect(typed).toContain(esc(fmtWeightG(300, s.settings.units)));
    });

    it(`${lang}: the clear broth keeps its water, pot check and options`, () => {
      const s = defaultState();
      s.plan.parts = [{ soup: 'niboshi', share: 1 }];
      const html = renderToString(<PlanView t={t} state={s} go={() => {}} />);
      expect(html).not.toContain(esc(t.waterToCover));
      expect(html).toContain(esc(t.needVolume));
      expect(html).toContain(esc(t.niboshiSoak));
    });

    it(`${lang}: Cook walks the blend steps`, () => {
      const s = blendState();
      s.cook = { soup: 'niboshi', index: 2, timerStartedAt: null, everyH: null };
      expect(renderToString(<CookView t={t} state={s} />)).toContain(esc(t.steps.nbBlend.text({})));
      s.cook = { soup: 'niboshi', index: 3, timerStartedAt: null, everyH: null };
      expect(renderToString(<CookView t={t} state={s} />)).toContain(esc(t.steps.nbKeepCold.text({})));
    });
  }

  it('a backup keeps the method, and an older backup without it reads as the clear broth', () => {
    const r = parseBackup(createBackup(blendState()));
    expect(r.ok && r.data.plan.advanced?.niboshiMethod).toBe('blend');
    const old = JSON.parse(createBackup(blendState()));
    delete old.data.plan.advanced.niboshiMethod;
    const o = parseBackup(JSON.stringify(old));
    expect(o.ok && o.data.plan.advanced?.niboshiMethod).toBe('clear');
  });
});
