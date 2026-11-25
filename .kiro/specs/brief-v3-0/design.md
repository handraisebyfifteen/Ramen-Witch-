# Design: strength calculation and oil

- `src/data/strength.ts`: fixed bands, taste bands, warning line, display state.
- `src/engine/cast.ts`: planned first cast and one top-up. All shown amounts are half-wave values from the engine.
- `src/engine/salinity.ts`: expected range.
- `src/data/oils.ts`, `src/engine/oil.ts`: oil choices, guide and no-salinity invariant.
- `Settings.strength` selects the frame. A locked `BowlSnapshot` keeps its strength and expected range across tab changes/reloads.
- `OilPage` is part of the Recipe Book. Missing oil/strength fields in old backups migrate to empty oils/Regular.
- No magic-circle visual is built in this task.
