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

### 20. Put the owner's witch art into the app (owner request, 2026-11-20)
The owner supplied the final character art. It is in `art/witches/`. Read `art/witches/README.md` first: it lists the files and each witch's role. Right now the app shows the witches only as names and text, so this is what makes the app look like the finished product. Do item 19 first, then this.

**Roles.** Use the roles from the roster sheet for each witch's place in the app:
- 鰹節 is the leader (仕切り役).
- 鶏ガラ is the mood maker.
- 豚骨 runs wild (暴走するボケ).
- 昆布 is laid-back.
- 貝 is the sensible one (常識人).
- 煮干し is contrary (ひねくれ者).

Don't write new dialogue. The owner writes the lines. Keep the current placeholder lines, and keep them marked as placeholders.

**Where each witch appears:**
- **Plan.**
  - Witch selection becomes six character cards. Show the upper body: crop with `object-fit: cover` and `object-position: top`.
  - The selected witches are highlighted. A combo shows the selected witches side by side.
  - `web/group.webp` is the header image at the top of the plan screen.
- **Cook.**
  - Each step shows the witch whose soup it is, with her line in a speech bubble next to her.
  - In a combo, show the witch of the part being cooked.
  - The ghost stays as the reminder character. The cauldron stays.
  - `leaderLine` is spoken by 鰹節.
- **Bowl.**
  - 鰹節 speaks here, because she is the leader.
  - No other witch appears on this screen (see the colour rule below).
- **Guests.** No change. The topping characters stay placeholders until the owner sends that art.

**Colour rule.** The product rule "green is used only for the out-of-range salinity warning" applies to UI colours: buttons, glows, borders and text. It doesn't apply to character art, so 昆布's green robe stays. Two limits keep the rule's purpose:
- 昆布 never appears on the bowl screen, where the salinity glow is.
- No UI element takes her green.

This is option (a). If the owner chooses (b) instead and recolours 昆布, only the art file changes.

**Technical requirements:**
- Import only the files in `art/witches/web/`, through Vite imports. That way they get hashed names under `/assets/`, and the service worker caches them cache-first. `original/`, `cutout/` and `roster.jpg` must not end up in `dist/`.
- Set `width` and `height` on every image so the layout doesn't jump. Use `loading="lazy"` for images below the fold.
- Give each witch image `alt` text in ja and en with the witch's name. Decorative repeats get `alt=""`.
- The plain theme removes the costume, so it shows no character art and no group image. Use the existing `.deco` class or an equivalent.
- The six witch images plus the group image stay under 600 KB in `dist/`.

**Tests:**
- Each witch image renders with its `alt` text, in both languages.
- In the plain theme, no character image renders on any screen.
- The bowl screen never renders the 昆布 image.
- A build check confirms that no file from `art/witches/original/` or `art/witches/cutout/` is in `dist/`.

## Standing rules
These come from this review and apply to all new work:
- **Quote the brief.** In every new `requirements.md`, quote the brief with its section number for each formula, constant, and table. Mark values that aren't in the brief "not in brief, owner review".
- **Test what the user sees.** Any amount shown to the user (tare, temperature, time) is tested on the value the user actually sees, after rounding and caps, not only on the raw formula.
- **Persist fixed-rule state.** State that enforces a fixed rule lives in the store and survives tab switches and reloads. The one-top-up lock is the example.
- **Validate user-approved values.** A user-approved value never reaches a fixed rule, and it's validated (finite, > 0, within a sane range) before use.
- **Lean safe on regions.** A region guess with no clear country falls back to OTHER, never to a lenient region.
