// Draft — owner review. The owner approves the final dialogue before release.
//
// All witch dialogue lives in this file. The six broth witches are friends who cook with the user, and they
// talk like a six-person comedy troupe (brief section 4, roster sheet):
//   katsuobushi  かつお節  the leader: runs the show, short orders, the final word
//   chicken      鶏ガラ    the mood-maker: cheerful and bright
//   pork         豚骨      the runaway funny one: loud, goes too far, "more bones, richer soup"
//   kombu        昆布      easygoing: slow, sleepy, relaxed
//   shellfish    貝        the sensible one: polite, precise, common sense
//   niboshi      煮干し    sharp-tongued and contrary, but right
//
// Rules for every line (src/i18n/witchLines.test.ts checks the ones a test can check):
// - Japanese is the original. English is a localisation, not a word-for-word translation.
// - Short, for a phone. Each line carries one real cooking instruction that matches the step text.
// - No numbers. Times, temperatures and amounts come from the engine and appear in the step text.
// - No health claims, no brand names. Nothing suggests leaving broth out; overnight always means the refrigerator.
// - Use ’ for apostrophes. React escapes ' and some tests look for the raw line in the page.
//
// Chicken and pork both speak the shared bone steps (setup, boil, top-up, strain, bone swap). The cooking
// guide looks lines up by step only, so those lines suit either bone witch.

import type { StepKey, Witch6 } from '../engine/timeline';
import type { Lang } from './strings';

export interface WitchLines {
  /** What the step's witch says under the step text (Full assist). */
  steps: Record<StepKey, string>;
  /** The leader's closing order on the last step (Minimal assist). */
  leaderLine: string;
  /** Niboshi's one-liner when the upper salinity estimate reaches the 2.0% warning line. */
  niboshiWarning: string;
  /** The broth witch's chant while the circle summons the bowl. */
  summonChant: (witch: string) => string;
  /** The same chant for a shio circle, which blooms instead of turning (owner, 2026-12-01). */
  summonChantShio: (witch: string) => string;
  /** What each witch says on the plan page's select screen when she is in focus. */
  selectLines: Record<Witch6, string>;
  /**
   * Empty screens (owner, 2026-12-01: a witch and one line instead of a bare form). Who speaks is fixed in the UI:
   * the chicken on the Cook tab before a broth is picked, the shellfish on an empty Records tab, the pork witch on
   * the Chashu tab before the region is set.
   */
  emptyLines: { cook: string; book: string; chashu: string };
}

