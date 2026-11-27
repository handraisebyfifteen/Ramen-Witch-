# Brief v3.3 changes: requirements

Source: owner's v3.3 brief supplied 2026-11-27. This spec is the delta from stored v3.0. Owner authorization: furnace 45%-85% mapping, shio carrier-liquid input, and MSG/dashi packs use/do-not-use setting. Broad terminology rename, salt-label conversion and photo OCR remain on hold.

## R1 Circle character and shio sweet guide
1. [6.4] "Inside that frame, the size of the core shows the salt's share of the tare. Salt share = salt-ingredient g ÷ total tare g." Owner implementation decision 2026-11-27: drawn core scale = 45% at 0 salt share to 85% at 100%, linear and clamped. Outer frame is unchanged.
2. [6.3] For shio, "when the salt is dissolved in a liquid ... the salt core liquid is that liquid". Ingredient rows can mark one or more carrier liquids and enter their ml. Sweet ratio = sweet amount (g/ml stored amount) ÷ total carrier ml ×100. For shoyu/miso, denominator remains core liquid amount. The 20%-40% (shio owner range usually 20%-33%) is a guide only, never a warning or block.
3. [6.5, 13] MSG/dashi-pack choice: Use / Do not use. In Do-not-use mode those two generic choices are not offered; show dried vegetables, mushrooms, kombu and dried goods and one neutral line: it takes more ingredients and costs more. Existing pages containing them remain valid and visible; no judgment.

## R2 Blends
[5] "No fixed ratio": remove all 3:1 recommendations. Any user share is accepted. Existing volume-weighted lower/upper salinity drives planned tare. A larger seafood share raises the weighted broth salt and cannot increase planned tare.

## R3 Batch/timeline/cooling
1. [7.4] Thick-cut katsuobushi: add at boil, low heat 5 min, heat off and steep until cooled. Up to about 3 L may cool at room temperature while steeping; above 3 L gets active quick cooling (for example ice bath). Strain; anything not used goes to fridge. Alternative simmer up to 40 min.
2. [7.4] Chicken chintan optional first stage 50°C for 1 h, then 85°C (93°C max), 4 h. Scum choice: skim/leave, no judgment.
3. [7.4] Kombu replacement in long pots after 1-2 h; replacements count toward total g/L and warnings.
4. [7.4] Niboshi: soak 30 min or overnight in fridge; light 5 min; strong about 20 min at 95°C. Optional second addition after quick cooling, rested in fridge, then about 95°C for 10 min. Total g/L controls salinity (example 133 g/L ≈0.53%).
5. [7.4] Pork reverse schedule: leg/head 10-14 h, chicken feet 6 h, back bones 3 h, niboshi 2 h; each addition ends at selected finish; total = longest. Optional heat-off hand-blender finish warns hot splashes.
6. [11 rule 5] Cooling is absolute. No food room-temperature rest/maturation except <=3 L thick katsuobushi while steeping; it then ends in fridge.
7. [4] Prep facts are available as placeholder instruction facts; do not create final owner dialogue.

## R4 Oil additions
[7.6] Add methods: same-day skim at about 2 h and paper-filter; equal water + aromatics until water boils off/oil clears; crushed niboshi in lard warm 3-4 h; soybean oil stays liquid when cool; bowl finish mixed/emulsified or floated. Descriptive only, no judgment/health claims.

## R5 Chicken and beef chashu
1. [8.1] Existing thickness interpolation applies to pork/chicken/beef; block/roll mapping as brief.
2. [8.3] Chicken region lines, checked 2026-11-27. Lowest line is used for water bath. Canada uses pieces 74°C, not whole bird 82°C. Chicken always requires core check; color or surface sear is insufficient.
3. [8.4] Beef styles: intact whole-muscle roast (not rolled/tenderized/injected/pre-marinated; surface heated first) uses table A where available. Rolled, tied pieces, tenderized or pre-marinated uses table B. Every plan has core target. Regions without table-A roast line use their table-B line.
4. Beef table A: JP 60°C 12 min. US: 54.4/112, 55/89, 56.1/56, 57.2/36, 57.8/28, 58.9/18, 60/12, 61.1/8, 62.2/5, 62.8/4 (°C/min). Other regions fall back B.
5. Table B: JP 75/1,70/3,69/4,68/5,67/8,66/11,65/15; US 62.8°C +3 min rest; CA63; UK60/45,65/10,70/2,75/0.5,80/0.1; AU75; NZ65/15,70/3,75/0.5; DE/AT70/2; KR75/1; HK75/0.5,70/2,65/10,water bath60/45; Other70/2.
6. [8.6] Never below region/meat line and 60°C, except US roast-style beef table A down to 54.4°C/112 min. Hold starts after core target. Thermometer required.
7. Recipe pages/session export store meat, beef style, target line/time. Tools can register circulating water bath.

## R6 Settings, fixed rules, tests
1. Update steering to v3.3 and fixed rules 5, 11. Remove MSG setting from reviewer Not-yet; leave terminology, label conversion/OCR on hold.
2. Required properties [16]: core size monotonic/clamped, outer unchanged; shio ratio denominator carrier ml; no fixed ratio copy; blend salinity/tare monotonic; reverse schedule ends together; niboshi total drives salinity; no prohibited room-temperature advice; chicken never pork table; Canada no whole-bird; beef style selects correct table/fallback; only valid US roast may be below60.
