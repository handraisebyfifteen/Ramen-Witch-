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

## The tare magic circle: how it looks (owner, 2026-11-23)
This adds to brief 6.1. It is the owner's note, recorded as given. The circle is still not built until the owner says so (review notes, "Not yet").

### 1. The shape of the salt core (the furnace)
| Tare | Shape | Reason |
|---|---|---|
| Shoyu | Starts from a five-pointed star, point up | The seasoning itself is the lead. Extracts and sugar fill in around it |
| Shio | Starts from a seed-of-life figure and grows toward a flower-of-life figure as ingredients are placed | The lead is the base dashi, the extracts and the sugar. The salt dissolves and supports. It is the counterpart of shoyu |
| Miso | Starts from a triquetra (confirmed by the owner later on 2026-11-23) | The seasoning itself is the lead. When the salt is short, soy sauce or salt is added |

The triquetra is the traditional form: one line that makes three crossing leaves. It is not the form with three arms spiraling from the center (a triskele).

### 1a. Two rings around the core (owner, later on 2026-11-23)
The owner's words: 「ミソの形はトリケトラにしよう。塩味の炉は決まり、そこで二重の輪にする。外の輪は塩分濃度、中の輪は糖分、その間に入るのがエキスの紋章。」

- The salt core shapes (section 1) are final.
- Around the core, the circle has two rings:
  - **Outer ring:** salinity (the tare's power).
  - **Inner ring:** sugar (sweet).
  - **Between the two rings:** the crests of the extracts (umami ingredients).
- This replaces the ring layout in brief 6.1, where the inner ring was the four umami parts and the outer rings were small layers (sweet, acid, seafood sweetness, body, aroma, bitterness). The umami parts are now shown by the extract crests between the rings, not by a ring of their own.
- The rest of brief 6.1 is unchanged. That includes:
  - what makes a circle complete;
  - sweet as a required pillar, with the 20%-40% guide band shown on the sweet ring, which is now the inner ring;
  - no ranking of sweeteners;
  - no green anywhere on the circle.

### 2. What placed ingredients change (this release)
| Placed | Change |
|---|---|
| Sweetener | Fills the inner ring (sugar). Whether the ring's shape also depends on the sweetener (earlier example: mirin is a circle) is not decided |
| Extract (umami ingredient) | A crest is added between the two rings. Its ornament depends on the ingredient (example: clam gets the succinate crest) |
| Vinegar | The light gets stronger. Recommended, not required |

### 3. Candidates for later releases (do not build)
- The circle grows or evolves as it is used.
- A role for the ouroboros: the sweet ring, a mark for a topped-up (continuously refilled) tare, or the mark of a complete circle. Not chosen.

### 4. Design rules
- The source figures are not used as they are. Each is redrawn as an original Ramen Witch crest.
- Shapes to avoid: an inverted five-pointed star, a six-pointed star on its own, a three-armed spiral from the center, interlocked triangles.
- At the final design stage, check again that no shape matches a religious or political use or a hate symbol.

### 5. Not decided
- The crest ornament for each extract ingredient.
- Whether the inner ring's shape still depends on the sweetener, and where the extra thin "depth" ring for flavorful sweeteners goes (brief 6.1).
- How the outer ring shows salinity.
- Where the other small layers go: acid, seafood sweetness, body, aroma, bitterness. Vinegar already makes the light stronger (section 2).
- What "ring size shows the ratio by weight" (brief 6.1) means now that there are two fixed rings.

### Notes from the review (Claude Code)
- Vinegar makes the light stronger but is never part of "complete" (brief 6.1, brief 11 rule 13). The stronger light must not use green.
- Sweetener ring shapes must not rank sweeteners (brief 6.1: "The app does not rank them").
- The outer ring shows the tare's power, not the finished soup. Brief 11 rule 13 judges only the finished soup (0.8%-1.2%). So the outer ring never shows pass or fail for the tare, and never uses green.