const ja: WitchLines = {
  steps: {
    // Chicken and pork, shared bone steps
    bonesSetup: '骨コンビ参上！ 骨を入れて、水はかぶるまで！',
    heatBoil: '強火でぐらぐら！ 混ぜる！ アクはもう下処理で出たよ！',
    steamStart: '蒸し器に骨を並べて蒸す！ アクはここで出す！',
    steamFlip: '上下ひっくり返す！ 火の通りムラは許さない！',
    steamFinish: 'もうちょっと蒸す！ 湯気でぽかぽか！',
    boilTopup: '骨が出たら足し水！ 出しっぱなしはかつお節に怒られる！',
    prepSwapBones: '次の骨の出番が近いよ！ 下処理して待たせといて！',
    swapBones: '交代の時間！ 古い骨は出して、新しい骨を入れて！',
    strain: 'こしたら余りは急いで冷まして冷蔵庫！ はい解散！',

    // Chicken (鶏ガラ), chintan only
    chintanPrewarm: 'まずは骨をぽかぽかに。沸かさないよ、まだだよ！',
    heat85: 'そーっと、そーっと。ぐらっときたら火を弱める！',
    holdChintan: '澄んでる澄んでる！ 骨が顔を出したら水を足してね！',

    // Pork (豚骨), pork only
    blanch: '下ゆでだ！ アクはここで出す！ ついでに骨も増やしとく？',
    discardBlanch: 'ゆで汁は捨てる！ えっ飲まないの？ 捨てる！ 新しい水！',
    addChicken: 'お待たせ、鶏の出番！ 骨がかぶるまで水を足してね！',
    steamRinse: '出た汁は捨てる！ 骨を洗う！ それから鍋へ！',
    blanchChicken: 'さっと下ゆで！ 白くなったら引き上げてね！',
    cleanChicken: '火が通ったから内臓が取れる！ 洗ってきれいに！',
    prepChicken: 'そろそろ鶏の準備！ 豚骨はそのまま沸かしててね！',

    // Katsuobushi (かつお節), the leader
    kfHeat: 'おい豚骨！ つまみに触るな！ 火加減は画面のとおりだ！',
    kfSteep: '入れたら混ぜるな！ 待て！ …鶏ガラ、お前もだ！',
    kfThickLow: '弱火のままだ。タイマーが鳴るまで全員動くな！',
    kfThickAlt: '別の手でいくぞ。弱めに煮出せ。火から目を離すな！',
    kfCoolSmall: '火を止めろ。冷めたらこして冷蔵庫だ。出しっぱなしにするな！',
    kfCoolLarge: '量が多いぞ！ 氷水で一気に冷やせ！ ぼやぼやするな！',
    kfStrain: 'こせ。絞るな。余りは冷まして冷蔵庫。…ったく、やっと静かだ。',

    // Kombu (昆布), easygoing
    kbSoak: '沸かさないでねぇ…低い温度で…ゆっくり…ぐう。',
    kbRemove: '…ん？ 出番？ 沸く前にわたしを出してぇ…',
    kbReplace: 'くたびれた昆布は交代…新しい子を入れて、時間がきたら出してねぇ',
    kbStrainCool: 'こして…すぐ冷まして…冷蔵庫へ…わたしはお昼寝へ…',
    kbColdSoak: '火はいらないよぉ…冷蔵庫でひと晩…いっしょに寝よ…',
    kbColdRemove: 'おはよぉ…わたしを出して…だしは冷蔵庫ねぇ…',

    // Shellfish (貝), the sensible one
    shCold: '冷たい水から始めます。豚骨さん、強火はまだです。',
    shOpen: '開いて沸いたら引き上げます。煮続けると身が硬くなります。',
    shPull: 'こして、冷まして、冷蔵庫。普通にやれば大丈夫です。',

    // Niboshi (煮干し), contrary but right
    nbPrep: '頭とワタは取れ。面倒？ 知らないよ。苦くなるだけ。',
    nbSoak: 'つけ置きは省くな。文句ある？ 味に出るんだよ。',
    nbSoakFridge: 'ひと晩つけるなら冷蔵庫。なんだ、当たり前だろ。',
    nbSimmer: 'タイマーで終わり。豚骨みたいに煮続けたら苦いだけ。',
    nbCool: 'すぐ冷ませ。出しっぱなし？ ばか言うな。',
    nbSecondRest: '追い煮干しを入れて冷蔵庫で休ませる。…こっちは休みなしだよ。',
    nbSecondHeat: 'また温める。タイマー見てるか？ こっちは見てるぞ。',
    nbStrain: 'こして冷まして冷蔵庫。…ふん、悪くないじゃないか。',
    nbCover: 'ひたひたでいい。水を張りすぎたら薄まるだけだろ。',
    nbBlend: '水ごと全部回せ。こすなよ？ アクも味のうちなんだ。',
    nbKeepCold: '火は最後。冷やして合わせて、出す前に温める。いいな？',
  },
  leaderLine: 'こせ！ 急いで冷ませ！ 冷蔵庫だ！ 出しっぱなしは許さんぞ！',
  niboshiWarning: '警告線だ。止めないよ。自分の舌で確かめな。',
  summonChant: (witch) => `${witch}: 魔法陣よ、回れ。タレよ、輝け。いでよ、ラーメン！`,
  summonChantShio: (witch) => `${witch}: 花よ、咲け。タレよ、輝け。いでよ、ラーメン！`,
  selectLines: {
    katsuobushi: 'あたしが仕切る。沸いたら入れて、また沸く前に止めろ！',
    chicken: 'はーい出番！ 静かに煮れば澄む、ぐらぐらなら白く濁るよ！',
    pork: '骨は多いほど濃くなる！ 下ゆでしてから強火でいくぞー！',
    kombu: 'ふわぁ…呼んだ？ 沸く前に、わたしを出してねぇ…',
    shellfish: '冷たい水から始めます。殻が開いたら、早めに引き上げます。',
    niboshi: '選んだの？ ふん。頭とワタは取れよ。苦くなるから。',
  },
  emptyLines: {
    cook: 'どのだしから煮る？ 選んでくれたら、手順はぜんぶ任せて！',
    book: '記録はまだありません。煮たら書き残すと、次の量が育ちます。',
    chashu: 'チャーシューだー！ 地域を決めたら、安全な加熱を出すぞ！',
  },
};

