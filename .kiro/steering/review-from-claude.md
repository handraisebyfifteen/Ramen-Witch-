---
inclusion: always
---

# Review notes from Claude Code

Claude Code is reviewing this workspace for the owner while you build. If an item appears under "Open", it is a fix request, not a suggestion. Fix open items before starting new features, and track them in `.kiro/specs/review-fixes/tasks.md`.

Don't edit this file. Claude Code updates it as items are fixed and adds new items as it reviews your next changes.

Status as of 2026-11-24 (thirteenth update, Claude Code). The owner's brief v3.0 is now in `docs/brief/`. Items 0-28 are fixed and checked. Item 29 is a small cleanup (below). Keep working and committing on `review-fixes`, and never push `main`; the owner decides when to merge and deploy.

The owner's brief is in the repo: `docs/brief/ramen-witch-brief.md` (v3.0 since 2026-11-23, the source of truth) and `docs/brief/ramen-witch-brief-ja.md` (Japanese, for the owner only). Where a spec and the brief disagree, the brief wins. Owner decisions recorded in this file or in `.kiro/specs/brief-v2-6/decisions.md` win over the brief, except where v3.0 replaces them (marked "superseded" in `decisions.md`). The top-up cap at the broth's upper bound still stands; v3.0 is written that way.

What v3.0 changes from v2.7 (the owner rewrote the tare chapter and the salt rules on 2026-11-22 and 2026-11-23; everything said about the magic circle before that was a provisional proposal):
- Section 1: tare is a seasoning, not a food. Broth salt: land animals under 0.1%, seafood from 0.1%-0.2%. Oil is required in every bowl.
- Section 6: the magic circle is the owner's definition (salt core, sweet, extract; complete = salt + sweet + at least one extract; umami pair and acid recommended only), shown as a double ring, and the bowl is summoned. 6.6 keeps the v2.7 salt entry.
- Section 7.1: three strength bands replace the fixed 0.8%-1.2%: Regular 0.8%-1.2% (default), Firm 1.2%-1.5%, Strong 1.5%-2.0%. 2.0% and above is a warning only (green, never blocked). No green below 0.8%. Expected salinity is shown as a range (broth at its lower and upper salt).
- Section 7.2: new broth salinity values. 7.3: the taste scale has 7 levels plus the warning. 7.4: chicken chintan about 85°C, 93°C at most. 7.6: oil. 7.7: store-bought packets (reference only).
- Section 11: new fixed rules 2, 13, 14 (bands, the only warning is 2.0% and above, upright pentagram). Section 15 lists all decisions.

## Fixed and checked
Items 0-28 are all fixed and checked. This includes the two owner decisions from 2026-11-18:
- the top-up cap stays at the soup's upper bound;
- rolled chashu uses the highest-temperature line of the region's own table.

These were also reviewed:
- the pressure-cooker note in the cooking guide;
- the health-word test;
- the brief 15 tags;
- the backup file (guide-and-book R8);
- the README;
- the warm-the-bowl instruction (guide-and-book R10, an owner request).

Item 20, the witch art:
- the hashed WebP files in the build add up to about 512 KB;
- the plain theme renders no `<img>` on any screen;
- the bowl screen shows only 鰹節;
- `art/witches/original/` and `art/witches/cutout/` stay out of `dist/`.

Item 21, more ingredients make a richer soup (spec `more-ingredients`):
- typed amounts live in `plan.amountsG`, not in overrides, with no cap;
- broth salinity follows the typed amount, and Plan, Cook, and Bowl share one plan (`planFromState`);
- the core tip, the body note, the "too thin" suggestion, "salt is not richness" after level 5, and rule 3a.
- Owner review: the +20% step and the katsuobushi model (proportional above 40 g/L).

Item 22, a salty broth (9239573):
- When the broth's upper bound is 1.0% or more, the first cast is zero waves, the bowl screen says so, and the taste check follows. Nothing returns "not calculated" for a typed amount.
- The cap now limits the total tare in the bowl, with the broth at its upper bound. Claude Code checked it separately with 20,000 random inputs: it is never looser than the exact cap, the bowl never passes 1.2%, and at 1.2% or more no top-up is allowed.
- Your test criterion is the right one, and it replaces the one this file gave. This file asked that a larger amount never give a larger top-up. That can't hold: when the first cast drops by half a wave, the top-up makes up for it. The rule is that the first cast and the total tare (first cast + top-up) never grow.
- The plan screen note is plain, not green, and not a cap. The wording of the note and of the zero-wave line is a placeholder for the owner.

Item 23, kombu: `validTypedAmount` in the plan, and backups reject 0 and negative numbers. Backups without the field were already rejected before this change, so old files behave as before.

Item 24, number fields: `NumberField` keeps the typed text while focused and saves only a valid value; `parseNumber.ts` is pure and tested, and accepts full-width digits and a comma decimal.

Item 25, steering to brief v2.7 (Claude Code, 8a03dbb). You reviewed it in `tasks.md`. Your findings:
1. The banned list missed common health claims about salt. Fixed by Claude Code. Words that also have a cooking meaning are banned only in their health phrases, and the test now has examples that must still pass:
   - "body" is the soup's body, and "heart" can be the heart of a bowl;
   - 液体のため means "because it is a liquid";
   - からだ also ends a sentence (…からだ).
2. 体によい and カラダ were missed. Fixed by Claude Code, the same way.
3. Brackets: this file meant round brackets, as in rule 3a, so the format in `product.md` is right. The wording here was unclear; no change needed.
4. From your review of eacc3b1: "good for the heart" and "gentle on the heart" still passed. Fixed by Claude Code. The phrase pattern now covers good, better, kind, gentle, easy, bad, and hard, followed by for, on, or to, and then you, your, the body, or the heart. Bare "heart" is still allowed, so "the heart of a shio bowl" passes.

