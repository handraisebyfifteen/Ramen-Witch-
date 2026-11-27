// Method and time table (brief 7.4). OWNER REVIEW (brief v3.0 section 15: method and time table): initial values.
export const METHOD = {
  katsuobushi: { tempC: 85, thinMin: 2, thickLowMin: 5, thickAltMin: 40 }, // v3.3: thick 5 min low, then off-heat steep; alt up to 40 min
  chintan: { tempC: 85, maxC: 93, minutes: 240 },
  paitan: { minutes: 360 },
  pork: { blanchMin: 15, minutes: 480 }, // blanch 10-20 min, then rolling boil
  kombu: { tempC: 60, minutes: 60 },
  shellfish: { afterOpenMin: 10, holdLowC: 80, holdHighC: 85 },
  niboshi: { soakMin: 30, simmerMin: 5 },
} as const;

/** Placeholder until the owner confirms. Soft-boiled seasoned egg. */
export const EGG_BOIL_MIN = 7;
/** Thickness (cm) from which the braise asks for a thermometer check. Placeholder. */
export const THICK_PIECE_CM = 3;
