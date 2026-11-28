/**
 * Content rules for text the model writes and for the shared catalog.
 *
 * HEALTH_WORD_LIST is a copy of the list in `src/i18n/healthWords.ts` (fixed rule 6, brief 11 rule 7).
 * Keep the two in step: test/contentRules.test.ts fails when they differ.
 */
export const HEALTH_WORD_LIST = [
    'health', 'nutri', 'calor', 'diet', 'vitamin', 'wellness', 'detox', 'immun', 'protein',
    'low[- ]?sodium', 'reduced[- ]?sodium', 'sodium[- ]?free', 'sodium intake', 'salt intake', 'blood pressure', 'hypertension',
    '(good|better|kind|gentle|easy|bad|hard) (for|on|to) (you|your|the body|the heart)', 'for your body',
    'heart (health|disease|attack)', 'your heart', 'kidney', 'bloat', 'water retention',
    'ヘルシー', '栄養', 'カロリー', '健康', 'ダイエット', 'ビタミン', '免疫', 'たんぱく', 'タンパク', '減塩', '美容', 'デトックス',
    '(?<![個液固気物全本主大立])(体|身体|カラダ)(に(良|いい|よい|よく|優し|やさし)|のため|が喜)', 'からだに(良|いい|よい|よく|優し|やさし)', 'カラダ',
    '血圧', '塩分控えめ', '塩分を控え', '摂取', 'ミネラル補給', 'むくみ', 'むくむ', '生活習慣病', '腎臓', '心臓',
];

export const HEALTH_WORDS = new RegExp(HEALTH_WORD_LIST.join('|'), 'i');

/**
 * Words in HEALTH_WORD_LIST that are also ordinary ingredient names on real labels:
 * hydrolyzed vegetable protein, vitamin C (an antioxidant), nutritional yeast, たん白加水分解物.
 * The app bans them in its own strings; in what a label says an ingredient is, they are not claims.
 */
const INGREDIENT_NAME_WORDS = new Set(['nutri', 'protein', 'vitamin', 'たんぱく', 'タンパク', 'ビタミン']);

/** Health and nutrition claims, for text the model writes about a label (generic names, warnings). */
export const HEALTH_CLAIM_WORDS = new RegExp(HEALTH_WORD_LIST.filter((w) => !INGREDIENT_NAME_WORDS.has(w)).join('|'), 'i');

/**
 * Brand, product, maker and shop names that must never appear in the shared catalog
 * or in a generic name the model suggests (product rule 16, requirements R3.2).
 * The list cannot be complete. It covers common seasoning makers and the markers that
 * show text is a product or company name rather than a food.
 */
const LATIN_BRANDS = [
  'kikkoman', 'yamasa', 'higeta', 'higashimaru', 'marukome', 'hanamaruki', 'hikari miso', 'mizkan', 'ajinomoto',
  'aji-no-moto', 'hondashi', 'hon-dashi', 'yamaki', 'ninben', 'shimaya', 'kewpie', 'kagome', 's ?& ?b', 'house foods',
  'lee kum kee', 'maggi', 'knorr', 'heinz', 'kraft', 'nestl[eé]', 'unilever', 'mccormick', 'morton', 'diamond crystal',
  'maldon', 'nissin', 'maruchan', 'myojo', 'sapporo ichiban', 'nongshim', 'ottogi', 'sempio', 'yamamori',
  'gekkeikan', 'hakutsuru', 'takara shuzo', 'kayanoya', 'kubara', 'ebara', 'daisho', 'youki', 'riken', 'fundokin',
  'marukin', 'ichibiki', 'kakukyu', 'kadoya', 'maruha nichiro', 'nissui', 'hakata no shio', 'ako no amashio',
  'mitoku', 'eden foods', 'san-j', 'la choy', 'kimlan', 'wan ja shan', 'healthy boy', 'squid brand', 'tiparos',
  'red boat', 'three crabs', 'golden mountain', 'megachef', 'pearl river bridge', 'haday', 'amoy',
];

const JAPANESE_BRANDS = [
  'キッコーマン', 'ヤマサ', 'ヒゲタ', 'ヒガシマル', 'マルコメ', 'ハナマルキ', 'ひかり味噌', 'ミツカン', '味の素', 'ほんだし',
  'ヤマキ', 'にんべん', 'シマヤ', 'キユーピー', 'キューピー', 'カゴメ', 'エスビー', 'ハウス食品', '李錦記', 'マギー', 'クノール',
  '日清', '東洋水産', 'マルちゃん', '明星食品', '宝酒造', '白鶴', '月桂冠', '伯方の塩', '赤穂の天塩', '瀬戸のほんじお', '雪塩',
  'ぬちまーす', '創味', 'ユウキ食品', '理研ビタミン', 'ヤマモリ', '茅乃舎', '久原', 'ダイショー', 'エバラ', 'モランボン', '盛田',
  'マルキン', '正田醤油', 'チョーコー', 'フンドーキン', 'イチビキ', 'カクキュー', '九鬼', 'かどや', 'マルハニチロ', 'ニッスイ',
];

/** Signs that text names a product or company: trademark signs and company-form words. */
const PRODUCT_MARKERS = [
  '®', '™', '©', '株式会社', '（株）', '\\(株\\)', '㈱', '有限会社', '合同会社', 'ブランド', '商品名', '製品名', '製造者', '販売者',
  '\\bco\\.?,? ?ltd\\b', '\\binc\\.?(?=$|[\\s,.)])', '\\bcorp(oration)?\\b', '\\bgmbh\\b', '\\bllc\\b', '\\bbrand\\b',
  '\\btrademark\\b', '\\bproduct name\\b', '\\bmanufacturer\\b',
];

export const BRAND_WORDS = new RegExp(
  [`\\b(${LATIN_BRANDS.join('|')})\\b`, ...JAPANESE_BRANDS, ...PRODUCT_MARKERS].join('|'),
  'iu',
);

/** The app's full list: for the shared catalog, which the app shows as its own text. */
export function hasHealthWords(text: string): boolean {
  return HEALTH_WORDS.test(text);
}

/** Claims only: for model output, where ingredient words such as "protein" are allowed. */
export function hasHealthClaim(text: string): boolean {
  return HEALTH_CLAIM_WORDS.test(text);
}

/** Checks the text as written and in NFKC form, so full-width letters (ｋｉｋｋｏｍａｎ) are caught too. */
export function hasBrandWords(text: string): boolean {
  return BRAND_WORDS.test(text) || BRAND_WORDS.test(text.normalize('NFKC'));
}
