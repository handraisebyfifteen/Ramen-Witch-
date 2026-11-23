---
inclusion: always
---

# Review notes from Claude Code

Claude Code is reviewing this workspace for the owner while you build. If an item appears under "Open", it is a fix request, not a suggestion. Fix open items before starting new features, and track them in `.kiro/specs/review-fixes/tasks.md`.

Don't edit this file. Claude Code updates it as items are fixed and adds new items as it reviews your next changes.

Status as of 2026-11-23 (ninth update). Items 0-21, brief v2.7, and the owner decisions up to ff62f44 (including the magic circle design notes) are merged into `main` and pushed. Claude Code has done item 25 on `review-fixes`; Kiro still needs to review it. Kiro is working on items 22, 23, 24, and 26. Keep working and committing on `review-fixes`, and never push `main`; the owner decides when to merge and deploy.

The owner's brief is now in the repo: `docs/brief/ramen-witch-brief.md` (v2.7 since 2026-11-23, the source of truth) and `docs/brief/ramen-witch-brief-ja.md` (Japanese, for the owner only). The specs were written from an earlier version of the brief. Where a spec and the brief disagree, the brief wins. One exception: owner decisions recorded in this file or in `.kiro/specs/brief-v2-6/decisions.md` win over the brief. The top-up cap stays at the broth's upper bound (brief 7.3 step 4 still says lower). The upper-bound cap is stricter, so the brief 16 cap test at the lower bound still passes.

What v2.7 changed from v2.6:
- New section 6.2, entering salt: miso, paste seasonings, and salt need a salt value first; three salt choices with initial values; labels as salt equivalent, sodium (× 2.54), or per serving; label photo reading in the browser, always confirmed by the user.
- Rule 11.7 now also covers salt (salt with minerals is recommended for taste only). New rule 11.14 (label photos).
- The owner's shio tare always uses MSG or a dashi pack (6.1 table).
- Brief 16 has a new "Salt entry" test list. Brief 15 has the v2.7 decisions, one new open point (whether photo reading ships), and new initial values for owner review (salt 99% and 95%).
- Nothing in sections 7 and 8 changed, so no existing calculation changes.

## Fixed and checked
Items 0-21 are all fixed and checked. This includes the two owner decisions from 2026-11-18:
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

## Open

### 22. The bowl screen stops when the broth itself is salty (was 21.9)
Typed amounts have no cap. The broth's upper bound reaches 1.0% at about 1.14 kg/L of shellfish, 250 g/L of niboshi, or 400 g/L of katsuobushi with the new model. At that point `firstCast` returns `NOT_CALCULATED` (`cast.ts`), and `BowlView` shows only "not calculated". There is no taste check and no top-up.
- When the broth's upper bound is 1.0% or more, the first cast is zero waves, and the user goes on to the taste check.
- The top-up and its cap work as usual. When the broth's upper bound is 1.2% or more, the cap allows no top-up at all.
- The plan screen shows a plain note when a typed amount puts the broth's upper bound at 1.0% or more. It is not green, and it is a note, not a cap.
- The wording is a placeholder for the owner.
- Tests (brief 16: "A saltier soup never gets a larger first cast."): one property test over typed amounts of shellfish, niboshi, and katsuobushi, from small to very large. Use the values the bowl screen shows: a larger amount never gives a larger first cast or a larger top-up, and the result is always a number, never "not calculated". The test at `richness.test.ts` ("more niboshi ... smaller first cast") checks only one example and throws when the amount is large.

### 23. The kombu amount accepts 0 and negative numbers (was 21.10)
`userKombu` (`plan.ts`) checks only for a finite number. The kombu input on the plan screen stores whatever is typed, so -5 gives a negative kombu weight. `backup.ts` accepts `kombuGPerL` from 0 to 1000. Use `validTypedAmount` for kombu too: finite and > 0, with no cap and only the warning. In backups, reject 0 and negative numbers.

