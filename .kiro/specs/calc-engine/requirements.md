# Calculation engine: requirements

Each requirement quotes the brief (section number in brackets). Values not in the brief are marked "not in brief, owner review".

## R1 Units
1. [6] "The wand is a measuring spoon. One wave = 1 teaspoon (5 ml). One tablespoon = 3 waves (15 ml)."
2. [7.1] "Volume is converted to grams with a density per tare type. The user never sees the density. Initial values, reviewed by the owner: shoyu 1.15, shio 1.10, miso 1.20 g/ml." and "Soup is treated as 1.00 g/ml."
3. [7.1] "Tare can be entered in waves, teaspoons, tablespoons, ml, or grams."
4. [6] "Amounts are rounded to half waves (2.5 ml). The first cast is rounded down."
5. [11.8] "Internal values are stored in g, ml, and °C. Salinity is always calculated in g. Conversion happens only at display time." Display conversions (oz, lb, cup, °F) round-trip [16]: "Unit conversion round-trips do not change stored values." US cup = 236.588 ml, 1 oz = 28.3495 g, 1 lb = 453.592 g: not in brief, standard definitions.

## R2 Salinity
1. [7.1] "Finished salinity = (tare g × tare salinity + soup g × soup salinity) ÷ (tare g + soup g)."
2. [16] "Salinity is unchanged when soup and tare are scaled by the same factor (property-based test)." and "Salinity always rises when tare amount rises and soup amount is fixed."
3. [16] "Target salinity → tare amount → finished salinity returns the target (round-trip)." (Target to tare: tare g = bowl g × (target − soup) ÷ (tare − soup); derived from R2.1.)
4. [7.1] "Tare salinity = sum of (ingredient grams × labeled salt equivalent %) ÷ total tare grams." For a braising liquid, [8.3] "the user enters its ingredients and its final weight, and the app calculates its salinity": the final weight is the divisor.
5. [7.2] Soup salinity table: "Chicken, pork, kombu: 0%"; "Katsuobushi: 0.1%"; "Niboshi: 0.04% for every 10 g of niboshi per liter (0.2% at 50 g/L)"; "Shellfish: A range. Lower bound 0.1%. Upper bound = 0.88% × kg of shell-on clams per liter, never below 0.1% (0.44% at 0.5 kg/L, 0.26% at 0.3 kg/L)".
6. [7.2] "For a combo, use the volume-weighted average. For a range, average the lower bounds and the upper bounds separately."
7. [11.2] "The salinity range 0.8%–1.2% is fixed." [7.3] "Out of range: warning only (green glow). No automatic fix."