Item 26, salt % from 0 to 100: on the tare page (`parseSaltPct`), and the braising liquid refuses to save and names every bad line.

Items 27 and 28, brief v3.0 calculation and oil (ca8d277). Claude Code checked them on 2026-11-24. tsc, 200 tests, build, and check:dist pass.
- Findings 1-7 from the review are all fixed:
  - the top-up stays strictly below 2.0%;
  - the most tare allowed in total now depends only on the broth;
  - the owner-review test checks the exact tag;
  - `product.md` describes the rounding as it is now;
  - a weak tare gives "not calculated" with its reason;
  - there is no zero-wave first cast;
  - salinity is shown rounded down, so 1.9978% shows as 1.99%.
- Claude Code's scans:
  - 239,400 neighbouring pairs of broth upper bounds;
  - 200,000 random inputs (shoyu, shio, miso; all strengths and levels; bowl 200-500 g; tare 2.1%-30%).
  - Nothing failed. The first cast is never 0 and never above the band, no app top-up reaches 2.0%, and a saltier broth never gets a larger first cast or more tare in total.
- Owner decisions from 2026-11-24 are built as asked:
  - the plan screen note for a broth without inosinate (inosinate, then kombu or MSG, then the 3 : 1 tip; never "fewer shellfish");
  - the shellfish witch's tip for shellfish with shoyu tare;
  - the broth's own range when there is no room for tare.
  - All wording is still a placeholder for the owner.
- Oil (brief 7.6):
  - a required oil step after the tare and the broth, with the guide from 1 wave to about half the tare;
  - generic names;
  - "from today's broth" only on a chicken or pork day;
  - oil pages in the Recipe Book, in backups, and in exports;
  - oil never changes salinity.
- Old 5-level sessions keep their meaning: levels 1-5 have the same lower edges in the 7-level scale.
- Your review of f6e16dd: no finding.

Owner decisions from 2026-11-24. They stay in force; build on them:
- In a ramen bowl the tare always goes in. The owner on a zero-wave first cast: 「理屈は合ってるけど、ラーメンの美学ではないよ。和食はこういうロジックを私は使うけどね」 ("The logic is right, but it is not the aesthetic of ramen. I use this logic for washoku."). Never plan "pour the broth, taste, then season".
- A finished ramen needs inosinate and glutamate. A shellfish-only broth is salty and has succinate only, so it is not complete. The answer is to mix in other broths, never fewer shellfish. The owner wants people to use MSG.
- Shellfish suits shio tare; soy sauce covers its delicate taste. Shoyu with shellfish "isn't impossible", so this is a tip only.
- When the broth alone leaves no room for tare, the app only shows the salinity for now: 「とりあえず塩分だけは見て、そこで考える」. The owner will decide more after seeing it.
- A tare at or below the band's lower edge is "not calculated", with the reason (almost always an input mistake).

## Open

### 29. Remove the unused zero-wave string
`brothSalty` in `src/i18n/strings2.ts` (en and ja) is no longer used anywhere. It still says "The first cast will be small or zero waves; taste first" / 「最初の一振りは少なめか0振りになります。まず味見を。」, which is the washoku logic the owner ruled out on 2026-11-24. Delete it from both languages.
Optional: add a render test that the bowl screen shows `tareTooWeak` for a tare at or below the band's lower edge. The engine test covers the reason, but no screen test does yet.

### Who does what (owner decision, 2026-11-23)
The owner lets Claude Code fix some items itself, split from yours by file. Each split is written here before work starts. Until then, every open item is yours.

### Not yet: do not start these
The brief has sections that are decided as rules but not as design. Do not build them until the owner says so:
- 6.1-6.8, the tare magic circle and the summon. The owner's definition is in brief v3.0 (6.1-6.4, 6.8): double ring, core figures shoyu = upright pentagram, shio = Seed of Life growing toward the Flower of Life, miso = triquetra; the inner ring is one slightly thick circle with sweeteners engraved as icons; extract crests sit between the rings, larger than the sweetener icons and all the same size; the sweetener icons repeat around the inner band like beads (a pattern, not an amount). Owner's sketch: `docs/brief/magic-circle-sketch.jpg`. Still open: the sweetener icons, the crest designs, two cores in one tare. The owner has not said to start. Do not build it yet.
- The terms broth, tare, soup in section 1. Do not rename existing code or strings yet.
- The MSG and dashi pack setting.
- 6.2, entering salt (added 2026-11-23). In the brief, salt is entered when an ingredient is placed on the circle. Today, though, the tare page in the Recipe Book already takes a plain salt % for each ingredient (`BookView.tsx`), without the circle. Keep that entry as it is. Whether the label conversions come to that entry before the circle is the owner's call. This includes the label conversions, the salt choices, and label photo reading (the brief says it is not decided whether photo reading ships). Do not add a text-recognition library.

Leave the topping characters on the Guests screen as placeholders until the owner sends that art.

## Standing rules
These come from this review and apply to all new work:
- **Quote the brief.** In every new `requirements.md`, quote the brief with its section number for each formula, constant, and table. Mark values that aren't in the brief "not in brief, owner review".
- **Test what the user sees.** Any amount shown to the user (tare, temperature, time) is tested on the value the user actually sees, after rounding and caps, not only on the raw formula.
- **Persist fixed-rule state.** State that enforces a fixed rule lives in the store and survives tab switches and reloads. The one-top-up lock is the example.
- **Validate user-approved values.** A user-approved value never reaches a fixed rule, and it's validated (finite, > 0, within a sane range) before use.
- **Lean safe on regions.** A region guess with no clear country falls back to OTHER, never to a lenient region.
