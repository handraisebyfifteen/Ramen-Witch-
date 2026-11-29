/** Ingredient metadata for the tare magic circle (brief v3.0 sections 6.3-6.5). */

export type IngredientRole = 'salt' | 'sweet' | 'extract';
export type Crest = 'glutamate' | 'inosinate' | 'guanylate' | 'succinate' | 'acid' | 'unknown';
export type SweetIcon = 'rice-ear' | 'bee' | 'sugar-pot' | 'plain';
/**
 * How an ingredient behaves in water (owner, 2026-11-29). Liquids and water-soluble solids help a miso tare dissolve;
 * solids that do not dissolve are ground before they go into a miso tare; pastes are what needs dissolving.
 */
/**
 * How an ingredient goes into a tare (owner, 2026-11-29 and 2026-11-30). A powder does not dissolve but goes in as it
 * is (fish powder, the inside of a dashi pack); an insoluble solid is a whole dried good, blended in as a
 * concentrated extract or as powder.
 */
export type IngredientForm = 'liquid' | 'soluble' | 'powder' | 'insoluble' | 'paste';

/** Optional on stored ingredients so pages created before the circle remain structurally valid. */
export interface TareIngredientMetadata {
  roles?: IngredientRole[];
  crest?: Crest;
  color?: string;
  /** Shio tare: ml of the liquid that carries dissolved salt (brief v3.3 6.3). */
  carrierLiquidMl?: number;
  /** The cook's own choice, for an ingredient the catalog does not know (owner, 2026-11-29). */
  form?: IngredientForm;
}

/** Shared shape for Recipe Book ingredients once store types adopt the optional metadata. */
export interface TareIngredient extends TareIngredientMetadata {
  name: string;
  grams: number;
  saltPct: number;
}

export type TareIngredientKey =
  | 'table-salt'
  | 'mineral-salt'
  | 'soy-sauce'
  | 'miso'
  | 'fish-sauce'
  | 'white-sugar'
  | 'mirin'
  | 'honey'
  | 'unrefined-sweetener'
  | 'sake'
  | 'kombu'
  | 'msg'
  | 'katsuobushi'
  | 'niboshi'
  | 'dried-mushroom'
  | 'kombu-extract'
  | 'katsuobushi-extract'
  | 'niboshi-extract'
  | 'mushroom-extract'
  | 'fish-powder'
  | 'clam-stock'
  | 'acid-seasoning'
  | 'dashi-pack';

export interface TareIngredientDefinition {
  key: TareIngredientKey;
  aliases: readonly string[];
  roles: readonly IngredientRole[];
  crest?: Crest;
  color: string;
  sweetIcon?: SweetIcon;
  form: IngredientForm;
}

// Visual starting values. They identify ingredients, never quantity or judgment, and none is green.
export const TARE_INGREDIENT_COLORS = {
  neutral: '#d8c9a7',
  salt: '#f7f1df',
  soy: '#7a3528',
  miso: '#a85b32',
  fishSauce: '#b87936',
  sugar: '#fff4dd',
  mirin: '#7f1d3f',
  honey: '#d6a437',
  sake: '#f8f4e8',
  sea: '#75a7c8',
  mushroom: '#8a6048',
  acid: '#d9b24c',
} as const;

/**
 * Generic-name table from brief 6.5. Japanese and common romanized aliases let old localized pages migrate by name.
 * Mirin's "rice" extract uses the allowed nameless crest because rice is not one of the six selectable crest values.
 */
