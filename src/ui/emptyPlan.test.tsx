import { describe, expect, it } from 'vitest';
import { renderToString } from 'react-dom/server';
import { STRINGS } from '../i18n/strings';
import { defaultState } from '../store/store';
import { createBackup, parseBackup } from '../engine/backup';
import { BowlView } from './BowlView';
import { CookView } from './CookView';
import { PlanView } from './PlanView';
import { TareView } from './TareView';
import { BookView } from './BookView';

const esc = (x: string) => x.replace(/'/g, '&#x27;');
const empty = () => { const s = defaultState(); s.plan.parts = []; return s; };

describe('a team with no witch yet (owner, 2026-11-30)', () => {
  for (const lang of ['en', 'ja'] as const) {
    const t = STRINGS[lang];
    it(`${lang}: Plan asks for a witch and shows no batch yet`, () => {
      const html = renderToString(<PlanView t={t} state={empty()} go={() => {}} />);
      expect(html).toContain(esc(t.csNoTeam));
      expect(html).toContain(esc(t.pickWitchFirst));
      expect(html).not.toContain(esc(t.comboNames.solo));
      expect(html).not.toContain(esc(t.finished));
      expect(html).not.toMatch(/aria-pressed="true"/);
    });
    it(`${lang}: Cook and Bowl say to pick a witch first; nothing shows NaN`, () => {
      const s = empty();
      const cook = renderToString(<CookView t={t} state={s} />);
      expect(cook).toContain(esc(t.pickWitchOnPlan));
      const bowl = renderToString(<BowlView t={t} state={s} />);
      expect(bowl).toContain(esc(t.noWitchBroth));
      for (const html of [cook, bowl, renderToString(<TareView t={t} state={s} />), renderToString(<BookView t={t} state={s} />)]) {
        expect(html).not.toMatch(/NaN|undefined|Infinity/);
      }
    });
  }
  it('an empty team survives a backup round trip', () => {
    const r = parseBackup(createBackup(empty()));
    expect(r.ok && r.data.plan.parts).toEqual([]);
  });
});
