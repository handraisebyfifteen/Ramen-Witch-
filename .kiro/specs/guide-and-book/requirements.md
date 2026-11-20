# Combos, cooking guide, chashu, Recipe Book, guests, settings: requirements

Quotes are from the brief (section in brackets). "Not in brief, owner review" marks values I chose.

## R1 Combos
1. [5] "A combo is a 'combined spell' of two or more witches." "Combo naming: Solo Brew (1 witch), Double Brew (2), Coven Brew (3 or more)."
2. [5] "Kombu (glutamate) + any other witch... umami synergy. Strong combo." "Any combo without Kombu... layered aroma and body. Lighter combo."
3. [5] "A combo can be made in two places: blending finished soups, or diluting the tare with a second extraction. Both count." The plan page says so.
4. [5] "Example ratio shown as a tip, not a rule: animal soup (chilled, fat removed) to seafood soup at 3 : 1 by volume, reheated before serving."
5. [7.2] Combo salinity is the volume-weighted average (R2.6 of calc-engine). The default split of the finished volume is equal parts (not in brief, owner review); the user can change shares.
6. [7.4] Kombu per liter: "10 g in a combo, 20 g solo"; warning "above 20 g/L in a combo and above 30 g/L solo".

## R2 Cooking guide (timeline, timers, ghost, extraction progress)
1. [3.4] "The witches guide the cooking step by step (timers, temperature checks, water top-ups, and when to stop topping up)."
2. [7.4] Method and time table (katsuobushi about 85°C thin 1-2 min / thick-cut 10-15 min; chicken chintan about 85°C 4 h; paitan rolling boil 6 h; pork blanch 10-20 min then rolling boil 8 h; kombu 60°C 1 h; shellfish 10 min after opening, hold 80-85°C; niboshi remove heads and guts, soak 30 min, simmer 5 min). Single values inside a range (katsuobushi thin 2 min, thick 12 min, pork blanch 15 min) are not in brief, owner review.
3. [7.4] "Paitan and tonkotsu: keep the water level with top-ups for the first half. Then stop topping up and reduce to the planned finished volume." The timeline stops top-up steps at half the time and adds a "stop topping up" step.
4. [12] "A ghost keeps watch over the pot: Long-simmer reminders: water top-up, heat level, when to stop topping up." In the plain theme the reminder text stays; only the ghost icon is hidden.
5. [12] "Bones turn whiter and emptier as extraction proceeds: Shows extraction progress from finished volume and yield." Progress here is time-based (completed timers over total); a percentage is always shown as text. Using finished volume and yield for the picture is not done yet.
6. [13] Assist level: "Full (all witches talk, every step checked), Standard (key points only), Minimal (timeline and numbers; the leader's one line only)."
7. [4] "Every exchange must deliver one real cooking instruction." The witch lines are placeholders; the owner will write the real dialogue.
8. [11.4] "Leftover soup is cooled quickly and stored without tare. Reheat fully before serving." shown on completion.
9. [3.5] "The user records the finished soup volume and the actual water used. Brix is an optional entry." [13] "Water type is recorded per session (tap, soft mineral, hard mineral, filtered; optional hardness). It is not used in calculations."
10. [7.4] "Recorded results are compared with expected values, and the app proposes an updated value for the owner to approve." Approved values replace the initial value in later plans.
11. [7.4] "Rough guide: kg of bones per finished liter ≈ Brix × 0.12 (observed range 0.10–0.14). Brix is never required." Shown as a comparison only.

## R3 Chashu
1. [8] "Three methods: nibuta (braised), low-temperature (water bath), and yakibuta (oven or direct fire)."
2. [8.1] Thickness inputs and table (calc-engine R5). "Input: shape (block or roll), thickness of the thinnest direction in cm, and whether the meat starts from the fridge." The table is for fridge-cold meat; the UI notes that room-temperature meat is faster (not in brief, owner review).
3. [13] "Region: used only for the pork heating rule. The first guess comes from the browser language; the user confirms it the first time the chashu guide opens."
4. [8.2] "The app tells users that rules can change and that local rules come first."
5. [8.3] Nibuta: "simmer in liquid at 85-95°C. The app asks for one thermometer check on thick pieces." "Thick" is 3 cm and up (not in brief, owner review). "The braising liquid can be saved as a tare page: the user enters its ingredients and its final weight, and the app calculates its salinity."
6. [8.3] Low-temperature: "A circulating water bath is needed; without one the app recommends the braise or the oven."
7. [8.3] Yakibuta: "the app does not calculate a time. It shows the region's lines and asks for thermometer readings. The chashu is done when any one line is met."
8. [8.4] "A core thermometer is required for the water bath and for yakibuta."
9. [8.2] Rolled: Australia 75°C. Owner decision 2026-11-18: other regions use the highest-temperature line of their own table and show a notice that no rolled rule is on file (see review-fixes item 13).

