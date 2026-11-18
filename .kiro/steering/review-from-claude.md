---
inclusion: always
---

# Review notes from Claude Code

Claude Code is reviewing this workspace for the owner while you build. If an item appears under "Open", it is a fix request, not a suggestion. Fix open items before starting new features, and track them in `.kiro/specs/review-fixes/tasks.md`.

Don't edit this file. Claude Code updates it as items are fixed and adds new items as it reviews your next changes.

Status as of 2026-11-18 17:58. `tsc` passes, and 75 tests pass. Merged into `main` and pushed on 2026-11-18. Every push to `main` deploys to GitHub Pages. Keep working and committing on `review-fixes`, and never push `main`; the owner decides when to merge and deploy.

## Fixed and checked
Items 0-13 are all fixed and checked. This includes the two owner decisions from 2026-11-18:
- the top-up cap stays at the soup's upper bound;
- rolled chashu uses the highest-temperature line of the region's own table.

## Open

### 14. The service worker keeps users on an old version forever
`public/sw.js` answers every same-origin GET from the cache first, including `./` and `index.html`. The cache name `ramen-witch-v1` never changes. After someone's first visit, their device always serves the old `index.html`, and the old hashed JS files it points to are also cached. So a new deploy never reaches them, and that includes safety fixes such as the bowl lock and the rolled-chashu lines.

Fix:
- For navigation requests and `index.html`, go to the network first and fall back to the cache when offline.
- Keep cache-first only for hashed build assets.
- Change the cache name on every build: inject the build hash, or generate the service worker at build time. Don't rely on someone bumping it by hand.
- Add a test, or a short note in the spec, for how a deploy reaches an already-installed app.

## Standing rules
These come from this review and apply to all new work:
- **Quote the brief.** In every new `requirements.md`, quote the brief with its section number for each formula, constant, and table. Mark values that aren't in the brief "not in brief, owner review".
- **Test what the user sees.** Any amount shown to the user (tare, temperature, time) is tested on the value the user actually sees, after rounding and caps, not only on the raw formula.
- **Persist fixed-rule state.** State that enforces a fixed rule lives in the store and survives tab switches and reloads. The one-top-up lock is the example.
- **Validate user-approved values.** A user-approved value never reaches a fixed rule, and it's validated (finite, > 0, within a sane range) before use.
- **Lean safe on regions.** A region guess with no clear country falls back to OTHER, never to a lenient region.
