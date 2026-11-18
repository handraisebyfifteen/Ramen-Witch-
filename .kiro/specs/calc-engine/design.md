# Calculation engine: design

Pure TypeScript in `src/engine/`, tables in `src/data/`.

- `units.ts`: wave/tsp/tbsp/ml/g conversions, half-wave rounding, display unit conversion.
- `salinity.ts`: finished salinity, tare salinity, soup salinity ranges and combos, range check.
- `cast.ts`: first cast, top-up with cap, salt levels.
- `batch.ts`: bones, dashi water, kombu warnings.
- `pot.ts`: capacity, fill ranges.
- `chashu.ts`: thickness interpolation, regional rule, total time.
- `data/constants.ts`: densities, yields, per-liter table, salt scale. Marked for owner review.
- `data/regions.ts`: heating rules with source URL and checked date 2026-11-18.

Percent values are plain numbers (1.0 means 1.0%). Functions return result objects with explicit flags (`capped`, `outOfRange`, `checkTarePage`) or `{ ok: false, reason }` for not-calculated cases.

Decisions on gaps in the brief:
- Per-liter table values are used for batch; the Brix × 0.12 rule is a comparison only.
- Combo volume split defaults to equal parts.
- Single-value soup salinity is a range with equal bounds.
