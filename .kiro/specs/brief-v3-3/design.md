# Brief v3.3 design

- Circle: optional `carrierLiquidMl` on tare ingredient. `circle.ts` returns salt share, clamped core scale, sweet ratio/guide. SVG scales core group only; owner-stationary rule means scale is static per recipe, never animated.
- Settings: `useUmamiProducts: boolean`, default true. Ingredient side panel offers generic quick-add choices filtered by setting; manual custom ingredients remain allowed.
- Advanced batch: pure `advancedBatch.ts` for reverse schedules, niboshi total/stages, cooling and kombu replacements. Timeline uses selected options stored in PlanState.
- Chashu: add `Meat = pork|chicken|beef`, `BeefStyle = roast|full`; region tables in data and one selector in engine. Existing thickness heat-up is shared.
- Book/session: extend ChashuPage and Tools with optional fields for backward compatibility; backup parser migrates old pages to pork.
- No terminology rename, salt-label conversion, OCR, packet calculator, growing-with-use circle, or ouroboros.