## R3 First cast and top-up
1. [7.3] "First cast. The app assumes the soup is at the upper bound of its salinity and aims at 1.0%. first tare g = bowl g × (1.0 − soup upper bound) ÷ (tare salinity − soup upper bound), where bowl g is tare + soup." Rounded down to half waves [6].
2. [16] "For any soup salinity inside its range, the first cast alone never gives more than 1.0%." and "A saltier soup never gets a larger first cast."
3. [7.3] "Top-up. The app raises the lower edge of the chosen band to 0.8%. top-up g = bowl g × D ÷ (tare salinity − band lower edge − D). Level 4: D = 0.3 (lower edge 0.5). Level 3: D = 0.6 (lower edge 0.2). Levels 1 and 2: D = 0.8 (lower edge 0)." Level 5 needs no top-up (not stated; follows from "Right 0.8%–1.2%").
4. [16] "For any salinity inside a band, any tare salinity from 5% to 25%, and any bowl from 250 g to 450 g, one top-up for that band lands between 0.8% and 1.2% (property-based test)." This holds for the formula. For the rounded cast shown to the user, see R3.7.
5. [7.3] "Cap. The finished salinity, calculated with the soup at the lower bound of its salinity, must never pass 1.2%. If a top-up would pass it, the top-up is cut to the cap and the witch says so." Owner decision 2026-11-18: cap at the soup's upper bound. The engine computes the cap with the soup at its **upper** bound. A cap that holds at the upper bound also holds at the lower bound, so the brief's rule still holds. cap g = (1.2 × bowl g − first tare g × tare % − soup g × soup high) ÷ (tare % − 1.2).
6. [11.3] "One taste, one top-up. The app never suggests a second top-up." The engine result has `secondTopUpAllowed: false`. [7.3] "One adjustment only. After the top-up the app does not ask again."
7. Rounding of the shown top-up (not in brief, owner review): cast ml = min(nearest half wave of the formula, half wave rounded down of the cap). Properties on this output: the finished salinity never passes 1.2% for any soup salinity in [low, high]. It reaches 0.8% unless the cast was capped or the miss is within one half-wave (2.5 ml of tare). Tolerance for owner review.
8. [7.3] "If the user picks level 1 or 2 after a first cast, the tare is far weaker than its page says. After the bowl, the app asks the user to check the tare page." Levels 1 and 2 "cannot be told apart by taste... are treated the same."
9. [tech.md] Impossible inputs (tare % at or below the soup's high bound, at or below 1.0% for the first cast, at or below 1.2% for the cap, or no positive denominator) return `{ ok: false, reason: 'not-calculated' }`.

## R4 Batch and pot
1. [7.4] "Starting water is 2 × the weight of the bones." "Finished volume for bone soups = bones ÷ (kg per liter)." [16] "Bones = kg per liter × liters, and the reverse returns the input (round-trip)." "A richer level never needs fewer bones for the same volume."
2. [7.4] Per-liter table: chicken chintan 0.71 kg; chicken paitan "light 0.55 kg / standard 0.8 kg / rich 1.0 kg"; pork "light 0.55 kg / standard 0.7 kg / rich 1.0 kg"; shellfish "0.5 kg (light 0.3 kg)"; niboshi 50 g; katsuobushi 40 g; kombu "10 g in a combo, 20 g solo".
3. [7.4] "Water for dashi = finished volume ÷ yield. Yields: katsuobushi 0.86, niboshi 0.90, kombu 0.88, shellfish 1.0 (initial value)."
4. [7.4] "The app warns above 20 g/L in a combo and above 30 g/L solo."
5. [7.5] "Capacity = π × (diameter ÷ 2)² × depth (cm in, ml out)." [16] "Pot output never exceeds the maximum fill for the pot type." Max fill per pot type (stock 0.8, regular 0.7, pressure 0.66): not in brief, owner review.
6. [11.5] "Pressure cooker: never above the manufacturer's maximum line." The pressure cooker takes the maker's line as input and never exceeds it or the capacity; 0.66 is only a default.
7. Pot fit counts water plus ingredient volume at 1 L per kg (not in brief, owner review). [7.4] "Bones are packed in pieces, so water fills the gaps. The actual water is usually more than 1 : 1."
8. [7.5] "If the request does not fit, suggest two batches or a larger pot."
9. [7.4] "Recorded results are compared with expected values, and the app proposes an updated value for the owner to approve."

## R5 Chashu
1. [8.1] Thickness table (1 cm: block 19, roll 11 ... 6.5 cm: block 330, roll 180; 7 cm: block "—", roll 210 minutes). "Between rows the app interpolates." (linear: not in brief, owner review)
2. [8.1] "Outside the table (under 1 cm, block over 6.5 cm, roll over 7 cm) the app does not calculate." [16] "Thickness outside the table returns 'not calculated', not a number." "A roll is never slower than a block of the same thickness."
3. [8.2] Region table, stored "as data with its source and the date it was checked (2026-11-18)". [8.4] "If no region is set, the app uses 'Other'." "A rolled chashu in Australia gets 75°C."
4. [8.2] "Where a region gives a stricter line for rolled roasts (Australia), the app uses it." Other regions: no rolled line was found in the sources that could be read, and none is invented. Owner decision 2026-11-18: for a rolled shape the app uses only the highest-temperature line of the region's own table (JP 75°C 60 s, UK 80°C 6 s, NZ 75°C 30 s, HK 75°C 30 s); a region with `rolledLines` (Australia, 75°C) uses them. Regions without `rolledLines` keep the rolled notice (`rolledNeedsOwnerReview`). Water bath and yakibuta use this same line set.
5. [8.3] "Bath temperature = target + 1°C. Total time = time from the table in 8.1 + hold time." "the app picks the lowest-temperature line of the region."
6. [8.4] "The app never shows a target below the selected region's rule, and never below 60°C in any region." "Hold time counts only after the core has reached the target temperature."
7. [8.3] Yakibuta: "The chashu is done when any one line is met."

## Owner review items (brief 15)
[15] "Initial values for the owner to review". Each is tagged in the code with `OWNER REVIEW (brief 15, item N)`, and a test checks the tags.
1. Upper limit 1.2%: `SALINITY_MAX` in `src/data/constants.ts`.
2. Tare densities (shoyu 1.15, shio 1.10, miso 1.20): `TARE_DENSITY` in `src/data/constants.ts`.
3. Chicken paitan "standard" (0.8 kg/L): `BONE_KG_PER_L` in `src/data/constants.ts`.
4. Soup salinity for niboshi and katsuobushi: `soupSalinityRange` in `src/engine/salinity.ts`.
5. Method and time table (7.4): `src/data/methods.ts`.
6. List of regions (8.2): `REGIONS` in `src/data/regions.ts`.
