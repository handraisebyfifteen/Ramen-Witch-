# Ramen Witch

Ramen Witch is a ramen broth simulator and cooking guide that runs in the browser and is built for phones. Six ingredient witches (katsuobushi, chicken, pork, kombu, shellfish and niboshi) plan the pot with you and guide the extraction step by step, bantering like a comedy troupe as they go. You build the tare on a magic circle, the broth witch summons the bowl, and the app keeps the salt inside the strength you chose. This is a Kiroween 2026 entry in the **Costume Contest** category: every Halloween costume in the app also does a real job.

**Live demo:** TBD

## How to use it
1. **Plan.** Pick a witch or a combo (Solo, Double or Coven Brew), the number of bowls and your pot. The app gives the ingredients, the starting water, the finished volume, and whether it all fits the pot.
2. **Cook.** Follow the witches' steps: timers, heat checks, and a ghost that reminds you when to top up the water and when to stop. Record the finished volume at the end.
3. **Build the tare.** In the Recipe Book, place salt, sweet and extract ingredients on the magic circle. The app works out the tare's salinity.
4. **Summon and season.** Press Summon. The broth witch chants, the circle turns, and the Bowl opens. Choose Regular, Firm or Strong. Tare goes into the bowl first, then the broth, then the oil, counted in waves of the wand (1 wave = 5 ml).
5. **Taste once.** Pick one of seven salt levels. The app gives at most one top-up, then locks the bowl. Everything is kept in the Witch's Recipe Book.

## Features
- **Plan:** single broths and combos, raisable ingredient amounts ("more ingredients make a richer soup"), pot fit, two-batch advice, and pressure-cooker limits.
- **Cook:** a step-by-step timeline with timers, ghost reminders and an extraction progress view. Three assist levels: Full, Standard and Minimal. Results feed proposed new values, which the owner approves.
- **Tare magic circle:** salt core, sweet beads and umami crests, a strength frame, and an animated summon.
- **Bowl:** Regular (0.8%-1.2%), Firm (1.2%-1.5%) or Strong (1.5%-2.0%). The expected salinity is shown as a range. Gold means the range fits the band; green appears only at the 2.0% warning line.
- **Chashu:** pork (cooked in the broth then in the tare, low-temperature or roasted) and roast beef (low-temperature or roasted). You weigh the meat; the heating time comes from the weight and the regional heating rule you confirm.
- **Recipe Book:** tare, broth, oil, session, tool and chashu pages. Export as text or an image. Backup files you save yourself.
- **Guests:** noodles, chashu, seasoned egg and nori arrive in Halloween costumes with topping tips.
- Japanese and English, metric and US units, and a plain theme that removes the costume.

### Costume and function
| Costume | Job |
|---|---|
| Six witches who talk | Step instructions, each line carrying one real cooking instruction |
| Cauldron | Shows that an extraction is running |
| Ghost watching the pot | Water top-up, heat, and when to stop topping up |
| Bones turning whiter and emptier | Extraction progress |
| Tare magic circle and summon | Salt share, sweet, umami crests, strength frame |
| Gold or poisonous green glow | Range inside the chosen band, or the 2.0% warning (green means nothing else) |
| Witches casting a combined spell | Combo selection |
| Toppings in costumes | Topping tips and the chashu guide |
| The Recipe Book is a spell book | Saved pages and records |

## How Kiro was used
The owner wrote a product brief (`docs/brief/`). Kiro turned it into specs and steering, then built the app task by task.

### Specs (`.kiro/specs/`)
Every requirement quotes the brief by section number, for example `[7.1]`, so a reviewer can check each number against the source. Values that are not in the brief are marked "owner review".

| Spec | What it covers |
|---|---|
| `calc-engine` | Units, salinity, first cast and top-up, batch and pot fit, chashu timing, and the property tests from brief section 16 |
| `planner-ui` | Plan and Bowl screens, settings, phone-first layout |
| `guide-and-book` | Combos, cooking guide, chashu, Recipe Book, guests, theme, backup file, witch art |
| `more-ingredients` | "More ingredients make a richer soup": raisable amounts, richness levels, the body note and next-time suggestion |
| `brief-v2-6` | Owner decisions recorded against brief v2.6 (`decisions.md`) |
| `brief-v3-0` | Strength bands, expected salinity range, the 2.0% warning, one taste and one top-up, broth salinity, oil |
| `magic-circle` | The tare magic circle: data, geometry, core rules, rings, beads and crests, summon, accessibility |
| `brief-v3-3` | The v3.3 changes: circle core size, shio sweet guide, blends with no fixed ratio, batch and cooling rules, oil, chicken and beef chashu |
| `bedrock-label-reader` | Salt-label conversion, optional photo reading with Amazon Bedrock, generic ingredient data, privacy and security |
| `review-fixes` | The fix requests from the independent review, and what was done for each |

