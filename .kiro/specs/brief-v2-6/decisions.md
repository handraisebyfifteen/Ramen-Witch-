# Brief v2.6: decisions so far (2026-11-21)

**Superseded by brief v3.0:** the v2.6 cap used 1.2%; v3.0 uses the chosen strength band for planning and cuts one top-up below the 2.0% warning line. Historical decision: Brief v2.6 (section 7.3 step 4) still says the cap uses the broth at its **lower** bound. Owner decision, confirmed again 2026-11-21: the cap uses the broth at its **upper** bound ("MAX"). Reason: shellfish broth can really reach 0.44%, and salt cannot be taken out of a bowl. A cap that holds at the upper bound also holds at the lower bound. calc-engine R3.5 already says this; the v2.6 wording is treated as outdated.

## Terms (brief section 1)
- English: Broth (dashi) / Tare / Soup / Oil.
- Japanese: だし / タレ / スープ / 油. The pot holds the だし. The bowl holds the スープ (だし + タレ). 0.8%-1.2% is judged on the スープ only.
- The screens will define the three words once, and use them exactly. On hold: the review notes (2026-11-21) say not to rename existing code or strings yet. The owner also finds the Japanese words ambiguous. Nothing is renamed until the owner says so.

## Open
- Magic circle (6.1): design not decided. Nothing is built until the owner decides, including a text-only screen.
- Oil: not decided. Not built.
- Katsuobushi broth salinity: proportional to the amount (0.1% at 40 g/L) is the starting model. Waiting for the owner's usual g/L for a rich katsuobushi broth. **Decided 2026-11-26:** see "Thin suggestion and katsuobushi salinity" below.
- Tare amount: the app computes it from the bowl size, the broth salinity range and the tare's power. 30-60 ml stays a small guide, never a pass-or-fail. This needs the labeled salt % of each tare ingredient; the default tare pages stay empty until the owner gives them.

## Oil (owner, 2026-11-21, provisional; superseded by brief v3.0 section 7.6)
- The amount differs by shop: from 1 tablespoon (15 ml) up to about the same amount as the tare.
- **Superseded:** Provisional guide: 15 ml to the same volume as the tare. v3.0 guide: 1 wave (5 ml) to about half the tare amount. Shown in waves (1 tablespoon = 3 waves). A guide only, never judged (brief 11 rule 13).
- Oil carries no salt and stays out of the salinity calculation (brief 7.1).
- Where oil appears in the app is still not decided. Nothing is built yet.

## Umami and the taste check (owner, 2026-11-21)
- MSG and umami do not make soup taste "too salty". Only salt above the range does that.
- Salt and umami (MSG) simply sit in a similar position in taste, so they are easy to confuse, like a pain felt in one place whose cause is elsewhere. That is all the owner states.
- No conclusion is drawn from this about which way the taste check goes wrong. No hint is added to the taste check unless the owner asks for one.

## What umami does (owner, 2026-11-21): input for the magic circle design
- Umami gives richness and depth. The brain accepts the flavor easily.
- Umami alone tastes unpleasant. It works only together with salt. This matches brief 6.1: "Without a core, no circle can be drawn."
- Salt alone is not enough. A finished bowl is salt, sweetness, umami and the other elements together. This matches brief 6.1 ("Salt alone is not enough: a good tare needs several elements that complete each other").
- **Superseded phrase:** "the app keeps the fixed 0.8%-1.2% range" below was the v2.6 rule; v3.0 has three strength bands and a 2.0% warning. Not for the app text: the owner also said umami helps people who limit salt. That is a health framing, and brief 11 rule 7 forbids it. The app keeps the fixed 0.8%-1.2% range and talks about taste only.

## The tare magic circle: how it looks (owner, 2026-11-23)
**Superseded by brief v3.0** (sections 6.1-6.4 and the decisions in section 15). This section is kept as history. Where it and the brief differ, the brief wins. The circle is still not built until the owner says so (review notes, "Not yet").

### 1. The shape of the salt core (the furnace)
| Tare | Shape | Reason |
|---|---|---|
| Shoyu | Starts from a five-pointed star, point up | The seasoning itself is the lead. Extracts and sugar fill in around it |
| Shio | Starts from a seed-of-life figure and grows toward a flower-of-life figure as ingredients are placed | The lead is the base dashi, the extracts and the sugar. The salt dissolves and supports. It is the counterpart of shoyu |
| Miso | Starts from a triquetra (confirmed by the owner later on 2026-11-23) | The seasoning itself is the lead. When the salt is short, soy sauce or salt is added. (2026-11-29: a miso tare is always a blend; see "Broth pots and the miso tare" below) |

The triquetra is the traditional form: one line that makes three crossing leaves. It is not the form with three arms spiraling from the center (a triskele).

### 1a. Two rings around the core (owner, later on 2026-11-23)
The owner's words: 「ミソの形はトリケトラにしよう。塩味の炉は決まり、そこで二重の輪にする。外の輪は塩分濃度、中の輪は糖分、その間に入るのがエキスの紋章。」

- The salt core shapes (section 1) are final.
- Around the core, the circle has two rings:
  - **Outer ring:** salinity. It is the frame set by the chosen strength band (brief v3.0 6.2, 6.4, 7.1).
  - **Inner ring:** sugar (sweet).
  - **Between the two rings:** the crests of the extracts (umami ingredients).
- Brief v3.0 6.4 has the full layout from the owner's sketch (`docs/brief/magic-circle-sketch.jpg`).

### 2. What placed ingredients change (this release)
| Placed | Change |
|---|---|
| Sweetener | Fills the inner ring (sugar). The ring is one slightly thick circle for every sweetener, and the sweeteners are engraved on it as icons (brief v3.0 6.4) |
| Extract (umami ingredient) | A crest is added between the two rings. Its ornament depends on the ingredient (example: clam gets the succinate crest) |
| Vinegar | The light gets stronger. Recommended, not required |

### 3. Candidates for later releases (do not build)
- The circle grows or evolves as it is used.
- A role for the ouroboros: the sweet ring, a mark for a topped-up (continuously refilled) tare, or the mark of a complete circle. Not chosen.

### 4. Design rules
- The source figures are not used as they are. Each is redrawn as an original Ramen Witch crest.
- Shapes to avoid: an inverted five-pointed star, a six-pointed star on its own, a three-armed spiral from the center, interlocked triangles.
- At the final design stage, check again that no shape matches a religious or political use or a hate symbol.

### 5. Not decided
See brief v3.0 6.4, "Proposals waiting for the owner's decision". These are the sweetener icons, the extract crest design, and two or more salt cores in one tare.

### Notes from the review (Claude Code)
- Vinegar makes the light stronger but is never part of "complete" (brief v3.0 6.3). The stronger light must not use green.
- Sweetener icons must not rank sweeteners (brief v3.0 6.3: "The app does not rank them").
- Green is used only for the bowl at 2.0% and above (brief v3.0 7.1). Nothing else on the circle uses green, including the outer ring.

## Magic circle: sweetener icons and rotation (owner, 2026-11-24)
These decisions extend brief v3.0 section 6.4 and replace the "sweetener icons undecided" line for these three ingredients.

