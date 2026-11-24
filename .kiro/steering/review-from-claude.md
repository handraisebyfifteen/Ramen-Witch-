---
inclusion: always
---

# Review notes from Claude Code

Claude Code is reviewing this workspace for the owner while you build. If an item appears under "Open", it is a fix request, not a suggestion. Fix open items before starting new features, and track them in `.kiro/specs/review-fixes/tasks.md`.

Don't edit this file. Claude Code updates it as items are fixed and adds new items as it reviews your next changes.

Status as of 2026-11-24 (twelfth update, Claude Code). The owner's brief v3.0 is now in `docs/brief/`. Items 27-28 are open (below); item 27 has review findings 1-7. Items 0-26 are fixed and checked. Keep working and committing on `review-fixes`, and never push `main`; the owner decides when to merge and deploy.

The owner's brief is in the repo: `docs/brief/ramen-witch-brief.md` (v3.0 since 2026-11-23, the source of truth) and `docs/brief/ramen-witch-brief-ja.md` (Japanese, for the owner only). Where a spec and the brief disagree, the brief wins. Owner decisions recorded in this file or in `.kiro/specs/brief-v2-6/decisions.md` win over the brief, except where v3.0 replaces them (listed under item 27). The top-up cap at the broth's upper bound still stands; v3.0 is written that way.

What v3.0 changes from v2.7 (the owner rewrote the tare chapter and the salt rules on 2026-11-22 and 2026-11-23; everything said about the magic circle before that was a provisional proposal):
- Section 1: tare is a seasoning, not a food. Broth salt: land animals under 0.1%, seafood from 0.1%-0.2%. Oil is required in every bowl.
- Section 6: the magic circle is the owner's definition (salt core, sweet, extract; complete = salt + sweet + at least one extract; umami pair and acid recommended only), shown as a double ring, and the bowl is summoned. 6.6 keeps the v2.7 salt entry.
- Section 7.1: three strength bands replace the fixed 0.8%-1.2%: Regular 0.8%-1.2% (default), Firm 1.2%-1.5%, Strong 1.5%-2.0%. 2.0% and above is a warning only (green, never blocked). No green below 0.8%. Expected salinity is shown as a range (broth at its lower and upper salt).
- Section 7.2: new broth salinity values. 7.3: the taste scale has 7 levels plus the warning. 7.4: chicken chintan about 85°C, 93°C at most. 7.6: oil. 7.7: store-bought packets (reference only).
- Section 11: new fixed rules 2, 13, 14 (bands, the only warning is 2.0% and above, upright pentagram). Section 15 lists all decisions.

## Fixed and checked
Items 0-26 are all fixed and checked. This includes the two owner decisions from 2026-11-18:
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

## Open

### 27. Bring the calculation and the steering file to brief v3.0
The owner approved this rework on 2026-11-23. Quote brief v3.0 for every number.
- `product.md`: brief version 3.0. Replace fixed rule 2 with brief 11 rules 2 and 13 (strength bands; the only warning is 2.0% and above, in green; green is used for nothing else). Add rule 14 (pentagram always upright, the forms listed in brief 6.4 are never used) and rule 15 (label photo values confirmed). Update "Green is used only for the out-of-range salinity warning" to "only for the 2.0% warning".
- Strength (brief 7.1, 13): a setting Regular (default) / Firm / Strong. The first cast plans tare so the whole expected range (broth at its lower and upper salinity) sits inside the chosen band; if the range is wider than the band, keep its upper end at the band's upper edge. Show the expected range on the bowl screen ("1.01%-1.10%, Regular").
- Taste scale (brief 7.3): 7 levels plus the warning. Top-up: D = band lower edge − level lower edge, cut so the upper estimate never reaches 2.0%. One top-up only, as before.
- Warning (brief 7.1, 11): green glow and the niboshi witch's line at 2.0% and above only. Never block input. No green below 0.8%.
- Broth salinity (brief 7.2): chicken, pork, beef 0%-0.1%; kombu 0.1%-0.2%; katsuobushi 0.1%-0.2%. Keep your model that the katsuobushi upper bound grows with the amount above 40 g/L, but start it from 0.2% (owner review). Niboshi and shellfish unchanged.
- Chicken chintan heat (brief 7.4): about 85°C, 93°C at most.
- `decisions.md`: v3.0 replaces "The app keeps the fixed 0.8%-1.2% range" and the provisional oil guide (15 ml to the same volume as the tare). Mark both as superseded; don't delete them.
- Tests: rewrite the brief 16 "Bowl and salt" list for v3.0. Test what the user sees (rounded, capped values). Property tests: the planned range never ends above the chosen band; the warning appears only at 2.0% and above; one top-up never reaches 2.0% at the broth's upper bound; a saltier broth never gets a larger first cast or more tare in total.

