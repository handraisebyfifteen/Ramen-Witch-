# Calculation engine: requirements

Source: product brief sections 6, 7, 11, 16.

## R1 Units
1. One wave = 5 ml; one tablespoon = 3 waves. Tare density: shoyu 1.15, shio 1.10, miso 1.20 g/ml. Soup 1.00 g/ml.
2. Conversions between wave, tsp, tbsp, ml, g (and display units oz, lb, cup, °F) round-trip without changing stored values.
3. Tare amounts display rounded to half waves (2.5 ml); the first cast rounds down.

## R2 Salinity
1. Finished salinity = (tare g × tare % + soup g × soup %) ÷ (tare g + soup g).
2. Salinity is unchanged when tare and soup scale by the same factor.
3. Salinity rises when tare rises and soup is fixed.
4. Target salinity → tare amount → salinity round-trips.
5. Tare salinity = Σ(ingredient g × labeled %) ÷ total tare g.
6. Soup salinity per brief 7.2, as a range {low, high}. Combos use the volume-weighted average of lows and highs separately. Shellfish upper bound = max(0.1, 0.88 × kg shell-on clams per L).
7. Range check 0.8%-1.2%. Out of range gives a warning flag only.

## R3 First cast and top-up
1. First cast g = bowl g × (1.0 − soup high) ÷ (tare % − soup high), rounded down to half waves. It never gives more than 1.0% for any soup salinity inside its range.
2. A saltier soup never gets a larger first cast.
3. Top-up g = bowl g × D ÷ (tare % − lower edge − D). Level 4: D 0.3, edge 0.5. Level 3: D 0.6, edge 0.2. Levels 1 and 2: D 0.8, edge 0 (treated identically).
4. For any in-band salinity, tare 5%-25%, bowl 250-450 g, the result lands in 0.8%-1.2%.
5. Cap: finished salinity with the soup at its low bound never passes 1.2%; the top-up is cut and a flag is returned.
6. Level 5 returns no top-up. The engine offers no second top-up.
7. Levels 1 or 2 after a first cast set a "check the tare page" flag.

## R4 Batch and pot
1. Bones kg = kg per liter × liters; the reverse round-trips. Richer level never needs fewer bones for the same volume.
2. Dashi water = finished volume ÷ yield. Kombu warning above 20 g/L in a combo and 30 g/L solo.
3. Pot capacity = π × (d/2)² × depth. Output never exceeds the max fill for the pot type.
4. Bone soup starting water = 2 × bone weight.

## R5 Chashu
1. Heating time from the thickness table by linear interpolation; roll never slower than block.
2. Outside the table returns "not calculated".
3. Region rule lookup; unknown region → Other; rolled in Australia → 75°C; target never below the region rule nor 60°C.
4. Total time = heating time + hold time. Water bath temperature = target + 1°C.