- Mirin icon: an ear of rice (稲穂).
- Honey icon: a bee.
- White sugar icon: a sugar pot (砂糖壺; the owner's word was 「ポット」).
- The sweetener icons sit in the inner sweet ring. The inner ring turns clockwise, slowly: one revolution every 30 seconds.
- Refined white sugar has no special extract effect. It remains sweet only, matching brief 6.5.
- Mirin, honey, and other sweeteners that carry components count as extract too, so they also add an extract crest between the inner and outer rings.
- The extract crests rotate faster than the inner ring: the owner said "twice or three times" its speed. Open before animation is built: whether all extract crests use one multiplier, or which ingredients use 2x (15 seconds/revolution) versus 3x (10 seconds/revolution), and whether they turn in the same clockwise direction.

### Sweet-ring pattern and final extract speed (owner, 2026-11-24)
- Extract crests rotate at 3x the inner sweet ring: inner ring 30 seconds/revolution, extract crests 10 seconds/revolution.
- Sweetener icons are packed around the whole inner ring, connected visually like prayer beads (数珠).
- One sweetener: its icon repeats around the whole ring. Example: white sugar uses only the white sugar-pot icon.
- Two or more sweeteners: their icons and ingredient colors alternate in a repeating pattern, independent of amount. Example: white sugar + red mirin = white sugar pot, red rice ear, white sugar pot, red rice ear, all the way around.
- The repeated bead count is decorative and never shows ingredient quantity, consistent with brief v3.0 section 6.4.
- Rotation direction is still open unless the owner confirms that the extract crests follow the inner ring clockwise.

### Summon acceleration and reveal (owner, 2026-11-24)
- Total summon time: 10 seconds.
- 0-2 s: normal/real speed.
- 2-5 s: accelerate smoothly to 3x.
- 5-8 s: accelerate smoothly to 10x.
- 8-10 s: stay at the maximum 10x speed while the light charges. Do not decelerate and do not stop the rings.
- At 10 s: one full whiteout, then an original rare-reveal effect in gold and white (radial light, one shock ring, particles), and the bowl pops onto the circle.
- No repeated flashing. Green is never used for the summon; it stays reserved for the 2.0% salinity warning.
- The extract layer keeps its 3x ratio to the sweet ring throughout. At the final global 10x stage, the sweet ring turns once per 3 seconds and extract crests once per 1 second.

### Summon glare (owner feedback, 2026-11-24)
- The first whiteout prototype was too harsh. Do not use an opaque pure-white full-screen flash.
- Keep one soft reveal veil: warm off-white and pale gold (with the night purple still visible), lower opacity, and slower fade in/out to reduce the abrupt brightness change.
- Prototype value for review: maximum overlay opacity 58%, 1.2-second ease-in/out. These are visual starting values, not product constants; the owner can lower them again after seeing the final screen.

### Final sweet-bead count and stationary furnace (owner, 2026-11-24)
- The inner sweet ring contains exactly 39 icon beads. This fixed count is decorative and never represents quantity.
- With two alternating sweeteners, an odd closed ring mathematically has one same-type join. Put that join at the bottom of the circle so it is unobtrusive, unless the owner later chooses another ordering.
- The salt core/furnace stays fixed in position, orientation, and size through the whole summon. It never rotates, shakes, shrinks, or grows. Its light and glow may strengthen.
- The approved summon prototype is kept as a design reference at `docs/prototypes/magic-circle-summon-demo.html`. It is not imported by the app and does not ship in `dist/`.

### Extract crest rotation, layout, and one core per tare (owner, 2026-11-26)
- Extract crests turn clockwise, the same direction as the inner sweet ring (still 3x its speed: 10 seconds/revolution).
- Extract crests are icons. They are not packed like the sweet-ring beads: each extract ingredient appears as exactly 2 icons, placed symmetrically (opposite each other) between the inner and outer rings.
- One tare has one salt core. A shoyu tare and a shio tare never take miso.
- Miso (and other paste seasonings) is the special case: soy sauce and salt can be added to a miso tare. When they are, they do not become a second core; they appear as extract crests around the miso triquetra.
  - 2026-11-29: in practice this is the normal case, not an exception. See "Broth pots and the miso tare" below.
- What leads in each tare: in a shio tare the extract is the star and salt supports it. In a shoyu or miso tare the seasoning itself is the star and the extract supports it. This is why the shio core is the Seed of Life that grows toward the Flower of Life as extracts are added, while the shoyu and miso cores stay their own figure and the crests sit around them.
- Salt added to a shoyu tare keeps the shoyu core. The salt only adds to the salinity and gets no extract crest, because plain salt carries no extract. (Soy sauce or salt added to a miso tare still appear as extract crests, as recorded above.)

## Thin suggestion and katsuobushi salinity (owner, 2026-11-26)

### 1. The +20% "too thin" step is removed
- The ingredients must always stay just covered by the water (hitahita). The pot cannot simply take 20% more, so the recommended amount per liter is the practical maximum.
- After a "too thin" record, the plan card compares the amount used per finished liter with that soup's recommended amount (the level's value or the approved override).
  - Used less than recommended: suggest going back to the recommended amount, with a button that sets it.
  - Used the recommended amount or more: no amount suggestion.
- The app still never caps the amount the user types. "Too thin" never suggests a tare change (brief 11 rule 4).
- The recommended amount is taken at the plan's current level (`recommendedPerL` in `src/engine/plan.ts`), because the button sets the amount on that plan.

### 2. Katsuobushi broth salinity stays in the mineral range
- The owner: a katsuobushi broth reads as mineral, not salty.
- Lower bound: 0.1%. Upper bound: 0.1% × g/L ÷ 40 above 40 g/L, never above 0.2%. Below 40 g/L the upper bound equals the lower bound.
  - 40 g/L: 0.1%-0.1%. 60 g/L: 0.1%-0.15%. 80 g/L or more: 0.1%-0.2%.
- This replaces the v3.0 review model (upper bound from 0.2%, growing without limit). Brief 7.2 lists katsuobushi as 0.1%-0.2%; at the standard 40 g/L this decision gives 0.1%-0.1%.


## Brief v3.3 implementation decisions (owner, 2026-11-27)
- Core drawn scale maps salt share linearly: 0% salt share = 45% of the base core size; 100% = 85%; clamp between them. The strength outer frame never changes.
- Shio tare ingredient rows can mark the liquid that carries dissolved salt and enter its ml. Sweet ratio uses total sweet amount divided by total marked carrier-liquid ml. This is a guide only.
- MSG and dashi packs are supported. A neutral Use / Do not use setting controls whether the side-panel catalog offers them; existing/manual pages remain valid. The app makes no judgment.
- Broad terminology rename, salt-label conversions and photo OCR remain on hold.

## AWS Bedrock label reading and ingredient data (owner, 2026-11-27)
- The original "no server" rule is superseded for optional label AI and AWS data. The app stays browser/local-first and remains usable without login.
- When the user explicitly chooses AI label reading, the browser may send the label image to an AWS backend that invokes Amazon Bedrock. This is the only photo-send path.
- Photos are not persisted, not written to DynamoDB/S3/local storage, and not included in invocation/application logs. Results are never applied before user confirmation.
- Bedrock reads the whole multilingual label on a best-effort basis and returns structured candidates for salt values, ingredient names, circle roles and crests. Manual fallback always remains.
- DynamoDB stores generic ingredient knowledge and optional authenticated user profiles/Recipe Book sync. Shared data has no brand, product or shop names.
- Label format selection and conversion are approved: salt equivalent or sodium; per 100 g or per serving. The existing salt-% field gets a conversion flow. Variable-salt circle ingredients open it when placed.
- Owner tare recipes are templates whose slots select saved ingredient profiles; adding ingredient data creates more choices.
- Tare density defaults remain reproducibility fallbacks. A measured known volume and weight can calibrate a page-specific density.
- Store-bought soup packet calculator is not part of the product; prior packet values remain reference only.
- Circle growth, if built later, is visual only and counts completed saved sessions, never button clicks or calculation power.
- Ouroboros is removed entirely and must not be proposed or implemented.

## Bedrock label reader: model and backend choices (owner, 2026-11-28)
- Model: a mid-tier model, the latest one. Configured as Claude Sonnet 5.5 through `global.anthropic.claude-sonnet-5-5` in `backend/infra/cdk.json`, with up-front thinking off (`between_tools`). Tokyo has no `jp.` profile for it, so a read may be processed outside Japan; nothing is stored. Chosen without a benchmark; check it on real labels after deploying.
- The other open choices from the backend session are accepted as proposed:
  - API Gateway REST API with a regional WAF, instead of an HTTP API (WAF cannot attach to HTTP APIs).
  - `crest` is an enum of the app's six crests or null. The label schema has extra bounds (lengths, ID and language-tag patterns).
  - Label reads are throttled to 1 per second, burst 2, below the API-wide 5 / 10.
  - The 18 seed catalog items are `ownerApproved: true`.
  - Each log line also carries the route and the error's class name. Never a message, body, label text or number.
  - Kiro's unfinished SAM backend (`infra/`, only on `review-fixes`) is not merged; `backend/` replaces it. It stays in git history.
  - The GitHub Pages build passes `VITE_LABEL_API_URL` from a repository variable.

## Broth pots and the miso tare (owner, 2026-11-29)

