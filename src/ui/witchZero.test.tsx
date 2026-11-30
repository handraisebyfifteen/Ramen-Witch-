import { describe, expect, it } from 'vitest';
import { renderToString } from 'react-dom/server';
import { STRINGS } from '../i18n/strings';
import { defaultState } from '../store/store';
import { createBackup, parseBackup } from '../engine/backup';
import { BowlView } from './BowlView';
import { CookView } from './CookView';
import { PlanView } from './PlanView';
import { toggleWitchParts } from './WitchSelect';

const noTeam = () => {
  const s = defaultState();
  s.plan.parts = [];
  return s;
};

describe('character select can reach zero witches (owner, 2026-11-30)', () => {
  it('the last witch can leave, and a tap from zero brings one back', () => {
    const one = [{ soup: 'pork' as const, share: 1 }];
    expect(toggleWitchParts(one, 'pork')).toEqual([]);
    expect(toggleWitchParts([], 'chicken')).toEqual([{ soup: 'chicken_chintan', share: 1 }]);
    expect(toggleWitchParts([{ soup: 'chicken_paitan', share: 2 }, { soup: 'kombu', share: 1 }], 'chicken')).toEqual([{ soup: 'kombu', share: 1 }]);
  });

  for (const lang of ['ja', 'en'] as const) {
    const t = STRINGS[lang];
    it(`${lang}: Plan with no witch shows the select and a prompt, no combo name and no plan`, () => {
      const html = renderToString(<PlanView t={t} state={noTeam()} go={() => {}} />);
      expect(html).toContain(t.csNoTeam);
      expect(html).toContain(t.pickWitchFirst);
      expect(html).toContain('aria-pressed="false"');
      expect(html).not.toContain('aria-pressed="true"');
      for (const name of Object.values(t.comboNames)) expect(html).not.toContain(name);
      expect(html).not.toContain(t.goCook);
      expect(html).not.toContain(t.finished);
    });

    it(`${lang}: Cook and Bowl say no witch is picked`, () => {
      expect(renderToString(<CookView t={t} state={noTeam()} />)).toContain(t.pickWitchOnPlan);
      expect(renderToString(<BowlView t={t} state={noTeam()} />)).toContain(t.noWitchBroth);
    });
  }

  it('a backup taken with no witch restores', () => {
    const r = parseBackup(createBackup(noTeam()));
    expect(r.ok).toBe(true);
    if (r.ok) expect(r.data.plan.parts).toEqual([]);
  });
});
