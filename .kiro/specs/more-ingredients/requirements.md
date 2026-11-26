# More ingredients make a richer soup: requirements

Brief v2.6 (`docs/brief/ramen-witch-brief.md`). Review item 21. Quotes give the section number. "Not in brief, owner review" marks values I chose.

## R1 Core message
1. [1] "Core message: more ingredients make a richer soup. The amounts in this app are starting points, not limits."
2. [7.4] "More ingredients = richer soup. This is the main message of the batch screen." The plan screen shows it above the results.
3. [13] Core tip, full text in both languages: "Good soup means pulling everything out of the ingredients until they are spent. Want it richer? Put in more ingredients — the more you use, the richer the soup. Water plays a small part too: soft water suits kombu and bonito."

## R2 Amounts the user can raise
1. [7.4] "The amounts below are starting points. The user can always add more, and the app never caps the amount of bones, niboshi, katsuobushi, or shellfish." The plan card for each of these soups has an amount input. It starts at the level's value (or an approved override), in kg or g (lb or oz in US units). Stored in g (brief 11 rule 9).
2. [7.4] "Above 'rich', the app keeps calculating and shows the expected finished volume for the larger amount. Bones are not a limit; only the pot is (section 7.5)." The card shows the amount per finished liter, the level (below light, light, standard, rich, above rich), the expected Brix for bone soups, and, for a typed bone amount, the finished volume and bowls at the chosen level (bones ÷ kg per liter, [7.4]).
3. [7.4] "Kombu is the one exception": kombu keeps its g/L input and its warning (20 g/L combo, 30 g/L solo). A typed total amount does not apply to kombu.
4. A typed amount is validated as finite and > 0, and nothing else. The 0.5x-2x range (`overrideInRange`) stays for approved proposals and backup files only.
5. [7.5] "When the user adds more ingredients, the pot check uses the new amount." Starting water (2 × bones, [7.4]) and pot space follow the typed amount.
6. [7.2] "When the user adds more niboshi, katsuobushi, or shellfish than the default, the soup salinity is recalculated from the actual amount, so the first cast gets smaller." Plan, Cook and Bowl use one shared plan (`store/planFromState.ts`), so the bowl screen uses the typed amounts.
   - Niboshi: 0.04% per 10 g/L [7.2]. Shellfish: 0.88% × kg/L, never below 0.1% [7.2].
   - Katsuobushi (owner decision 2026-11-26): a katsuobushi broth reads as mineral, not salty. The lower bound stays 0.1%; the upper bound grows above 40 g/L (0.1% × g/L ÷ 40) and never goes above 0.2%.
7. [7.4] "Rough guide: kg of bones per finished liter ≈ Brix × 0.12 (observed range 0.10–0.14). Brix is never required." Expected Brix = kg/L ÷ 0.12, shown as a guide only.

## R3 Body note and the next suggestion
1. [10] "Session records: ... and a body note (too thin / just right / too heavy)." Optional. Older records and backups without it still load.
2. [10] "When the body note is 'too thin', the next suggestion for that soup page is more ingredients per liter." [7.4] "In the Recipe Book, the witches suggest raising the amount next time when the user records 'too thin'." The record stores the amount used per finished liter. When the latest record for that soup is "too thin" and the amount used per liter was below the recommended amount (the level's value or the approved override), the plan card suggests going back to the recommended amount, with a button that sets it. At or above the recommended amount, no amount is suggested (owner decision 2026-11-26: the ingredients must stay just covered by the water, so the recommended amount is the practical maximum; the +20% step is removed). The suggestion is per soup key; soup pages do not drive plans yet.
3. [11 rule 4] "Thin soup is fixed with more ingredients, never with more salt beyond the range." No suggestion ever changes the tare.

## R4 Salt is not richness
[7.3] "Salt is not richness. If the soup tastes thin but the salt level is 'Right', the answer is more ingredients next time, not more tare. The witch says so after the taste check." After level 5, the leader says so on the bowl screen (placeholder line until the owner writes it; only the leader appears on the bowl screen, guide-and-book R9.4).

## R5 Tests
[16] "More ingredients for the same finished volume always means a richer level or higher expected Brix, never lower (property-based test)." [16] "No upper cap is applied to bones, niboshi, katsuobushi, or shellfish; only kombu triggers a warning." Tests use the values the user sees: the per-liter amount, the level and Brix on the plan card, and the first cast on the bowl screen.
