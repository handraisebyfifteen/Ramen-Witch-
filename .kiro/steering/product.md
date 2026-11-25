# Ramen Witch: product rules

Browser-only ramen soup simulator and cooking guide. No server. Data lives in the browser. Works on phones. Japanese and English.

The full brief is in `docs/brief/ramen-witch-brief.md` (English) and `docs/brief/ramen-witch-brief-ja.md` (Japanese), version 3.0. If this file and the brief disagree, the brief wins.

## Fixed rules (never overridden)
1. Tare is never added to the pot. Tare goes into the bowl first, then the broth, then the oil [brief 11 rule 1].
2. The strength bands are fixed: Regular 0.8%-1.2%, Firm 1.2%-1.5%, Strong 1.5%-2.0%. The only warning is 2.0% and above, shown in green; green is used for nothing else [brief 11 rules 2 and 13].
3. One taste, one top-up. Never suggest a second top-up [brief 11 rule 3].
4. Thin soup is fixed with more ingredients next time, not with more salt [brief 11 rule 4].
5. Leftover broth is cooled quickly and stored without tare. Reheat fully before serving. Fat rested overnight is rested in the fridge after quick cooling [brief 11 rule 5].
6. Pressure cooker: never above the maker's maximum line; never opened under pressure [brief 11 rule 6].
7. No health or nutrition claims. Naming what an ingredient is mainly made of (sugar, salt, glutamate, sodium on a label) is allowed because it explains taste. Salt with minerals is recommended for taste only [brief 11 rule 7].
8. No brand, product, or shop names. "J-style" is an allowed informal genre name. Name tools generically [brief 11 rule 8].
9. Store values in g, ml, and °C. Salinity is always computed in g. Convert units only at display time [brief 11 rule 9].
10. Shared exports never include personal or location information. Do not print the region [brief 11 rule 10].
11. Pork is never heated below the region's rule, and never below 60°C. Unknown region falls back to "Other" [brief 11 rule 11].
12. The app makes no judgment about MSG or dashi packs, for or against [brief 11 rule 12].
13. Salinity is the only judged value. Sweet, umami, acid, oil, body, and circle completeness are descriptive, never pass-or-fail [brief 11 rule 13].
14. The pentagram is always upright. Never use an inverted pentagram, a lone hexagram, a triskele (three arms spiralling from one center), or interlocked triangles [brief 11 rule 14 and 6.4].
15. A salt value read from a label photo is never used until the user confirms it. Label photos are never stored or sent anywhere [brief 11 rule 15].

## Conventions
- Green is used only for the 2.0% salinity warning. No green below 0.8%.
- Witches talk; every exchange carries one real cooking instruction.
- Tare and oil amounts are shown in waves first (1 wave = 5 ml), with ml and g small. Round to half waves. The planned cast uses nearest-half-wave when the range remains inside the strength band and rounds down at the upper edge (brief v3.0 6.9, 7.1).
- Initial values in the brief are marked for owner review. Keep them as named constants in data files, not inline in logic.
- Placeholder art and dialogue are allowed until the owner supplies them. Mark placeholders clearly.
