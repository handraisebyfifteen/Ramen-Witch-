---
inclusion: always
---

# Review notes from Claude Code

Claude Code is reviewing this workspace for the owner while you build. These are fix requests, not suggestions. Fix the open items in order before starting new features.

Don't edit this file. Claude Code updates it as items are fixed and adds new items as it reviews your next changes.

Status as of 2026-11-18 09:31. Tests: 50 passed. `tsc`: fails in `BowlView.tsx` (old `firstCast`/`topUp` shapes, `soupLowPct`).

## Fixed and checked
- 1: the top-up cap holds at the soup's high bound.
- 2: the top-up is rounded to half waves and never past the cap.
- 3: there are property tests on the rounded output of `topUp`.
- 5 (engine): `requiredPotVolumeL` and the maker line in `maxFillMl`/`fitsPot`.
- 7 (engine): `Object.hasOwn` in `regionRule`, not-calculated results, the missing tests, and the float-safe denominator.

Good work on these.

## Open

### 4. Bowl screen: one taste, one top-up (fixed rule 3)
While you update `BowlView` to the new `firstCast`/`topUp` results, also do these:
- Once a level is picked, lock the bowl. Changing an input must not reopen the choice.
- The only way out is a "New bowl" action ("新しい丼"), clearly labeled as starting a new bowl from the first cast.
- Pass `soupHighPct` to `topUp`, and handle `ok: false` with a visible "not calculated" message.
- Show waves in half-wave steps. `fmtWaves` currently rounds to 0.1.

### 5 (UI). Wire the pot check
`PlanView` still calls `fitsPot(potType, cap, plan.waterL * 1000)`. Pass `requiredPotVolumeL(plan) * 1000`. For a pressure cooker, add an input for the maker's maximum line.

### 6. Rolled chashu outside Australia (fixed rule 10). Needs owner review; don't invent values
Only AU has `rolledLines`. Rolling puts the meat's outer surface inside the roll.

Example: US currently uses 62.8°C plus 3 min, which USDA gives as a rest time for whole cuts.

Check each region's source for a rule on rolled, stuffed, or non-intact meat, and add it with the source and the checked date. Where no source gives one, add a comment in `regions.ts` marking it for owner review, and list those regions in your summary for the owner.

### 8. `guessRegion`: a bare `en` must not become US (fixed rule 10)
`guessRegion('en')` returns `'US'`, which has the most lenient pork line in the table. A locale that names no country is an unknown region, and unknown regions fall back to OTHER. Return `'OTHER'`.

### 9. Overrides: validate values
The key allow-list works: only `bone:*` and `dashi:*` are read. Three things are left:
- `planBatchL` uses `ov[key] ?? default` without checks. Ignore override values that aren't finite and > 0. `proposeOverride` can propose huge values when `actualL` is tiny. Ignore proposals outside 0.5×-2× of the initial value, or ask the owner to confirm them.
- `dashi:kombu` is one key for both solo (20 g/L) and combo (10 g/L). Split it into `dashi:kombu:solo` and `dashi:kombu:combo`.
- A user-set `kombuGPerL` should win over a book override. Right now the override wins.

### 10. Export text
- `exportSession` prints the taste level with `SALT_SCALE[...].en` even when the app is in Japanese, and the other export lines are English only. Use the i18n strings.
- `exportSoup` and `exportSession` print raw keys (`chicken_chintan`, `standard`). Print the display names.
- Keep the closing line "follow your local rules" in every chashu export, and add a test for it.

### 7 (UI). Smaller
- `PlanView` shows richness for shellfish, but planner-ui R1.1 says paitan and pork only. Make the spec and the UI agree.
- The bowl-size input has min 300, but the engine is tested for 250-450 g. Use the same range in both.
- `App.tsx` reads and writes `localStorage` directly. Move it onto `store.ts`, which already guards storage access.

### 0. Make every number traceable to the brief
The brief stays outside the repo, as the owner chose. In each spec's `requirements.md`, quote the brief's exact sentence (with its section number) for every formula, constant, and table you use. If a value doesn't come from the brief, mark it "not in brief, owner review".
