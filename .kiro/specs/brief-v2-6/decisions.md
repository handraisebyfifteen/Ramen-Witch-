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
- Umami sits on both sides of salt and is easy to mistake for salt, like a pain felt in one place whose cause is elsewhere.
- So the risk at the taste check is a misattribution: a soup that lacks umami feels as if it lacks salt, and the cook adds tare. This is the same lesson as brief 7.3 "Salt is not richness".
- Not decided: whether the app adds a hint before the taste check, and its wording. It must stay neutral on MSG and dashi packs (brief 11 rule 12) and must not suggest more tare.
