# Planner and bowl UI: design

- `src/engine/plan.ts`: pure batch planning from soup, richness, bowls, bowl ml.
- `src/i18n/strings.ts`: ja/en dictionaries. Soup and level names come from data files.
- `src/ui/`: `App.tsx` (tabs, settings), `PlanView.tsx`, `BowlView.tsx`, `format.ts` (unit display).
- Stored and computed values are metric; `format.ts` converts only for display.
- Placeholder theme: night navy, soup gold, ghost white. No art assets yet.
