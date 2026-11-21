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
