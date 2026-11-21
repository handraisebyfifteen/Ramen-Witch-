# Brief v2.6: decisions so far (2026-11-21)

Brief v2.6 (section 7.3 step 4) still says the cap uses the broth at its **lower** bound. Owner decision, confirmed again 2026-11-21: the cap uses the broth at its **upper** bound ("MAX"). Reason: shellfish broth can really reach 0.44%, and salt cannot be taken out of a bowl. A cap that holds at the upper bound also holds at the lower bound. calc-engine R3.5 already says this; the v2.6 wording is treated as outdated.

## Terms (brief section 1)
- English: Broth (dashi) / Tare / Soup / Oil.
- Japanese: だし / タレ / スープ / 油. The pot holds the だし. The bowl holds the スープ (だし + タレ). 0.8%-1.2% is judged on the スープ only.
- The screens will define the three words once, and use them exactly. On hold: the review notes (2026-11-21) say not to rename existing code or strings yet. The owner also finds the Japanese words ambiguous. Nothing is renamed until the owner says so.

## Open
- Magic circle (6.1): design not decided. Nothing is built until the owner decides, including a text-only screen.
- Oil: not decided. Not built.
- Katsuobushi broth salinity: proportional to the amount (0.1% at 40 g/L) is the starting model. Waiting for the owner's usual g/L for a rich katsuobushi broth.
- Tare amount: the app computes it from the bowl size, the broth salinity range and the tare's power. 30-60 ml stays a small guide, never a pass-or-fail. This needs the labeled salt % of each tare ingredient; the default tare pages stay empty until the owner gives them.

## Oil (owner, 2026-11-21, provisional)
- The amount differs by shop: from 1 tablespoon (15 ml) up to about the same amount as the tare.
- Provisional guide: 15 ml to the same volume as the tare. Shown in waves (1 tablespoon = 3 waves). A guide only, never judged (brief 11 rule 13).
- Oil carries no salt and stays out of the salinity calculation (brief 7.1).
- Where oil appears in the app is still not decided. Nothing is built yet.

## Umami and the taste check (owner, 2026-11-21)
- MSG and umami do not make soup taste "too salty". Only salt above the range does that.
- Salt and umami (MSG) simply sit in a similar position in taste, so they are easy to confuse, like a pain felt in one place whose cause is elsewhere. That is all the owner states.
- No conclusion is drawn from this about which way the taste check goes wrong. No hint is added to the taste check unless the owner asks for one.

## What umami does (owner, 2026-11-21): input for the magic circle design
- Umami gives richness and depth. The brain accepts the flavor easily.
- Umami alone tastes unpleasant. It works only together with salt. This matches brief 6.1: "Without a core, no circle can be drawn."
- Salt alone is not enough. A finished bowl is salt, sweetness, umami and the other elements together. This matches brief 6.1 ("Salt alone is not enough: a good tare needs several elements that complete each other").
- Not for the app text: the owner also said umami helps people who limit salt. That is a health framing, and brief 11 rule 7 forbids it. The app keeps the fixed 0.8%-1.2% range and talks about taste only.
