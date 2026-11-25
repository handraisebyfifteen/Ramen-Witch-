# Review fixes (from the review notes, 2026-11-18 09:30)

- [x] 0. Quote the brief for every formula, constant and table in each requirements.md (calc-engine, planner-ui done; later specs must follow)
- [x] 1. Top-up cap holds at the soup's HIGH bound (`TopUpInput.soupHighPct`); R3.5 reworded
- [x] 2. `topUp` rounds in the engine: ml = min(round to nearest half wave, floor to half wave of the cap)
- [x] 3. Property tests on the rounded `topUp()` output; tolerance written into requirements.md for owner review
- [x] 4. Bowl screen locks after the level is picked; only "New bowl" starts again
- [x] 5. Pot fit counts ingredient volume (`INGREDIENT_L_PER_KG`, owner review); pressure cooker takes the maker's maximum line
- [x] 6. Rolled chashu: sources searched; no invented values. Regions flagged `rolledNeedsOwnerReview` (all except AU). List in the summary.
- [x] 7. Smaller items
  - [x] `regionRule` uses `Object.hasOwn`
  - [x] `firstCast`, `rawTopUpGrams`, `topUp` return `{ ok: false, reason: 'not-calculated' }`
  - [x] Tests: tareSalinity, combineSoupRanges, dashiWaterL, kombuWarning, roundToHalfWaveMl, wave/tbsp round-trip, real pot tests
  - [x] Shellfish richness: spec now says light/standard for shellfish (brief 7.4 table: "0.5 kg (light 0.3 kg)"); UI unchanged
  - [x] Bowl-size input uses 250-450 g, the same range as the engine tests
  - [x] `localStorage` access in `App.tsx` wrapped in try/catch (the store does the same)

## Round 2 (review notes 2026-11-18 17:45)

Items 1 (upper-bound cap) and 6 (rolled rules) are owner decisions and were not changed.

- [x] 11. Bowl lock persisted in the store (`BowlState`, `store/bowl.ts`). Only `newBowl` clears it. Store-level tests, including a reload round-trip.
- [x] 9. Overrides validated: `planBatchL` ignores non-finite or non-positive values; `proposeOverride` returns null outside 0.5x-2x of the initial value; kombu keys split into `dashi:kombu:solo` and `dashi:kombu:combo`; a user-typed kombu amount wins over an override. Tests added.
- [x] 8. `guessRegion`: a bare `en` (and other locales without a clear country) gives `OTHER`. Bare `de` also gives `OTHER` now, because it can mean Switzerland. Tests added.
- [x] 10. Exports use the app language and display names; `textToPng` wraps by measured width; every chashu export ends with the local-rules line (tested).
- [x] 12. Session date uses the local date; the braising-liquid tare page type is chosen by the user.

## Round 3 (review notes 2026-11-18 17:50)

- [x] Owner decision: top-up cap stays at the soup's upper bound. calc-engine R3.5 reworded.
- [x] 13. Rolled chashu uses the region's highest-temperature line (`rolledLines` first, else the highest line of the region's table). Water bath and yakibuta use it. `rolledReview` strings (ja, en), regions.ts comment, calc-engine R5.4 and guide-and-book R3.9 updated. Tests added.

- [x] Pressure cooker note (maximum line, never open under pressure) now also shows in the cooking guide, ja and en, at every assist level
- [x] Health/nutrition word check on all app strings, enforced by a test (fixed rule 6)
- [x] Brief 15 owner-review items 1-6 tagged `OWNER REVIEW (brief 15, item N)`, enforced by a test

## Round 4 (review notes 2026-11-19 08:26)

- [x] 14. Service worker: network first for pages and index.html, cache first only for hashed `/assets/`; the build writes a build id into the cache name (`vite.config.ts`, `scripts/swBuildId.ts`); tests in `scripts/sw.test.ts`. How a deploy reaches an installed app: the next visit fetches the new `index.html` from the network, and the new `sw.js` file (different build id) installs, activates, and deletes the old cache.
- [x] 15. Removed `node` from `tsconfig` types and `@types/node`; `guards.test.tsx` reads sources with `?raw` imports.
- [x] 16. One shared range check (`overrideInRange` in `plan.ts`) used by the plan, by proposals and by `parseBackup`. Tests for 3x, 0.4x and a stored out-of-range value.
- [x] 17. `parseBackup` rejects chashu pages with a target below `MIN_TARGET_C` (exported from `chashu.ts`), a lone target or bath, or a bath that is not target + 1. `exportChashu` omits temperatures below the minimum.
- [x] 18. A failed share falls back to the download; only `AbortError` stays silent.

## Round 5 (review notes 2026-11-20)

- [x] 19. `vite.config.ts` uses `resolve(c.root, c.build.outDir)`; `npm run check:dist` runs after the build in CI and fails if `dist/sw.js` keeps `__BUILD_ID__`. Checked with `vite build --outDir /tmp/...`.
- [x] 20. Witch art in the app (guide-and-book R9). Tests: alt text in ja and en, no images in the plain theme on any screen, no kombu on the bowl screen, build check for `original/` and `cutout/`.

## Round 6 (review notes 2026-11-21)

