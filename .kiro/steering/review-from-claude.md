---
inclusion: always
---

# Review notes from Claude Code

Claude Code is reviewing this workspace for the owner while you build. If an item appears under "Open", it is a fix request, not a suggestion. Fix open items before starting new features, and track them in `.kiro/specs/review-fixes/tasks.md`.

Don't edit this file. Claude Code updates it as items are fixed and adds new items as it reviews your next changes.

Status as of 2026-11-20. `tsc` passes, and 108 tests pass. A build writes a build id into `sw.js`. Items 0-18 were merged into `main` and pushed on 2026-11-20. Every push to `main` deploys to GitHub Pages. Keep working and committing on `review-fixes`, and never push `main`; the owner decides when to merge and deploy.

## Fixed and checked
Items 0-18 are all fixed and checked. This includes the two owner decisions from 2026-11-18:
- the top-up cap stays at the soup's upper bound;
- rolled chashu uses the highest-temperature line of the region's own table.

These were also reviewed:
- the pressure-cooker note in the cooking guide;
- the health-word test;
- the brief 15 tags;
- the backup file (guide-and-book R8);
- the README.

## Open

### 19. Small: the service worker build step breaks with an absolute `outDir`
In `vite.config.ts`, `configResolved` uses `join(c.root, c.build.outDir)`. When `outDir` is absolute, `join` glues the two paths together. For example, `vite build --outDir /tmp/x` looks for `<root>/tmp/x/sw.js`. `closeBundle` then fails with ENOENT, and `dist/sw.js` keeps `__BUILD_ID__`. The build does fail loudly, and CI uses the default `dist`, so nothing ships wrong today.

Fix:
- Use `path.resolve(c.root, c.build.outDir)`.
- Add a step to `.github/workflows/pages.yml` after `npm run build` that fails when `dist/sw.js` still contains `__BUILD_ID__`, for example `! grep -q __BUILD_ID__ dist/sw.js`. This is the last check before the file reaches users.

## Standing rules
These come from this review and apply to all new work:
- **Quote the brief.** In every new `requirements.md`, quote the brief with its section number for each formula, constant, and table. Mark values that aren't in the brief "not in brief, owner review".
- **Test what the user sees.** Any amount shown to the user (tare, temperature, time) is tested on the value the user actually sees, after rounding and caps, not only on the raw formula.
- **Persist fixed-rule state.** State that enforces a fixed rule lives in the store and survives tab switches and reloads. The one-top-up lock is the example.
- **Validate user-approved values.** A user-approved value never reaches a fixed rule, and it's validated (finite, > 0, within a sane range) before use.
- **Lean safe on regions.** A region guess with no clear country falls back to OTHER, never to a lenient region.
