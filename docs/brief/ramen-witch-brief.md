# Ramen Witch — Product Brief (input for Kiro specs and steering)

Kiroween 2026 entry. Category: Costume Contest.
Version 2.7, updated 2026-11-23. This brief was written during the submission period. All code is to be built with Kiro from this brief.

Platform: a web app that runs in the browser and works on phones. No server. Data is stored in the browser only. The hackathon needs a public URL.

## 1. One-line concept
Ramen Witch is a ramen soup simulator and cooking guide. Six ingredient witches help the user extract a great soup: pull everything out of the ingredients until they are spent. The user then finishes each bowl with a wand, which is the tare.

Core message: more ingredients make a richer soup. The amounts in this app are starting points, not limits.

Terms (the app's screens must use these three words exactly):
- Broth (dashi): what the witches extract in the pot. Almost no salt. It carries umami, aroma, and body.
- Tare: the wand. A concentrated, high-salinity soup built by the user. It carries the salt and fills in the umami the broth lacks.
- Soup: broth + tare together in the bowl. The salinity target (0.8%–1.2%) is judged here and nowhere else.
- Oil: aroma oil or fat added to the bowl. A finished bowl of ramen is tare + broth + oil. All three are required. Oil carries no salt.
- Note for this brief: in sections 3–5 and 7–16, "soup" for what is in the pot, "finished soup volume", and "soup salinity" all mean the broth. "Finished salinity" means the soup in the bowl.

## 2. Who it is for
- Home cooks who want to make ramen soup from scratch, in Japan and overseas.
- Small restaurants that want to plan batches (optional, same engine).

## 3. What the app does (core flow)
1. Choose a witch (single soup) or a combination of witches (combo). For chicken paitan and pork bone soup, also choose a richness level.
2. Enter the pot (type, diameter, depth or capacity) and the number of bowls.
3. The app calculates ingredients, starting water, expected finished soup, and a timeline.
4. The witches guide the cooking step by step (timers, temperature checks, water top-ups, and when to stop topping up).
5. The user records the finished soup volume and the actual water used. Brix is an optional entry for users who own a meter. The app shows how well the ingredients were extracted.
6. In the bowl: the user casts the tare with the wand, pours the soup, tastes once, picks one of five salt levels, and casts once more if needed. Then noodles and toppings go in.
7. Optional: chashu, with heating time calculated from the thickness of the meat.
8. Everything is kept in the Witch's Recipe Book. Pages can be exported as text or an image.

Health and nutrition are not part of this product. The app makes no health or nutrition claims. It talks about taste only. The heating rules for pork in section 8 are food-safety rules, not health claims.

## 4. The six witches
Each witch is one extraction method, one personality, and one job in the app. All designs are original characters.

| Witch | Personality | Extraction | Umami type | Job in the app |
|---|---|---|---|---|
| Katsuobushi (bonito flakes) | Strict leader, short commands | Added off the boil, pulled out quickly | Inosinate | Timeline and timers; gives the final scolding |
| Chicken bones | Cheerful mood-maker | Gentle simmer = chintan (clear); rolling boil = paitan (creamy) | Inosinate | Guide and encouragement; chintan/paitan switch |
| Pork bones | Loud, reckless | Blanch first, then long rolling boil | Inosinate | Heat level and water top-up moments; pushes "more bones, richer soup" |
| Kombu (kelp) | Sleepy, slow | Soak, low temperature, remove before boiling | Glutamate | Soaking and low-temperature watch; water type notes |
| Shellfish | Serious, speaks in numbers | Start from cold water, pull soon after shells open | Succinate | Measuring, finished volume, Recipe Book records |
| Niboshi (dried sardines) | Grumpy cynic | Remove heads and guts; bitter if overcooked | Inosinate | Prep warnings; the one-liner when salinity is out of range |

Dialogue rule: ensemble comedy. The reckless one pushes, others pile on or object, the sensible one states a fact, the leader ends it with an order. Every exchange must deliver one real cooking instruction. All lines are original. Japanese and English.

There is no tare witch. The tare is the wand, and the wand belongs to the user (section 6).

## 5. Single soup and combos
- Single soup is the base case: one witch, one extraction.
- A combo is a "combined spell" of two or more witches.
  - Kombu (glutamate) + any other witch (for example Kombu + Katsuobushi, Kombu + Chicken): umami synergy. Strong combo.
  - Any combo without Kombu (for example Katsuobushi + Niboshi, Chicken + Shellfish): layered aroma and body. Lighter combo.
- Combo naming: Solo Brew (1 witch), Double Brew (2), Coven Brew (3 or more).
- A combo can be made in two places: blending finished soups, or diluting the tare with a second extraction. Both count.
- Example ratio shown as a tip, not a rule: animal soup (chilled, fat removed) to seafood soup at 3 : 1 by volume, reheated before serving.

## 6. The wand (tare)
The witches draw the broth out of the ingredients in the cauldron. The tare is different: it is built from knowledge. It is chemistry, and it is magic. The last spell happens only in the bowl, and the user casts it.

- The wand is a measuring spoon. One wave = 1 teaspoon (5 ml). One tablespoon = 3 waves (15 ml).
- The app shows tare amounts as waves first ("2 waves of the shoyu wand"), with ml and g in small text. Amounts are rounded to half waves (2.5 ml). The first cast is rounded down.
- A ladle is a "staff". The user registers its volume once in the Recipe Book.
- Three wands: shoyu, shio, miso. Each wand has a power, which is the salinity (%) of that tare. The power comes from the tare's page in the Recipe Book.
- A spell cannot be undone: salt cannot be taken out of a bowl. So the first cast is modest, the user tastes once, and casts at most once more (section 7.3).
- Tare goes into the bowl first. In the app, the wand draws a magic circle at the bottom of the bowl, and pouring the soup activates it. Gold glow = salinity in range. Poisonous green glow = out of range.

### 6.1 The tare magic circle (how a wand is made)
A tare is a concentrated, high-salinity soup. It works as a flavor on its own. Salt alone is not enough: a good tare needs several elements that complete each other. A kaeshi may look like soy sauce, but its salinity is well below soy sauce. The user builds the tare by placing ingredients on a magic circle.

How the circle works:
- The user places ingredients (foods), not components. Each ingredient lights the parts of the circle it carries.
- Center = the salt core: soy sauce, salt, or miso. It sets the wand's power (salinity). Without a core, no circle can be drawn.
- Inner ring = four umami parts: glutamate, inosinate, guanylate, succinate.
- Outer rings = small layers: sweet, acid, seafood sweetness, body, aroma, bitterness. These are shown by role name only, never by component name.
- The paired broth lights its own umami part first (section 4). Example: chicken or pork broth lights inosinate, so the circle shows that glutamate is missing, and the user fills it from the tare side.
- The circle is complete when the salt core, sweet, glutamate, and inosinate or guanylate are all lit, counting the paired broth. Glutamate with inosinate or guanylate is the umami pair that makes each other stronger. A complete circle gets the combined-spell effect.
- Sweet is required. A tare without a sweetener is never shown as complete.
- Sweet is a role, not one ingredient. Any sweetener lights it, and the usual choice differs by region and by cook (table below). The app does not rank them.
- Sweet is a pillar, not a small track. Guide amount: the sweetener is 20%–40% of the volume of the salt core liquid (the soy sauce), before any diluting. Liquid sweeteners are counted in ml and solid or thick ones in g, against the ml of the core. Examples from the owner: 360 g of honey for 1800 ml of soy sauce is 20%; soy sauce : mirin = 4 : 1 is 25%; 3 : 1 is 33%. The circle shows this band on the sweet ring. It is a guide, not a pass-or-fail check.
- What the band feels like: at 20% the tare is not sweet. The sweetener gives it a clean, sharp finish. Sweetness itself comes higher in the band.
- White sugar alone is enough to light sweet and to complete the circle. It costs little. What differs is depth: mirin, honey, and other flavorful sweeteners add depth that plain sugar does not. The app shows this as one extra thin ring ("depth") when a flavorful sweetener is used. It does not say that sugar is wrong.
- Sweeteners can also be combined, and the band counts their total.
- The band is set wide on purpose. The upper end, up to 40%, is there for the sweeter seasoning common in other countries. The app shows one band for everyone and does not block amounts outside it.
- An incomplete circle is still a usable wand. It is shown thin, with few rings, and a witch says what is missing ("Soy sauce alone leaves the circle thin"). It is not a warning and never uses green.
- More rings mean more thickness. This works like music: salt is the main track, and sweetness, acidity, and the rest are small tracks that add depth. The app shows the number of rings and does not say that more is always better.
- Ring size shows the ratio by weight.
- Power is calculated from the labeled salt of every ingredient (formula in 7.1). Ponzu and dashi packs carry salt too, so each ingredient has its own salt % entry. How salt is entered: section 6.2.

Diluting:
- A tare can be diluted with water or with dashi. Both lower the power by the same amount, so more tare is needed per bowl (example below: tare A is used at 30 ml, tare B at 60 ml).
- Dashi also lights its umami part. Water lights nothing.

Ingredients and what they light (initial values, generic names only):
| Ingredient | Lights |
|---|---|
| Soy sauce, miso | Core, glutamate |
| Salt | Core |
| Mirin, sugar, rock sugar, honey, rice syrup, palm sugar, maple syrup, sweet soy sauce (also lights the core) | Sweet |
| Kombu, MSG | Glutamate |
| Dried tomato, dried onion, dried cabbage | Glutamate, sweet |
| Katsuobushi, niboshi | Inosinate |
| Dried shiitake and other dried mushrooms | Guanylate |
| Clam stock, sake | Succinate |
| Dried scallop, dried shrimp | Seafood sweetness |
| Garlic, onion | Body |
| Ponzu, vinegar | Acid |
| Aroma oil | Aroma |
| Dashi pack | The user picks what it contains |
| Seasoned soy sauce, seasoned salt | Core, plus what the user picks (see below) |

MSG and dashi packs:
- The app makes no judgment about them. A setting lets the user choose "do not use".
- With "do not use", the circle offers dried ingredients instead: dried vegetables, dried mushrooms, kombu, and other dried goods, as in shojin (temple) dashi. The app says once, in one line, that this takes more ingredients and costs more.

Seasoned products:
- Seasoned soy sauce and seasoned salt (products that already contain dashi or umami) are composite ingredients. They fill the core and also light umami parts (and sweet, if they contain sweetener). The user marks an ingredient as "seasoned" and picks what it contains.
- Assume most users cannot get them. The default pages rebuild each tare with plain soy sauce or plain salt that is available anywhere, with umami added as separate ingredients.

Owner's tares (the source of the default pages; shown with generic names only in the app):
| Tare | Build | Per bowl | Lights |
|---|---|---|---|
| Shio tare | Clam stock with seasoned salt dissolved in it : mirin = 4 : 1; MSG or a dashi pack (one of the two is always used); the dashi pack also adjusts salinity | — | Core (seasoned salt), succinate (clam), sweet, glutamate (MSG) or dashi pack contents |
| All-purpose tare A | Seasoned cooking soy sauce : mirin = 3 : 1; MSG | 30 ml | Core, glutamate, sweet |
| Ramen shoyu tare B | Soy sauce : mirin = 4 : 1; an equal amount of dashi; ponzu; dashi pack | 60 ml | Core, glutamate, sweet, acid, diluted with dashi, dashi pack contents |

### 6.2 Entering salt (miso, pastes, and salt)
Salinity is the only judged value, so the app asks for salt first for the ingredients whose salt varies most from product to product.

- Miso and paste seasonings (miso, chili bean paste, fermented chili paste, and the like): the salt value is the first entry when the user places one on the circle. It cannot be placed without it.
- Salt: the first question is which salt.

| Choice | Initial salt content | Notes |
|---|---|---|
| Salt with minerals (sea salt, natural or handmade salt) — recommended | 95% | Mineral salts often run about 92%–96% |
| Plain salt | 99% | Refined table salt |
| Seasoned salt | From the label (example: 81%) | Composite ingredient (6.1); no initial value can be guessed |

  - The label value always replaces the initial value. The initial value is used only when the user has no label.
  - Salt with minerals is the recommended choice because of taste. The app gives no health reason (rule 11.7).
- Label formats. The user picks how the label states salt:
  - Salt equivalent (Japan: 食塩相当量; EU: "Salt"), in g per 100 g. That number is the salt %.
  - Sodium (US and others), in mg. Salt g = sodium g × 2.54. The app converts automatically.
  - Per serving instead of per 100 g: the user also enters the serving size in g. Salt % = salt g ÷ serving g × 100.
- Reading a label from a photo (method decided: in-browser text recognition):
  - Text recognition runs inside the browser with an open-source library (for example Tesseract.js). No server.
  - The photo never leaves the device and is not saved.
  - The value read is shown for the user to confirm ("Salt equivalent: 16.0 g per 100 g. Is this right?"). It is never applied without confirmation, because a misread salt value goes straight into the bowl.
  - If reading fails, the user types the value.
  - Whether this ships in this release is not decided yet (section 15).

## 7. Calculation rules

### 7.1 Bowl
- Soup per bowl: 300–400 ml (broth + tare; noodles, toppings, and oil excluded).
- Tare per bowl: 30–60 ml as a guide, not a fixed value. The right amount depends on the tare's salinity and the soup it is paired with.
- Target salinity of the finished soup in the bowl: 0.8%–1.2%. This is the only value the app judges.
- All salinity math is done in grams.
  - Tare can be entered in waves, teaspoons, tablespoons, ml, or grams.
  - Volume is converted to grams with a density per tare type. The user never sees the density. Initial values, reviewed by the owner: shoyu 1.15, shio 1.10, miso 1.20 g/ml.
  - Soup is treated as 1.00 g/ml.
- Finished salinity = (tare g × tare salinity + soup g × soup salinity) ÷ (tare g + soup g).
- Two directions:
  - Target salinity → required tare amount (shown in waves, ml, and g).
  - Tare amount → finished salinity.
- Tare salinity = sum of (ingredient grams × labeled salt equivalent %) ÷ total tare grams. Diluting the tare with soup stock lowers tare salinity, so more tare is needed.
- Tare types: shoyu, shio, miso.
- MSG is optional. Oil is a required part of the bowl (section 1), but it carries no salt. Both are excluded from the salt calculation. Small amounts of MSG have a negligible effect on salinity.
- Because salinity depends on the ratio, a reduced-scale test is valid when the tare-to-soup ratio is the same.

### 7.2 Soup salinity (initial values)
| Soup | Salinity used in the calculation |
|---|---|
| Chicken, pork, kombu | 0% |
| Katsuobushi | 0.1% |
| Niboshi | 0.04% for every 10 g of niboshi per liter (0.2% at 50 g/L) |
| Shellfish | A range. Lower bound 0.1%. Upper bound = 0.88% × kg of shell-on clams per liter, never below 0.1% (0.44% at 0.5 kg/L, 0.26% at 0.3 kg/L) |

- For a combo, use the volume-weighted average. For a range, average the lower bounds and the upper bounds separately.
- The shellfish upper bound assumes that all the salt in the clam meat ends up in the soup (meat is about 40% of shell-on weight and holds salt equal to 2.2% of its weight).
- When the user adds more niboshi, katsuobushi, or shellfish than the default, the soup salinity is recalculated from the actual amount, so the first cast gets smaller.

### 7.3 The salt scale and the one-top-up rule
The app uses one five-level scale for every taste check. The levels are the owner's own scale.

| Level | Name (EN / JP) | Finished salinity |
|---|---|---|
| 1 | No salt / 無塩 | under 0.1% |
| 2 | Mineral / ミネラル感 | 0.1%–0.2% |
| 3 | Salty but thin / 塩は感じるけど薄い | 0.2%–0.5% |
| 4 | Light / 薄味 | 0.5%–0.8% |
| 5 | Right / 適した | 0.8%–1.2% |

Levels 1 and 2 cannot be told apart by taste. They are separate buttons but are treated the same.

Steps:
1. First cast. The app assumes the soup is at the upper bound of its salinity and aims at 1.0%.
   first tare g = bowl g × (1.0 − soup upper bound) ÷ (tare salinity − soup upper bound), where bowl g is tare + soup.
2. The user pours the soup, tastes once, and picks a level.
3. Top-up. The app raises the lower edge of the chosen band to 0.8%.
   top-up g = bowl g × D ÷ (tare salinity − band lower edge − D)
   Level 4: D = 0.3 (lower edge 0.5). Level 3: D = 0.6 (lower edge 0.2). Levels 1 and 2: D = 0.8 (lower edge 0).
   Every band is at most 0.3 points wide, so a top-up from anywhere inside a band lands between 0.8% and 1.1%.
4. Cap. The finished salinity, calculated with the soup at the lower bound of its salinity, must never pass 1.2%. If a top-up would pass it, the top-up is cut to the cap and the witch says so.
5. One adjustment only. After the top-up the app does not ask again.
6. If the user picks level 1 or 2 after a first cast, the tare is far weaker than its page says. After the bowl, the app asks the user to check the tare page.

Out of range: warning only (green glow). No automatic fix. The final judgment is tasting.

Salt is not richness. If the soup tastes thin but the salt level is "Right", the answer is more ingredients next time, not more tare. The witch says so after the taste check.

Example (350 g bowl, shoyu tare at 16%): one wave raises the bowl by about 0.26 points. Top-ups are about 6 ml for level 4, 12 ml for level 3, and 16 ml for levels 1 and 2.

### 7.4 Batch
- More ingredients = richer soup. This is the main message of the batch screen.
  - The amounts below are starting points. The user can always add more, and the app never caps the amount of bones, niboshi, katsuobushi, or shellfish.
  - Above "rich", the app keeps calculating and shows the expected finished volume for the larger amount. Bones are not a limit; only the pot is (section 7.5).
  - Kombu is the one exception (see below).
  - In the Recipe Book, the witches suggest raising the amount next time when the user records "too thin".
- Water rule for bone soups (Chicken, Pork):
  - Starting water is 2 × the weight of the bones.
  - Add water until the ingredients are just covered. Bones are packed in pieces, so water fills the gaps. The actual water is usually more than 1 : 1 (ingredients : water) by weight. 1 : 1 is the minimum, only possible when bones are crushed fine.
  - Chintan: top up so the ingredients stay covered.
  - Paitan and tonkotsu: keep the water level with top-ups for the first half. Then stop topping up and reduce to the planned finished volume.
  - The app records the total water actually used (start + top-ups).
- Dashi ingredients (Katsuobushi, Niboshi, Shellfish): more is better. Use them generously. The app never suggests token amounts.
- Kombu is a supporting flavor. Too much makes the soup slimy and seaweedy. The app warns above 20 g/L in a combo and above 30 g/L solo.
- Main value: ingredients per 1 L of finished soup.

| Soup | Per 1 L of finished soup (initial value) | Basis |
|---|---|---|
| Chicken chintan | 0.71 kg | Owner's restaurant record (10 kg → 14 L). The national food composition table gives 0.76 kg |
| Chicken paitan | light 0.55 kg / standard 0.8 kg / rich 1.0 kg | Pro recipe: 5 kg → 9 L at Brix 4. Rich: 1 kg per 1 L in a cooking-science paper and in a ramen shop owner's rule. Standard is the midpoint |
| Pork bone (tonkotsu) | light 0.55 kg / standard 0.7 kg / rich 1.0 kg | Pro recipes: 5 kg → 9 L (light), 5 kg → 7 L at Brix 7 (standard). Rich: 1 kg per 1 L |
| Shellfish (asari, shell-on) | 0.5 kg (light 0.3 kg) | Pro ramen recipes use 0.3–0.5 kg per liter of water |
| Niboshi | 50 g | Standard dashi is 3% of the water (33 g per finished liter); ramen uses more |
| Katsuobushi | 40 g | Standard dashi is 3% of the water (35 g per finished liter) |
| Kombu | 10 g in a combo, 20 g solo | Standard kombu dashi is 2% of the water |

- Richness and Brix (optional): light ≈ Brix 4, standard ≈ Brix 6–7, rich ≈ Brix 8–10, and higher with more bones. Rough guide: kg of bones per finished liter ≈ Brix × 0.12 (observed range 0.10–0.14). Brix is never required.
- Water for dashi = finished volume ÷ yield. Yields: katsuobushi 0.86, niboshi 0.90, kombu 0.88, shellfish 1.0 (initial value).
- Finished volume for bone soups = bones ÷ (kg per liter).
- Two directions: bowls → what to prepare; ingredients and method → expected yield.
- Recorded results are compared with expected values, and the app proposes an updated value for the owner to approve.

Method and time (initial values, used for the timeline):

| Witch | Heat | Time |
|---|---|---|
| Katsuobushi | About 85°C, never boiling | Thin flakes 1–2 min; thick-cut 10–15 min |
| Chicken (chintan) | About 85°C, never a rolling boil | 4 h |
| Chicken (paitan) | Rolling boil, stirred | 6 h |
| Pork bones | Blanch 10–20 min and discard that water; then rolling boil, stirred | 8 h |
| Kombu | 60°C, or a cold soak overnight; remove before boiling | 1 h at 60°C |
| Shellfish | Start from cold water; hold 80–85°C after the shells open | 10 min after opening |
| Niboshi | Remove heads and guts; soak 30 min; then simmer | 5 min |

### 7.5 Pot
- Input: pot type (stock pot, regular pot, pressure cooker) and inner diameter and depth, or printed capacity.
- Capacity = π × (diameter ÷ 2)² × depth (cm in, ml out).
- Output: the range of water to start with and the range of finished soup and bowls. If the request does not fit, suggest two batches or a larger pot. When the user adds more ingredients, the pot check uses the new amount.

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

- Between rows the app interpolates. Doubling the thickness makes the time about 3 times longer.
- Outside the table (under 1 cm, block over 6.5 cm, roll over 7 cm) the app does not calculate. It suggests cutting the meat thinner or using the braise.

### 8.2 Pork heating rule by region
The target core temperature and hold time follow the official guidance of the user's region. Any one line is enough.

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

- Rolled chashu: the outside of the meat is rolled into the middle. Where a region gives a stricter line for rolled roasts (Australia), the app uses it.
- The table is stored as data with its source and the date it was checked (2026-11-18). The app tells users that rules can change and that local rules come first.

### 8.3 The three methods
- Nibuta (braise): simmer in liquid at 85–95°C. The app asks for one thermometer check on thick pieces. The braising liquid can be saved as a tare page: the user enters its ingredients and its final weight, and the app calculates its salinity.
- Low-temperature (water bath): the app picks the lowest-temperature line of the region. Bath temperature = target + 1°C. Total time = time from the table in 8.1 + hold time. A circulating water bath is needed; without one the app recommends the braise or the oven.
- Yakibuta (oven or direct fire): ovens and fires differ too much, so the app does not calculate a time. It shows the region's lines and asks for thermometer readings. The chashu is done when any one line is met.

### 8.4 Fixed chashu rules
- The app never shows a target below the selected region's rule, and never below 60°C in any region.
- Hold time counts only after the core has reached the target temperature.
- A core thermometer is required for the water bath and for yakibuta.
- If no region is set, the app uses "Other".

## 9. Noodles and toppings: the costumed guests
The witches are the hosts. Noodles and toppings are guests who arrive in Halloween costumes. This is a different character family from the witches.

| Guest | Costume | Function |
|---|---|---|
| Chashu | Mummy | Kitchen twine is the bandage. Shows tying, resting, and slicing |
| Seasoned egg | Jack-o'-lantern | The orange yolk is the lantern's light. Shows boil time |
| Nori | Bat | Black wings. Goes on last so it stays crisp |
| Noodles | Ghost | Long and white. Shows the boil timer from the package |

- Style: small mascots, clearly different from the witches. One still picture each. No dialogue in this release.
- All designs are original and use only generic Halloween motifs.
- Noodles: store-bought dried noodles, cooked according to the package. One fallback tip: spaghetti boiled with baking soda. Nothing more.
- Seasoned egg and nori: a short tip card only. No calculation.

## 10. The Witch's Recipe Book
The Recipe Book replaces the old cooking memo. It is the user's spell book.

- Tare pages (one per wand): the magic circle (6.1); each ingredient with its weight, its labeled salt, and the parts of the circle it lights; what the tare is diluted with; calculated salinity (the wand's power); and how many points one wave raises a bowl. The owner's three tares (6.1) ship as default pages.
- Soup pages: witch or combo, richness, ingredients per liter, water, method, and time. The app ships with one default page per soup; the user can copy and edit, including raising the amount above "rich".
- Session records: date, soup, pot, planned and actual finished volume, water used, optional Brix, the salt level picked at the taste check, whether a top-up was cast, and a body note (too thin / just right / too heavy).
- When the body note is "too thin", the next suggestion for that soup page is more ingredients per liter.
- Tools page: the user's spoons, ladle (staff) volume, and pots.
- Chashu pages: method, shape, thickness, target line, and time.
- Pages and records can be exported as text or an image.

## 11. Fixed rules (never overridden)
1. Tare is never added to the pot. It goes into the bowl first, then the soup.
2. The salinity range 0.8%–1.2% is fixed.
3. One taste, one top-up. The app never suggests a second top-up.
4. Thin soup is fixed with more ingredients, never with more salt beyond the range.
5. Leftover soup is cooled quickly and stored without tare. Reheat fully before serving.
6. Pressure cooker: never above the manufacturer's maximum line; never opened under pressure.
7. No health or nutrition claims anywhere in the app. Naming what an ingredient is mainly made of (sugar, salt, glutamate, and so on) is allowed, because it explains taste. Saying what an ingredient does to the body is not. This includes salt: salt with minerals is recommended for taste only.
8. No brand or product names. Tools are named generically.
9. Internal values are stored in g, ml, and °C. Salinity is always calculated in g. Conversion happens only at display time.
10. Shared exports never include personal or location information. The region name is not printed on exports.
11. Pork is never heated below the region's rule (section 8.4).
12. The app makes no judgment about MSG or dashi packs, for or against. Both choices get the same care.
13. Salinity is the only pass-or-fail value. Umami, sweetness, and acidity are never judged.
14. A salt value read from a label photo is never used until the user confirms it. Label photos are never stored or sent anywhere.

## 12. Costume (Halloween theme) — every effect has a function
| Effect | Function |
|---|---|
| The stock pot is a witch's cauldron; one cauldron per witch | Shows which extraction is running |
| The cauldron fills with more bones as the user raises the amount | Shows richness rising with ingredients |
| A ghost keeps watch over the pot | Long-simmer reminders: water top-up, heat level, when to stop topping up |
| Bones turn whiter and emptier as extraction proceeds | Shows extraction progress from finished volume and yield |
| The wand draws a magic circle in the bowl | Tare amount, in waves |
| The tare is built as a magic circle in the Recipe Book; each ingredient lights its parts, and the circle completes when the umami pair is lit | Shows what the tare is made of, what the broth already brings, and what is still missing |
| The bowl glows gold, or a poisonous green | Salinity inside or outside 0.8%–1.2%. Green is used for this warning only |
| Witches cast a combined spell | Combo selection and ratio |
| Toppings arrive in costumes | Topping tips and the chashu guide |
| The Recipe Book is a spell book | Saved pages and records |

- Colors: night navy and purple, soup gold, ghost white. Green is reserved for the salinity warning.
- The costume is removable: a setting switches to a plain theme for everyday and restaurant use.

## 13. Settings
- Language: Japanese / English.
- Units: metric (g, ml, °C) / US customary (oz, lb, cup, °F). Waves are shown in both.
- Region: used only for the pork heating rule. The first guess comes from the browser language; the user confirms it the first time the chashu guide opens.
- Assist level: Full (all witches talk, every step checked), Standard (key points only), Minimal (timeline and numbers; the leader's one line only).
- Theme: Halloween costume / plain.
- MSG and dashi packs: use / do not use. With "do not use", the circle offers dried ingredients instead (6.1).
- Water type is recorded per session (tap, soft mineral, hard mineral, filtered; optional hardness). It is not used in calculations.
- Core tip shown in every soup recipe: "Good soup means pulling everything out of the ingredients until they are spent. Want it richer? Put in more ingredients — the more you use, the richer the soup. Water plays a small part too: soft water suits kombu and bonito."

## 14. Out of scope for this release
Mazesoba, tsukemen, menma, homemade noodles, photo recognition of pots, server-hosted share links, cost and inventory, salt meter integration, dialogue for the costumed guests, oven time calculation for yakibuta.

Label photo reading (6.2) is not on this list: its method is decided, but whether it ships in this release is still open.

## 15. Decisions and points to review
Decided on 2026-11-18:
- Web app. Chashu is in this release, with three methods.
- Five-level salt scale with edges at 0.2%, 0.5%, and 0.8%. One taste, one top-up.
- Tare amounts are shown in spoon waves. The Recipe Book replaces the cooking memo.
- Pork heating follows the official guidance of the user's region.
- Tare is the wand. Noodles and toppings are costumed guests.
- More ingredients make a richer soup. Amounts are starting points; there is no upper limit except kombu and the pot.

Decided on 2026-11-19:
- The tare is built as a magic circle (6.1). (The v2.2 closing rule was replaced in v2.3, below.)
- Seasoned soy sauce and seasoned salt are composite ingredients. They are assumed unavailable to most users, so the default pages are rebuilt with plain soy sauce and plain salt.

Also decided on 2026-11-19 (v2.3):
- Three terms: broth, tare, soup. A tare is a concentrated, high-salinity soup.
- The only judged value is the salinity of the soup in the bowl. Everything else adds thickness, like small tracks in a song.
- The user completes the tare magic circle by placing ingredients. Each ingredient lights the parts it carries. The paired broth lights its own part first.
- Four umami types are shown: glutamate, inosinate, guanylate, succinate. Other components appear by role name only.
- A tare can be diluted with water or with dashi. Dashi lowers the salt the same way and adds umami.
- MSG and dashi packs are a neutral choice. Users who avoid them get dried ingredients.
- A tare with the core alone can still be used. This replaces the v2.2 rule that an unclosed circle is not a usable wand.
- v2.4: sweet is part of a complete circle. It is a role that any sweetener fills (mirin, sugar, and regional sweeteners).
- v2.5: sweet is required, with no exception. Guide amount is 20%–40%.

Decided on 2026-11-21:
- A finished bowl of ramen is tare + broth + oil. Oil is required, not optional.

Decided on 2026-11-23 (v2.7):
- Miso, paste seasonings, and salt: the salt value is entered first (6.2).
- Salt: the first question is which salt. Salt with minerals is recommended (for taste). The label value always replaces the initial value.
- Labels can be entered as salt equivalent or as sodium. Sodium is converted automatically (× 2.54). Per-serving labels are supported.
- Label photo reading uses in-browser text recognition, and the value is always confirmed by the user (6.2). Whether it ships in this release is open.
- The owner's shio tare always uses MSG or a dashi pack (one of the two).

Not decided yet (2026-11-21): the oil. Which oils, the amount per bowl, how it is made, and where it appears in the app (a third element next to the wand, a step in the bowl flow, or both).

Not decided yet (2026-11-19): how the tare magic circle looks. The rules in 6.1 are decided (what is required, what each ingredient brings, the sweet guide, depth). The drawing is not: "rings", "parts", "lights", and "thin" in 6.1 and 12 are placeholder words. Do not build the circle's visuals until the owner decides the design.

Not decided yet (2026-11-23): whether label photo reading (6.2) ships in this release.

Points for the owner to review (added 2026-11-19):
- The rule for a complete circle: salt core + sweet + glutamate + inosinate or guanylate, counting the paired broth. Acid and the other small layers are rings, not requirements.
- The 20%–40% sweet guide is based on mirin. Whether sugar, which is sweeter than mirin by weight, needs a smaller band.
- The ingredient table in 6.1 (which parts each ingredient lights).
- The build of the three tares. In tare B, "an equal amount of dashi" is a reading of the owner's note, not confirmed. Whether the soy sauce in tare B is seasoned.
- How much MSG or dashi pack replaces a seasoned soy sauce or seasoned salt in the rebuilt default pages.
- Salt % of each ingredient, to be taken from labels.

Initial values for the owner to review:
- The upper limit of the salinity range (1.2%) was kept when the lower edge moved to 0.8%.
- Tare densities (shoyu 1.15, shio 1.10, miso 1.20).
- Chicken paitan "standard" (0.8 kg/L) is a midpoint, not a measured value.
- Soup salinity for niboshi (0.2% at 50 g/L) and katsuobushi (0.1%).
- The method and time table in 7.4.
- The list of regions in 8.2.
- Initial salt content (6.2): plain salt 99% (general knowledge, not yet checked against a source); salt with minerals 95% (the middle of the owner's 92%–96%).

## 16. What to verify with tests
Bowl and salt:
- Salinity is unchanged when soup and tare are scaled by the same factor (property-based test).
- Salinity always rises when tare amount rises and soup amount is fixed.
- Tare entered in ml and the same tare entered in grams (ml × density) give the same salinity. One wave equals 5 ml.
- Target salinity → tare amount → finished salinity returns the target (round-trip).
- For any soup salinity inside its range, the first cast alone never gives more than 1.0%.
- For any salinity inside a band, any tare salinity from 5% to 25%, and any bowl from 250 g to 450 g, one top-up for that band lands between 0.8% and 1.2% (property-based test).
- The cap holds: the finished salinity calculated with the soup at its lower bound never passes 1.2%.
- The app never offers a second top-up.
- For Shellfish, the upper bound rises with the clam amount and is never below the lower bound. A saltier soup never gets a larger first cast.
- Any recipe step that adds tare to the pot is rejected.
- Unit conversion round-trips do not change stored values.
- The circle is complete only when the salt core, sweet, glutamate, and inosinate or guanylate are all lit, counting the paired broth.
- Any sweetener in the table lights sweet; the result does not depend on which one.
- Adding an ingredient never turns off a lit part of the circle.
- A tare with the core alone is still accepted as a wand.
- Diluting with water and diluting with the same weight of unsalted dashi give the same power. Diluting never raises the power.
- With "do not use MSG and dashi packs", the circle never offers them.
- No screen shows a pass-or-fail result for anything except salinity.

Salt entry:
- Miso, paste seasonings, and salt cannot be placed on the circle without a salt value.
- A sodium entry converted with × 2.54 gives the same salt % as the matching salt-equivalent entry.
- A per-serving entry and a per-100 g entry of the same label give the same salt %.
- A label value always replaces the initial salt content.
- A value read from a photo is never used until the user confirms it, and the photo is never stored.

Batch and pot:
- Bones = kg per liter × liters, and the reverse returns the input (round-trip).
- A richer level never needs fewer bones for the same volume.
- More ingredients for the same finished volume always means a richer level or higher expected Brix, never lower (property-based test).
- No upper cap is applied to bones, niboshi, katsuobushi, or shellfish; only kombu triggers a warning.
- Pot output never exceeds the maximum fill for the pot type.

Chashu:
- Heating time rises with thickness. A roll is never slower than a block of the same thickness.
- Total time = heating time + hold time.
- For every region, the target shown is never below that region's rule and never below 60°C.
- An unknown region falls back to "Other". A rolled chashu in Australia gets 75°C.
- Thickness outside the table returns "not calculated", not a number.

## 17. Sources for the numbers (checked 2026-11-18)
Soup:
- Standard Tables of Food Composition in Japan, dashi preparation notes (ratios and yields): https://fooddb.mext.go.jp/details/foodInfo.pl?ITEM_NO=17_17028_7&VIEW_POPUP=1
- Journal of Cookery Science of Japan 49(2), 2016, chicken soup (1 kg carcass, 2 L water, 1 L soup): https://www.jstage.jst.go.jp/article/cookeryscience/49/2/49_154/_pdf
- Chicken white soup study (carcass : water = 1 : 2, peak at 180 min): https://pmc.ncbi.nlm.nih.gov/articles/PMC10855391/
- Porcine bone soup study (bones : water = 1 : 1, 5 h): https://doi.org/10.3390/foods10122968
- Pro recipe, chicken paitan (5 kg, 10 L, 9 L, Brix 4): https://cookpit.jp/how-to-soup/how-to-soup-25366/
- Pro recipe, tonkotsu (5 kg, 10 L, 7 L, Brix 7): https://cookpit.jp/how-to-soup/how-to-soup-25863/
- Pro recipe, light tonkotsu (5 kg, 10 L, 9 L, Brix 2): https://cookpit.jp/how-to-soup/how-to-soup-25797/
- Pro recipe, asari dashi (3 kg, 10 L): https://cookpit.jp/ramen/ramen/dashi/kaidashi/asari-make/
- Noodle machine maker's ramen school (1 : 2 rule, Brix ranges, when to stop topping up): https://www.yamatomfg.com/info/problem-solving-3-ramen-soup-nature/
- The Book of Ramen (paitan uses an equal weight of water): https://www.davesrecipes.ch/Guides/Soup/Ramen_Lord_Ramen_Guide_Full_Formatted.html
- Umami Information Center, dashi (kombu 2%, 60°C 1 h; niboshi 3–4%): https://www.umamiinfo.jp/dashi/
- Journal of Home Economics of Japan 59(12), 2008, niboshi dashi salinity: https://petit.lib.yamaguchi-u.ac.jp/25503/files/156912

Salt taste:
- Recognition threshold for salt (0.25%): https://www.jstage.jst.go.jp/article/sswc/20/0/20_KJ00010252509/_pdf
- Preference for 0.8% miso soup: https://www.jstage.jst.go.jp/article/jisdh1994/11/4/11_4_353/_pdf

Chashu:
- Heating times by thickness (Baldwin, A Practical Guide to Sous Vide Cooking, table 2.2), as reproduced at: https://adrians-cooking.pages.dev/knowledge/sous-vide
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
