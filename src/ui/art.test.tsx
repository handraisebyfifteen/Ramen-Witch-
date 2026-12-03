import type { ReactElement } from 'react';
import { describe, expect, it } from 'vitest';
import { renderToString } from 'react-dom/server';
import { STRINGS } from '../i18n/strings';
import { defaultState } from '../store/store';
import { AppState } from '../store/types';
import { buildTimeline, Witch6 } from '../engine/timeline';
import { SOUP_KEYS } from '../engine/plan';
import { BookView } from './BookView';
import { BowlView } from './BowlView';
import { ChashuView } from './ChashuView';
import { CookView } from './CookView';
import { GuestsView } from './GuestsView';
import { PlanView } from './PlanView';
import { SettingsView } from './SettingsView';
import { ArtTheme, GROUP_ART, GROUP_ART_PLAIN, WITCH_ART, WITCH_ART_PLAIN } from './art';

const WITCHES: Witch6[] = ['katsuobushi', 'chicken', 'pork', 'kombu', 'shellfish', 'niboshi'];

function every(s: AppState, lang: 'en' | 'ja'): string[] {
  const t = STRINGS[lang];
  const out: string[] = [];
  // App provides the theme to the witch pictures; do the same here.
  const wrap = (el: ReactElement) => <ArtTheme.Provider value={s.settings.theme}>{el}</ArtTheme.Provider>;
  s.settings.lang = lang;
  s.settings.region = 'JP';
  s.plan.parts = WITCHES.map((w) => ({ soup: w === 'chicken' ? 'chicken_chintan' : w, share: 1 }));
  out.push(renderToString(wrap(<PlanView t={t} state={s} go={() => {}} />)));
  for (const soup of SOUP_KEYS) {
    for (const assist of ['full', 'standard', 'minimal'] as const) {
      s.settings.assist = assist;
      const n = buildTimeline(soup).length;
      for (const index of [0, 1, n - 1, n]) {
        s.cook = { soup, index, timerStartedAt: null };
        out.push(renderToString(wrap(<CookView t={t} state={s} />)));
      }
    }
  }
  out.push(renderToString(wrap(<BowlView t={t} state={s} />)));
  out.push(renderToString(wrap(<GuestsView t={t} costume={s.settings.theme === 'costume'} />)), renderToString(wrap(<BookView t={t} state={s} />)));
  out.push(renderToString(wrap(<ChashuView t={t} state={s} />)), renderToString(wrap(<SettingsView t={t} state={s} />)));
  return out;
}

describe('witch art (costume theme)', () => {
  for (const lang of ['en', 'ja'] as const) {
    it(`${lang}: every witch image renders with her name as alt; the group image hosts the guests`, () => {
      const t = STRINGS[lang];
      const s = defaultState();
      s.settings.lang = lang;
      const html = renderToString(<PlanView t={t} state={s} go={() => {}} />);
      for (const w of WITCHES) {
        expect(html).toContain(`src="${WITCH_ART[w].src}"`);
        expect(html).toContain(`alt="${t.witches[w]}"`);
      }
      const guests = renderToString(<GuestsView t={t} costume />);
      expect(guests).toContain(`src="${GROUP_ART.src}"`);
      expect(guests).toContain(`alt="${t.groupAlt}"`);
    });
    it(`${lang}: every image has width and height`, () => {
      const t = STRINGS[lang];
      const s = defaultState();
      const html = renderToString(<PlanView t={t} state={s} go={() => {}} />);
      const imgs = html.match(/<img[^>]*>/g) ?? [];
      // Select screen: the witch on stage, six tiles, and one witch in the team line-up.
      expect(imgs.length).toBe(8);
      for (const i of imgs) {
        expect(i).toMatch(/width="\d+"/);
        expect(i).toMatch(/height="\d+"/);
      }
    });
  }
  it('the step witch appears in the cooking guide with her line in a bubble (full assist)', () => {
    const t = STRINGS.en;
    const s = defaultState();
    s.settings.assist = 'full';
    s.cook = { soup: 'pork', index: 0, timerStartedAt: null, everyH: 1 }; // timers already picked
    const html = renderToString(<CookView t={t} state={s} />);
    expect(html).toContain(`src="${WITCH_ART.pork.src}"`);
    expect(html).toContain('class="bubble"');
    expect(html).toContain(t.steps.bonesSetup.line);
  });
  it('minimal assist: the leader speaks the final line', () => {
    const t = STRINGS.en;
    const s = defaultState();
    s.settings.assist = 'minimal';
    s.cook = { soup: 'katsuobushi', index: buildTimeline('katsuobushi').length - 1, timerStartedAt: null };
    const html = renderToString(<CookView t={t} state={s} />);
    expect(html).toContain(`src="${WITCH_ART.katsuobushi.src}"`);
    expect(html).toContain(t.leaderLine);
  });
  it('the bowl screen shows only the leader and never the kombu witch', () => {
    for (const lang of ['en', 'ja'] as const) {
      const t = STRINGS[lang];
      const s = defaultState(); s.bowl.tareMode = 'manual';
      s.plan.parts = [{ soup: 'kombu', share: 1 }, { soup: 'katsuobushi', share: 1 }];
      const html = renderToString(<BowlView t={t} state={s} />);
      expect(html).not.toContain(WITCH_ART.kombu.src);
      expect(html).not.toContain(`alt="${t.witches.kombu}"`);
      for (const w of WITCHES.filter((x) => x !== 'katsuobushi')) expect(html).not.toContain(WITCH_ART[w].src);
      expect(html).toContain(WITCH_ART.katsuobushi.src);
    }
  });
});

