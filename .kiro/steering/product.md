# Ramen Witch: product rules

Browser-only ramen soup simulator and cooking guide. No server. Data lives in the browser. Works on phones. Japanese and English.

The full brief is in `docs/brief/ramen-witch-brief.md` (English) and `docs/brief/ramen-witch-brief-ja.md` (Japanese), version 2.7. If this file and the brief disagree, the brief wins, except for owner decisions recorded in the specs. One such decision: the top-up cap uses the broth's upper bound, not the lower bound in brief 7.3 step 4 (`.kiro/specs/brief-v2-6/decisions.md`).

## Fixed rules (never overridden)
1. Tare is never added to the pot. It goes into the bowl first, then the soup. Any recipe step that adds tare to the pot is rejected.
2. Finished salinity range is 0.8%-1.2%. Fixed.
3. One taste, one top-up. Never suggest a second top-up.
3a. Thin soup is fixed with more ingredients, never with more salt beyond the range (brief 11 rule 4).
4. Leftover soup is cooled quickly and stored without tare. Reheat fully before serving.
5. Pressure cooker: never above the maker's maximum line; never opened under pressure.
6. No health or nutrition claims anywhere. Naming what an ingredient is mainly made of (sugar, salt, glutamate, sodium on a label) is allowed, because it explains taste. Saying what an ingredient does to the body is not. This includes salt: salt with minerals is recommended for taste only (brief 11 rule 7).
7. No brand or product names. Name tools generically.
8. Store values in g, ml, and °C. Salinity is always computed in g. Convert units only at display time.
9. Exports never include personal or location information. Do not print the region name.
10. Pork is never heated below the region's rule, and never below 60°C in any region. Unknown region falls back to "Other".
11. The app makes no judgment about MSG or dashi packs, for or against. Both choices get the same care (brief 11 rule 12).
12. Salinity is the only pass-or-fail value. Umami, sweetness, and acidity are never judged (brief 11 rule 13).
13. A salt value read from a label photo is never used until the user confirms it. Label photos are never stored or sent anywhere (brief 11 rule 14).

## Conventions
- Green is used only for the out-of-range salinity warning.
- Witches talk; every exchange carries one real cooking instruction.
- Tare amounts are shown in waves first (1 wave = 5 ml), with ml and g small. Round to half waves; the first cast rounds down.
- Initial values in the brief are marked for owner review. Keep them as named constants in data files, not inline in logic.
- Placeholder art and dialogue are allowed until the owner supplies them. Mark placeholders clearly.
