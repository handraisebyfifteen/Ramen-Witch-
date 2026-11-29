import type { TareIngredientKey } from './tareIngredients';

/**
 * Salt equivalent (食塩相当量, g per 100 g) from the official Japanese food composition table
 * 日本食品標準成分表（八訂）増補2023 (MEXT), read from the data file of 2026-03-27 that includes the errata.
 * Owner, 2026-11-29: soy sauce, miso and the rest each have a known salt range, but the value comes from the table,
 * and the cook can always replace it with the value on their own bottle's label.
 *
 * Only ingredients whose salt stays in the tare are listed. Kombu, katsuobushi, niboshi and dried mushroom are steeped
 * and lifted out, and dashi packs and MSG vary by product, so those keep the label route.
 */
export const SALT_STANDARD_SOURCE = {
  ja: '日本食品標準成分表（八訂）増補2023',
  en: 'Standard Tables of Food Composition in Japan (8th ed., 2023 supplement)',
  url: 'https://www.mext.go.jp/a_menu/syokuhinseibun/mext_00001.html',
} as const;

export interface SaltVariant {
  id: string;
  /** Food number in the table (食品番号). */
  foodNo: string;
  saltPct: number;
  names: { ja: string; en: string };
}

interface SaltStandard {
  defaultId: string;
  variants: readonly SaltVariant[];
  /** Check a typed value against the table's range. Off for sea and rock salt, whose labels vary widely. */
  checkRange: boolean;
}

const v = (id: string, foodNo: string, saltPct: number, ja: string, en: string): SaltVariant => ({ id, foodNo, saltPct, names: { ja, en } });

export const SALT_STANDARDS: Partial<Record<TareIngredientKey, SaltStandard>> = {
  'soy-sauce': {
    defaultId: 'koikuchi', checkRange: true,
    variants: [
      v('koikuchi', '17007', 14.5, 'こいくち', 'Koikuchi (dark)'),
      v('usukuchi', '17008', 16.0, 'うすくち', 'Usukuchi (light)'),
      v('tamari', '17009', 13.0, 'たまり', 'Tamari'),
      v('saishikomi', '17010', 12.4, 'さいしこみ', 'Saishikomi'),
      v('shiro', '17011', 14.2, 'しろ', 'Shiro (white)'),
      v('koikuchi-reduced', '17086', 8.3, 'こいくち 減塩', 'Koikuchi, reduced salt'),
      v('usukuchi-low', '17139', 12.8, 'うすくち 低塩', 'Usukuchi, low salt'),
    ],
  },
  miso: {
    defaultId: 'kome-tanshoku', checkRange: true,
    variants: [
      v('kome-tanshoku', '17045', 12.4, '米みそ 淡色辛みそ', 'Rice miso, light and salty'),
      v('kome-akashoku', '17046', 13.0, '米みそ 赤色辛みそ', 'Rice miso, red and salty'),
      v('kome-ama', '17044', 6.1, '米みそ 甘みそ', 'Rice miso, sweet'),
      v('mugi', '17047', 10.7, '麦みそ', 'Barley miso'),
      v('mame', '17048', 10.9, '豆みそ', 'Soybean miso'),
      v('reduced', '17119', 10.7, '減塩みそ', 'Reduced-salt miso'),
      v('dashi-iri', '17120', 11.9, '米みそ だし入り', 'Rice miso with dashi'),
    ],
  },
  'fish-sauce': {
    defaultId: 'nam-pla', checkRange: true,
    variants: [
      v('nam-pla', '17107', 22.9, 'ナンプラー', 'Nam pla'),
      v('shottsuru', '17135', 24.3, 'しょっつる', 'Shottsuru'),
      v('ishiru', '17134', 21.9, 'いしる(いしり)', 'Ishiru'),
      v('ikanago', '17133', 21.2, 'いかなごしょうゆ', 'Ikanago shoyu'),
    ],
  },
  'table-salt': {
    defaultId: 'shokuen', checkRange: true,
    variants: [
      v('shokuen', '17012', 99.5, '食塩', 'Table salt'),
      v('seiseien', '17014', 99.6, '精製塩', 'Refined salt'),
      v('namien', '17013', 97.3, '並塩(あら塩)', 'Coarse salt'),
    ],
  },
  'mineral-salt': {
    defaultId: 'namien', checkRange: false,
    variants: [v('namien', '17013', 97.3, '並塩(あら塩)', 'Coarse salt')],
  },
  mirin: {
    defaultId: 'hon', checkRange: true,
    variants: [
      v('hon', '16025', 0, '本みりん', 'Hon-mirin'),
      v('fu', '17054', 0.2, 'みりん風調味料', 'Mirin-style seasoning'),
    ],
  },
  sake: {
    defaultId: 'seishu', checkRange: true,
    variants: [
      v('seishu', '16001', 0, '清酒(普通酒)', 'Sake'),
      v('ryori', '17138', 2.2, '料理酒', 'Cooking sake'),
    ],
  },
  'acid-seasoning': {
    defaultId: 'ponzu', checkRange: true,
    variants: [
      v('ponzu', '17137', 7.8, 'ぽん酢しょうゆ 市販品', 'Ponzu (store-bought)'),
      v('kokumotsu-su', '17015', 0, '穀物酢', 'Grain vinegar'),
      v('kome-su', '17016', 0, '米酢', 'Rice vinegar'),
    ],
  },
  'white-sugar': {
    defaultId: 'johakuto', checkRange: true,
    variants: [v('johakuto', '03003', 0, '上白糖', 'White sugar'), v('granulated', '03005', 0, 'グラニュー糖', 'Granulated sugar')],
  },
  'unrefined-sweetener': {
    defaultId: 'kokuto', checkRange: false,
    variants: [v('kokuto', '03001', 0.1, '黒砂糖', 'Brown sugar (kokuto)')],
  },
  honey: { defaultId: 'honey', checkRange: true, variants: [v('honey', '03022', 0, 'はちみつ', 'Honey')] },
};

export function standardVariant(key: TareIngredientKey | undefined, id?: string): SaltVariant | undefined {
  if (!key) return undefined;
  const s = SALT_STANDARDS[key];
  if (!s) return undefined;
  return s.variants.find((x) => x.id === (id ?? s.defaultId));
}

/** The table's range for this ingredient, when a typed value should be checked against it. */
export function standardRange(key: TareIngredientKey | undefined): { low: number; high: number } | null {
  const s = key ? SALT_STANDARDS[key] : undefined;
  if (!s || !s.checkRange) return null;
  const all = s.variants.map((x) => x.saltPct);
  return { low: Math.min(...all), high: Math.max(...all) };
}

/** A value well outside the table's range is worth a second look at the label (not a rule: labels win). */
export function outsideStandardRange(key: TareIngredientKey | undefined, saltPct: number): boolean {
  const r = standardRange(key);
  if (!r || !Number.isFinite(saltPct)) return false;
  const margin = Math.max(1, r.high * 0.1);
  return saltPct < r.low - margin || saltPct > r.high + margin;
}