describe('grimoire theme (settings "plain", owner 2026-11-29)', () => {
  for (const lang of ['en', 'ja'] as const) {
    it(`${lang}: the witches stay in their everyday art (owner, 2026-12-03); the costumed guests do not`, () => {
      const s = defaultState();
      s.settings.theme = 'plain';
      const pages = every(s, lang);
      const t = STRINGS[lang];
      const all = pages.join('');
      expect(pages[0]).toContain(`alt="${t.witches.kombu}"`);
      for (const w of WITCHES) {
        expect(all).toContain(WITCH_ART_PLAIN[w].src);
        expect(all).not.toContain(WITCH_ART[w].src);
      }
      expect(all).not.toContain(GROUP_ART.src);
      expect(all).toContain(`src="${GROUP_ART_PLAIN.src}"`);
      expect(all).toContain(`alt="${t.groupAltPlain}"`);
      // The grimoire theme hides `.deco` (Halloween decoration); the everyday group picture must not carry it.
      const groupTag = all.match(new RegExp(`<img[^>]*src="${GROUP_ART_PLAIN.src}"[^>]*>`))![0];
      expect(groupTag).not.toMatch(/class="[^"]*\bdeco\b/);
      for (const html of pages) expect(html).not.toMatch(/aria-label="(mummy|jack-o&#x27;-lantern egg|bat nori|ghost noodles)"/);
    });
  }
  it('the costume theme never shows the everyday set', () => {
    const s = defaultState();
    const all = every(s, 'en').join('');
    for (const w of WITCHES) {
      expect(all).toContain(WITCH_ART[w].src);
      expect(all).not.toContain(WITCH_ART_PLAIN[w].src);
    }
    expect(all).not.toContain(GROUP_ART_PLAIN.src);
  });
});

describe('bowl instructions', () => {
  it('say to warm the bowl, tare before broth, and never tare in the pot (both languages)', () => {
    expect(STRINGS.en.order).toMatch(/Warm the bowl first/);
    expect(STRINGS.en.order.indexOf('tare in the bowl')).toBeLessThan(STRINGS.en.order.indexOf('pour the broth'));
    expect(STRINGS.en.order).toMatch(/Never put tare in the pot/);
    expect(STRINGS.ja.order).toMatch(/どんぶりを温め/);
    expect(STRINGS.ja.order.indexOf('タレをどんぶりに入れ')).toBeLessThan(STRINGS.ja.order.indexOf('だしを注ぎます'));
    expect(STRINGS.ja.order).toMatch(/鍋に入れてはいけません/);
  });
});
