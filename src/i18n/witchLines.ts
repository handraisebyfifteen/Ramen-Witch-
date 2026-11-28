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
// Chicken and pork both speak the six shared bone steps (setup, boil, top-up, stop, reduce, strain). The cooking
// guide looks lines up by step only, so those lines suit either bone witch.

import type { StepKey } from '../engine/timeline';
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
}

const ja: WitchLines = {
  steps: {
    // Chicken and pork, shared bone steps
    bonesSetup: '骨コンビの出番！ 骨を入れて、水はかぶるまで！',
    heatBoil: '強火でぐらぐら！ 混ぜて、アクもすくってね！',
    boilTopup: '水位が下がったら足し水！ 骨を水から出さないで！',
    stopTopping: '足し水はここまで！ …かつお節に言われる前に言えた！',
    boilReduce: '混ぜて混ぜて！ 底を焦がしたら台無しだよ！',
    strain: 'おつかれ、骨たち！ こしたら余りは急いで冷まして冷蔵庫！',

    // Chicken (鶏ガラ), chintan only
    chintanPrewarm: 'まずは骨をぽかぽかに温めよっ。沸かさないでね！',
    heat85: 'そーっと、そーっと！ ぐらぐらしたら火を弱めてね！',
    holdChintan: '見て、澄んでる！ 骨が顔を出したら水を足してね！',

    // Pork (豚骨), pork only
    blanch: '下ゆでだー！ 汚れを出す！ 骨は多いほど濃くなるぞ！',
    discardBlanch: 'そのゆで汁はポイ！ もったいない？ ポイ！ 新しい水で！',

    // Katsuobushi (かつお節), the leader
    kfHeat: '火加減は画面のとおり。豚骨、つまみに触らない。',
    kfSteep: '入れたら混ぜない。黙って待つ。',
    kfThickLow: '弱火を保つ。タイマーが鳴るまで誰も動かない。',
    kfThickAlt: '別の手でいく。弱めに煮出す。火から目を離さない。',
    kfCoolSmall: '火を止める。冷めたらこして冷蔵庫。置きっぱなし禁止。',
    kfCoolLarge: '量が多い。氷水で一気に冷やす。急ぐ。',
    kfStrain: 'こす。絞らない。余りは冷まして冷蔵庫。以上。',

    // Kombu (昆布), easygoing
    kbSoak: '沸かさないでねぇ…低い温度で…ゆっくり…ぐう。',
    kbRemove: '…はっ。沸く前に、わたしを出してぇ…',
    kbReplace: 'くたびれた昆布は交代…新しい子を入れて、時間がきたら出してねぇ',
    kbStrainCool: 'こして…すぐ冷まして…冷蔵庫へ…わたしはお昼寝へ…',

    // Shellfish (貝), the sensible one
    shCold: '冷たい水から始めます。豚骨さん、強火はまだです。',
    shOpen: '殻が開いたらタップしてください。それから弱火です。',
    shHold: '温度は画面の範囲で。沸かすと身が硬くなります。',
    shPull: '引き上げて、こして、冷まして、冷蔵庫。この順番です。',

    // Niboshi (煮干し), contrary but right
    nbPrep: '頭とワタは取って。取らないなら別にいいけど。苦いよ。',
    nbSoak: 'つけ置きは省かない。手抜きの味って、ばれるよ。',
    nbSoakFridge: 'ひと晩つけるなら冷蔵庫。常識でしょ。',
    nbSimmer: 'タイマーで終わり。豚骨みたいに煮続けたら苦いだけ。',
    nbCool: 'すぐ冷まして。出しっぱなしにする人、いるんだよね。',
    nbSecondRest: '追い煮干しを入れて冷蔵庫で休ませる。…いいな、休めて。',
    nbSecondHeat: 'また温める。タイマー見てる？ 私は見てるけど。',
    nbStrain: 'こして冷まして冷蔵庫。…まあ、悪くないんじゃない。',
  },
  leaderLine: 'こす。急いで冷ます。冷蔵庫。出しっぱなしは許さない。',
  niboshiWarning: '警告線だよ。止めはしないけど、自分の舌で確かめて。',
  summonChant: (witch) => `${witch}: 魔法陣よ、回れ。タレよ、輝け。いでよ、ラーメン！`,
};

const en: WitchLines = {
  steps: {
    // Chicken and pork, shared bone steps
    bonesSetup: 'Bone crew’s up! Bones in, water just over the top!',
    heatBoil: 'Big flame, big boil! Stir it, and skim the scum!',
    boilTopup: 'Level dropping? Top it up! Keep those bones under!',
    stopTopping: 'No more water now! Ha, said it before Katsuobushi did!',
    boilReduce: 'Stir, stir, stir! Scorch the bottom and it’s ruined!',
    strain: 'Bye, bones! Strain, cool the rest fast, refrigerate!',

    // Chicken, chintan only
    chintanPrewarm: 'First, let’s get the bones toasty. No boiling yet!',
    heat85: 'Gently, gently! If it starts to roll, turn it down!',
    holdChintan: 'Look how clear! If a bone peeks out, add water!',

    // Pork, pork only
    blanch: 'Blanch time! Boil the gunk out! More bones, richer soup!',
    discardBlanch: 'That water? Out! Wasteful? Still out! Fresh water in!',

    // Katsuobushi, the leader
    kfHeat: 'Heat as the screen says. Pork, hands off the dial.',
    kfSteep: 'Flakes in. No stirring. We wait.',
    kfThickLow: 'Hold it on low. Nobody moves till the timer ends.',
    kfThickAlt: 'Plan B. Gentle simmer. Eyes on the flame.',
    kfCoolSmall: 'Heat off. Cool, strain, refrigerate. Don’t leave it out.',
    kfCoolLarge: 'Big batch. Ice bath. Fast. Move.',
    kfStrain: 'Strain. Don’t squeeze. Cool the rest, refrigerate. Done.',

    // Kombu, easygoing
    kbSoak: 'Don’t let it boil… low and slow… zzz.',
    kbRemove: '…Oh! Take me out before it boils…',
    kbReplace: 'Tired kombu clocks out… new piece in, out when the timer’s up.',
    kbStrainCool: 'Strain… cool it quick… into the fridge… and me, a nap…',

    // Shellfish, the sensible one
    shCold: 'We start in cold water. Pork, the big flame can wait.',
    shOpen: 'Shells open? Tap, please. Then lower the heat.',
    shHold: 'Keep it in the range on screen. Boiling makes them tough.',
    shPull: 'Lift out, strain, cool, refrigerate. In that order, please.',

    // Niboshi, contrary but right
    nbPrep: 'Pull the heads and guts. Or don’t. Enjoy the bitter.',
    nbSoak: 'Soak it. Don’t skip. Shortcuts taste like shortcuts.',
    nbSoakFridge: 'Overnight means the fridge. Obviously.',
    nbSimmer: 'Stop at the timer. Boil it like Pork does and it’s just bitter.',
    nbCool: 'Cool it right away. Someone always leaves it out.',
    nbSecondRest: 'More niboshi in, then the fridge to rest. Lucky fish.',
    nbSecondHeat: 'Heat it again. Watching the timer? I am.',
    nbStrain: 'Strain, cool, refrigerate. …Fine. Not bad.',
  },
  leaderLine: 'Strain. Cool fast. Fridge. Nobody leaves broth out.',
  niboshiWarning: 'That’s the warning line. I won’t stop you. Taste and decide.',
  summonChant: (witch) => `${witch}: Circle, turn. Tare, shine. Ramen, rise!`,
};

export const WITCH_LINES: Record<Lang, WitchLines> = { ja, en };