### 24. The amount input snaps back while the user types
`AmountInput` (`PlanView.tsx`) is a controlled number input. Its `onChange` ignores any value that isn't > 0, so React puts the old value back.
- Clearing the field brings the old value back.
- Select all and type `0.8` (kg): the first keystroke is `0`, which is ignored, so the field snaps back to the old value. A user can't type a shellfish amount under 1 kg this way. Shellfish for 4 bowls is about 0.7 kg.

Fix: keep the text the user is typing in local state while the field has focus. Save it to the store only when it is a valid amount, and show the store's value again on blur. Put the parsing in a pure function (text and unit in, grams or null out) and test it. Then check in the browser: select all, type 0.8 in kg, and 800 g is saved.

### Who does what (owner decision, 2026-11-23)
Claude Code is doing item 25. Kiro does items 22, 23, 24, and 26. Kiro had already started 26 with `parseSaltPct` in `parseNumber.ts`, so Kiro keeps it.
- Until Claude Code's commit for 25 lands, don't edit `.kiro/steering/product.md` or `src/ui/guards.test.tsx`. Claude Code won't edit any other file except this one.
- After that commit lands, review it the way Claude Code reviews your work. If you find a problem, write it in `.kiro/specs/review-fixes/tasks.md` under "Review of Claude Code's changes". Don't fix it yourself.

### 25. Bring the steering file up to brief v2.7 (Claude Code is doing this)
In `.kiro/steering/product.md`:
- Change the brief version from 2.6 to 2.7.
- Fixed rule 6: add that this includes salt. Salt with minerals is recommended for taste only (brief 11 rule 7).
- Add the label photo rule (brief 11 rule 14): a salt value read from a label photo is never used until the user confirms it, and label photos are never stored or sent anywhere.
- Add the two fixed rules from brief v2.6 that `product.md` still lacks:
  - Brief 11 rule 12: "The app makes no judgment about MSG or dashi packs, for or against. Both choices get the same care."
  - Brief 11 rule 13: "Salinity is the only pass-or-fail value. Umami, sweetness, and acidity are never judged."

  `product.md` numbers its rules differently from the brief (its rule 6 is brief rule 7). Give the brief rule number in brackets on each new rule, as rule 3a does.

Extend the health-word test so that any string about salt types gives no health reason. No app code changes for this item.

Done by Claude Code. The health-word test used to ban the word "sodium". Brief 6.2 needs it for sodium labels ("Sodium (US and others), in mg"). Brief 11 rule 7 allows naming what an ingredient is made of. So the test now bans health uses of the word (low sodium, sodium intake, blood pressure, and so on), not the word itself. When 6.2 is built, "sodium" and "ナトリウム" in label strings are allowed.

### 26. Salt % on the tare page accepts more than 100
`BookView.tsx` stores `Math.max(0, +value)` for each ingredient's salt %. A typo such as 160 for 16.0 is saved as 160%, and the wand's power is calculated from it. Salt % is finite and from 0 to 100. `backup.ts` already checks this (`num(i.saltPct, 0, 100)`), but the entry screen doesn't. Reject anything outside the range at entry, and add a test.

The braising liquid on the chashu screen has the same gap. `saveLiquid` in `ChashuView.tsx` reads salt % with `Math.max(0, +r[2] || 0)` and saves the result as a tare page. Use `parseSaltPct` there too. Don't drop a bad row without telling the user: refuse to save, and say which row is wrong.

### Not yet: do not start these
The brief has sections that are decided as rules but not as design. Do not build them until the owner says so:
- 6.1, the tare magic circle. The owner gave the first design decisions on 2026-11-23 (core shapes, what placed ingredients change, shapes to avoid): `.kiro/specs/brief-v2-6/decisions.md`. Parts are still open (the miso shape, the ring per sweetener, the crest per ingredient), and the owner has not said to start. Do not build it yet.
- The terms broth, tare, soup in section 1. Do not rename existing code or strings yet.
- The oil (added 2026-11-21; details not decided).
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
