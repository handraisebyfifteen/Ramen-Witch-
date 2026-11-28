// Health and nutrition words that no app string may use (fixed rule 6, brief 11 rule 7).
// Shared by the string scans in src/ui/guards.test.tsx and src/ui/label/labelPhoto.test.tsx. Test-only: the app never imports it.

// Brief 11 rule 7: naming what an ingredient is made of is allowed (sodium on a label, brief 6.2); saying what it
// does to the body is not. This includes salt: salt with minerals is recommended for taste only.
// Words that also have a cooking meaning are banned only in their health phrases: "body" is the soup's body,
// "heart" can be the heart of a bowl, 液体のため is "because it is a liquid", and からだ also ends a sentence ("...からだ").
export const HEALTH_WORDS = new RegExp(
  [
    'health', 'nutri', 'calor', 'diet', 'vitamin', 'wellness', 'detox', 'immun', 'protein',
    'low[- ]?sodium', 'reduced[- ]?sodium', 'sodium[- ]?free', 'sodium intake', 'salt intake', 'blood pressure', 'hypertension',
    '(good|better|kind|gentle|easy|bad|hard) (for|on|to) (you|your|the body|the heart)', 'for your body',
    'heart (health|disease|attack)', 'your heart', 'kidney', 'bloat', 'water retention',
    'ヘルシー', '栄養', 'カロリー', '健康', 'ダイエット', 'ビタミン', '免疫', 'たんぱく', 'タンパク', '減塩', '美容', 'デトックス',
    '(?<![個液固気物全本主大立])(体|身体|カラダ)(に(良|いい|よい|よく|優し|やさし)|のため|が喜)', 'からだに(良|いい|よい|よく|優し|やさし)', 'カラダ',
    '血圧', '塩分控えめ', '塩分を控え', '摂取', 'ミネラル補給', 'むくみ', 'むくむ', '生活習慣病', '腎臓', '心臓',
  ].join('|'),
  'i',
);
