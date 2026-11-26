# Brief v3.0: strength calculation and oil

Source: `docs/brief/ramen-witch-brief.md`, version 3.0. This spec covers review items 27 and 28 only. The magic circle/summon, term rename, MSG setting, salt-label conversions, and label photo reading are not part of these tasks.

## R1 Strength bands and warning
1. [7.1] "Regular (default) 0.8%-1.2% / Small; Firm 1.2%-1.5% / Medium; Strong 1.5%-2.0% / Large; Warning 2.0% and above." These are fixed [11 rules 2, 13]. Strong's 2.0% endpoint is warning, so its safe upper endpoint is exclusive.
2. [13] "Strength: Regular (default) / Firm / Strong." It is persisted in settings and backups; old backups default to Regular.
3. [7.1] "The warning appears only at 2.0% and above" and "Below 0.8% there is no green warning." Green never blocks input.

## R2 Expected range and planned tare
1. [7.1] "Finished salinity = (tare g × tare salinity + broth g × broth salinity) ÷ (tare g + broth g)." Calculate with broth low and high; show "1.01%-1.10%, Regular" style output.
2. [7.1] "The plan is inside the frame when the whole range is inside the chosen band. If the range is wider than the band, the plan keeps the upper end at the band's upper edge, because salt cannot be removed."
3. Owner decision 2026-11-24: a ramen bowl never instructs a zero-wave first cast. If the broth upper estimate leaves no half-wave of room, the engine returns `no-room-for-tare`; the Bowl shows broth range + chosen band and lets the cook choose another broth combination/strength. The Plan never suggests less shellfish: without an inosinate broth it recommends chicken/pork/katsuobushi/niboshi, and kombu or MSG when glutamate is absent. Shellfish + shoyu gets a non-blocking shio-tare taste tip.
4. Owner decision 2026-11-24: a tare at or below the selected band lower edge returns `tare-too-weak` and tells the user to check its salt %.
5. Planning choice not in brief, owner review: before clamping to the feasible range, target the center of the chosen band at the average broth salinity. Round to the nearest half wave; if that would pass the upper edge, round down. If no half-wave can fit the whole range, prioritize the upper edge and show a plain note.
6. [7.1] Example formula checks: "350 g bowl, shoyu tare at 16%, chicken broth 0%-0.1%: 22 g ... 1.01%-1.10%; 28 g ... 1.28%-1.37%."

## R3 Taste and one top-up
1. [7.3] Seven levels: 1 under 0.1; 2 0.1-0.2; 3 0.2-0.5; 4 0.5-0.8; 5 0.8-1.2; 6 1.2-1.5; 7 1.5-2.0. Levels 1 and 2 share lower edge 0 for calculation.
2. [7.3] "If the level is below the chosen band, the app offers one top-up that raises the level's lower edge to the band's lower edge. top-up g = bowl g × D ÷ (tare salinity − level lower edge − D), where D = band lower edge − level lower edge."
3. [7.3] "The top-up is cut so that the upper estimate ... never reaches 2.0%." Displayed result is rounded to half waves and stays strictly below 2.0%. The cap is on total tare and depends on broth salinity, not first-cast rounding, so a saltier broth never receives more total tare. If broth already reaches 2.0%, top-up is zero and the warning remains.
4. [7.3, 11 rule 3] One adjustment only; level 1/2 asks the user to check the tare page.

## R4 Broth salinity and chintan heat
1. [7.2] Land animals 0%-0.1%; kombu 0.1%-0.2%; katsuobushi 0.1%-0.2%; niboshi 0.04% per 10 g/L; shellfish low 0.1%, high 0.88% × shell-on kg/L. Katsuobushi (owner decision 2026-11-26, replaces the review item 27 model): lower 0.1%; upper = 0.1% × g/L ÷ 40 above 40 g/L, never above 0.2%.
2. [7.4] Chicken chintan "About 85°C, 93°C at most; never a rolling boil."

## R5 Oil
1. [7.6, 11 rule 1] Oil is required, carries no salt, is outside the magic circle and is added after tare and broth. Changing oil cannot change salinity.
2. [7.6] Animal fat: chicken oil, pork fat. Aroma oil: scallion, chili, truffle. It need not match the broth.
3. [7.6] The `from today's broth` method is offered only when chicken or pork broth was made. The separate-render and 75°C methods remain visible on every cooking day.
4. [7.6] Amount "from 1 wave (5 ml) up to about half the tare amount", shown in waves, rounded to half waves. Guide only, never judged. If half the tare is under 5 ml, show one wave.
5. [7.6, 11 rule 5] On a chicken/pork cooking day: separate broth from solids, cool quickly, rest overnight in the fridge, use the set fat. Other methods: render separately; owner method 75°C.
6. [10] Oil pages store kind, method and amount per bowl, and participate in backup and localized text/image export.
7. The research note is not app text; no health or nutrition claims.
