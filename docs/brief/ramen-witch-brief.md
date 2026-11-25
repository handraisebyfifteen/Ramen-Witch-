# Ramen Witch — Product Brief (input for Kiro specs and steering)

Kiroween 2026 entry. Category: Costume Contest.
Version 3.0, rewritten 2026-11-23. This brief was written during the submission period. All code is to be built with Kiro from this brief.

Version 3.0 replaces the tare chapter. Everything said about the magic circle before 2026-11-22 was a provisional proposal. The owner defined the magic circle on 2026-11-22 and 2026-11-23, and this version is built on that definition. The v2.7 and v2.8 additions made in another session on 2026-11-23 (salt entry, core figures) are kept in 6.4 and 6.6.

Platform: a web app that runs in the browser and works on phones. No server. Data is stored in the browser only. The hackathon needs a public URL.

## 1. One-line concept
Ramen Witch is a ramen soup simulator and cooking guide. Six ingredient witches help the user extract a great broth: pull everything out of the ingredients until they are spent. The user builds a tare as a magic circle, the witch casts it, and a bowl of ramen is summoned.

Core message: more ingredients make a richer soup. The amounts in this app are starting points, not limits.

Terms (the app's screens must use these words exactly):
- Broth (dashi): what the witches extract in the pot. Low in salt: broths from land animals (chicken, pork, beef) are under 0.1%; seafood broths start at 0.1%–0.2%. It carries umami, aroma, and body.
- Tare: a seasoning, not a food. It is not made to be eaten on its own; it is completed by the broth. It carries most of the salt.
- Oil: fat or aroma oil added to the bowl as a finish. It carries no salt.
- Soup: broth + tare (+ oil) together in the bowl. Salinity is judged here and nowhere else.
- A finished bowl of ramen is tare + broth + oil. All three are required.
- Note for this brief: in sections 4–5 and 7.4–7.5, "soup" for what is in the pot means the broth.

## 2. Who it is for
- Home cooks who want to make ramen soup from scratch, in Japan and overseas.
- Small restaurants that want to plan batches (optional, same engine).

## 3. What the app does (core flow)
1. Choose a witch (single broth) or a combination of witches (combo). For chicken paitan and pork bone broth, also choose a richness level.
2. Enter the pot and the number of bowls. The app calculates ingredients, water, expected yield, and a timeline.
3. The witches guide the cooking step by step (timers, temperature checks, water top-ups, when to stop topping up).
4. The user records the finished broth volume and the water used. Brix is optional.
5. The user chooses the strength of the bowl: Regular, Firm, or Strong (section 7.1). This sets the outer frame of the magic circle.
6. The user builds the tare on the magic circle with the side panel (section 6). The app shows the expected salinity of the bowl as a range.
7. The user presses Summon. The witch of the paired broth chants, the circle animates, and the bowl appears on the circle (section 6.8).
8. In the real kitchen: tare into the bowl, broth, oil. The user tastes once, picks a salt level, and adds at most once more (section 7.3). Then noodles and toppings.
9. Optional: chashu (section 8).
10. Everything is kept in the Witch's Recipe Book.

Health and nutrition are not part of this product. The app makes no health or nutrition claims. It talks about taste only. The pork heating rules in section 8 are food-safety rules, not health claims.

## 4. The six witches
Each witch is one extraction method, one personality, and one job in the app. All designs are original characters.

| Witch | Personality | Extraction | Umami type | Job in the app |
|---|---|---|---|---|
| Katsuobushi (bonito flakes) | Strict leader, short commands | Added off the boil, pulled out quickly | Inosinate | Timeline and timers; gives the final scolding |
| Chicken bones | Cheerful mood-maker | Gentle simmer = chintan (clear); rolling boil = paitan (creamy) | Inosinate | Guide and encouragement; chintan/paitan switch |
| Pork bones | Loud, reckless | Blanch first, then long rolling boil | Inosinate | Heat level and water top-up moments; pushes "more bones, richer soup" |
| Kombu (kelp) | Sleepy, slow | Soak, low temperature, remove before boiling | Glutamate | Soaking and low-temperature watch; water type notes |
| Shellfish | Serious, speaks in numbers | Start from cold water, pull soon after shells open | Succinate | Measuring, finished volume, Recipe Book records |
| Niboshi (dried sardines) | Grumpy cynic | Remove heads and guts; bitter if overcooked | Inosinate | Prep warnings; the one-liner when salinity reaches the warning line |

- The witch of the paired broth is the one who casts the summon (section 6.8). Her broth's crest is engraved on the circle from the start.
- Dialogue rule: ensemble comedy. The reckless one pushes, others pile on or object, the sensible one states a fact, the leader ends it with an order. Every exchange must deliver one real cooking instruction. All lines are original. Japanese and English.
- There is no tare witch. The user builds the tare; the witch casts it.

## 5. Single broth and combos
- Single broth is the base case: one witch, one extraction.
- A combo is a "combined spell" of two or more witches.
  - Kombu (glutamate) + any other witch: umami synergy. Strong combo.
  - Any combo without Kombu: layered aroma and body. Lighter combo.
- Combo naming: Solo Brew (1 witch), Double Brew (2), Coven Brew (3 or more).
- A combo can be made by blending finished broths, or by diluting the tare with a second extraction. Both count.
- Example ratio shown as a tip, not a rule: animal broth (chilled, fat removed) to seafood broth at 3 : 1 by volume, reheated before serving.

## 6. The tare magic circle (owner's definition, 2026-11-22 / 23)

### 6.1 What a tare is
- A tare is a seasoning. It can be tasted alone, but it is not made to be eaten alone.
- The simplest and most beautiful circle is soy sauce : mirin : sake. Salt : sweet : extract.
- Three elements:

| Element | Role | Examples |
|---|---|---|
| Salt (the core) | The first and central element. Too strong and the tongue rejects it. Like a reactor, it must be controlled and balanced | Soy sauce, salt, sea salt, rock salt, miso, fish sauce, and regional salty seasonings |
| Sweet | Neutralizes the salt. It keeps the salt alive while firming up everything around it | Sugar, mirin, honey, brown sugar, and regional sweeteners |
| Extract | Decoration and technique: the rooms and the furniture | Sake, dashi packs, MSG, ponzu, and so on. Mirin is a sweetener and also a rice extract |

- Salt and sweet are the power. Extract is the technique. Salt and sweet alone are "a mountain hut with electricity"; extract turns it into rooms with furniture.
- Almost every ingredient carries extract. Only refined white sugar and plain table salt carry none.

### 6.2 Build order on screen
1. Outer ring = salinity. The user's chosen strength band (section 7.1) draws the outer ring first. Regular is a small circle, Firm is medium, Strong is large.
2. The core (the furnace) appears with a "boom" when a salt ingredient is placed. The inner ring, the sugar, then holds it under control.
3. Decoration begins: extract crests are engraved one by one, between the inner ring and the outer ring.
4. Everything inside is calculated back from the frame. When an extract that carries salt is added (ponzu, dashi packs), the core amount is reduced so the bowl stays inside the frame.
5. The broth's salt is counted from the start (under 0.1% for land animals, 0.1%–0.2% and up for seafood).

### 6.3 Rules of the circle
- Complete = salt + sweet + at least one extract.
- Sweet is required, with no exception. A tare without sweetener is never shown as complete.
  - Guide amount: the sweetener is 20%–40% of the volume of the salt core liquid, before diluting. Liquid sweeteners in ml, solid or thick ones in g, against the ml of the core. Owner's examples: 360 g of honey for 1800 ml of soy sauce is 20%; soy sauce : mirin = 4 : 1 is 25%; 3 : 1 is 33%.
  - At 20% the tare is not sweet; the sweetener gives a clean, sharp finish. Sweetness itself comes higher in the band.
  - Sweet is a role. Any sweetener fills it, and the choice differs by region and by cook. The app does not rank them.
  - The band is a guide, not a check. The app does not block amounts outside it.
- Umami appears as crests engraved on the circle by the chosen ingredients (for example, an inosinate crest). Four named crests: glutamate, inosinate, guanylate, succinate.
- The umami pair (glutamate + inosinate or guanylate) is recommended, not required.
- Acid (vinegar, ponzu, citrus, ume: things that taste sour) is recommended, not required. A little acid makes the circle's light stronger. Without acid the circle still lights normally, and no witch comments on it. Guide: 1–3 ml of vinegar per bowl (section 7.1). Umami acids such as succinate are extract crests, not acid.
- The size of the circle shows the total power.
- An incomplete tare can still be used. The circle is shown incomplete; it is not a warning.
- Salinity is the only value with a judgment (section 7.3). Sweet, umami, and acid are never judged.

### 6.4 How the circle looks (owner, 2026-11-23)
Layout: a double ring around the core.
- Center: the salt core (the furnace). Its figure depends on the tare (table below).
- Inner ring: sugar (the sweet). A band, slightly thicker than the other lines. The icons of the sweeteners used (mirin, honey, sugar, and so on) are repeated all around the band, like beads. This is a pattern: the number of beads does not show the amount (the 20%-40% guide does that).
- Outer ring: salinity. It is the frame set by the chosen strength (6.2, 7.1).
- Between the two rings: the extract crests. They are larger than the sweetener icons, and all the same size.
- Owner's sketch (2026-11-23): `docs/brief/magic-circle-sketch.jpg` in the repository.

Each salt core starts as its own figure. Placing ingredients changes the circle.

| Tare | Core figure | Why |
|---|---|---|
| Shoyu | Pentagram, point up. Starts simple | The seasoning itself is the star. Extract and sweet support it from around the core |
| Shio | Seed of Life (seven circles). Grows toward the Flower of Life as ingredients are placed | The broth, extract, and sweet are the stars; the salt dissolves into them and supports them. The counterpart to shoyu |
| Miso | Triquetra | The seasoning itself is the star. A little soy sauce or salt is added when the salt is short |

- The triquetra is the traditional form: three pointed leaves woven from one continuous line that crosses over and under itself. It is never drawn as three arms spiralling out from one center (a triskele).

What placing an ingredient changes (this release):

| Placed | Change |
|---|---|
| Sweet | The inner ring (a slightly thick circle) appears around the core, and the sweetener is engraved on it as an icon-like crest (mirin, honey, sugar) |
| Extract | A crest is added between the two rings. Its decoration depends on the ingredient (example: clam adds the succinate crest) |
| Vinegar | The circle glows brighter. Recommended, never required |

Colors (owner): each ingredient has its own color. Honey is gold, mirin is burgundy, sake and salt are white.

Design rules:
- The figures are a starting point only. Every symbol is redrawn as Ramen Witch's own crest and is not copied from any existing design.
- Never use: an inverted pentagram, a lone hexagram, three arms spiralling from one center, interlocked triangles.
- Before release, every final symbol is checked again for religious, political, or hate-symbol use.

Proposals waiting for the owner's decision (build as plain placeholders until decided):
- The icon for each sweetener on the inner ring.
- Extract crests built from two parts: the outer frame shows where the ingredient comes from (sea, mountain and field, fermented, meat and bone), and the mark inside shows the umami type (glutamate, inosinate, guanylate, succinate, unknown).
- Two or more salt cores in one tare: how the figures combine.

Not in this release: circles that grow or evolve with use, and the ouroboros (its role is open: the sweet ring, a mark for a tare that is topped up and kept going, or the mark of a complete circle).

### 6.5 Ingredients
Initial table (generic names only). "Extract" lists the crest it engraves.

| Ingredient | Salt | Sweet | Extract (crest) |
|---|---|---|---|
| Table salt | yes | | |
| Sea salt, rock salt | yes | | yes |
| Soy sauce | yes | | yes (glutamate) |
| Miso | yes | | yes (glutamate) |
| Fish sauce | yes | | yes (glutamate) |
| White sugar | | yes | |
| Mirin | | yes | yes (rice) |
| Honey, brown sugar, and other unrefined sweeteners | | yes | yes |
| Sake | | | yes (succinate) |
| Kombu, MSG | | | yes (glutamate) |
| Katsuobushi, niboshi | | | yes (inosinate) |
| Dried shiitake and other dried mushrooms | | | yes (guanylate) |
| Clam stock | | | yes (succinate) |
| Ponzu, vinegar, citrus, ume | small (by label) | | yes (acid) |
| Dashi pack | small (by label) | | yes (what it contains) |

- Ingredients not in the table can always be placed. The user enters a name, picks its roles (salt / sweet / extract, more than one allowed), enters its salt % from the label (0 if there is no label), and, for extract, picks a crest: glutamate, inosinate, guanylate, succinate, or unknown.
- "Unknown" engraves a nameless crest. It counts as an extract for completing the circle, but not for the umami pair. The app never says an ingredient is wrong.
- Aroma oil is not a tare ingredient. It belongs to the oil (section 7.6).
- How salt is entered for miso, pastes, and salt: section 6.6.
- The owner's seasoned soy sauce and seasoned salt are composite products that most users cannot get. Default pages are rebuilt with plain soy sauce and plain salt, with extracts added as separate ingredients.

MSG and dashi packs:
- The app makes no judgment about them. A setting lets the user choose "do not use".
- With "do not use", the side panel offers dried ingredients instead (dried vegetables, dried mushrooms, kombu, other dried goods, as in shojin dashi). The app says once, in one line, that this takes more ingredients and costs more.

### 6.6 Entering salt (miso, pastes, and salt; from v2.7)
Salinity is the only judged value, so the app asks for salt first for the ingredients whose salt varies most from product to product.

- Miso and paste seasonings (miso, chili bean paste, fermented chili paste, and the like): the salt value is the first entry when the user places one on the circle. It cannot be placed without it.
- Salt: the first question is which salt.

| Choice | Initial salt content | Notes |
|---|---|---|
| Salt with minerals (sea salt, natural or handmade salt) — recommended | 95% | Mineral salts often run about 92%–96% |
| Plain salt | 99% | Refined table salt |
| Seasoned salt | From the label (example: 81%) | Composite ingredient; no initial value can be guessed |

  - The label value always replaces the initial value. The initial value is used only when the user has no label.
  - Salt with minerals is recommended because of taste. The app gives no health reason (rule 7).
- Label formats. The user picks how the label states salt:
  - Salt equivalent (Japan: 食塩相当量; EU: "Salt"), in g per 100 g. That number is the salt %.
  - Sodium (US and others), in mg. Salt g = sodium g × 2.54. The app converts automatically.
  - Per serving instead of per 100 g: the user also enters the serving size in g. Salt % = salt g ÷ serving g × 100.
- Reading a label from a photo (method decided: in-browser text recognition):
  - Text recognition runs inside the browser with an open-source library (for example Tesseract.js). No server.
  - The photo never leaves the device and is not saved.
  - The value read is shown for the user to confirm. It is never applied without confirmation, because a misread salt value goes straight into the bowl.
  - If reading fails, the user types the value.
  - Whether this ships in this release is not decided yet (section 15).

### 6.7 Owner's tares (source of the default pages; generic names in the app)
| Tare | Build | Per bowl |
|---|---|---|
| Shio tare | Clam stock with seasoned salt dissolved in it : mirin = 4 : 1; MSG or a dashi pack (one of the two is always used); the dashi pack also adjusts salinity | — |
| All-purpose tare A | Seasoned cooking soy sauce : mirin = 3 : 1; MSG | 30 ml |
| Ramen shoyu tare B | Soy sauce : mirin = 4 : 1; an equal amount of dashi; ponzu; dashi pack | 60 ml |

### 6.8 The summon
1. The user builds the circle with the side panel. The circle forms as ingredients are placed.
2. The user presses the Summon button.
3. The witch of the paired broth chants. The circle turns clockwise and sparkles (for a shoyu tare, its upright pentagram). Other effects can be added.
4. The bowl appears on top of the circle with a pop. It glows gold when the expected salinity is inside the chosen band, and a poisonous green when it reaches 2.0% or more.
- The pentagram is always upright (point up). An inverted pentagram is never used.

### 6.9 The wand (measuring spoon)
- One wave = 1 teaspoon (5 ml). One tablespoon = 3 waves (15 ml). Tare and oil amounts are shown as waves first, with ml and g in small text, rounded to half waves (2.5 ml).
- A ladle is a "staff". The user registers its volume once in the Recipe Book.
- Salt cannot be taken out of a bowl. The plan always stays inside the frame, and the user adds at most once after tasting.

## 7. Calculation rules

### 7.1 The bowl and the salt frame
Strength bands (salinity of the soup in the bowl, before noodles):

| Strength | Band | Circle size |
|---|---|---|
| Regular (default) | 0.8%–1.2% | Small |
| Firm | 1.2%–1.5% | Medium |
| Strong | 1.5%–2.0% | Large |
| Warning | 2.0% and above | — |

- The owner judges the soup before noodles go in. Noodles, toppings, and vegetables lower the salt the eater feels. A bowl with many vegetables (J-style, an informal genre name) fits Firm or Strong.
- 2.0% and above is allowed. The app only warns (green glow, a witch's line). It never blocks or fixes it.
- Below 0.8% there is no green warning. The taste check and top-up (7.3) handle a thin bowl.
- Soup per bowl: 300–400 ml (broth + tare; noodles, toppings, and oil excluded).
- All salinity math is done in grams. Tare is entered in waves, teaspoons, tablespoons, ml, or g; volume is converted with a density per tare type that the user never sees (shoyu 1.15, shio 1.10, miso 1.20 g/ml). Broth is 1.00 g/ml.

Expected salinity as a range:
- Finished salinity = (tare g × tare salinity + broth g × broth salinity) ÷ (tare g + broth g).
- The app calculates it twice: with the broth's lower salinity and with its upper salinity (7.2). The result is shown as a range ("1.01%–1.10%, Regular").
- The plan is inside the frame when the whole range is inside the chosen band. If the range is wider than the band, the plan keeps the upper end at the band's upper edge, because salt cannot be removed.
- Tare salinity = sum of (ingredient g × labeled salt equivalent %) ÷ total tare g.
- Example (350 g bowl, shoyu tare at 16%, chicken broth 0%–0.1%): 22 g of tare gives 1.01%–1.10% (Regular). 28 g gives 1.28%–1.37% (Firm).
- Because salinity depends on the ratio, a reduced-scale test is valid when the tare-to-broth ratio is the same.

Acid guide (recommended, never judged):
- A little vinegar makes salt taste stronger; a lot hides the salt. In a 2009 study, vinegar at 0.01%–0.04% acidity in a 0.7% salt dish enhanced saltiness, while 0.135% acidity masked salt differences.
- For a 350 g bowl and vinegar at about 4.5% acidity, the small amount is about 1–3 ml. The study used soups at 0.6%–1.0% salt, so the guide for ramen is a starting point to test.

### 7.2 Broth salinity (initial values)
| Broth | Salinity used in the calculation |
|---|---|
| Chicken, pork, beef (land animals) | 0%–0.1% (owner: almost always under 0.1%) |
| Kombu | 0.1%–0.2% |
| Katsuobushi | 0.1%–0.2% |
| Niboshi | 0.04% for every 10 g of niboshi per liter (0.2% at 50 g/L) |
| Shellfish | Lower bound 0.1%. Upper bound = 0.88% × kg of shell-on clams per liter, never below 0.1% |

- Owner's rule: land animals are almost always under 0.1%; seafood starts at 0.1%–0.2% by default.
- For a combo, average the lower bounds and the upper bounds separately, weighted by volume.
- When the user adds more niboshi, katsuobushi, or shellfish than the default, the broth salinity is recalculated from the actual amount.

### 7.3 The salt scale and the one-top-up rule
| Level | Name (EN / JP) | Finished salinity |
|---|---|---|
| 1 | No salt / 無塩 | under 0.1% |
| 2 | Mineral / ミネラル感 | 0.1%–0.2% |
| 3 | Salty but thin / 塩は感じるけど薄い | 0.2%–0.5% |
| 4 | Light / 薄味 | 0.5%–0.8% |
| 5 | Right / 適した | 0.8%–1.2% |
| 6 | Firm salt / 塩しっかり | 1.2%–1.5% |
| 7 | Strong / 濃いめ | 1.5%–2.0% |
| — | Warning | 2.0% and above |

- "Right" is a taste label. The app never connects it to health.
- Levels 1 and 2 cannot be told apart by taste. They are separate buttons but are treated the same.

Steps:
1. The user pours, tastes once, and picks a level.
2. If the level is below the chosen band, the app offers one top-up that raises the level's lower edge to the band's lower edge.
   top-up g = bowl g × D ÷ (tare salinity − level lower edge − D), where D = band lower edge − level lower edge.
3. The top-up is cut so that the upper estimate (broth at its upper salinity) never reaches 2.0%.
4. One adjustment only. The app never offers a second top-up.
5. If the user picks level 1 or 2 after the planned tare, the tare is far weaker than its page says. After the bowl, the app asks the user to check the tare page.

Salt is not richness. If the soup tastes thin but the salt level is in the band, the answer is more ingredients next time, not more tare.

### 7.4 Batch
- More ingredients = richer broth. The amounts are starting points; the app never caps bones, niboshi, katsuobushi, or shellfish. Above "rich" it keeps calculating. Only the pot is a limit.
- Water rule for bone broths: start with 2 × the weight of the bones; keep the ingredients just covered. Actual water is usually more than 1 : 1 by weight because water fills the gaps between bones. Chintan: top up to stay covered. Paitan and tonkotsu: top up for the first half, then stop and reduce to the planned volume. The app records the total water used.
- Dashi ingredients (katsuobushi, niboshi, shellfish): more is better. The app never suggests token amounts.
- Kombu is a supporting flavor. Warn above 20 g/L in a combo and above 30 g/L solo.

| Broth | Per 1 L of finished broth (initial value) | Basis |
|---|---|---|
| Chicken chintan | 0.71 kg | Owner's restaurant record (10 kg → 14 L) |
| Chicken paitan | light 0.55 kg / standard 0.8 kg / rich 1.0 kg | Pro recipe and owner rule; standard is a midpoint |
| Pork bone (tonkotsu) | light 0.55 kg / standard 0.7 kg / rich 1.0 kg | Pro recipes; rich 1 kg per 1 L |
| Shellfish (asari, shell-on) | 0.5 kg (light 0.3 kg) | Pro ramen recipes |
| Niboshi | 50 g | Standard dashi is 3% of the water; ramen uses more |
| Katsuobushi | 40 g | Standard dashi is 3% of the water |
| Kombu | 10 g in a combo, 20 g solo | Standard kombu dashi is 2% of the water |

- Richness and Brix (optional): light ≈ Brix 4, standard ≈ 6–7, rich ≈ 8–10. kg of bones per finished liter ≈ Brix × 0.12 (range 0.10–0.14).
- Water for dashi = finished volume ÷ yield (katsuobushi 0.86, niboshi 0.90, kombu 0.88, shellfish 1.0).

| Witch | Heat | Time |
|---|---|---|
| Katsuobushi | About 85°C, never boiling | Thin flakes 1–2 min; thick-cut 10–15 min |
| Chicken (chintan) | About 85°C, 93°C at most; never a rolling boil | 4 h |
| Chicken (paitan) | Rolling boil, stirred | 6 h |
| Pork bones | Blanch 10–20 min and discard that water; then rolling boil, stirred | 8 h |
| Kombu | 60°C, or a cold soak overnight; remove before boiling | 1 h at 60°C |
| Shellfish | Start from cold water; hold 80–85°C after the shells open | 10 min after opening |
| Niboshi | Remove heads and guts; soak 30 min; then simmer | 5 min |

- In a large stock pot, a layer of fat forms on top at the end. At about 91°C the broth keeps moving in a convection current under that layer (owner's note).

### 7.5 Pot
- Input: pot type (stock pot, regular pot, pressure cooker) and inner diameter and depth, or printed capacity.
- Capacity = π × (diameter ÷ 2)² × depth (cm in, ml out).
- Output: the range of starting water and of finished broth and bowls. If it does not fit, suggest two batches or a larger pot.

### 7.6 Oil
- Oil is required in every bowl. It is a separate element from the tare and is not part of the magic circle. It carries no salt and is excluded from the salt calculation.
- Two kinds:
  - Animal fat: chicken oil, pork fat.
  - Aroma oil: a plant oil with the aroma or components of an ingredient drawn into it (scallion oil, chili oil, truffle oil).
- The oil does not have to match the broth. Example: the Iekei style pairs a pork bone shoyu soup with chicken oil.
- Ways to get chicken oil (pork fat works the same way):
  1. From the broth: when the broth is finished, separate it from the solids, cool it quickly, and rest it overnight in the fridge. The fat separates and sets on top. Use it.
  2. Render fat bought separately by heating it.
  3. Owner's method: render the fat with low-temperature cooking set to 75°C.
- Option 1 is only possible on a day the chicken (or pork) witch made the broth. The app can say "You can take chicken oil from today's broth."
- Amount per bowl: from 1 wave (5 ml) up to about half the tare amount.
- Research note (not a claim in the app): fat may be a sixth basic taste. Fat also needs texture to be fully perceived. The app may say, as a fact about taste research, that oil carries aroma and the taste of fat.

### 7.7 Store-bought soup packets (reference)
- A store-bought ramen soup packet already holds all three elements: tare, a broth substitute (meat extract), and oil.
- Two packets checked by the owner (2026-11-22): a pork bone shoyu packet (30 g, 270 ml hot water, 4.9 g salt) gives about 1.6% before noodles; a J-style packet (50 g, 250 ml, 6.2 g salt) gives about 2.1%. They are made strong on purpose. With two portions of noodles, the J-style packet tasted just over 1%, slightly short.
- Idea, not decided: a calculator that tells the user how much water or broth to use with a packet to land in the chosen band, from the label's salt and content.

## 8. Chashu
Three methods: nibuta (braised), low-temperature (water bath), and yakibuta (oven or direct fire).

### 8.1 Heating time comes from thickness, not weight
- Input: shape (block or roll), thickness of the thinnest direction in cm, and whether the meat starts from the fridge.
- Time for the core of fridge-cold meat to come within 0.5°C of the water bath temperature (minutes):

| Thickness | Block (slab) | Roll (cylinder) |
|---|---|---|
| 1 cm | 19 | 11 |
| 2 cm | 50 | 30 |
| 2.5 cm | 75 | 40 |
| 3 cm | 90 | 50 |
| 3.5 cm | 120 | 60 |
| 4 cm | 150 | 75 |
| 4.5 cm | 180 | 90 |
| 5 cm | 210 | 120 |
| 5.5 cm | 240 | 135 |
| 6 cm | 285 | 150 |
| 6.5 cm | 330 | 180 |
| 7 cm | — | 210 |

- Between rows the app interpolates. Outside the table the app does not calculate; it suggests cutting thinner or braising.

### 8.2 Pork heating rule by region
Any one line is enough.

| Region | Authority | Core temperature and hold |
|---|---|---|
| Japan | Ministry of Health, Labour and Welfare | 63°C 30 min; 65°C 15 min; 66°C 11 min; 67°C 8 min; 68°C 5 min; 69°C 4 min; 70°C 3 min; 75°C 1 min |
| United States | USDA | 62.8°C (145°F), then 3 min rest |
| Canada | Health Canada | 71°C (160°F) |
| United Kingdom | Food Standards Agency | 60°C 45 min; 65°C 10 min; 70°C 2 min; 75°C 30 s; 80°C 6 s |
| Australia | Food Safety Information Council | 70°C, then 3–5 min rest. Rolled roasts: 75°C |
| New Zealand | Ministry for Primary Industries | 65°C 15 min; 70°C 3 min; 75°C 30 s |
| Germany, Austria | BfR, AGES | 70°C 2 min |
| South Korea | Ministry of Food and Drug Safety | 75°C 1 min |
| Hong Kong | Centre for Food Safety | 75°C 30 s; 70°C 2 min; 65°C 10 min; water bath: 60°C 45 min |
| Other | WHO (at least 70°C) | 70°C 2 min |

- Rolled chashu uses the stricter rolled-roast line where a region has one (Australia).
- The table is stored as data with its source and the date checked (2026-11-18). The app says that rules can change and local rules come first.

### 8.3 The three methods
- Nibuta: simmer in liquid at 85–95°C; one thermometer check on thick pieces. The braising liquid can be saved as a tare page.
- Low-temperature: the region's lowest-temperature line; bath = target + 1°C; total time = table time + hold time. Needs a circulating water bath; otherwise recommend the braise or the oven.
- Yakibuta: no time is calculated. Show the region's lines and ask for thermometer readings.

### 8.4 Fixed chashu rules
- Never a target below the region's rule, and never below 60°C.
- Hold time counts only after the core reaches the target.
- A core thermometer is required for the water bath and for yakibuta.
- If no region is set, use "Other".

## 9. Noodles and toppings: the costumed guests
| Guest | Costume | Function |
|---|---|---|
| Chashu | Mummy | Kitchen twine is the bandage. Shows tying, resting, and slicing |
| Seasoned egg | Jack-o'-lantern | The orange yolk is the lantern's light. Shows boil time |
| Nori | Bat | Black wings. Goes on last so it stays crisp |
| Noodles | Ghost | Long and white. Shows the boil timer from the package |

- Small original mascots, clearly different from the witches. One still picture each. No dialogue in this release.
- Noodles: store-bought dried noodles cooked per the package. One fallback tip: spaghetti boiled with baking soda.

## 10. The Witch's Recipe Book
- Tare pages: the magic circle; each ingredient with its weight, its labeled salt, its roles, and its crest; calculated tare salinity; how many points one wave raises a bowl. The owner's three tares ship as default pages (rebuilt with plain soy sauce and salt, 6.5).
- Broth pages: witch or combo, richness, ingredients per liter, water, method, time.
- Oil pages: kind, method, amount per bowl.
- Session records: date, broth, pot, planned and actual volume, water used, optional Brix, chosen strength, expected range, the salt level picked at the taste check, whether a top-up was made, and a body note (too thin / just right / too heavy).
- Tools page: spoons, ladle (staff) volume, pots.
- Chashu pages: method, shape, thickness, target line, time.
- Export as text or an image.

## 11. Fixed rules (never overridden)
1. Tare is never added to the pot. Tare goes into the bowl first, then the broth, then the oil.
2. The strength bands and the 2.0% warning line are fixed (7.1).
3. One taste, one top-up. Never a second top-up.
4. Thin soup is fixed with more ingredients next time, not with more salt.
5. Leftover broth is cooled quickly and stored without tare. Reheat fully before serving. Fat rested overnight is rested in the fridge after quick cooling.
6. Pressure cooker: never above the maximum line; never opened under pressure.
7. No health or nutrition claims. Naming what an ingredient is mainly made of (sugar, salt, glutamate) is allowed because it explains taste. This includes salt: salt with minerals is recommended for taste only.
8. No brand or product names; no shop names. "J-style" is an informal genre name and is allowed.
9. Internal values in g, ml, °C. Salinity always in g. Conversion only at display time.
10. Shared exports never include personal or location information.
11. Pork is never heated below the region's rule.
12. No judgment about MSG or dashi packs, for or against.
13. Salinity is the only judged value. The only warning is 2.0% and above, shown in green. Green is used for nothing else.
14. The pentagram is always upright. The forms listed in 6.4 are never used.
15. A salt value read from a label photo is never used until the user confirms it. Label photos are never stored or sent anywhere.

## 12. Costume (Halloween theme) — every effect has a function
| Effect | Function |
|---|---|
| The stock pot is a witch's cauldron | Shows which extraction is running |
| More bones in the cauldron as the amount rises | Richness rises with ingredients |
| A ghost keeps watch over the pot | Long-simmer reminders |
| Bones turn whiter and emptier | Extraction progress |
| The outer frame of the circle, sized by strength | The chosen salt band |
| The core appears with a boom; the sweet ring holds it | Salt is the core and sweet controls it |
| Extract crests engraved one by one | What the tare and broth bring |
| The light grows stronger with a little acid | Acid is recommended |
| The witch chants; the circle turns; the pentagram sparkles | The summon |
| The bowl pops out on the circle, gold or poisonous green | Inside the band, or 2.0% and above |
| Toppings arrive in costumes | Topping tips and the chashu guide |
| The Recipe Book is a spell book | Saved pages and records |

- Colors: night navy and purple, soup gold, ghost white, and each ingredient's own color on the circle. Green is reserved for the 2.0% warning.
- The costume is removable: a setting switches to a plain theme.

## 13. Settings
- Language: Japanese / English.
- Units: metric / US customary. Waves are shown in both.
- Region: used only for the pork heating rule.
- Strength: Regular (default) / Firm / Strong.
- Assist level: Full / Standard / Minimal.
- Theme: Halloween costume / plain.
- MSG and dashi packs: use / do not use.
- Water type is recorded per session. It is not used in calculations.
- Core tip shown in every broth recipe: "Good broth means pulling everything out of the ingredients until they are spent. Want it richer? Put in more ingredients — the more you use, the richer the soup."

## 14. Out of scope for this release
Mazesoba, tsukemen, menma, homemade noodles, photo recognition of pots, server-hosted share links, cost and inventory, salt meter integration, dialogue for the costumed guests, oven time for yakibuta, circles that grow or evolve with use, the ouroboros, the store-bought packet calculator (7.7) unless the owner adds it.

Label photo reading (6.6) is not on this list: its method is decided, but whether it ships in this release is open.

## 15. Decisions and open points
Decided on 2026-11-18: web app; chashu with three methods; tare amounts in spoon waves; pork heating by region; noodles and toppings are costumed guests; more ingredients make a richer broth.

Decided on 2026-11-19: sweet is required, 20%–40% of the core; MSG and dashi packs are neutral, dried ingredients for users who avoid them; seasoned soy sauce and salt are assumed unavailable.

Decided on 2026-11-21: a bowl is tare + broth + oil; oil is required.

Decided on 2026-11-22:
- Oil kinds, methods, and amount (7.6). Chicken chintan about 85°C, 93°C at most.
- Salt is judged before noodles. Strength bands Regular / Firm / Strong, warning at 2.0% and above, Regular by default, no green below 0.8%.
- The magic circle is owner-defined: salt, sweet, extract. Complete = salt + sweet + extract. Umami crests; umami pair recommended; the broth witch engraves her crest; circle size = total power; free ingredients with a nameless crest; acid recommended, it strengthens the light.
- Core shapes: soy sauce triangle, salt square, miso circle.

Decided on 2026-11-23 (v2.7, another session):
- Miso, paste seasonings, and salt: the salt value is entered first. Salt starts with "which salt"; salt with minerals is recommended for taste; the label value always wins. Labels as salt equivalent or sodium (× 2.54); per-serving labels supported.
- Label photo reading uses in-browser text recognition and is always confirmed by the user. Whether it ships is open.
- The owner's shio tare always uses MSG or a dashi pack.

Decided on 2026-11-23 (v2.8, another session):
- Core figures: shoyu = upright pentagram; shio = Seed of Life growing toward the Flower of Life; miso = triquetra (confirmed later the same day).
- This release: sweet adds a ring, extract adds a crest, vinegar makes the circle glow brighter. Growing circles and the ouroboros wait.
- Every symbol is redrawn as an original crest; the forms listed in 6.4 are never used.

Decided on 2026-11-23 (v3.0):
- The outer frame is the chosen strength band. Everything inside is calculated back from it, counting the broth's salt, and shown as a range.
- Broth salinity: land animals under 0.1%; seafood starts at 0.1%–0.2%.
- Miso keeps the triquetra. The salt core (furnace) figures are final.
- The circle is a double ring: the outer ring is salinity, the inner ring is sugar, and the extract crests sit between them.
- The owner's sketch: the sweetener icons are repeated around the inner band like beads (a pattern, not an amount); the extract crests are larger and all the same size.
- The inner ring is one slightly thick circle for every sweetener. Sweeteners appear as icon-like crests engraved on it, not as different ring shapes. Shio's core grows toward the Flower of Life.
- The summon: the user builds, the broth witch chants, the circle turns, the pentagram sparkles, and the bowl pops out.

Not decided yet:
- The sweetener icons, the extract crest design, combining two cores (6.4).
- Whether label photo reading ships in this release (6.6).
- Whether to add the store-bought packet calculator (7.7).

Initial values for the owner to review:
- Acid guide of 1–3 ml of vinegar per bowl (7.1).
- Ingredient table (6.5).
- Tare densities; chicken paitan "standard" 0.8 kg/L; niboshi, katsuobushi, and kombu broth salinity; the method and time table; the list of regions.
- In tare B, "an equal amount of dashi" is a reading of the owner's note.
- Initial salt content (6.6): plain salt 99% (general knowledge, not yet checked against a source); salt with minerals 95% (the middle of the owner's 92%–96%).

## 16. What to verify with tests
Bowl and salt:
- Salinity is unchanged when broth and tare are scaled by the same factor (property-based test).
- Salinity always rises when tare rises and broth is fixed.
- ml and g entries of the same tare give the same salinity. One wave equals 5 ml.
- The expected range: lower result ≤ upper result, and both move up when tare rises.
- A planned amount always keeps the upper end of the range at or below the chosen band's upper edge.
- Adding an extract that carries salt lowers the planned core amount so the plan stays inside the frame.
- The warning appears only at 2.0% and above, and never blocks input.
- No green appears below 0.8%.
- One top-up only; its upper estimate never reaches 2.0%.
- Any recipe step that adds tare to the pot is rejected.
- Unit conversion round-trips do not change stored values.

Magic circle:
- Complete only when salt, sweet, and at least one extract are present.
- A tare without sweetener is never complete.
- Any sweetener lights sweet; the result does not depend on which one.
- A nameless crest counts as an extract but not toward the umami pair.
- Adding an ingredient never removes a crest.
- A tare with the core alone is still accepted.
- With "do not use MSG and dashi packs", the side panel never offers them.
- No screen judges sweet, umami, or acid.

Salt entry:
- Miso, paste seasonings, and salt cannot be placed on the circle without a salt value.
- A sodium entry converted with × 2.54 gives the same salt % as the matching salt-equivalent entry.
- A per-serving entry and a per-100 g entry of the same label give the same salt %.
- A label value always replaces the initial salt content.
- A value read from a photo is never used until the user confirms it, and the photo is never stored.

Magic circle look:
- Each core starts as its figure: shoyu pentagram, shio Seed of Life, miso triquetra.
- The pentagram is always drawn point up.
- Placing a sweetener adds a ring; placing an extract ingredient adds a crest; placing vinegar raises the glow. Removing the ingredient removes its change.
- The shio figure moves toward the Flower of Life as more ingredients are placed, and never moves back while ingredients are only being added.

Batch, pot, chashu: as in version 2 (bones per liter round-trip; richer levels never need fewer bones; no caps except kombu; pot output never exceeds maximum fill; heating time rises with thickness; total time = heating + hold; no target below the region's rule or 60°C; unknown region falls back to "Other"; out-of-table thickness returns "not calculated").

## 17. Sources
Broth:
- Standard Tables of Food Composition in Japan, dashi notes: https://fooddb.mext.go.jp/details/foodInfo.pl?ITEM_NO=17_17028_7&VIEW_POPUP=1
- Journal of Cookery Science of Japan 49(2), 2016, chicken soup: https://www.jstage.jst.go.jp/article/cookeryscience/49/2/49_154/_pdf
- Chicken white soup study: https://pmc.ncbi.nlm.nih.gov/articles/PMC10855391/
- Porcine bone soup study: https://doi.org/10.3390/foods10122968
- Pro recipes: https://cookpit.jp/how-to-soup/how-to-soup-25366/ , https://cookpit.jp/how-to-soup/how-to-soup-25863/ , https://cookpit.jp/how-to-soup/how-to-soup-25797/ , https://cookpit.jp/ramen/ramen/dashi/kaidashi/asari-make/
- Noodle machine maker's ramen school: https://www.yamatomfg.com/info/problem-solving-3-ramen-soup-nature/
- The Book of Ramen: https://www.davesrecipes.ch/Guides/Soup/Ramen_Lord_Ramen_Guide_Full_Formatted.html
- Umami Information Center, dashi: https://www.umamiinfo.jp/dashi/
- Niboshi dashi salinity: https://petit.lib.yamaguchi-u.ac.jp/25503/files/156912

Salt and taste (added 2026-11-22):
- Aomori Prefecture survey of ramen soup salinity (reference value 1.5%, 300 g of soup): https://www.pref.aomori.lg.jp/soshiki/kenko/ganseikatsu/menrui_enbun.html
- Salt tolerance in miso soup, consommé, and clear soup: https://kuins.repo.nii.ac.jp/record/384/files/18horio.pdf
- Vinegar and saltiness in cooking (Journal of Cookery Science of Japan 42(4), 2009): https://www.jstage.jst.go.jp/article/cookeryscience/42/4/42_238/_article/-char/ja
- Recognition threshold for salt: https://www.jstage.jst.go.jp/article/sswc/20/0/20_KJ00010252509/_pdf
- Fat taste, systematic review: https://pmc.ncbi.nlm.nih.gov/articles/PMC9678415
- Fat taste and texture: https://pmc.ncbi.nlm.nih.gov/articles/PMC4424773
- Kokumi and the calcium-sensing receptor: https://pmc.ncbi.nlm.nih.gov/articles/PMC2801228

Chashu:
- Heating times by thickness (Baldwin): https://adrians-cooking.pages.dev/knowledge/sous-vide
- Japan: https://www.mhlw.go.jp/file/06-Seisakujouhou-11130500-Shokuhinanzenbu/150602hp_1.pdf and https://www.mhlw.go.jp/content/11130500/000365043.pdf
- United States: https://webarchive.library.unt.edu/web/20130216174109/http:/www.fsis.usda.gov/News_&_Events/NR_052411_01/index.asp
- Canada: https://www.canada.ca/en/health-canada/services/general-food-safety-tips/safe-internal-cooking-temperatures.html
- United Kingdom: https://food.gov.uk/safety-hygiene/cooking-your-food
- Australia: https://foodsafety.asn.au/wp-content/uploads/2024/10/SafeHomeCookingTemps_A3_FSIC.pdf
- New Zealand: https://www.mpi.govt.nz/food-safety-home/preparing-and-storing-food-safely-at-home/how-to-handle-raw-meat-safely
- Germany: https://bfr.bund.de/en/kitchen_hygiene-194171.html
- Austria: https://www.ages.at/mensch/ernaehrung-lebensmittel/ernaehrungsempfehlungen/sicher-kochen
- South Korea: https://www.mfds.go.kr/webzine/202303/sub04.html
- Hong Kong: https://www.cfs.gov.hk/english/trade_zone/safe_kitchen/files/cooking_and_reheating.pdf
- WHO: https://www.who.int/europe/news-room/fact-sheets/item/public-health-advice-on-food-safety-during-summer
