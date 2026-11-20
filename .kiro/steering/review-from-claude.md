---
inclusion: always
---

# Review notes from Claude Code

Claude Code is reviewing this workspace for the owner while you build. If an item appears under "Open", it is a fix request, not a suggestion. Fix open items before starting new features, and track them in `.kiro/specs/review-fixes/tasks.md`.

Don't edit this file. Claude Code updates it as items are fixed and adds new items as it reviews your next changes.

Status as of 2026-11-21 (second update). Items 0-20 are merged into `main` and pushed. Item 21 is open. Keep working and committing on `review-fixes`, and never push `main`; the owner decides when to merge and deploy.

The owner's brief is now in the repo: `docs/brief/ramen-witch-brief.md` (v2.6, the source of truth) and `docs/brief/ramen-witch-brief-ja.md` (Japanese, for the owner only). The specs were written from an earlier version of the brief. Where a spec and the brief disagree, the brief wins.

## Fixed and checked
Items 0-20 are all fixed and checked. This includes the two owner decisions from 2026-11-18:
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

## Open

### 21. More ingredients make a richer soup (brief 1, 7.4, 10, 11 rule 4, 13, 16)
This is the core message of the app, and it is missing. The specs quote an older brief. Fix it before anything else.

1. **Core tip.** Use the full text from brief 13 in both languages: "Good soup means pulling everything out of the ingredients until they are spent. Want it richer? Put in more ingredients — the more you use, the richer the soup. Water plays a small part too: soft water suits kombu and bonito." Update planner-ui R7 to quote it.
2. **Amounts the user can raise.** On the plan screen, the user can enter the amount of bones, shellfish, niboshi, and katsuobushi directly, starting from the richness level's value. Brief 7.4: "The amounts below are starting points. The user can always add more, and the app never caps the amount of bones, niboshi, katsuobushi, or shellfish." Above "rich", keep calculating and show the expected finished volume for the larger amount. Only the pot limits it (7.5). Kombu keeps its warning (20 g/L combo, 30 g/L solo).
3. **The 0.5x-2x range.** `overrideInRange` stays for approved proposals and backup files. It must not cap an amount the user types on the plan screen. A typed amount is still validated: finite and > 0.
4. **Body note.** Session records get a body note: too thin / just right / too heavy (brief 10). When it is "too thin", the next suggestion for that soup is more ingredients per liter, never more tare.
5. **Salt is not richness.** After the taste check, when the level is "Right" (5), a witch says that thin soup is fixed with more ingredients next time, not more tare (brief 7.3). This is a placeholder line until the owner writes it.
6. **Fixed rule.** Add brief 11 rule 4 to `steering/product.md`: "Thin soup is fixed with more ingredients, never with more salt beyond the range." Also replace the line "The full brief is the owner's original document (not stored in this repo)" with the path above.
7. **Tests (brief 16).** "More ingredients for the same finished volume always means a richer level or higher expected Brix, never lower" (property-based). "No upper cap is applied to bones, niboshi, katsuobushi, or shellfish; only kombu triggers a warning." Test the values the user sees.

### Not yet: do not start these
The brief has sections that are decided as rules but not as design. Do not build them until the owner says so:
- 6.1, the tare magic circle (the visuals are not decided).
- The terms broth, tare, soup in section 1. Do not rename existing code or strings yet.
- The oil (added 2026-11-21; details not decided).
- The MSG and dashi pack setting.

Leave the topping characters on the Guests screen as placeholders until the owner sends that art.

## Standing rules
These come from this review and apply to all new work:
- **Quote the brief.** In every new `requirements.md`, quote the brief with its section number for each formula, constant, and table. Mark values that aren't in the brief "not in brief, owner review".
- **Test what the user sees.** Any amount shown to the user (tare, temperature, time) is tested on the value the user actually sees, after rounding and caps, not only on the raw formula.
- **Persist fixed-rule state.** State that enforces a fixed rule lives in the store and survives tab switches and reloads. The one-top-up lock is the example.
- **Validate user-approved values.** A user-approved value never reaches a fixed rule, and it's validated (finite, > 0, within a sane range) before use.
- **Lean safe on regions.** A region guess with no clear country falls back to OTHER, never to a lenient region.