#### Claude Code's review of your item 27 work in progress (2026-11-23, not yet committed)
These checks ran on your uncommitted work, and they pass: tsc and 181 tests. Fix the following before you commit.

1. **The top-up can land exactly on 2.0%** (brief 7.3 step 3: "never reaches 2.0%"; brief 11 rule 13: the warning is 2.0% and above).
   - In `topUp` (`cast.ts`), you subtract 1e-9 ml before `floorToHalfWaveMl`. That function adds 1e-9 half waves after dividing by 2.5, so the subtraction is cancelled.
   - Example, using the values the screen shows: Regular, shoyu tare 8%, bowl 300 g, broth upper bound 1.31%, first cast 0, taste level 1. The top-up is 30 ml, and the upper estimate is exactly 2.00%. The bowl then glows green after the app's own top-up, with `capped` false. Bowl 350 g with tare 16% does the same (top-up 15 ml).
   - Fix: floor in half-wave units with the margin taken after dividing. Or step down one half wave whenever the upper estimate is 2.0% or more.
   - Add these two examples as tests.
2. **A saltier broth can still get more tare in total.** This is the same problem as item 22, and it came back with the new cap.
   - When the 2.0% cap limits the top-up, a slightly saltier broth makes the first cast drop by half a wave. The cap then allows two more half waves, so the total grows by 2.5 ml.
   - Example: Firm, level 1, shoyu 12%, bowl 350 g, broth 0.1% up to 0.162% vs 0.164%. The first cast drops from 32.5 to 30 ml and the top-up rises from 15 to 20 ml, so the total goes from 47.5 to 50 ml.
   - Claude Code scanned 239,400 neighbouring pairs (broth upper bound h and h + 0.002, all strengths and levels, tare 8-20%, bowl 300-400 g). 129 pairs fail, all in Firm and Strong, and all with `capped` true.
   - Your property test compares two random points from 0 to 2.5% in 1000 runs, so it almost never hits this. Fix the cap as in item 22: the allowed total tare must depend only on the broth, not on how the first cast was rounded. Then test neighbouring pairs, not only random ones.
3. **The owner-review test no longer checks each item.** In `guards.test.tsx`, the regex `/OWNER REVIEW.*brief (v3\.0 )?(section )?15/i` matches any tag in the file, and `name` is unused. If you removed the paitan tag, the test would still pass because the density tag is in the same file. Check the exact tag instead: `OWNER REVIEW (brief v3.0 section 15: ${name})`.
4. **`product.md` still says "the first cast rounds down".** Your first cast now rounds to the nearest half wave inside the band, and rounds down only at the upper edge (your requirements, R-3). Update the convention to match.

#### Owner decisions and one more finding on the first cast (2026-11-24)
These came after the review above. Findings 1-4 are still open: on your latest uncommitted edits, the same scans give the same results.

5. **A tare weaker than the band: "not calculated", with the reason** (owner, 2026-11-24).
   - Your new branch in `firstCast` returns 0 ml when the tare's salt is at or below the band's lower edge and the broth's lower estimate is already inside the band.
   - A real tare is about 10%-20% salt. A tare at 0.8% or less (Regular) or 1.5% or less (Strong) is almost always an input mistake on the tare page, and a 0 ml answer hides it.
   - Go back to "not calculated" whenever the tare's salt is at or below the band's lower edge. Undo the matching change in `topUp` too.
   - On the bowl screen, say why: the tare's salt is lower than the chosen strength, so check the salt % on the tare page. Today's `notCalculated` line only says to check the tare salinity and the bowl size.
