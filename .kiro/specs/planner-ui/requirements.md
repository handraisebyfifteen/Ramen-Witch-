# Planner and bowl UI: requirements

Scope of this iteration: single soup only (combos come later). Two screens, Japanese and English, metric and US units, phone-first.

## R1 Plan screen
1. User picks one witch's soup, richness (chicken paitan and pork only), number of bowls, broth per bowl (300-400 ml, default 350), and pot (type, diameter, depth).
2. The app shows finished soup volume, ingredient amount, starting water, and whether the pot fits (else suggests two batches or a larger pot).
3. Bone soups: starting water is 2 x bones; text says to add water until the ingredients are just covered.
4. Core tip from brief section 13 is shown.

## R2 Bowl screen
1. User picks tare type (shoyu/shio/miso), enters tare salinity (%), picks the soup, and sets bowl size.
2. The app shows the first cast in waves (ml and g small). Order shown: tare into the bowl first, then soup.
3. After tasting, the user picks one of five levels once. The app shows one top-up (or none for level 5), a capped notice when cut, and the check-tare-page notice for levels 1 and 2. No further top-up control appears.
4. The bowl glows gold when the estimated salinity is within 0.8%-1.2%, poisonous green otherwise. Green is used for nothing else.

## R3 Settings
Language (ja/en), units (metric/US), persisted in localStorage.
