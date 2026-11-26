# Tare magic circle and summon: requirements

Sources, in order: `.kiro/specs/brief-v2-6/decisions.md` (2026-11-24/26), brief v3.0 sections 6.1-6.5, 6.8, 6.9, approved prototype, owner sketch. Owner authorization to build: 2026-11-26.

## R1 Recipe Book and data
1. [Brief 10] "Tare pages: the magic circle; each ingredient with its weight, its labeled salt, its roles, and its crest; calculated tare salinity; how many points one wave raises a bowl." The circle is shown on saved tare pages and while a new tare is built.
2. `TarePage.ingredients` adds optional `roles` (`salt`, `sweet`, `extract`, multiple allowed), `crest` (`glutamate`, `inosinate`, `guanylate`, `succinate`, `acid`, `unknown`) and `color`. Existing `name`, `grams`, `saltPct` remain the only inputs to `tarePageSalinity`; the circle does not calculate salinity independently.
3. [Brief 6.5] Old ingredients without these fields are filled by generic-name matching against the section 6.5 table. Unmatched names become `extract` with an `unknown` nameless crest. Existing browser data and backup v1 remain readable.
4. [Brief 6.5] Custom ingredients allow any combination of roles and a crest for extract. The app never says an ingredient is wrong. `MSG` and dashi-pack settings, salt-label conversion and photo OCR remain unbuilt.
5. Backup import/export validates and preserves optional roles, crest and color; a new-page round trip is exact, and old pages migrate. Localized text/image export includes roles and crest without changing salinity values.

## R2 Pure circle state and geometry
1. A pure engine module owns core resolution, inferred ingredients, completeness and SVG geometry. No React, DOM, timer or storage dependency.
2. [Brief 6.3] Complete = salt + sweet + at least one extract. Sweet is required. Incomplete remains usable and is never a warning. Salinity is the only judged value.
3. [Brief 6.3] Named crests: glutamate, inosinate, guanylate, succinate; acid and unknown are descriptive. Unknown counts as extract but not the umami pair. Umami pair = glutamate plus inosinate or guanylate; recommended only.
4. [Brief 4, 6.2] Paired broth crests are present from the start: chicken/pork/katsuobushi/niboshi = inosinate, kombu = glutamate, shellfish = succinate. They count as an extract contribution for completeness (implementation interpretation, owner review) but not as tare ingredients.
5. [Brief 6.3] Acid raises a descriptive glow value. Missing acid does not produce a warning or witch comment.

## R3 Core and one-core rules
1. [Brief 6.4] Shoyu core = original upright pentagram, point up; shio = Seed of Life; miso = traditional continuous triquetra, never a triskele.
2. [Owner 2026-11-26] One tare has one core. Shoyu and shio never take miso. If miso is placed, the tare resolves to miso. Soy sauce placed in shio resolves it to shoyu. Salt placed in shoyu leaves shoyu and gets no crest. Soy sauce or salt placed in miso becomes an extract crest around the triquetra (soy = glutamate; plain salt = unknown).
3. [Owner 2026-11-26] Shio extract is the star: Seed of Life grows toward Flower of Life as extract contributions are added. Shoyu/miso keep their figure while crests sit around them. Implementation choice (not a product number): shio draws 7 circles plus two per extract contribution, capped at the standard 19-circle Flower-of-Life layout.
4. The core is outside rotating groups. [Owner 2026-11-24] It never rotates, shakes or changes size; glow may strengthen.
5. [Brief 11 rule 14] Never render an inverted pentagram, lone hexagram, triskele or interlocked triangles.

## R4 Rings, beads and crests
1. [Brief 6.4] Outer ring is the chosen strength: Regular small, Firm medium, Strong large. It is drawn first.
2. [Owner 2026-11-24] Inner sweet ring is one slightly thick band with exactly 39 icon beads. Bead count is decorative, not quantity. One sweetener repeats; multiple sweeteners cycle in fixed order. With two sweeteners the unavoidable same-type join is at the bottom.
3. Sweet icons: mirin = rice ear, honey = bee, white sugar = sugar pot; other = plain placeholder. Ingredient colors include honey gold, mirin burgundy, sake/salt white. No green circle element.
4. [Owner 2026-11-26] Each extract contribution is exactly two equal-size icons opposite each other between the rings. All extract icons are larger than sweet beads. With N contributions the 2N icons are evenly spaced (3 contributions = six icons, 60° apart). Plain placeholder art identifies crest type.
5. Mirin/honey/unrefined sweeteners are both sweet and extract; white sugar is sweet only; plain table salt is salt only, except its special unknown crest around a miso core.
6. Idle rotation is clockwise: sweet 30 seconds/revolution; extract 10 seconds/revolution. Core and outer ring are stationary.

## R5 Summon and navigation
1. A Summon button is on each saved tare page. [Brief 6.8] The witch of the paired broth chants; for a combo, the first selected broth is the primary caster (implementation choice, owner review).
2. Timed animation [owner 2026-11-24]: 0-2 s normal; 2-5 s ease to 3x; 5-8 s ease to 10x; 8-10 s stay at 10x while light charges. Never decelerate or stop.
3. At 10 s: one soft warm off-white/pale-gold veil (prototype start: max 58%, 1.2 s ease), one shock ring, gold/white particles, bowl pop. No repeated flash; no green.
4. `prefers-reduced-motion`: skip acceleration and veil; show the bowl and finish immediately.
5. After the reveal, set the same tare as current "Use in Bowl" and open the Bowl tab. Salinity remains sourced from `tarePageSalinity` and Bowl engine.
6. Summon is presentation only: it never changes the page's ingredients, power, roles or salinity.

## R6 Theme, accessibility and tests
1. Plain theme renders the circle information without costume animation/effects; no spinning symbols or reveal veil.
2. SVG has an accessible name and text summary. Decorative repeated icons have no repeated accessible labels.
3. Tests required by owner: 39 beads; two opposite icons per extract; even spacing; all core-resolution rules; complete/incomplete; acid descriptive; adding/removing ingredients changes only corresponding geometry; render each core; backup round-trip/migration; reduced-motion direct finish; Summon selects tare and opens Bowl.
4. Browser check at 390 px: side panel and circle fit, idle rotations work, 10-second summon/reveal runs, Bowl opens with selected tare.
