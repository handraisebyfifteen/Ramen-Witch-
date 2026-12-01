// Method and time table (brief 7.4). OWNER REVIEW (brief v3.0 section 15: method and time table): initial values.
export const METHOD = {
  katsuobushi: { thinMin: 2, thickLowMin: 5, thickAltMin: 40 }, // v3.3: thick 5 min low, then off-heat steep; alt up to 40 min
  chintan: { tempC: 85, maxC: 93, minutes: 240 },
  paitan: { minutes: 360, blanchMin: 5 }, // blanch: a quick dip until the surface turns white (research; owner approved 2026-11-30)
  pork: { blanchMin: 15, minutes: 480 }, // blanch 10-20 min, then rolling boil
  kombu: { tempC: 60, minutes: 60 },
  niboshi: { soakMin: 30, simmerMin: 5 },
} as const;

/**
 * Bone swap for pork and chicken paitan (owner, 2026-12-01: some shops boil 8 or 12 hours, lift the bones out, put in
 * new bones and keep boiling for 24 hours or more). The swap hours are the owner's. The 24-hour total and new bones
 * equal in weight to the first are Claude's; no published source gives either for a mid-boil swap (checked
 * 2026-12-01, see decisions.md).
 */
export const BONE_SWAP = { atHours: [8, 12] as const, totalHours: 24 } as const;
export type BoneSwapH = (typeof BONE_SWAP.atHours)[number];
export type BoneSwapSoup = 'pork' | 'chicken_paitan';

/** How bones are cleaned before the long boil (owner, 2026-11-30). */
export type PreCook = 'blanch' | 'steam';
export const PRE_COOKS: readonly PreCook[] = ['blanch', 'steam'];
/**
 * Steaming instead of blanching (owner, 2026-11-30): 15 minutes, or 20 from 10 kg of bones, turning the bones over
 * at 10 minutes so they cook through. The same for pork, beef and chicken. The scum comes out as in a blanch.
 */
export const STEAM = { minutes: 15, largeMinutes: 20, largeFromKg: 10, flipAtMin: 10 } as const;
export const steamMinutes = (kg: number): number => (kg >= STEAM.largeFromKg ? STEAM.largeMinutes : STEAM.minutes);
/** Minutes to pull the innards out of blanched or steamed chicken bones and rinse them. Claude's value; owner approved 2026-11-30. */
export const CLEAN_CHICKEN_MIN = 15;

/**
 * Seasoned egg (owner, 2026-11-30): into boiling water, gently so it does not crack; stir slowly for the first
 * 1-2 minutes so the yolk sits in the middle; 7 minutes from when it goes in.
 */
export const EGG_BOIL_MIN = 7;
export const EGG_STIR_MIN = { from: 1, to: 2 } as const;
/**
 * After peeling, the egg soaks in the tare cut with water for half a day (owner, 2026-12-01:
 * 「皮を剥き終わったらタレと水３：１（水が３）に半日つける」). The ratio is a baseline, later 1 to 4
 * (「目安は１：３なんだけど基準としてなんだよね。１：３でもないね１：４にしようか」), then 1 to 5 (「したら１：５か」).
 * The liquid's recommended salt is
 * 0.6-1.2%, light, yet you can taste it (「推奨塩分濃度は.6%ー1,2%だけど意外と味を感じる程度の液につけるイメージ」).
 * In the refrigerator is Claude's addition.
 */
export const EGG_SOAK = { tare: 1, water: 5, saltPct: { from: 0.6, to: 1.2 } } as const;
/**
 * Nibuta 行ってこい (owner, 2026-11-30): the pork cooks in a chintan pot for about an hour (「大体1時間くらいかな」),
 * a guide, and the core is always measured. Not in a paitan: the rolling boil breaks the meat apart.
 */
export const NIBUTA_BROTH_MIN = 60;
/** Then about 30 minutes in the 1:1:1 chashu tare, a guide (owner, 2026-11-30: 「タレで煮るのは30分くらいでいいよ」). */
export const NIBUTA_TARE_MIN = 30;