## R4 Recipe Book
1. [10] "Tare pages (one per wand): ingredients with their labeled salt, calculated salinity (the wand's power), and how many points one wave raises a bowl."
2. [10] "Soup pages... The app ships with one default page per soup; the user can copy and edit."
3. [10] "Session records: date, soup, pot, planned and actual finished volume, water used, optional Brix, the salt level picked at the taste check, and whether a top-up was cast."
4. [10] "Tools page: the user's spoons, ladle (staff) volume, and pots." [6] "A ladle is a 'staff'. The user registers its volume once in the Recipe Book."
5. [10] "Chashu pages: method, shape, thickness, target line, and time."
6. [10] "Pages and records can be exported as text or an image." [11.9] "Shared exports never include personal or location information. The region name is not printed on exports." Export text prints no region and no name of the user.
7. [4] Data is stored in the browser only (localStorage); storage errors fall back to defaults. [1] "No server."

## R5 Guests
[9] Chashu (mummy), seasoned egg (jack-o'-lantern), nori (bat), noodles (ghost). "One still picture each. No dialogue in this release." "Noodles: store-bought dried noodles, cooked according to the package. One fallback tip: spaghetti boiled with baking soda." "Seasoned egg and nori: a short tip card only. No calculation." The egg boil time is a placeholder (not in brief, owner review); the pictures are placeholder SVG.

## R6 Settings and theme
[13] Language, units, region, assist level, theme (Halloween costume / plain). [12] "The costume is removable: a setting switches to a plain theme". [12] "Green is reserved for the salinity warning."

## R7 Delivery
[1] "The hackathon needs a public URL." A GitHub Pages workflow is included (`.github/workflows/pages.yml`). It deploys only after the owner pushes to `main` and enables Pages.

## R8 Backup file
Not in the brief. Owner decision 2026-11-18: back up by a file the user saves where they choose, with no cloud login.
1. [1] "No server. Data is stored in the browser only." The app only writes and reads a JSON file. Nothing is uploaded. On phones the share sheet is used when available; otherwise the file downloads.
2. [11.9] "Shared exports never include personal or location information. The region name is not printed on exports." The backup never contains the region, and import never changes it.
3. Import is all-or-nothing. The file is checked field by field (types, ranges, enums, unique ids, override keys, size limit); unknown fields are dropped; a bad file changes nothing and the app says why. The user confirms before anything is replaced.
4. [11.3] Import never touches the bowl in progress, so it cannot undo the one-taste lock. The running cook is also left alone.

## R9 Witch art (owner request 2026-11-20)
1. [4] "Each witch is one extraction method, one personality, and one job in the app. All designs are original characters." The owner's final art in `art/witches/web/` is used: six witches and one group image. Roles follow the roster sheet: katsuobushi leader, chicken mood maker, pork runs wild, kombu laid-back, shellfish sensible, niboshi contrary.
2. Plan: six character cards (upper body, `object-fit: cover`, `object-position: top`); the selected witches are highlighted; a combo shows the selected witches side by side; the group image is the header. Chicken keeps its chintan or paitan choice.
3. Cook: the witch whose soup is being cooked is shown with her line in a speech bubble (Full assist). Standard shows her picture only. Minimal shows only the leader with `leaderLine` on the last step. The ghost and the cauldron stay.
4. Bowl: only the leader (katsuobushi) speaks. [12] "Green is reserved for the salinity warning." This applies to UI colours (buttons, glows, borders, text), not to character art, so the kombu witch's green robe stays. She never appears on the bowl screen, and no UI element takes her green.
5. [12] "The costume is removable: a setting switches to a plain theme". In the plain theme no character image and no group image is rendered on any screen; the lines show as text with the witch's name.
6. [4] "All lines are original." The lines stay placeholders (`data-placeholder="true"`). The owner writes the dialogue.
7. Technical: only `art/witches/web/` is imported (hashed names under `/assets/`, cached cache-first by the service worker). Every image has width, height and alt text (ja and en). The images stay under 600 KB in `dist/`. `scripts/checkDist.mjs` (run in CI after the build) fails when a copy of a file from `original/` or `cutout/` is in `dist/`, when `sw.js` keeps `__BUILD_ID__`, or when the images pass 600 KB.

## R10 Bowl instruction: warm the bowl
Not in the brief. Owner request 2026-11-20 (owner review): "Warm the bowl first, then pour out the water." It comes before the brief's order [6] "Tare goes into the bowl first." and [11.1] "Tare is never added to the pot." Pouring the water out matters: water left in the bowl would dilute the broth and shift the salinity.