### 1. A miso tare is a blend (合わせ)
- Miso alone hardly dissolves in water. A miso tare adds liquid seasonings, such as soy sauce or mirin, to raise the water content so that it dissolves (the owner's word: 水溶率).
- So soy sauce or mirin in a miso tare is the normal case, not the exception recorded on 2026-11-26. The first reason is to make the miso dissolve; making up short salt comes second. Plain salt adds salt but no water, so it does not help the miso dissolve.
- A miso tare is basically built like a shoyu tare, usually together with soy sauce, and sweetener and extract are blended in as well (owner: 「味噌も基本醤油と一緒。甘味もエキスもあわせる」).
- The circle rules do not change: the core stays a triquetra, soy sauce is a glutamate crest, and mirin joins the sweet ring and adds its rice crest. The circle already treats miso and shoyu alike: complete = salt + sweet + extract.
- Hint (owner chose to show it): when a miso tare's circle holds miso or another paste seasoning and no liquid seasoning, the circle shows one line: miso alone does not dissolve well; add soy sauce or mirin. The owner: 「味噌単体じゃまず話にならない」. It is a cooking hint, never a judgment that an ingredient is wrong (brief 6.5).
  - What dissolves the miso (owner, later on 2026-11-29): liquids and water-soluble solids both count. Every ingredient has one of five forms (four on 2026-11-29; powder added on 2026-11-30):

    | Form | Catalog ingredients | Dissolves the miso |
    |---|---|---|
    | Liquid | soy sauce, fish sauce, mirin, sake, ponzu and vinegar, clam stock, honey, and the extracts of kombu, katsuobushi, niboshi and mushroom | Yes |
    | Water-soluble solid | salt, white sugar, unrefined sugar, MSG | Yes |
    | Powder: does not dissolve but goes in as it is | fish powder, dashi pack | No |
    | Whole solid that does not dissolve | kombu, katsuobushi, niboshi, dried mushroom | No |
    | Paste | miso (and doubanjiang, gochujang and the like) | No: it is what needs dissolving |

  - Catalog ingredients get their form from the app. The owner asked for it to follow the food composition table (「成分表である程度決めて欲しい」); the first values above are Claude's and are not yet checked against the table. For a name the catalog does not know, the cook picks the form, next to the roles: 「使ってる本人が水溶性か、固形かわかる」. The cook's choice always wins.
  - A solid that does not dissolve, placed in a miso tare, gets a second line: grind it before it goes in (「固形のものは粉砕しないとダメ」).
  - Owner, 2026-11-30, on dried goods: the owner blends them in as concentrated extracts (「基本的に私が合わせる場合は濃縮させたエキスで合わせる」). Fish powder and dashi packs do not dissolve but go in (「水溶性ではないけど、入るからね」), and small bits of kombu end up in the bowl anyway. So:
    - A new form, powder, for what goes in without dissolving. Dashi pack moves from the whole solids to powder, and fish powder joins the catalog as powder. Powder gets no line, and it does not count as dissolving the miso.
    - The extracts of kombu, katsuobushi, niboshi and mushroom join the catalog as liquids, with the crest of their dried good. They dissolve the miso like any liquid.
    - The second line for a whole dried good changes from "grind it" to: 「〜は溶けません。濃縮したエキスにするか、粉にして合わせます。」
    - The catalog seed for the backend (`backend/seed/catalog.v1.json`) moves to version 2 with the new entries. The deployed table needs `npm run seed` inside `backend/` to serve them; the app's built-in table has them either way.
  - The amount is worked back from the finished bowl, not a fixed ratio (「仕上がりからの逆算」). The Bowl tab's tare target (the tare salt % the bowl asks for) gives it: when the miso tare is saltier than the target, the line says about how many grams of liquid bring it into the target. Example: 100 g of miso at 12.4% salt to an 8% target takes about 55 g of a salt-free liquid; a salty liquid such as soy sauce takes more, and one as salty as the target cannot do it.
  - Draft wording: 「味噌だけでは溶けにくい。醤油や味醂などの水分と合わせると溶けやすくなる」, shown under the circle where 「不足: 甘味」 appears.
  - Owner, 2026-11-30: the line says that miso is the base, not that it dissolves badly (「味噌だけじゃなりたたないから味噌をベースに甘味、エキスを入れていきましょう」). Wording: 「味噌だけでは成り立ちません。味噌をベースに、甘味とエキスを入れていきましょう。」 When it shows does not change.

### 2. One pot or separate pots in a combo
- Animal broths (pork, chicken, bones, meat) can share one pot. Pork and chicken in one pot is quite common.
  - Paitan (rolling boil): the pork starts first (blanch, then the rolling boil) and the chicken goes in about 2 hours later. With the current times (pork 8 h, chicken paitan 6 h) both finish together.
  - Chintan: everything can go in together from the start.
  - Chicken chintan with a rolling-boil pork in one pot is not possible: the heats conflict. The owner notes that pork chintan shops are extremely rare.
  - A one-pot chintan means the pork is a chintan too (owner confirmed: a pot has one heat, 「どう熱が伝わるか」). The app has no pork chintan, so only the one-pot paitan is built for now.
  - Later on 2026-11-29 the owner added: pork and chicken in one pot is actually not that common; when animal bones do share a pot, beef sometimes goes in too. Beef bone broth is needed, and so is a mixed animal broth (not a hodgepodge). Beef bones can go in with the pork: the method is almost the same (「取り方ほぼ一緒」). Brief 7.2 already gives beef broth 0%-0.1%, like chicken and pork.
  - Beef (owner approved Claude's proposal, later on 2026-11-29):
    - No new witch. The pork witch also takes beef bones; the bones are pork, beef, or pork and beef.
    - Beef uses the pork method and times (blanch, then the rolling boil). Claude noted that seolleongtang (a beef paitan) is often simmered longer than 10 hours; the owner kept the pork time anyway (「一緒でいいよ」). Bones per liter start at the pork values (light 0.55, standard 0.7, rich 1.0 kg/L) as provisional values for owner review.
    - A mixed animal pot: pork and beef go in together from the start; chicken paitan goes in about 2 hours later.
    - Owner, 2026-11-30: a pork-and-beef pot splits the bones half and half by weight (「豚骨牛骨は同じでいいよ」). Bones are cracked with a hammer as a rule (「基本骨はハンマーで割るもの」), so the cooking guide's prep note says to crack the leg bones with a hammer. Beef bones are big, so they are also cut with a hacksaw (「糸のこも使う。牛骨は大きいから」): the note says to cut them with a hacksaw or crack them with a hammer. The note follows the bones: a beef pot has no trotters to singe.
  - All of it is built before the contest deadline (owner: 「全部やるよ」).
- Animal broth with wa-dashi (kombu, katsuobushi, niboshi, shellfish): always separate pots. They are combined in the bowl, or when cold (the brief 5 tip: chilled animal broth with the fat removed, 3 : 1 by volume, reheated before serving). Combining in the bowl is new.
- Wa-dashi with wa-dashi: the usual way is to extract each one on its own, stock it, and combine later (owner: 「和出汁は基本独自にとってストックして合わせる」). Extracting separately gives a cleaner broth. Mixing from the start is allowed but does not give a clean broth. The app does not offer one pot for wa-dashi (owner, later on 2026-11-29): fat already in the pot gets in the way of extraction, and a hodgepodge still gives flavor but is not beautiful work. The app shows a one-line note instead: extract each on its own, stock it, and combine.
- The combo name still follows the number of witches (owner confirmed): one pot of pork and chicken is a Double Brew. A pot of pork and beef has only the pork witch, so it is a Solo Brew.

### 3. When it is built
- Built first, on branch `miso-tare-hint`: the four forms in the ingredient catalog (`src/data/tareIngredients.ts`), the miso hint check in the circle (`misoDissolve`) and the dilution amount (`src/engine/misoTare.ts`). They touch no screen.
- Built next, on branch `animal-pot`: the shared pot (`src/engine/sharedPot.ts`), its plan in `planCombo` and the "add chicken" step in the pork timeline. Claude's provisional choices, for owner review: the chicken goes in when the pork's rolling boil has a chicken paitan's time left (2 hours with the default times, and it follows a pork schedule that changes the boil); a pork-and-beef pot splits the bones half and half by weight.
- Screens, built on branch `animal-pot` on top of the demo feedback work:
  - Plan: the pork witch's bones (pork, beef, pork and beef); "cook the pork pot and the chicken paitan in one pot" when the combo has both, with a one-pot card (when the chicken goes in, bones, water at the start and with the chicken, pot size); a note when pork meets chicken chintan; the wa-dashi notes (animal broth with wa-dashi, and wa-dashi with wa-dashi).
  - Cook: the one pot is cooked from the pork's guide, with the "add chicken" step; chicken paitan points to the pork pot. A one-pot record teaches no amounts, because the bones are mixed.
  - Tare: for a miso core, the hint lines under the circle (no liquid, solids to grind, liquid to the middle of the target), and a form choice per ingredient, opened by itself when the catalog does not know the name.
  - Saved state and backups keep the one-pot choice, the bones and a cook-chosen form; older backups get separate pots and pork bones.
- Found while building (2026-11-29): the app's pork boil is not 8 hours by default. The advanced pork schedule starts with leg bones at 12 hours, so the cooking guide boils 12 hours and the chicken goes in 6 hours in (both still finish together). The owner's "about 2 hours later" assumed 8 hours. Owner, later on 2026-11-29: either way is within the error; the time also depends on the water and can shift by about 2-4 hours. So the chicken still goes in when both finish together, and the one-pot card says the time is a guide that can shift by 2-4 hours with the water.

### 4. Bone prep: blanch or steam, and the scum (owner, 2026-11-30)
- Bones and meat give off most of their scum in the first blanch (「全部骨系、肉系は最初の下茹でで灰汁は結構でる」). Once they simmer in the broth, that much skimming is not needed (「スープで煮込んだらそこまでのアク取りは必要ない」). So the blanch and steaming steps say most of the scum comes out there, and the rolling boil after them asks only for a light skim of what floats up. The witch lines follow.
- The owner steams instead of blanching (「私は下茹でじゃなくて蒸す。それも選択肢としていれて」). Steaming takes the scum out like a blanch (owner's answer).
  - Time: 15 minutes, or 20 from 10 kg of bones (「１０Kだったら20分　それ以下だったら15分」). The bones are turned over at 10 minutes because they do not always cook through (「10分経ったら上下ひっくり返したりする」). Pork and beef bones take the same times (owner's answer).
  - After steaming, the drippings are discarded and the bones rinsed (owner's answer). Chicken bones also have their kidneys and liver pulled out then: they are hard to remove until cooked (「鶏ガラは火を通さないと内臓取りにくい」). The chicken paitan prep note no longer removes them raw.
- Pork and beef may be blanched or steamed; blanching stays the default. Chicken bones and meat are thin, so many shops steam them (「鶏ガラは骨も身も薄いから結果蒸してるところが多い」): chicken paitan steams by default and can be blanched. The plan's method options have one choice per bone witch.
- Chicken paitan had no blanch step before; its prep note said to blanch. The owner asked Claude to research whether paitan is blanched. Most recipes blanch it, briefly: dip in boiling water until the surface turns white, pour boiling water over, or boil about 5 minutes and discard the water, then rinse. So the paitan blanch is about 5 minutes (`METHOD.paitan.blanchMin`). The owner approved it (「これでいいよ」).
- In a shared pot, the chicken is blanched or steamed and cleaned before it goes in. A reminder step comes that long before: the steaming or blanch time plus 15 minutes to clean the bones (`CLEAN_CHICKEN_MIN`, Claude's value; the owner approved it).
- Chicken chintan is not changed here: its frames are rinsed, not blanched, and its scum choice from brief v3.3 (skim or leave) stays. The owner is writing instructions for chintan.

## Demo feedback (owner, 2026-11-29)
- Cooking guide: a timer step can be finished before its timer ends, with a second confirmation ("ダブルチェック"). Before, Done stayed disabled until time was up.
- Plan: the witch picker becomes a fighting-game style character select (stage for the witch in focus, portrait tiles with pick order, team line-up with the combo name). The Guests tab gets the same roster layout; the group picture moves there, since the witches host the guests.
- Chashu is a block by default. Rolled chashu stays available as an opt-in ("ブロックではなく、巻いて縛る"); the heating tables and safety lines are unchanged.
- The pork schedule's 仕上がり時刻 is a clock time (when the broth should be ready), not a duration. The label now says so, and the start time is shown.
- Bowl, planned from the taste back (supersedes the bowl part of brief 6.9 "show 振り first"): the tare per bowl is a share of the bowl's total, base 30 ml in 350 ml, so it follows the bowl size. With no tare yet, the Bowl tab shows the salt the bowl needs (g), the salt the broth brings, and the tare salt % that lands the band at that amount, plus the tare for the plan's bowls. With a known tare (a saved tare page or a typed %), it gives the amount in ml with the grams of salt in it. Amounts on the Bowl tab are in ml, not 振り.
- Tabs follow the cooking order: Plan, Cook, Tare, Bowl, Chashu, Guests, Records, Settings. The tare magic circle has its own Tare tab. "Recipe Book" becomes "Records" (broth, oil and chashu pages, cooking logs). Ingredient profiles and tools move to Settings. The owner's three tares are not preloaded for now (owner chose not to, 2026-11-29).
- Magic circle fun (owner chose two of the offered ideas): ingredient chips you toss into the circle (tap again to pour more, with −/＋ buttons per row), and a target ring around the circle: the gold arc is the tare salt % the Bowl tab asks for, the bright arc is the tare now; inside the target the circle locks gold and says it can summon. The builder can summon straight into the bowl. Shapes, counts and the stationary core are unchanged. Witch banter while building was not chosen.
- The "plain" theme becomes a grimoire theme (parchment, ink, gold leaf, mincho headings, moon and star ornaments). The six witches show in both themes; the Halloween extras (group picture with pumpkins, costumed guest mascots, the ghost) stay costume-only. The circle and summon animate in both themes.
- Salt % starting values (owner, 2026-11-29: "the range is known, but decide from the composition table"): a tossed-in ingredient starts at the 日本食品標準成分表（八訂）増補2023 value for its usual kind (koikuchi soy sauce 14.5, light-and-salty rice miso 12.4, nam pla 22.9, table salt 99.5, …; each value is tied to its food number in `src/data/saltStandards.ts`). The cook can pick another kind from the table or type the value on their own label, which always wins. A typed value far outside the table's range for that ingredient gets a "check the label once more" note; nothing is blocked. Steeped ingredients (kombu, katsuobushi, niboshi, dried mushroom) and products that vary (dashi packs, MSG, clam stock) keep the label route.

## Oil: 5-15 ml is a guide, zero is fine (owner, 2026-11-30)
- The owner's own definition: ramen has oil, a cold one too (「ラーメンの定義として冷たくても油が入るのはマスト」); without oil the owner would call it a 〜そば. But the app does not enforce it: 「別にゼロでもいいんだよ」. The oil card says oil normally goes in, a cold bowl too, and 0 ml is accepted with a note that a bowl without oil is fine. This replaces brief v3.0 R5.1 "oil is required".
- How much is up to the cook. Some treat fat as umami, and a shop that uses no MSG may put in a lot. So 5-15 ml (1-3 teaspoons) per bowl is shown as a recommendation, and more or less is fine (owner: 「5〜15 mlを推奨してそれ以上でも以下でもいい」). This replaces brief v3.0 R5.4 "up to about half the tare". It also replaces the 5 ml floor set earlier the same day (「最低でも小さじ一杯」).
  - Amounts are typed in ml and kept in 2.5 ml steps, from 0 up. An amount outside 5-15 ml gets a note that it is less or more than the guide and that this is fine. Nothing is blocked.
  - The owner's remark that a clear-looking bowl with a lot of fat can sit heavy later is not put in the app (no health claims).
- Oil amounts are in ml with teaspoons next to them (「7.5 ml (小さじ1.5)」). The Records oil page and its export drop 振り, like the Bowl tab (2026-11-29). The tare page's "one wave raises the bowl by" line and the New bowl button also say 小さじ1 / タレ instead of 振り (1 wave was always 5 ml = 1 teaspoon).
- A cold soup never takes an oil that sets when cold (owner: 「冷たいスープの場合は植物性の油」「ココナツオイルもそうだけど、基本低温で固まるから」「固まる油は使わない」). Animal fat and coconut oil set; a plant oil that stays liquid is used.
  - The Bowl tab's oil card has a 冷たいスープ checkbox. When it is checked, the card offers only the aroma oils made by drawing aroma into plant oil (scallion, chili, truffle, soybean), and only that one method. Animal fat is not offered, and neither are the methods that take or render animal fat or steep in it (including niboshi in lard). An oil page that uses animal fat gets a note.
  - 冷たいスープ keeps the word スープ: it is the soup in the bowl (broth + tare + oil), served cold.
  - Truffle oil stays: it is a plant oil with the aroma drawn in at low heat (owner).
- Cold ramen and the broth (owner, confirmed): an animal broth with its fat taken off can be served cold, but a rich one sets like a brick when chilled, so most cold ramen pairs a seafood broth with the tare. When 冷たいスープ is checked and the plan has pork or chicken paitan, the oil card says so in one line. It is a cooking hint, not a block.
- The oil is planned with the tare (owner: 「足してもいいよ。ただ、どういう油を使うか。鶏油なのか香味油なのか」). While the Bowl tab works back to the tare's salt % (no tare yet), it also shows the oil card titled 使う油: which oil (chicken oil or other animal fat, or an aroma oil), the method, 冷たいスープ, the amount per bowl, and the oil for the plan's bowls. The choice carries over when a tare is picked.

## Chashu: by weight, pork and beef, nibuta in the broth (owner, 2026-11-30)
- The meat is entered by weight, not by the thickness of its thinnest side (「一番薄い方向の厚み (cm)じゃなくて質量で決めて」). This replaces the input of brief 8.1 ("heating time comes from thickness, not weight").
  - The heating table stays by thickness. The app turns the weight into the thickness of an assumed shape (`MASS_SHAPE` in `src/data/regions.ts`; Claude's assumption, owner approved: 「OK」): a block T thick, 2T wide and 3T long, or a roll D across and 3D long, at 1 g/cm³. A 500 g block reads as about 4.4 cm: 172 minutes to heat up.
  - The table then covers a block up to about 1.65 kg and a roll up to about 0.8 kg. Above that the app does not calculate and suggests cutting the meat into smaller pieces.
  - The low-temperature card says the time is estimated from the weight and that a chunkier piece takes longer, so the thermometer decides. The hold still counts only once the core reaches the target.
  - Pages keep the weight (`massG`). Pages saved before keep their thickness, and backups and exports read both.
- Chicken is taken off the chashu screen. The method names (煮豚, 焼豚) are pork's (「鳥は低温調理と表記が焼豚とかになってるから…トリの項目は外して」). The chicken lines stay in the data and the engine, and chicken pages saved before still read and export.
- Beef is roast only (「牛はローストのみでいい」). The braised, rolled or full-heating style, the braise and the roll are gone for beef. Its methods are the water bath and roast beef in the oven or over fire. Beef is weighed like pork (「厚みも質量で」).
  - The roast conditions are one statement the cook confirms: one intact whole-muscle block with the surface seared first, not tied from pieces, rolled, tenderized, injected or marinated before cooking. Until it is confirmed, no lines or times show. This replaces the six preparation checkboxes.
- Nibuta is 行ってこい: the pork block goes into the broth pot while the broth cooks, and the scum it gives off is skimmed (「調理中の出汁のなかに入れて加熱する方法　灰汁は取る」). Then the pork simmers in a chashu tare of soy sauce, mirin and sake at about 1:1:1, without bubbling (「醤油、味醂、酒を１：１：１とかにしてぐらつかせない程度の温度で煮てしまう」; owner confirmed the pork is simmered in the tare: 「タレで煮る」). The card keeps the brief's 85-95°C for that. The tare can still be saved as a tare page.
  - The tare looks dark, but its salt is low (「見た目と違って塩分濃度は低いからね」). The card says it holds about a third of the soy sauce's salt: about 5%, worked out from the composition table (koikuchi 14.5%, hon-mirin and sake 0%; `chashuTareSaltPct`).
  - Time in the broth (owner's answer): about an hour, a guide (「これわかんないんだよね。大体1時間くらいかな」), `NIBUTA_BROTH_MIN`. The core is always measured before the pork comes out (「中心温度は測る」), so the braise no longer asks for the check only on thick pieces (`THICK_PIECE_CM` is gone).
  - Only in a chintan pot. Not in a paitan: the rolling boil breaks the meat apart (「パイタンだと煮崩れするから基本やらない」). The card says so in one line; it does not look at the plan.
  - Time in the tare (owner's answer): about 30 minutes, a guide (「タレで煮るのは30分くらいでいいよ」), `NIBUTA_TARE_MIN`.

## Long-boil timers: the cook picks the length first (owner, 2026-11-30)
- Before the first step of chicken chintan, chicken paitan or pork, the cook screen asks how long each timer runs (「最初にタイマーはどうするか聞くべき。1時間タイマーを１２回やるのか2時間タイマーを６回、それに準じた3時間タイマー、6時間タイマー、12時間タイマー欲しいな」). Before this every long boil ran in one-hour timers.
  - The lengths are 1, 2, 3, 6 and 12 hours. Each choice is shown as the timers it gives for that broth (a 12-hour pork boil: 1時間 × 12回, 2時間 × 6回, 3時間 × 4回, 6時間 × 2回). A length that does not divide the boil leaves a shorter last timer (chintan at 3 hours: 3時間ごと（2回）).
  - Paitan and pork still stop once at the half, where the water top-ups end, so no timer runs past it. A length that gives the same timers as a shorter one is not offered: for a 12-hour pork boil, 12 hours is the same as 6 hours × 2 and is left out. Whether to keep the half stop with long timers is Claude's choice, to be confirmed by the owner.
  - **Superseded 2026-12-01:** the half stop is gone (see "Long boils: the bones stay under water"). A 12-hour pork boil now also offers 12時間 × 1回; a length is left out only when it gives the same timers as a shorter one (12 hours on a 6-hour paitan).
  - The total time does not change. Each step names the hours it covers (12時間中の3〜4時間目).
  - The shared pot still puts the chicken in at its minute; the timer it falls in is split there.
  - Seafood broths have no long boil and are not asked. A cook already under way from before keeps one-hour timers.

## Katsuobushi and shellfish: in first, heat off before the boil (owner, 2026-11-30)
- For both, the ingredient goes in first and the heat goes off before the water boils (「鰹節も貝もそうなんだけど具材を入れて沸騰する前に火を止める」).
- Thin-cut katsuobushi: bring the water to the boil, add the flakes, turn off the heat before it boils again, leave 2 minutes off the heat, strain (owner: 「沸騰した鍋に鰹入れるんだよ」). Before this the water was heated to about 85°C and the heat went off before the flakes went in.
  - The 85°C is gone. It replaces brief 7.4 "about 85°C, never boiling" for katsuobushi. It had been in the code since the first commit and in the brief's method table, with no owner decision on record (owner: 「約８５度でってだれが決めたの？」).
  - Thick-cut stays as it was (owner's choice: 薄削りだけ変える). It still goes into boiling water, then 5 minutes on low heat, or the 40-minute simmer.
- Shellfish: from cold water, and when the shells open and the water comes to the boil, the shellfish come out and the heat goes off (owner: 「開いて沸いたら引き上げる」). This replaces brief 7.4 "hold 80-85°C for 10 minutes after the shells open". The hold step and its constants are gone. Shellfish has no timed step now, so the character select shows 「タイマーなし」 instead of 0分.

## Character select: the team can be empty (owner, 2026-11-30)
- Every witch can leave the team, the last one too (「キャラ選ぶ時にZeroの状態できないよね」). This replaces the rule that one witch always stays (「魔女は最低1人必要です。」).
  - With no witch, the Plan tab shows only the character select. The team line says no one has joined yet, and the plan below waits for a witch. No combo name shows.
  - The Cook tab asks for a witch on the Plan tab. The Bowl tab still calculates, and its broth line says no witch is picked and the broth counts as 0% salt.
  - A backup taken with no witch restores. A plan still needs one witch or more to give amounts (brief: 魔女を1人または複数選ぶ).

## Long-boil timer, katsuobushi cut, empty team (owner, 2026-11-30)
- Long boils (chicken chintan, chicken paitan, pork) no longer stop the cook every hour (owner: 「12時間煮込みで1時間ずつタイマー止めるのはやめて。だったら何時間おきのタイマーにするかを確認した方がいい」). The Cook tab asks how many hours apart the timer rings: every 1, 2, 3 or 4 hours, or only at the change of stage (stop topping up) and at the end. Until the cook chooses, it rings only at the change of stage and at the end, and the question is outlined. Once the boil has started, the spacing stays. Each timer step says the hours it covers (「全12時間のうち0〜2時間」). An interval that does not divide a stage leaves a shorter last timer, and no minute is lost. The choice is kept in the plan (`checkEveryH`) and in backups.
- Katsuobushi (owner: 「薄削りならこの表記でいいんだけど厚削りなら入れて弱火で5分加熱して止めて冷めるまで待つ」): the thick-cut steps were already built that way (brief v3.3: in at the boil, 5 minutes on low heat, heat off and steep until it cools; over 3 L is cooled actively). The cut was only a 厚削り checkbox on the Plan tab, so it becomes a choice that shows each method (薄削り: 約85°Cの湯で2分 / 厚削り: 弱火で5分、火を止めて冷めるまで), on the Plan tab and at the top of the katsuobushi cooking guide until the first step is done.
- The witch team can be empty (owner: 「魔女を選ぶ時に０の状態はできないの？ 煮干しや貝単体で選ぶ時一個選んで消すってやり方できないね」). Tapping the last witch removes her. With no witch, Plan says to pick one and shows no batch, Cook says to pick a witch first, and Bowl says the broth counts as 0% salt for now. Backups accept an empty team.
- Seasoned egg (owner: 「熱湯から7分で割れないように丁寧に入れる。あと、黄身が中心に来るように最初の１−２分はゆっくり混ぜる」): boiling-water start, 7 minutes from when the egg goes in; lower it on a ladle gently so it does not crack; stir slowly for the first 1-2 minutes so the yolk sits in the middle; then cool in cold water and peel. `EGG_BOIL_MIN` is no longer a placeholder. Claude's research before the decision (most sources start in boiling water for a repeatable time; a cold-water start shifts with the pot, the water and the season) is in the conversation of 2026-11-30, not in the app.
- Merged after PRs #17, #18 and #19 (2026-11-30). Where they overlap, those win:
  - The timer question is the one in "Long-boil timers: the cook picks the length first" (1, 2, 3, 6 or 12 hours, asked before the first step, kept with the cook). The 1-4 hours or stage-only choice in `plan.checkEveryH` was not merged.
  - The empty team is the one in "Character select: the team can be empty". The test that nothing shows NaN with no witch was kept.
  - The thin-cut label follows "Katsuobushi and shellfish": 薄削り: 沸騰した湯に入れ、再び沸く前に火を止めて2分, not 約85°Cの湯で2分.

## Seasoned egg: the soak (owner, 2026-12-01)
- After peeling, the egg soaks in the tare cut with water for half a day (owner: 「皮を剥き終わったらタレと水３：１（水が３）に半日つける」). It is the fourth step on the egg card, after cool and peel; the tip says so too. `EGG_SOAK` in `src/data/methods.ts`. No timer: half a day is too long for the page's countdown.
- Which tare: the bowl (ramen) tare or the chashu tare; either works (「ラーメンだれでいいけど、醤油だと色はつく。塩はあんまり変わらないね。そういえば どっちでもいいよ」, then 「チャーシュー（ダレ）でもいい」). A line under the steps says so, and that a shoyu tare colors the egg while a shio tare hardly changes its color.
- Salt: the liquid's recommended salt is 0.6-1.2%, light, yet you can taste it (「推奨塩分濃度は.6%ー1,2%だけど意外と味を感じる程度の液につけるイメージ」).
- Ratio: Claude pointed out that 1:3 puts the chashu tare (about 4.8%) at about 1.2%, but a 10-16% bowl tare at about 2.5-4%. The owner kept the ratio as a baseline, not a calculation, and moved it to 1 tare to 4 water (「目安は１：３なんだけど基準としてなんだよね。１：３でもないね１：４にしようか」). Claude showed that 1:4 puts the chashu tare at about 1.0% and a 10-16% bowl tare at about 2-3.2%; the owner then chose 1 tare to 5 water (「したら１：５か」). At 1:5 the chashu tare comes to about 0.8%, a 10% bowl tare to about 1.7% and a 16% one to about 2.7%. The card shows the baseline and the recommended salt side by side; it does not work the water out from a tare page.
- Claude's addition: the soak is in the refrigerator, as with the niboshi's overnight soak.

## Noodles: no boil timer (owner, 2026-12-01)
- The noodle card's package-time box and countdown are gone (「麺の茹で時間のタイマーはいらないんじゃない？」). This replaces brief 9 (麺: 袋の表示から茹でタイマーを見せる). The noodle tip stays: store-bought dried noodles, boiled by the package time, and the baking-soda spaghetti fallback.

## Niboshi: blended and unstrained (owner, 2026-12-01)
- Besides the clear broth (simmer and strain), niboshi can be blended (owner: 「頭と腑とって水に一晩つけたやつをそれごとブレンダーに入れて粉砕してスープを作る」). The Plan tab's method options pick 煮出してこす or 粉砕してこさない; clear stays the default.
  - Steps: heads and guts off; water just to cover (「基本ヒタヒタになるまで」), overnight in the refrigerator; blend it all with the soaking water; no straining (「越さない」); no heat until it is served (「加熱のタイミングは最後の提供前でも成り立つ」). The last step keeps it in the refrigerator and combines it with chilled broth (「冷やして合わせる。スープはなんでもいい」); the owner's own example is 3 animal broth to 1 niboshi, which matches brief 5's 3 : 1 hint. No step has a timer.
  - The soak (30 minutes or overnight), extraction strength and second addition belong to the clear broth and are hidden for the blend.
- Salinity: nothing is strained, so the niboshi's own salt stays in. The owner set it to about the shellfish broth (「煮干し本来の塩分を貝と同じくらいでいいんじゃん」): the app uses the shellfish range at its standard amount (0.5 kg/L, 0.1%-0.44%), whatever the grams.
- Amount: the water only covers the niboshi, so the niboshi sets the volume. The plan shows the volume needed after blending. The water reads ひたひた, with no liters and no pot check. Switching the method clears a typed niboshi amount, because an amount belongs to one method.
  - The cooking record keeps the grams and the volume but proposes no change to the clear broth's 50 g/L, and saves no per-liter value for the next plan.
  - Starting value, 2026-12-01: 200 g per liter of blended broth. The owner left it to Claude (「煮干しの初期値は任せるよ。文献調べてご覧」). Published home recipes agree on about 200 g/L for a strong niboshi broth: a blender niboshi ramen uses 60 g with 500 ml water and ends at about 300 ml (haru067.hatenablog.com, 2021-10-21), and a shop owner's home niboshi ramen puts 100 g in 500 ml (note.com/satoshiikuta, 2024-09-22). No source measures a ひたひた blend directly. The cook can still type their own grams.
- The app names no shop. The owner asked about a known shop's recipe; it is not published, and the method here is the owner's own.

## Kombu: cold soak overnight, no heat (owner, 2026-12-01)
- Kombu can also be soaked overnight and extracted without heat (owner: 「昆布もそう。一晩つけて煮ださないで抽出するやりかたもあるよ」). The Plan tab's method options pick 火にかけて温度を保つ (60°C for 60 minutes, unchanged and the default) or 冷蔵庫で一晩の水出し.
  - Steps: put the kombu in the water and soak it overnight in the refrigerator, no heat; take the kombu out and keep the broth in the refrigerator. No step has a timer.
  - Replacement kombu belongs to the heated method: it is hidden for the cold soak, cleared when the method changes, and never counts toward the cold soak's g/L.
  - The heated soak step no longer says "an overnight soak in the refrigerator also works": the cold soak is its own method now.
- Amount and salinity stay as for kombu (20 g/L alone, 10 g/L in a combo; 0.1%-0.2%), for the cold soak and the heated soak alike.
  - Checked against published sources at the owner's request (「昆布の水出しと煮出しの量も調べて」), 2026-12-01. Nothing changes:
    - The usual amount for both methods is 10 g of kombu per liter of water (1%): Toyo Keizai, Sakai City and recipe sites for the cold soak, and city and prefecture handouts for the heated one (Kyoto Prefecture's ichiban dashi uses 20 g in 1,800 ml). Some recipes use 20 g per liter. The app's 10 g/L in a combo is the usual amount, and 20 g/L alone is the stronger end.
    - No source uses more kombu for the cold soak. Higuchi Naoya (note) reports an overnight cold soak, about 10 hours, gives slightly less umami than 60°C for 1 hour; a kombu shop's blog (こんぶ土居) cites analyses where the cold soak came out higher. The difference is small either way.
    - The cold soak runs 3 hours to overnight (about 10 hours) in the refrigerator, and the kombu comes out after that: one article reports less glutamate and off-flavors after 24 hours. The app's steps (overnight, then take the kombu out) match.
    - 60°C for about 1 hour is the heated method in several sources (Yokohama City handout and others), as in the app.

## Long boils: the bones stay under water (owner, 2026-12-01)
- What must hold is that the ingredients stay in the liquid (「基本具材が水分の中に入ってるのがマスト」). The owner picked: top up whenever the bones show, from the start to the end, with no half-way stop.
  - This replaces brief 7.4 「白湯と豚骨は前半だけ差し水し、その後は予定量まで煮詰める」 for chicken paitan and pork. The steps 「水を足すのはここまで」 and 「予定の量に近づけます」 are gone, and so are their ghost and the timer question's half-stop note. Every long-boil timer says: keep a rolling boil, and whenever the bones show, top up until they are just covered.
  - The broth still concentrates as the bones break down; the cooking record keeps the volume and the water used.
  - A 12-hour pork boil can now run on one 12-hour timer.

## Bone swap: new bones at 8 or 12 hours, 24 hours in all (owner, 2026-12-01)
- Some shops boil for a set time, 8 or 12 hours, lift the bones out, put in new bones and keep boiling for 24 hours or more (「店によっては8時間とか12時間とか一定時間煮込んだら骨も出して新しい骨入れて24時間以上煮込み続けるって時もあるよ」). The owner chose to offer it as an option.
  - Plan → Method and batch timeline → 骨の入れ替え, for pork and for chicken paitan: 入れ替えない (default), 8時間で入れ替え, 12時間で入れ替え. Not offered when pork and chicken paitan share the pork pot.
  - Claude's values: the boil is 24 hours in all, and the new bones weigh the same as the first. The Plan card lists them as 入れ替え用の骨（N時間目）. With a pork swap, the pork schedule starts 24 hours before the finish and the 10-14 hour input is hidden.
  - Checked against published sources at the owner's request (「骨の入れ替えは調べて」), 2026-12-01. No source gives an hour or a ratio for a swap in the middle of one boil, so both values stay. What the sources show:
    - Bones are added in batches of a fixed size: 呼び戻し keeps some broth in the pot and adds new genkotsu and water the next day, and one Nakano 家系 shop adds the same 20 kg of genkotsu to its sub-pot every day (Tabelog magazine, 熟成豚骨 箕輪家). A search summary also described a Yokohama shop that splits its bones into thirds and swaps a third every 3-4 hours; the page could not be opened, so it is not relied on. Equal batches match "the new bones weigh the same as the first".
    - Long boils run well past a day: a Hakata shop cooks over two days (博多ラーメンでぶちゃん, note), and search summaries name a 36-hour pork broth and a chicken broth of about two days. 24 hours is the low end of the owner's 「24時間以上」.
    - No source describes a swap for chicken paitan. It stays offered, as the owner chose; long chicken boils of 10 hours and about two days are reported.
  - Cook: a reminder to prepare the new bones the same way as the first comes one preparation before the swap (pork: the blanch or the steaming; chicken: that plus cleaning), then the swap step: lift out the old bones, put in the new ones, top up until they are just covered, back to a rolling boil. The timers run on to 24 hours at the length the cook picked.
  - The cooking record counts both batches of bones and proposes no change to the bones per liter.

## Look and flow after the demo review (owner, 2026-12-01)
- Claude reviewed the demo at phone width. The owner approved the five fixes (「１−５はやっていい」) and asked for a stronger look for the site (「サイト自身の見た目もっと変えてほしい」), with no template to follow.
  1. Cook: the current step comes first, with the step's witch and her line, the timer as a ring and the next action as the gold button. Prep, oil, the method options and (after the first step) the katsuobushi cut fold under 下処理・油・方法. The pressure-cooker note stays in view.
     - The step count and the step list use the same steps. Below Full assist the later hours of a long boil are not listed; they count as part of the step before them. The extraction progress shows once, beside the dish name.
     - The witch's line shows at Standard assist too. Full assist still lists every step; Minimal is unchanged.
  2. Navigation: a tab bar at the bottom with the cooking order (1 計画, 2 調理, 3 タレ, 4 丼) and その他, which opens チャーシュー, ゲスト, 記録 and 設定 with one line each.
  3. Empty screens get a witch and a line (owner approved the lines, 2026-12-01): the chicken on Cook before a broth is picked, the shellfish on Records with no record, the pork witch on Chashu before the region is set.
  4. The Plan tab starts with one line on what the app does and the four steps, each a link to its tab.
  5. 鶏、清湯 and 鶏、白湯 become 鶏清湯 and 鶏白湯 (English: Chicken chintan (clear), Chicken paitan (creamy)). The combo name shows once, on the team line; the summary card leads with the finished volume. The pot inputs fold under 鍋 with a one-line summary.
- Other fixes from the review: an empty tare circle keeps the 召喚する label (disabled); 別のタレを召喚する前に、新しい丼を始めてください。 shows only while the bowl is locked. The Bowl tab has a heading, 丼を仕上げる.
- The look keeps brief 12's colours (night navy and purple, soup gold, ghost white; green only for the 2.0% warning) and makes them deeper: a night page with a gold glow (stars and a crescent moon in the margins on wide screens), glassy cards, a rounded display face (Fredoka, SIL OFL 1.1, Latin only, bundled in src/ui/fonts with its licence; Japanese falls back to the system rounded gothic), and one gold primary button for the next action. The app bar has a mark (a bowl of gold broth under a crescent moon) and a tagline. The grimoire theme follows with parchment colours.
- Tare tab, after the owner tried it (「タレのページちゃんと動いてないしなんか枠から出てたりする」):
  - On a computer the builder used two columns that did not fit the 560px page column, so the fields ran out of the card. It is one column at every width now, and the circle keeps a small margin inside its card.
  - On a phone the chips sit far below the circle, so a tap showed nothing where the cook was looking. The chips now come right after the circle, then the ingredient rows; name and type moved down beside Save. While the circle is scrolled up out of view, a small gauge floats above the tab bar with the tare's salt % and the target, and a tapped chip flies to it. It never shows above the circle, where the saved pages are. No green.

## Shio core: the Flower of Life blooms instead of turning (owner, 2026-12-01)
- Asked how the shio Flower of Life was doing (「塩のフラワーオブライフはどうなってるの？」). It was built (7 circles, two more per extract, 19 at most), but at the usual core size its 4px lines filled in to a gold lump, and the outer circles were added in a fixed order that grew a lump on one side.
- The owner chose to change how it moves (「フラワーオブライフの演出変えようか。回すんじゃなくて」), first as circles opening out of the centre; that read as weak (「弱いね。花火みたいな感じは？ 円が一個ずつ咲いてくのもいい」), so **each circle goes up as a firework, one at a time**: a spark flies from the centre to the circle's place, bursts with sparks and falling glitter, and the ring opens in white and settles gold. An extract adds two circles, which go up one after the other; opening a page fires its circles in a quick run. The bursts are drawn at full size, outside the core's scale. **On a shio circle nothing turns**: the sweet ring and the extract crests stay still, at rest and during the summon. Shoyu and miso circles turn as before.
- With it (Claude, so the figure reads): shio lines are 1.6px; each extract adds two circles across the centre from each other, the six between the petals first (13 = a six-fold rosette), then the six outer corners (19 = the Flower of Life).
- The summon on a shio circle fires every circle again, centre first, then the six, then the twelve, and ends with one big burst from the centre. The figure's place, orientation and size do not change (owner, 2026-11-24); its circles are drawn again as fireworks, by the owner's choice here. The chant says 「花よ、咲け。」 instead of 「魔法陣よ、回れ。」 (owner approved, 2026-12-01).
- The broth witches' crests grow the flower too (owner: 「塩はそだてていいよ」): with a broth picked, salt alone shows nine circles rather than the plain seven.
- No enclosing circle when all nineteen are drawn (owner: 「円をあえてなしにしよう」): the Flower of Life stays open, the nineteen circles alone.

## Summon show like a pachinko confirm (owner, 2026-12-01)
- 「魔法陣の演出自体が弱いよね。もっと全体的に派手にパチンコの確定演出みたいな」. The summon (still 10 s, then the reveal) is now a show, for every tare:
  - Lights out over the whole page except the circle; the page scrolls the circle to the middle.
  - The caster cuts in: the broth witch large on a band in her colour, with the chant in big type.
  - The outer ring climbs blue (「魔力充填」), red (「魔力全開！」), gold, with one tinted flash at each step; then rays pulse behind the circle and 「召喚成功！！」 slams in on a dark band and shakes.
  - A tare on target (the gauge ring in its band; a saved page counts when its circle is complete) gets 「会心の一杯！！」: the ring and rays in a rainbow, the letters cycling its colours. The rainbow has no green (pink, red, orange, yellow, light blue, violet): green stays the 2.0% warning.
  - At the reveal, confetti falls across the screen and keeps falling on the Bowl tab the summon opens. The phone vibrates at each step where it can.
  - While building, the moment the tare lands on target the circle calls 「ジャスト！」.
- Kept: the core never moves, turns, shakes or changes size (only the words shake); at most one flash every two seconds; with reduced motion none of this plays and the summon finishes at once.
- Words: Claude first used pachinko words (チャンス！, 激アツ！！, 召喚確定！！, 虹色確定！！); the owner said they do not fit (「これは違うでしょ」) and picked the magic set: 魔力充填 → 魔力全開！ → 召喚成功！！, and 会心の一杯！！ on target (English: Charging, Full power!, Summoned!!, Perfect bowl!!). The owner on the show itself: 「演出は素晴らしい」. The target call while building stays ジャスト！ (Just right!).

## Witch lines approved (owner, 2026-12-01)
- 「セリフはいいと思うよ」: the owner approved the lines Claude drafted on 2026-12-01, as they are in `src/i18n/witchLines.ts`:
  - the cooking steps added that day: blended niboshi (cover, blend, keep cold), the kombu cold soak, the long-boil top-up and the bone swap (prepare the new bones, swap them);
  - the empty screens: Cook, Records and Chashu;
  - the shio summon chant 「花よ、咲け。タレよ、輝け。いでよ、ラーメン！」.

## AWS Region: us-east-2 (owner, 2026-12-01)
- 「リージョンは us-east-2 で」: the backend is deployed to us-east-2 (Ohio), not Tokyo. `docs/deploy-aws.md` says us-east-2 throughout.
- The model stays Claude Sonnet 5.5 through `global.anthropic.claude-sonnet-5-5`. us-east-2 also offers `us.anthropic.claude-sonnet-5-5`, which keeps reads in US Regions; switching is a one-line change in `backend/infra/cdk.json`.
- First deploy uses the existing `trivia-deploy` IAM user (owner: stop and report on any permission error).

## Label-reading model: Kimi K3.1 (owner, 2026-12-02)
- Claude could not be used: in the deploy account every Marketplace-billed model (Claude Sonnet/Opus/Haiku 5.5, GPT, Grok) answered `AccessDeniedException: … is not available for this account`, through both `global.` and `us.` profiles. Models sold by AWS directly worked. Asked whether to switch to Opus (「だったらOpusにする？」): Opus was blocked the same way.
- The owner: 「変な話イメージを調べるだけだからそれに適したモデル使えばいいんじゃない？」. Claude tested the models the account can use on two Japanese labels (白だし with 9 ingredients, a ramen soup with 26 and a per-serving table) through the backend's own prompt, schema and checks. Results are in `docs/deploy-aws.md`, step 3. Only Kimi K3.1 read the 26-ingredient label fully every time, but at 24–30 s, at API Gateway's 29 s limit.
- The owner: 「Kimi K3.1でいいじゃん」. Configured as `us.moonshotai.kimi-k3.1` with `bedrockRequestFields` `{"reasoning":{"effort":"low"}}` (the backend now accepts a `reasoning` field). With it: 3/3 correct on the 9-ingredient label in 5–6 s, 4/4 on the 26-ingredient one in 8–10 s. Not yet checked on photos of real labels.
- Deployed to us-east-2 on 2026-12-02 with the `trivia-deploy` IAM user. API: `https://y6nmv5zbd0.execute-api.us-east-2.amazonaws.com`. Catalog seeded (23 items, version 2).

## Contest-sized limits on the label reader (owner, 2026-12-02)
- 「これはまだコンペ出品専門だからね」: the app is for the contest only, so the backend is sized for a few judges.
- The owner asked why a 30 USD budget still allowed thousands a day (「＄３０制限なのに…いみがわかんない」): a budget only emails; it stops nothing. The owner approved (「いいよ」):
  - WAF: 10 requests per IP per 5 minutes (was 100), the lowest WAF allows. About 8 label reads per person per 5 minutes, since the browser keeps the CORS check for 10 minutes.
  - A budget action on the existing 30 USD monthly budget: at 100% actual cost it attaches `RamenWitchStopLabelReads` (deny Bedrock invoke) to the label reader's role. Reads then fall back to manual entry. Created with the CLI, outside the CDK stack; `docs/deploy-aws.md` says how to reverse and remove it.
  - Lambda concurrent executions: an increase from 10 to 1000 was requested in us-east-2 (the account's 10 is shared with trivia). Granted on 2026-12-02 (the request shows CASE_CLOSED; the account limit reads 1000). `analyzeReservedConcurrency` is now 1 and deployed: one label read at a time, about $400–750 a day at most instead of about $3,800.
  - Checked live after deploy: a single read returns 200. Two reads at the same moment: the first returns 200, the second HTTP 500 `internal_error` (a Lambda throttle), which the app shows as "the server could not take the photo" and then offers manual entry.
- After judging, delete the stack and the budget stop (`docs/deploy-aws.md`, section 14).

## App domain: ramenwitch.com (owner, 2026-12-02)
- The owner bought `ramenwitch.com` through Replit (Name.com is the registrar behind it) and asked for the app to be served there (「１、２やってください」, with ③ approved). The app stays on GitHub Pages; Replit only holds the domain.
- DNS (owner, in Replit: the project's Domains → ramenwitch.com → Manage): Replit's A record (34.111.179.208) removed; four A records for the apex to GitHub Pages (185.199.108–111.153) and `www` as a CNAME to `handraisebyfifteen.github.io`. Replit's `replit-verify` and `_dmarc` TXT records stay. The Replit project is not published; if it ever is, Replit may point the domain back at itself.
- Live on 2026-12-02: custom domain set 18:38 JST, certificate for `ramenwitch.com` and `www.ramenwitch.com` issued 18:39, HTTPS enforced. `http://`, `www` and the `github.io` address all redirect to `https://ramenwitch.com/`.
- Backend: `allowedOrigins` adds `https://ramenwitch.com` and `https://www.ramenwitch.com`. `https://handraisebyfifteen.github.io` stays, so the app keeps working until the domain is live.
- App data lives in each browser per site, so anything saved on the `github.io` address does not carry over to `ramenwitch.com`.

## Everyday witch art for the grimoire theme (owner, 2026-12-03)
- The owner supplied a non-Halloween version of the six witches and a group picture (「これがハロウィンじゃないヴァージョン」).
- The grimoire theme (settings "plain") now shows this everyday set. The costume theme keeps the Halloween set. Until now both themes showed the Halloween set (decision of 2026-11-29: the witches are the characters, so they appear in both themes).
- The everyday group picture (the six around a glowing cauldron, no pumpkins) shows in the grimoire theme on the Guests tab, where the Halloween group picture shows in the costume theme. This updates the 2026-11-29 line that the group picture is costume-only. The costumed guests and the ghost stay costume-only.
- Files: `art/witches/{original,cutout,web}/<witch>-plain.*` and `group-plain.*`, made the same way as the first set. The dist image limit (600 KB) now applies per set, since a visitor loads only the set of their theme.