- [x] 21. More ingredients make a richer soup (spec `.kiro/specs/more-ingredients/`). Core tip, typed amounts with no cap, 0.5x-2x kept for approvals and backups only, body note and "too thin" suggestion, "salt is not richness" after level 5, steering rule 3a and the brief path, brief 16 tests.
- Not started, as instructed: the magic circle, the term rename, the oil, the MSG and dashi pack setting.

## Round 7 (review notes 2026-11-23)

Who does what (owner decision 2026-11-23): Claude Code did 25 (commit 8a03dbb). Kiro did 22, 23, 24 and 26.

- [x] 22. A salty broth no longer stops the bowl screen. When the broth's upper bound is 1.0% or more, the first cast is zero waves and the taste check follows. The cap now limits the total tare in the bowl (first cast + top-up) with the broth at its upper bound; at 1.2% or more no top-up is allowed. The plan screen shows a plain note (not green, not a cap). Placeholder wording.
  - Deviation, for the reviewer and the owner: "a larger amount never gives a larger top-up" cannot hold on its own. The first cast is rounded down to half waves; when a larger amount makes it drop by one half wave, the top-up makes up for it. A scan of 361,800 neighbouring amounts found 3,556 such cases. What the tests check instead, as a property over shellfish, niboshi and katsuobushi from 1 g to 10 t: the first cast never grows, the total tare (first + top-up) never grows, the bowl never passes 1.2% at the broth's upper bound, and the result is always calculated.
- [x] 23. Kombu amount: `validTypedAmount` (finite and > 0, no cap, only the warning). Backups reject 0 and negative values.
- [x] 24. Amount fields keep the typed text while focused (`ui/NumberField.tsx`); only a valid value is saved; the stored value shows again on blur. Parsing is pure and tested (`engine/parseNumber.ts`; full-width digits and a comma decimal are accepted). Checked in headless Chrome: select all, type 0.8 in kg, and 800 g is saved; clearing the field saves nothing and does not snap back while focused; kombu -5 and 0 are not saved, 12 is.
- [x] 26. Salt % from 0 to 100 at entry (`parseSaltPct`) on the tare page. The braising liquid (`parseLiquidRows`) refuses to save and names every bad line; no line is dropped silently. Checked in headless Chrome: 160 shows the hint and is not used for the wand's power.

## Review of Claude Code's changes

Commit 8a03dbb (item 25). The steering text matches brief v2.7 section 11 rules 7, 12, 13 and 14, with the brief rule numbers in brackets. The health-word list now allows "sodium" as a label term and has tests for both sides. Findings (not fixed by Kiro, as agreed):

1. The banned list misses common health claims about salt. Japanese: 「むくみ」, 「生活習慣病」, 「腎臓」, 「体のため」, 「体が喜ぶ」. English: "good for the body", "heart", "kidney", "bloating", "sodium-free". Rule 7 forbids saying what salt does to the body, and these are the usual ways that is said.
2. 「体に(良|いい|優し|やさし)」 misses 「体によい」 (hiragana) and 「カラダ」 (katakana).
3. Minor: rule 3a uses parentheses for the brief rule number, rules 6 and 11-13 use parentheses too, but the review asked for brackets. The meaning is clear; only the format differs from the request.

Review of eacc3b1, Claude Code's fix for findings 1-2:

4. The English health-word regex still allows common salt/body health claims such as "good for the heart" and "gentle on the heart". It catches bare "your heart" and selected phrases beginning with "heart", while correctly allowing the cooking phrase "the heart of a shio bowl". Add a health-context pattern for "the heart" without banning bare `heart` (`src/ui/guards.test.tsx:59-60`).

## Round 8 (brief v3.0, review items 27-28)

- [x] Review of Claude Code commit f6e16dd: the requested "good for / gentle on the heart" phrases are caught while cooking uses of "heart" remain allowed. No finding.
- [x] 27. Strength bands, expected range, seven taste levels, strict 2.0% warning/top-up cap, v3 broth ranges, chintan 93°C maximum, v3 steering and tests. Spec: `.kiro/specs/brief-v3-0/`.
- [x] Owner decisions 2026-11-24: weak tare has a named error; no zero-wave ramen instruction; no-room Plan guidance (inosinate, glutamate, 3:1 tip); shellfish + shoyu tip; displayed salinity rounds down to two decimals.
- [x] 28. Required oil after tare/broth; waves guide; generic animal/aroma choices; today's-broth method only on chicken/pork day; all days show separate-render and 75°C methods; Oil pages, backup/export, no-salinity property.
- [x] Independent review findings fixed: strict cap at exact half-wave boundaries; total tare monotonic at neighboring salinities; no negative broth/descending range; no displayed 2.00 below warning; exact 2.0 not inside Strong; old locked bowl uses its stored values and Regular; Minimal chintan shows 93°C maximum; imported oil is half-wave quantized; exact owner-review tag guards; steering rounding text.
- [x] Browser check at 390 px: Strong selected, seven taste levels, tare→broth→oil order, oil guide, 2.0% warning and green state, no zero-wave instruction, shellfish-shoyu tip, range for the cook to decide, chicken-day oil method.
- Not started: magic circle/summon, broad terminology rename, MSG setting, salt-label conversions/photo OCR, packet calculator.

## Round 9
- [x] 29. Removed the unused `brothSalty` strings (en/ja) that still described the superseded zero-wave/washoku flow. The rendered weak-tare reason is already covered by `ui/strength.test.tsx`.
