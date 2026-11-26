# Tare magic circle and summon: design

## Files
- `src/data/tareIngredients.ts`: generic ingredient definitions, aliases, roles, crests, colors and sweet icons.
- `src/engine/circle.ts`: pure inference, one-core resolution, completeness and geometry.
- `src/engine/circle.test.ts`: pure properties and exact geometry.
- `src/ui/MagicCircle.tsx`: SVG and summon state machine; no salinity calculation.
- `src/ui/BookView.tsx`: live draft side panel, saved circle, Summon button and Bowl navigation.
- `src/store/types.ts`, `src/engine/backup.ts`, `src/engine/exportText.ts`: optional ingredient metadata and migration.

## Pure model
`resolveCircle({ tareType, ingredients, strength, pairedSoups })` returns:
- effective core type and core figure;
- resolved ingredients (inferred optional metadata);
- `complete`, role presence, umami-pair and acid-glow booleans (descriptive only);
- 39 sweet bead points and ingredient/icon/color assignment;
- extract contributions and two opposite/evenly spaced icon points each;
- paired-broth crests;
- strength outer radius and shio circle count.

Coordinates use an SVG `viewBox="0 0 400 400"`. Center `(200,200)`. Inner ring radius 112. Extract band radius 145. Outer radii: Regular 170, Firm 180, Strong 190 (visual implementation values, not cooking values). First sweet-bead angle is half a step after 180°, putting an odd two-color join at the bottom.

## Core rendering
- Pentagram: generated from five points with first point at -90° and step order 0→2→4→1→3→0; cannot invert.
- Seed/Flower: center + six first-ring circles; two extra circles per extract contribution from a fixed 19-position hexagonal list.
- Triquetra: one custom continuous SVG path with three pointed leaves, styled with a contrasting under-stroke to show weaving. It is not a three-arm radial spiral.
- Core SVG group has no rotation/scale animation class.

## Summon state
`idle → summoning → reveal → done`. CSS keyframes encode integrated rotation at 0/2/5/8/10 seconds; extract angles are 3x. At 10 seconds React changes to `reveal`; after the 1.2-second veil, `onComplete` selects the tare and changes App tab. Reduced motion skips to `onComplete` after one rendered direct bowl reveal.

The prototype is reference only; it is never imported. Green is absent from all circle CSS.

## Migration
- `resolveIngredient` fills omitted metadata at read/render time.
- Backup parser emits resolved metadata for old rows; unknown names become extract/unknown.
- Current localStorage pages are enriched during store load.
- `effectiveTareType` is used for display and Bowl density. New/saved pages normalize type before storage.