export const TARE_INGREDIENTS: readonly TareIngredientDefinition[] = [
  {
    key: 'table-salt', aliases: ['table salt', 'plain salt', 'refined salt', 'salt', '食塩', '精製塩', '塩'],
    roles: ['salt'], color: TARE_INGREDIENT_COLORS.salt, form: 'soluble',
  },
  {
    key: 'mineral-salt', aliases: ['sea salt', 'rock salt', 'natural salt', 'mineral salt', '海塩', '海水塩', '岩塩', '自然塩'],
    roles: ['salt', 'extract'], crest: 'unknown', color: TARE_INGREDIENT_COLORS.salt, form: 'soluble',
  },
  {
    key: 'soy-sauce', aliases: ['soy sauce', 'shoyu', 'shōyu', '醤油', 'しょうゆ'],
    roles: ['salt', 'extract'], crest: 'glutamate', color: TARE_INGREDIENT_COLORS.soy, form: 'liquid',
  },
  {
    key: 'miso', aliases: ['miso', '味噌', 'みそ'],
    roles: ['salt', 'extract'], crest: 'glutamate', color: TARE_INGREDIENT_COLORS.miso, form: 'paste',
  },
  {
    key: 'fish-sauce', aliases: ['fish sauce', '魚醤', 'ナンプラー', 'しょっつる'],
    roles: ['salt', 'extract'], crest: 'glutamate', color: TARE_INGREDIENT_COLORS.fishSauce, form: 'liquid',
  },
  {
    key: 'white-sugar', aliases: ['white sugar', 'refined white sugar', 'granulated sugar', 'sugar', '白砂糖', '上白糖', 'グラニュー糖', '砂糖'],
    roles: ['sweet'], color: TARE_INGREDIENT_COLORS.sugar, sweetIcon: 'sugar-pot', form: 'soluble',
  },
  {
    key: 'mirin', aliases: ['mirin', 'みりん', '味醂'],
    roles: ['sweet', 'extract'], crest: 'unknown', color: TARE_INGREDIENT_COLORS.mirin, sweetIcon: 'rice-ear', form: 'liquid',
  },
  {
    key: 'honey', aliases: ['honey', '蜂蜜', 'はちみつ', 'ハチミツ'],
    roles: ['sweet', 'extract'], crest: 'unknown', color: TARE_INGREDIENT_COLORS.honey, sweetIcon: 'bee', form: 'liquid',
  },
  {
    key: 'unrefined-sweetener',
    aliases: ['brown sugar', 'raw sugar', 'unrefined sugar', 'unrefined sweetener', '黒砂糖', '黒糖', 'きび砂糖', '甜菜糖'],
    roles: ['sweet', 'extract'], crest: 'unknown', color: TARE_INGREDIENT_COLORS.honey, sweetIcon: 'plain', form: 'soluble',
  },
  {
    key: 'sake', aliases: ['sake', 'cooking sake', '日本酒', '料理酒', '酒'],
    roles: ['extract'], crest: 'succinate', color: TARE_INGREDIENT_COLORS.sake, form: 'liquid',
  },
  {
    key: 'kombu', aliases: ['kombu', 'kelp', '昆布', 'こんぶ'],
    roles: ['extract'], crest: 'glutamate', color: TARE_INGREDIENT_COLORS.sea, form: 'insoluble',
  },
  {
    key: 'msg', aliases: ['msg', 'monosodium glutamate', 'グルタミン酸ナトリウム', 'うま味調味料'],
    roles: ['extract'], crest: 'glutamate', color: TARE_INGREDIENT_COLORS.salt, form: 'soluble',
  },
  {
    key: 'katsuobushi', aliases: ['katsuobushi', 'bonito flakes', 'dried bonito', '鰹節', 'かつお節'],
    roles: ['extract'], crest: 'inosinate', color: TARE_INGREDIENT_COLORS.soy, form: 'insoluble',
  },
  {
    key: 'niboshi', aliases: ['niboshi', 'dried sardines', '煮干し', 'にぼし'],
    roles: ['extract'], crest: 'inosinate', color: TARE_INGREDIENT_COLORS.sea, form: 'insoluble',
  },
  {
    key: 'dried-mushroom',
    aliases: ['dried shiitake', 'dried shiitake mushroom', 'dried mushroom', 'dried mushrooms', '干し椎茸', '干ししいたけ', '乾燥きのこ'],
    roles: ['extract'], crest: 'guanylate', color: TARE_INGREDIENT_COLORS.mushroom, form: 'insoluble',
  },
  {
    key: 'kombu-extract', aliases: ['kombu extract', 'kelp extract', '昆布エキス', 'こんぶエキス'],
    roles: ['extract'], crest: 'glutamate', color: TARE_INGREDIENT_COLORS.sea, form: 'liquid',
  },
  {
    key: 'katsuobushi-extract', aliases: ['katsuobushi extract', 'bonito extract', '鰹節エキス', 'かつお節エキス', '鰹エキス', 'かつおエキス'],
    roles: ['extract'], crest: 'inosinate', color: TARE_INGREDIENT_COLORS.soy, form: 'liquid',
  },
  {
    key: 'niboshi-extract', aliases: ['niboshi extract', 'dried sardine extract', '煮干しエキス', 'にぼしエキス'],
    roles: ['extract'], crest: 'inosinate', color: TARE_INGREDIENT_COLORS.sea, form: 'liquid',
  },
  {
    key: 'mushroom-extract', aliases: ['mushroom extract', 'shiitake extract', 'きのこエキス', '椎茸エキス', 'しいたけエキス'],
    roles: ['extract'], crest: 'guanylate', color: TARE_INGREDIENT_COLORS.mushroom, form: 'liquid',
  },
  {
    key: 'fish-powder', aliases: ['fish powder', 'bonito powder', 'niboshi powder', '魚粉', '鰹粉', 'かつお粉', '煮干し粉', 'にぼし粉'],
    roles: ['extract'], crest: 'inosinate', color: TARE_INGREDIENT_COLORS.sea, form: 'powder',
  },
  {
    key: 'clam-stock', aliases: ['clam stock', 'clam broth', '貝だし', '貝出汁', 'あさりだし', 'しじみだし'],
    roles: ['extract'], crest: 'succinate', color: TARE_INGREDIENT_COLORS.sea, form: 'liquid',
  },
  {
    key: 'acid-seasoning',
    aliases: ['ponzu', 'vinegar', 'rice vinegar', 'citrus', 'ume', 'ponzu sauce', 'ポン酢', 'ぽん酢', '酢', '米酢', '柑橘', '梅', '梅酢'],
    roles: ['salt', 'extract'], crest: 'acid', color: TARE_INGREDIENT_COLORS.acid, form: 'liquid',
  },
  {
    key: 'dashi-pack', aliases: ['dashi pack', 'dashi packet', 'だしパック', '出汁パック'],
    roles: ['salt', 'extract'], crest: 'unknown', color: TARE_INGREDIENT_COLORS.neutral, form: 'powder',
  },
];

