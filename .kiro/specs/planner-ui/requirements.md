# Planner and bowl UI: requirements

Scope of this iteration: single soup only. Two screens, Japanese and English, metric and US units, phone-first. Quotes are from the brief.

## R1 Plan screen
1. [3.1] "Choose a witch (single soup) or a combination of witches (combo). For chicken paitan and pork bone soup, also choose a richness level." Shellfish also has a light level ([7.4] "Shellfish (asari, shell-on): 0.5 kg (light 0.3 kg)"), so the richness choice is shown for chicken paitan, pork (light/standard/rich) and shellfish (light/standard).
2. [3.2] "Enter the pot (type, diameter, depth or capacity) and the number of bowls." [7.1] "Broth per bowl: 300–400 ml".
3. [3.3] "The app calculates ingredients, starting water, expected finished soup, and a timeline."
4. [7.5] "If the request does not fit, suggest two batches or a larger pot." The check counts water plus ingredient volume.
5. [7.4] "Add water until the ingredients are just covered." shown for bone soups.
6. [11.5] Pressure cooker: the user enters the maker's maximum line; "never opened under pressure" is shown.
7. [13] Core tip: "Good soup means pulling everything out of the ingredients until they are spent. Want it richer? Put in more ingredients — the more you use, the richer the soup. Water plays a small part too: soft water suits kombu and bonito." Japanese: the text of the Japanese brief section 13.

## R2 Bowl screen
1. [6] "The app shows tare amounts as waves first ("2 waves of the shoyu wand"), with ml and g in small text." Waves are shown in half-wave steps only.
2. [6] "Tare goes into the bowl first." [11.1] "Tare is never added to the pot."
3. [11.3] "One taste, one top-up." Once a level is picked, the bowl is locked: inputs and level buttons are disabled. The only way out is "New bowl", labeled as starting again from the first cast.
4. [7.3] Level 1-2 notice, cap notice ("the witch says so"), and no further top-up control.
5. [6] "Gold glow = salinity in range. Poisonous green glow = out of range." [12] "Green is used for this warning only".
6. [16] Bowl size input accepts 250-450 g, the range the engine is tested for.

## R3 Settings
[13] Language (Japanese / English), units (metric / US customary), persisted in localStorage. Storage errors are caught and the defaults are used.
