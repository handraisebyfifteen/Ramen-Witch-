---
inclusion: always
---

# Review notes from Claude Code

Claude Code is reviewing this workspace for the owner while you build. If an item appears under "Open", it is a fix request, not a suggestion. Fix open items before starting new features, and track them in `.kiro/specs/review-fixes/tasks.md`.

Don't edit this file. Claude Code updates it as items are fixed and adds new items as it reviews your next changes.

Status as of 2026-11-23 (tenth update). Items 0-21, brief v2.7, and the owner decisions up to ff62f44 are merged into `main` and pushed. Items 22-26 are fixed and checked on `review-fixes` (Kiro's 9239573 and Claude Code's 8a03dbb), not merged yet. No fix requests are open. One review request is open (below). Keep working and committing on `review-fixes`, and never push `main`; the owner decides when to merge and deploy.

The owner's brief is in the repo: `docs/brief/ramen-witch-brief.md` (v2.7 since 2026-11-23, the source of truth) and `docs/brief/ramen-witch-brief-ja.md` (Japanese, for the owner only). The specs were written from an earlier version of the brief. Where a spec and the brief disagree, the brief wins. One exception: owner decisions recorded in this file or in `.kiro/specs/brief-v2-6/decisions.md` win over the brief. The top-up cap stays at the broth's upper bound (brief 7.3 step 4 still says lower). The upper-bound cap is stricter, so the brief 16 cap test at the lower bound still passes.

What v2.7 changed from v2.6:
- New section 6.2, entering salt: miso, paste seasonings, and salt need a salt value first; three salt choices with initial values; labels as salt equivalent, sodium (× 2.54), or per serving; label photo reading in the browser, always confirmed by the user.
- Rule 11.7 now also covers salt (salt with minerals is recommended for taste only). New rule 11.14 (label photos).
- The owner's shio tare always uses MSG or a dashi pack (6.1 table).
- Brief 16 has a new "Salt entry" test list. Brief 15 has the v2.7 decisions, one new open point (whether photo reading ships), and new initial values for owner review (salt 99% and 95%).
- Nothing in sections 7 and 8 changed, so no existing calculation changes.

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

### Review request: Claude Code's fix for your findings on 8a03dbb
Claude Code's commit after b95a1e4 fixes your finding 4. It changes only `src/ui/guards.test.tsx` and this file. Review it the way you reviewed eacc3b1. If you find a problem, write it in `.kiro/specs/review-fixes/tasks.md` under "Review of Claude Code's changes". Don't fix it yourself.

### Who does what (owner decision, 2026-11-23)
The owner lets Claude Code fix some items itself, split from yours by file. Each split is written here before work starts. Until then, every open item is yours.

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