const normalizeIngredientName = (name: string): string =>
  name.normalize('NFKC').trim().toLocaleLowerCase('en-US').replace(/[\s_-]+/g, ' ');

const DEFINITIONS_BY_ALIAS = new Map<string, TareIngredientDefinition>(
  TARE_INGREDIENTS.flatMap((definition) => definition.aliases.map((alias) => [normalizeIngredientName(alias), definition] as const)),
);

export function ingredientDefinitionForName(name: string): TareIngredientDefinition | undefined {
  return DEFINITIONS_BY_ALIAS.get(normalizeIngredientName(name));
}

export interface ResolvedIngredientMetadata {
  roles: IngredientRole[];
  crest?: Crest;
  color: string;
  sweetIcon: SweetIcon;
  definitionKey?: TareIngredientKey;
}

/** Fill omitted old-page fields by generic name; an unmatched old name becomes extract/unknown. */
export function resolveIngredientMetadata(input: { name: string } & TareIngredientMetadata): ResolvedIngredientMetadata {
  const blank = input.name.trim() === '';
  const definition = blank ? undefined : ingredientDefinitionForName(input.name);
  // An empty editor row is not an ingredient. A non-empty unmatched old name is a nameless extract crest.
  const inferredRoles: readonly IngredientRole[] = input.roles ?? definition?.roles ?? (blank ? [] : ['extract']);
  const roles = [...new Set<IngredientRole>(inferredRoles)];
  const hasExtract = roles.includes('extract');
  return {
    roles,
    crest: hasExtract ? (input.crest ?? definition?.crest ?? 'unknown') : undefined,
    color: input.color ?? definition?.color ?? TARE_INGREDIENT_COLORS.neutral,
    sweetIcon: definition?.sweetIcon ?? 'plain',
    definitionKey: definition?.key,
  };
}

/** Materialize optional metadata for storage/export while preserving all salinity inputs. */
export function enrichTareIngredient(input: TareIngredient): TareIngredient {
  const resolved = resolveIngredientMetadata(input);
  return {
    ...input,
    roles: resolved.roles,
    crest: resolved.crest,
    color: resolved.color,
  };
}

export const ALL_INGREDIENT_ROLES: IngredientRole[] = ['salt', 'sweet', 'extract'];
export const ALL_INGREDIENT_FORMS: IngredientForm[] = ['liquid', 'soluble', 'powder', 'insoluble', 'paste'];

/** The cook's choice wins; otherwise the catalog's form. A name the catalog does not know, with no choice, stays undefined. */
export function ingredientForm(input: { name: string; form?: IngredientForm }): IngredientForm | undefined {
  if (input.form !== undefined && ALL_INGREDIENT_FORMS.includes(input.form)) return input.form;
  return input.name.trim() === '' ? undefined : ingredientDefinitionForName(input.name)?.form;
}
export const ALL_CRESTS: Crest[] = ['glutamate', 'inosinate', 'guanylate', 'succinate', 'acid', 'unknown'];

export function isIngredientColor(value: unknown): value is string {
  return typeof value === 'string' && /^#[0-9a-f]{6}$/i.test(value);
}

/** Side-panel catalog. Existing pages remain visible regardless of this preference. */
export function availableTareIngredients(useUmamiProducts: boolean): readonly TareIngredientDefinition[] {
  return useUmamiProducts ? TARE_INGREDIENTS : TARE_INGREDIENTS.filter((item) => item.key !== 'msg' && item.key !== 'dashi-pack');
}
