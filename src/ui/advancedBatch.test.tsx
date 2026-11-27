import { describe, expect, it } from 'vitest';
import { renderToString } from 'react-dom/server';
import { STRINGS } from '../i18n/strings';
import { defaultState } from '../store/store';
import { AdvancedBatchOptions } from './AdvancedBatchOptions';

describe('v3.3 advanced batch UI', () => {
  it('shows chicken prewarm/scum choices, pork reverse additions, niboshi fridge options and katsu cooling', () => {
    const s = defaultState();
    s.plan.parts = [{ soup: 'chicken_chintan', share: 1 }, { soup: 'pork', share: 1 }, { soup: 'niboshi', share: 1 }, { soup: 'katsuobushi', share: 1 }];
    s.plan.thickCut = true;
    s.plan.advanced = { ...s.plan.advanced!, porkParts: ['leg', 'back-bones'], niboshiSoak: 'overnight-in-fridge', handBlenderFinish: true };
    const html = renderToString(<AdvancedBatchOptions t={STRINGS.en} state={s} />);
    expect(html).toContain(STRINGS.en.optionalPrewarm);
    expect(html).toContain(STRINGS.en.skimChoices.leave);
    expect(html).toContain(STRINGS.en.porkPartNames['back-bones']);
    expect(html).toContain(STRINGS.en.soakFridge);
    expect(html).toContain(STRINGS.en.hotSplashWarning);
    expect(html).toMatch(/refrigerate/i);
  });
  it('read-only Cook mode disables controls', () => {
    const s = defaultState(); s.plan.parts = [{ soup: 'chicken_chintan', share: 1 }];
    const html = renderToString(<AdvancedBatchOptions t={STRINGS.en} state={s} editable={false} />);
    expect(html).toContain('disabled=""');
  });
});