### Steering (`.kiro/steering/`)
- `product.md`: the fixed rules that nothing overrides. Tare never goes in the pot. The strength bands are fixed. One taste, one top-up. Broth is refrigerated, never rested at room temperature. Pressure cooker limits. No health claims. No brand names. Regional meat heating rules. An upright pentagram. Photos only with consent.
- `tech.md`: the stack and the layout. Pure engine functions, data tables, i18n, and tests for every engine module.
- `review-from-claude.md`: review notes, loaded into every Kiro session (`inclusion: always`). Open items are fix requests that Kiro handles before new features.

### Hooks (`.kiro/hooks/`)
| Hook | When | Runs | Why |
|---|---|---|---|
| `test-after-task.json` | After each spec task (`PostTaskExec`) and when the agent stops (`Stop`) | `npm test` | No task ends with a red test. Failures go back to the agent. |
| `typecheck-on-save.json` | After a `.ts` or `.tsx` file is saved (`PostFileSave`) | `npx tsc --noEmit` | Strict types catch a broken engine contract at once. |
| `brand-and-health-guard.json` | After a file under `src/data/` or `src/i18n/` is saved | The guard tests: health words, the cooling rule, owner-review marks, dialogue rules | Text and tables are where a health claim or a room-temperature rest would slip in. |
| `brief-sync.json` | After `docs/brief/ramen-witch-brief.md` is saved | An agent prompt | Lists the requirements that quote a changed section, so no spec keeps an old number. |

The hooks were added in the final week, in Kiro's v1 hook format. Kiro file hooks fire on edits made through the agent, so brief updates go in through Kiro.

### The review loop
Kiro implemented the specs and tasks. Claude Code reviewed each change against the brief and wrote fix requests into `review-from-claude.md`. Kiro fixed them and tracked them in `review-fixes/tasks.md`. Owner decisions were recorded in the specs and steering, so both agents worked from the same rules.

Kiro credits ran out on 2026-11-28; the final week was implemented with Claude Code following the same Kiro specs and tasks.

## Optional: reading salt labels with AWS
Turning a food label into a salt % works in the browser: pick the label format (salt or sodium, per 100 g or per serving) and the app shows the formula and the result. You can also read the label from a photo with Amazon Bedrock (API Gateway, Lambda, Bedrock Converse). The app sends the photo only after you choose to and agree, and every value it reads is shown for you to confirm before it is used. To set up the AWS side, see [docs/deploy-aws.md](docs/deploy-aws.md).

## Privacy
- Local-first. Your recipes, records and settings stay in your browser, and the app works without an account. Backups are files you save where you like. The region is never included.
- Label photos are never stored: not in the browser, not on AWS, and not in logs. Each photo is discarded once it has been read.
- Shared exports never include personal or location information.

## No health claims
Ramen Witch talks about taste, never health. It makes no health or nutrition claims, and a test checks every string in both languages. The only value it judges is salinity, against the band you choose.

## Safety rules the tests protect
- The strength bands are fixed. A top-up is rounded to half waves and cut so the upper estimate never reaches the 2.0% warning line.
- After the taste check the bowl is locked. Only "New bowl" starts again, and the lock survives tab changes and reloads.
- Pork, chicken and beef follow their own regional rules. Only confirmed US intact roast-style beef can use its table-A line below 60°C.
- Broth, tare, oil and chashu are refrigerated and never left to rest at room temperature.
- Pressure cooker: never above the maker's maximum line, and never opened under pressure.
- A backup file is checked field by field. A bad file changes nothing.

## Run it
```
npm install
npm run dev      # http://localhost:5173
npm test         # engine, property tests, render checks
npm run build    # static files in dist/
```

GitHub Actions runs the tests and the build on every push to `main`. The owner starts each GitHub Pages deploy by hand.

## Not done yet
- The witch dialogue is a draft waiting for owner review (`src/i18n/witchLines.ts`).
- The costumed topping guests still use placeholder pictures.
- Values marked "owner review" in the code (brief section 15) are waiting for the owner.
- Some regional rolled-pork rules still need owner review. The app uses the stricter documented line and shows a notice.
- The extraction picture follows time, not the finished volume and yield.

## License
The source code is under the MIT License (see [LICENSE](LICENSE)).

The character art is not covered by the MIT License. The six witch illustrations in `art/`, and the copies built into the app, are © by fifteen, all rights reserved.

## Credits
- Concept, product brief and character art: by fifteen.
- Built with Kiro, then reviewed and finished with Claude Code.
- Uses React, Vite, TypeScript, Vitest and fast-check.

Heating rules change. Local rules come first.