const en: WitchLines = {
  steps: {
    // Chicken and pork, shared bone steps
    bonesSetup: 'Bone duo, reporting in! Bones in, water just over the top!',
    heatBoil: 'Big flame, big boil! Stir! The prep took most of the scum!',
    steamStart: 'Into the steamer! The scum comes out here!',
    steamFlip: 'Flip them, top to bottom! Cook them through evenly!',
    steamFinish: 'A little more steam! Nice and toasty!',
    boilTopup: 'Bones showing? Water in! Bare bones get us yelled at!',
    prepSwapBones: 'Next bones up soon! Prep them and keep them waiting!',
    swapBones: 'Shift change! Old bones out, new bones in!',
    strain: 'Strain, cool the rest fast, refrigerate! Okay, scatter!',

    // Chicken, chintan only
    chintanPrewarm: 'Warm the bones up nice and cozy. No boiling. Not yet!',
    heat85: 'Gently, gently. If it starts to roll, turn it down!',
    holdChintan: 'So clear! If a bone peeks out, add water!',

    // Pork, pork only
    blanch: 'Blanch time! The scum comes out here! Sneak in more bones? No?',
    discardBlanch: 'Dump that water! What, we don’t drink it? Dump! Fresh water!',
    addChicken: 'My turn, finally! Chicken in, water up till the bones hide!',
    steamRinse: 'Dump the drippings! Rinse the bones! Then into the pot!',
    blanchChicken: 'Quick dip! Pull them out once they turn white!',
    cleanChicken: 'Cooked through, so the innards come right out! Rinse!',
    prepChicken: 'Chicken prep time! Keep that pork pot boiling!',

    // Katsuobushi, the leader
    kfHeat: 'Hey, Pork! Hands off the dial! Heat as the screen says!',
    kfSteep: 'Flakes in. No stirring! Wait! …That means you too, Chicken!',
    kfThickLow: 'Keep it low. Nobody moves till the timer rings!',
    kfThickAlt: 'Plan B. Gentle simmer. Eyes on the flame!',
    kfCoolSmall: 'Heat off. Cool, strain, refrigerate. Don’t you leave it out!',
    kfCoolLarge: 'Big batch! Ice bath, fast! Quit dawdling!',
    kfStrain: 'Strain. Don’t squeeze. Cool, refrigerate. …Finally, quiet.',

    // Kombu, easygoing
    kbSoak: 'Don’t let it boil… low and slow… zzz.',
    kbRemove: '…Hm? My turn? Take me out before it boils…',
    kbReplace: 'Tired kombu clocks out… new piece in, out when the timer’s up.',
    kbStrainCool: 'Strain… cool it quick… into the fridge… and me, a nap…',
    kbColdSoak: 'No heat needed… overnight in the fridge… we both sleep…',
    kbColdRemove: 'Morning… take me out… the broth stays in the fridge…',

    // Shellfish, the sensible one
    shCold: 'We start in cold water. Pork, the big flame can wait.',
    shOpen: 'Open and boiling? Lift them out. Boil on and they go tough.',
    shPull: 'Strain, cool, refrigerate. Just do it normally.',

    // Niboshi, contrary but right
    nbPrep: 'Heads and guts off. Too much work? Not my problem. Bitter.',
    nbSoak: 'Don’t skip the soak. Got a problem? It shows in the taste.',
    nbSoakFridge: 'Overnight means the fridge. What? That’s obvious.',
    nbSimmer: 'Stop at the timer. Boil it like Pork does and it’s just bitter.',
    nbCool: 'Cool it now. Leave it out? Don’t be ridiculous.',
    nbSecondRest: 'More niboshi in, then it rests in the fridge. I never rest.',
    nbSecondHeat: 'Heat it again. Watching the timer? I am.',
    nbStrain: 'Strain, cool, refrigerate. …Hmph. Not bad.',
    nbCover: 'Water just to cover. Drown them and it’s only thinner.',
    nbBlend: 'Blend it all, water too. Don’t strain. The scum is the flavor.',
    nbKeepCold: 'Heat comes last. Chill it, combine it, heat it to serve. Clear?',
  },
  leaderLine: 'Strain! Cool fast! Fridge! Nobody leaves broth out!',
  niboshiWarning: 'That’s the warning line. I won’t stop you. Taste and decide.',
  summonChant: (witch) => `${witch}: Circle, turn. Tare, shine. Ramen, rise!`,
  summonChantShio: (witch) => `${witch}: Flower, bloom. Tare, shine. Ramen, rise!`,
  selectLines: {
    katsuobushi: 'Flakes in at the boil. Heat off before it boils again. Got it?',
    chicken: 'I’m in! Gentle simmer for clear, rolling boil for creamy!',
    pork: 'More bones, richer broth! Blanch first, then full blast!',
    kombu: '…Yawn. You called? Take me out before it boils…',
    shellfish: 'We start in cold water. Lift us out soon after the shells open.',
    niboshi: 'You picked me? Hmph. Heads and guts off, or it turns bitter.',
  },
  emptyLines: {
    cook: 'Which broth first? Choose and I’ll guide every step!',
    book: 'No records yet. Log each pot and your amounts will improve.',
    chashu: 'Chashu time! Pick your region and I’ll show the safe heat!',
  },
};

export const WITCH_LINES: Record<Lang, WitchLines> = { ja, en };