6. **No zero-wave first cast in a ramen bowl** (owner, 2026-11-24). The owner's words: 「理屈は合ってるけど、ラーメンの美学ではないよ。和食はこういうロジックを私は使うけどね」 ("The logic is right, but it is not the aesthetic of ramen. I use this logic for washoku.")
   - This is the zero-wave first cast from item 22. When the broth's upper estimate already reaches the band's upper edge, the first cast is 0 ml and the screen says to pour the broth and taste first.
   - Example: Regular, bowl 350 g, shoyu tare 16%, shellfish 1.4 kg/L (broth 0.10%-1.23%) gives 0 ml.
   - "Pour the broth, taste, then season" is washoku logic. In a ramen bowl the tare always goes in.
   - The current line is also wrong on the facts: 「だしだけで塩分は足りています」 / "The broth already carries enough salt." The broth's lower estimate can be 0.1%, so the broth may be far from enough. Whatever replaces it must not say that.
   - The owner's reasoning: in practice this happens with a broth made only from shellfish. Shellfish is salty, and its umami is succinate only. A finished ramen needs inosinate and glutamate, so a shellfish-only bowl is not complete anyway. Mixing in other broths also lowers the broth's salt, which leaves room for the tare. Example: shellfish 1.4 kg/L (0.10%-1.23%) mixed 1 : 3 with chicken broth gives 0.03%-0.38%.

   What to build (owner, 2026-11-24). The wording of all new lines is a placeholder for the owner:
   - **a. Plan screen.** This applies when the broth has no inosinate witch (chicken, pork, katsuobushi, niboshi) and its upper salinity is at or above the chosen band's upper edge. Today that is shellfish alone, or shellfish with kombu.
     - Show a plain note, not green: this broth leaves no room for tare in the chosen band.
     - Recommend what is missing: a broth with inosinate (chicken, pork, katsuobushi, niboshi), and glutamate from kombu or MSG if the broth has no kombu. The owner wants people to use MSG.
     - Show the brief 5 tip: animal broth to seafood broth, 3 : 1 by volume.
     - Never suggest fewer shellfish (brief 7.4: the app never suggests token amounts of dashi ingredients).
     - When the MSG setting is built later (not yet, see below), leave MSG out of this note for users who chose not to use it.
   - **b. Bowl screen, shellfish with shoyu tare.** When the broth includes shellfish and the tare is shoyu, the shellfish witch adds one line. Example: 「醤油は貝の繊細さを消しやすい。貝には塩ダレが合う。」 / "Soy sauce easily covers the delicate taste of shellfish. Shio tare suits it."
     - It is a tip only. The owner: shoyu with shellfish "isn't impossible". Never block or change the choice; the app never calls an ingredient wrong (brief 6.5).
   - **c. Bowl screen, when the broth alone leaves no room.** For now, show the salinity and let the cook decide. The owner: 「とりあえず塩分だけは見て、そこで考える」 ("For now, at least show the salinity, and think from there").
     - Show the broth's own range next to the chosen band. Example: "Broth alone: 0.10%-1.23%. Regular: 0.8%-1.2%." Say that this band leaves no room for tare.
     - Don't show "0 waves" as an instruction, and drop the 「だしを注いで、まず味見を」 / "Pour the broth and taste first" line.
     - Keep the rest of the bowl screen as it is. The owner will decide more after seeing it.
   - Tests: the note in (a) appears only under its condition. The line in (b) appears only for shellfish with shoyu tare. In case (c), no bowl screen shows "0 waves" or the old zero-cast line. Run the health-word test on the new strings.
7. **A value below 2.0% is shown as "2.00%" without the warning** (brief 11 rule 13: the warning is 2.0% and above).
   - Example: Strong, bowl 350 g, shoyu tare 16%, shellfish 1.0 kg/L (broth 0.10%-0.88%). The first cast is 22.5 ml and the upper estimate is 1.9978%.
   - `toFixed(2)` shows "1.28%-2.00%", but the bowl doesn't glow green, because the value is under 2.0%. The screen contradicts itself.
   - Fix: show both ends rounded down to 2 decimals, with a small margin for float error, so the shown range, the inside/outside note, and the warning always agree. Add this example as a test.

### 28. Oil (brief 7.6)
Decided by the owner on 2026-11-23. Oil is required in every bowl, carries no salt, and is not part of the magic circle.
- Bowl screen: after the tare and the broth, an oil step. Amount from 1 wave (5 ml) up to about half of the tare amount, shown in waves. A guide only, never judged.
- Kinds: animal fat (chicken oil, pork fat) and aroma oil (scallion oil, chili oil, truffle oil). The oil does not have to match the broth.
- Cook screen: on a day the chicken or pork witch made the broth, say that oil can be taken from today's broth (cool quickly, rest overnight in the fridge, use the fat that sets on top). Other methods: render fat bought separately; render at 75°C with low-temperature cooking.
- Recipe Book: oil pages (kind, method, amount per bowl).
- No health words (fixed rule 6). The research note in brief 7.6 is not app text unless the owner writes it.

### Review request: Claude Code's fix for your findings on 8a03dbb
Claude Code's commit after b95a1e4 fixes your finding 4. It changes only `src/ui/guards.test.tsx` and this file. Review it the way you reviewed eacc3b1. If you find a problem, write it in `.kiro/specs/review-fixes/tasks.md` under "Review of Claude Code's changes". Don't fix it yourself.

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
