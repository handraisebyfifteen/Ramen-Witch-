# More ingredients: tasks

- [x] 1. Engine: typed amounts (`amountG`, `amountsG`), `perL` and `typed` on the plan, katsuobushi salinity from the amount, `richness.ts` (level, expected Brix, thin suggestion)
- [x] 2. Store: `plan.amountsG`, session `body` and `usedPerL`, `planFromState` shared by Plan, Cook and Bowl; backup accepts the new fields and older backups
- [x] 3. Plan screen: core message, amount input, level, Brix, volume at level, thin suggestion
- [x] 4. Cook record: body note; Bowl: "salt is not richness" after level 5
- [x] 5. Core tip (en, ja), steering rule 3a, planner-ui R1.7
- [x] 6. Tests (brief 16)
- [ ] 7. Owner: the +20% step, the katsuobushi salinity model, the real witch line for "salt is not richness"
  - [x] The +20% step: decided by the owner (2026-11-26). Removed. After a "too thin" record, the plan card suggests going back to the recommended amount only when less was used (`.kiro/specs/brief-v2-6/decisions.md`).
  - [x] The katsuobushi salinity model: decided by the owner (2026-11-26). Lower bound 0.1%; upper bound 0.1% × g/L ÷ 40 above 40 g/L, never above 0.2%.
  - [ ] The real witch line for "salt is not richness": still open.
