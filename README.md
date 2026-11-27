# Ramen Witch

A ramen soup simulator and cooking guide that runs in the browser and works on phones. Six ingredient witches help you pull everything out of the ingredients. You finish each bowl with a wand, which is the tare.

Kiroween 2026 entry, Costume Contest. Built with Kiro from the owner's product brief.

No server. Your data stays in your browser. You can save a backup file wherever you like.

## What it does
- **Plan:** pick one witch or a combo (Solo, Double, Coven Brew), the number of bowls, and your pot. It gives the ingredients, the starting water, the finished volume, and whether it fits the pot.
- **Cook:** a step-by-step guide with timers, a ghost that reminds you about water top-ups and heat, and an extraction progress view. Record the result and the app proposes updated values for the owner to approve.
- **Bowl:** choose Regular (0.8%-1.2%), Firm (1.2%-1.5%), or Strong (1.5%-2.0%). Tare goes first, then broth, then required oil. Tare and oil are shown in waves (1 wave = 5 ml). Taste once on a seven-level scale and top up at most once. Gold means the expected range fits the chosen band; green appears only at the 2.0% warning line.
- **Chashu:** pork, chicken, and beef; nibuta, low-temperature, and yakibuta. Heating time comes from thickness and the confirmed region. Beef supports intact roast style and full-heating style.
- **Recipe Book:** build tare on the magic circle, summon it into the Bowl, and keep broth, oil, session, tools, and chashu pages. Export as text or an image.
- **Guests:** noodles, chashu, seasoned egg and nori arrive in Halloween costumes.
- Japanese and English. Metric and US units. A plain theme removes the costume.

The app makes no health or nutrition claims. A test checks every string.

## Costume and function
Every Halloween effect does a job.

| Effect | Function |
|---|---|
| Cauldron (one shared picture so far, not yet one per witch) | Shows that an extraction is running |
| Ghost watching the pot | Reminders: water top-up, heat, when to stop topping up |
| Bones turn whiter and emptier | Extraction progress |
| Tare magic circle | Salt-share furnace, 39 sweet beads, extract crests, strength frame and Summon |
| Gold or poisonous green glow | Expected range inside the chosen strength band, or the 2.0% warning (green is used for nothing else) |
| Witches cast a combined spell | Combo selection |
| Toppings in costumes | Topping tips and the chashu guide |
| The Recipe Book is a spell book | Saved pages and records |

## Run it
```
npm install
npm run dev      # http://localhost:5173
npm test         # engine, property tests, render checks
npm run build    # static files in dist/
```

## How Kiro was used
- `.kiro/steering/` holds the fixed rules (tare never goes in the pot, one taste and one top-up, no health claims, no brand names, pork heating rules) and the stack conventions.
- `.kiro/specs/` holds the specs. Each requirement quotes the brief by section number, so a reviewer can check every number. Values that are not in the brief are marked "owner review".
- `.kiro/specs/review-fixes/tasks.md` tracks the fix requests from an independent review, and what was done for each.

## Safety rules the tests protect
- Strength bands are fixed: Regular 0.8%-1.2%, Firm 1.2%-1.5%, Strong 1.5%-2.0%. A top-up is rounded to half waves and cut so the upper estimate never reaches the 2.0% warning line.
- After the taste check the bowl is locked. Only "New bowl" starts again, and the lock survives tab changes and reloads.
- Pork, chicken, and beef use their own regional rules. Only confirmed US intact roast-style beef can use its table-A line below 60°C.
- Pressure cooker: never above the maker's maximum line, never opened under pressure. Shown in the plan and in the cooking guide.
- Backup files are checked field by field. A bad file changes nothing. The region is never saved.

## Not done, or placeholders
- Witch dialogue is a placeholder. The owner writes the real lines.
- The six witches use the owner's final art. The costumed topping guests still use placeholder SVGs.
- Values marked "owner review" in the code (brief section 15) wait for the owner: the acid guide, ingredient table, tare densities, chicken paitan standard, broth salinity, method/time table, region list, default-tare details, and salt defaults. Also the egg boil time, the thick-piece threshold, and the pot fill fractions.
- Some regional rolled-pork rules still need owner review; the app uses the documented conservative line and shows a notice.
- The extraction picture runs on time, not on finished volume and yield.

## Deploy
`.github/workflows/pages.yml` builds and deploys to GitHub Pages on every push to `main`. The owner decides when to merge.

Heating rules change. Local rules come first.
