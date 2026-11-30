import { describe, expect, it } from 'vitest';
import { renderToString } from 'react-dom/server';
import { STRINGS } from '../i18n/strings';
import { defaultState } from '../store/store';
import { planFromState } from '../store/planFromState';
import { AppState, TarePage } from '../store/types';
import { createBackup, parseBackup } from '../engine/backup';
import { dilutionToTargetG } from '../engine/misoTare';
import { buildTimeline } from '../engine/timeline';
import { CookView } from './CookView';
import { PlanView } from './PlanView';
import { misoHintLines } from './TareView';
import { fmtWeightG } from './format';

const esc = (x: string) => x.replace(/'/g, '&#x27;').replace(/&(?!#x27;)/g, '&amp;');
const LANGS = ['en', 'ja'] as const;

const withParts = (...soups: AppState['plan']['parts'][number]['soup'][]): AppState => {
  const s = defaultState();
  s.plan.parts = soups.map((soup) => ({ soup, share: 1 }));
  return s;
};
const plan = (s: AppState, lang: (typeof LANGS)[number]) => renderToString(<PlanView t={STRINGS[lang]} state={s} go={() => {}} />);
const count = (html: string, text: string) => html.split(text).length - 1;

describe('plan: one pot for pork and chicken paitan (owner, 2026-11-29)', () => {
  for (const lang of LANGS) {
    const t = STRINGS[lang];
    it(`${lang}: offers one pot only for pork with chicken paitan`, () => {
      expect(plan(withParts('pork', 'chicken_paitan'), lang)).toContain(esc(t.sharePot));
      const chintan = plan(withParts('pork', 'chicken_chintan'), lang);
      expect(chintan).not.toContain(esc(t.sharePot));
      expect(chintan).toContain(esc(t.sharedPotNoChintan));
      expect(plan(withParts('kombu', 'katsuobushi'), lang)).not.toContain(esc(t.sharePot));
    });

    it(`${lang}: the one pot card says when the chicken goes in, and the parts point to it`, () => {
      const s = withParts('pork', 'chicken_paitan');
      s.plan.sharePot = true;
      const shared = planFromState(s).sharedPot!;
      const html = plan(s, lang);
      expect(html).toContain(esc(t.sharedPotTitle));
      expect(html).toContain(esc(t.chickenInAfter(t.fmtDuration(shared.chickenInAfterMin))));
      expect(html).toContain(esc(t.chickenWater));
      expect(html).toContain(esc(t.chickenTimeGuide));
      expect(count(html, esc(t.inSharedPot))).toBe(2);
      expect(count(html, `>${esc(t.goCook)}</button>`)).toBe(1);
    });
  }

  it('follows the pork schedule: the default leg bones boil 12 hours, so the chicken goes in after 6', () => {
    const s = withParts('pork', 'chicken_paitan');
    s.plan.sharePot = true;
    expect(planFromState(s).sharedPot?.chickenInAfterMin).toBe(360);
  });
});

describe('plan: wa-dashi stays in its own pots', () => {
  for (const lang of LANGS) {
    const t = STRINGS[lang];
    it(`${lang}: animal broth with wa-dashi, and wa-dashi with wa-dashi`, () => {
      const mixed = plan(withParts('pork', 'kombu'), lang);
      expect(mixed).toContain(esc(t.animalWaSeparate));
      expect(mixed).not.toContain(esc(t.waDashiStock));
      const wa = plan(withParts('kombu', 'katsuobushi'), lang);
      expect(wa).toContain(esc(t.waDashiStock));
      expect(wa).not.toContain(esc(t.animalWaSeparate));
      expect(plan(withParts('pork', 'chicken_paitan'), lang)).not.toContain(esc(t.animalWaSeparate));
    });
  }
});

describe('plan: beef bones are taken by the pork witch', () => {
  for (const lang of LANGS) {
    const t = STRINGS[lang];
    it(`${lang}: names the pot by its bones and splits pork and beef`, () => {
      const s = withParts('pork');
      s.plan.porkBones = 'beef';
      const beef = plan(s, lang);
      expect(beef).toContain(esc(t.porkSoupNames.beef));
      expect(beef).toContain(esc(t.beefSameAsPork));
      s.plan.porkBones = 'pork-beef';
      const part = planFromState(s).parts[0].plan.ingredient;
      const kg = part.kind === 'bones' ? part.kg : NaN;
      expect(plan(s, lang)).toContain(esc(t.porkBeefSplit(fmtWeightG((kg / 2) * 1000, 'metric'), fmtWeightG((kg / 2) * 1000, 'metric'))));
    });
  }
});

describe('cook: the one pot', () => {
  for (const lang of LANGS) {
    const t = STRINGS[lang];
    it(`${lang}: chicken paitan points to the pork pot, and the pork pot has the chicken step`, () => {
      const s = withParts('pork', 'chicken_paitan');
      s.plan.sharePot = true;
      s.cook = { soup: 'chicken_paitan', index: 0, timerStartedAt: null };
      const chicken = renderToString(<CookView t={t} state={s} />);
      expect(chicken).toContain(esc(t.chickenInPorkPot));
      expect(chicken).toContain(esc(t.openPorkPot));

      const shared = planFromState(s).sharedPot!;
      const steps = buildTimeline('pork', { porkTotalMin: 720, chickenInPot: { afterMin: shared.chickenInAfterMin } });
      s.cook = { soup: 'pork', index: steps.findIndex((step) => step.key === 'addChicken'), timerStartedAt: null };
      const pork = renderToString(<CookView t={t} state={s} />);
      expect(pork).toContain(esc(t.sharedPotTitle));
      expect(pork).toContain(esc(t.steps.addChicken.text({})));
    });

    it(`${lang}: the prep note follows the bones, and every bone is cracked with a hammer`, () => {
      for (const bones of ['pork', 'beef', 'pork-beef'] as const) {
        const s = withParts('pork');
        s.plan.porkBones = bones;
        s.cook = { soup: 'pork', index: 0, timerStartedAt: null };
        const html = renderToString(<CookView t={t} state={s} />);
        expect(html).toContain(esc(t.bonePrep[bones]));
        for (const other of ['pork', 'beef', 'pork-beef'] as const) if (other !== bones) expect(html).not.toContain(esc(t.bonePrep[other]));
      }
    });

    it(`${lang}: the soup list shows the one pot instead of the chicken`, () => {
      const s = withParts('pork', 'chicken_paitan');
      s.plan.sharePot = true;
      const html = renderToString(<CookView t={t} state={s} />);
      expect(html).toContain(esc(t.sharedPotTitle));
      expect(html).not.toContain(`>${esc(t.soups.chicken_paitan)}</button>`);
    });
  }
});

const page = (type: TarePage['type'], rows: TarePage['ingredients'], finalG: number | null = null): TarePage => ({ id: 'd', name: '', type, ingredients: rows, finalG });

describe('tare: miso hints (owner, 2026-11-29)', () => {
  for (const lang of LANGS) {
    const t = STRINGS[lang];
    it(`${lang}: miso alone is only the base; whole solids go in as extract or powder`, () => {
      expect(misoHintLines(t, page('miso', [{ name: 'miso', grams: 100, saltPct: 12.4 }]), null, 12.4, 'metric', lang)).toEqual([t.misoAlone]);
      expect(misoHintLines(t, page('miso', [{ name: 'miso', grams: 100, saltPct: 12.4 }, { name: 'mirin', grams: 30, saltPct: 0 }]), null, 9.5, 'metric', lang)).toEqual([]);
      expect(misoHintLines(t, page('miso', [{ name: 'miso', grams: 100, saltPct: 12.4 }, { name: 'katsuobushi', grams: 5, saltPct: 0 }]), null, 11.8, 'metric', lang))
        .toEqual([t.misoAlone, t.misoWhole('katsuobushi')]);
      expect(misoHintLines(t, page('miso', [{ name: '味噌', grams: 100, saltPct: 12.4 }, { name: '昆布エキス', grams: 20, saltPct: 0 }, { name: '魚粉', grams: 5, saltPct: 0 }]), null, 10.3, 'metric', lang))
        .toEqual([]);
    });

    it(`${lang}: a miso tare saltier than the target says how much liquid brings it to the middle`, () => {
      const lines = misoHintLines(t, page('miso', [{ name: 'miso', grams: 100, saltPct: 12.4 }, { name: 'sake', grams: 0, saltPct: 0 }]), { lowPct: 8.2, highPct: 11.2 }, 12.4, 'metric', lang);
      expect(lines).toEqual([t.misoDilute(fmtWeightG(dilutionToTargetG(12.4, 100, 9.7)!, 'metric'), '9.7')]);
    });

    it(`${lang}: nothing for shoyu or shio`, () => {
      expect(misoHintLines(t, page('shoyu', [{ name: 'soy sauce', grams: 100, saltPct: 16 }]), { lowPct: 8, highPct: 11 }, 16, 'metric', lang)).toEqual([]);
    });
  }
});

describe('backup keeps the new choices', () => {
  it('one pot, bones and a cook-chosen form survive a round trip; older backups get the defaults', () => {
    const s = withParts('pork', 'chicken_paitan');
    s.plan.sharePot = true;
    s.plan.porkBones = 'pork-beef';
    s.book.tares = [page('miso', [{ name: 'miso', grams: 100, saltPct: 12.4 }, { name: '豆板醤', grams: 10, saltPct: 17, form: 'paste' }])];
    const r = parseBackup(createBackup(s));
    expect(r.ok).toBe(true);
    if (!r.ok) return;
    expect(r.data.plan.sharePot).toBe(true);
    expect(r.data.plan.porkBones).toBe('pork-beef');
    expect(r.data.book.tares[0].ingredients[1].form).toBe('paste');

    const old = JSON.parse(createBackup(defaultState()));
    delete old.data.plan.sharePot;
    delete old.data.plan.porkBones;
    const o = parseBackup(JSON.stringify(old));
    expect(o.ok && o.data.plan.sharePot === false && o.data.plan.porkBones === 'pork').toBe(true);

    const bad = JSON.parse(createBackup(s));
    bad.data.plan.porkBones = 'lamb';
    expect(parseBackup(JSON.stringify(bad)).ok).toBe(false);
  });
});
