import fc from 'fast-check';
import { describe, expect, it } from 'vitest';
import { TareType } from '../data/constants';
import { ALL_STRENGTHS, Strength } from '../data/strength';
import {
  Crest,
  IngredientRole,
  TARE_INGREDIENTS,
  TareIngredient,
  ingredientDefinitionForName,
  resolveIngredientMetadata,
} from '../data/tareIngredients';
import {
  CIRCLE_CENTER,
  EXTRACT_ICON_MARK_RADIUS,
  EXTRACT_ICONS_PER_CONTRIBUTION,
  OUTER_RADIUS,
  SHIO_MAX_CIRCLES,
  SHIO_MIN_CIRCLES,
  SWEET_BEAD_COUNT,
  SWEET_BEAD_MARK_RADIUS,
  resolveCircle,
} from './circle';
import { SoupKey } from './plan';

const ingredient = (
  name: string,
  roles?: IngredientRole[],
  crest?: Crest,
): { name: string; roles?: IngredientRole[]; crest?: Crest } => ({ name, roles, crest });

const resolve = (
  tareType: TareType,
  ingredients: ReturnType<typeof ingredient>[],
  strength: Strength = 'regular',
  pairedSoups: SoupKey[] = [],
) => resolveCircle({ tareType, ingredients, strength, pairedSoups });

const normalizedAngle = (angle: number): number => ((angle % 360) + 360) % 360;

describe('tare ingredient definitions (brief v3.0 section 6.5)', () => {
  it('infers old generic English, romanized and Japanese names', () => {
    expect(resolveIngredientMetadata({ name: 'table salt' })).toMatchObject({ roles: ['salt'], crest: undefined });
    expect(resolveIngredientMetadata({ name: '海塩' })).toMatchObject({ roles: ['salt', 'extract'], crest: 'unknown' });
    expect(resolveIngredientMetadata({ name: ' SHŌYU ' })).toMatchObject({ roles: ['salt', 'extract'], crest: 'glutamate' });
    expect(resolveIngredientMetadata({ name: '味噌' })).toMatchObject({ roles: ['salt', 'extract'], crest: 'glutamate' });
    expect(resolveIngredientMetadata({ name: '白砂糖' })).toMatchObject({ roles: ['sweet'], sweetIcon: 'sugar-pot' });
    expect(resolveIngredientMetadata({ name: 'みりん' })).toMatchObject({ roles: ['sweet', 'extract'], crest: 'unknown', sweetIcon: 'rice-ear' });
    expect(resolveIngredientMetadata({ name: '蜂蜜' })).toMatchObject({ roles: ['sweet', 'extract'], crest: 'unknown', sweetIcon: 'bee' });
    expect(resolveIngredientMetadata({ name: '料理酒' })).toMatchObject({ roles: ['extract'], crest: 'succinate' });
    expect(resolveIngredientMetadata({ name: 'kombu' })).toMatchObject({ roles: ['extract'], crest: 'glutamate' });
    expect(resolveIngredientMetadata({ name: 'MSG' })).toMatchObject({ roles: ['extract'], crest: 'glutamate' });
    expect(resolveIngredientMetadata({ name: '鰹節' })).toMatchObject({ roles: ['extract'], crest: 'inosinate' });
    expect(resolveIngredientMetadata({ name: 'dried mushrooms' })).toMatchObject({ roles: ['extract'], crest: 'guanylate' });
    expect(resolveIngredientMetadata({ name: 'clam stock' })).toMatchObject({ roles: ['extract'], crest: 'succinate' });
    expect(resolveIngredientMetadata({ name: '米酢' })).toMatchObject({ roles: ['salt', 'extract'], crest: 'acid' });
    expect(resolveIngredientMetadata({ name: 'だしパック' })).toMatchObject({ roles: ['salt', 'extract'], crest: 'unknown' });
  });

  it('uses exact normalized aliases rather than substring guesses', () => {
    expect(ingredientDefinitionForName('soy sauce')).toMatchObject({ key: 'soy-sauce' });
    expect(ingredientDefinitionForName('soy sauce with a secret suffix')).toBeUndefined();
  });

  it('turns unmatched old names into nameless extract crests', () => {
    expect(resolveIngredientMetadata({ name: 'my regional ingredient' })).toEqual({
      roles: ['extract'],
      crest: 'unknown',
      color: '#d8c9a7',
      sweetIcon: 'plain',
      definitionKey: undefined,
    });
  });

  it('preserves custom optional metadata and permits any role combination', () => {
    expect(resolveIngredientMetadata({
      name: 'custom', roles: ['salt', 'sweet', 'extract'], crest: 'guanylate', color: '#123456',
    })).toEqual({
      roles: ['salt', 'sweet', 'extract'], crest: 'guanylate', color: '#123456', sweetIcon: 'plain', definitionKey: undefined,
    });
    expect(resolveIngredientMetadata({ name: 'custom', roles: [] })).toMatchObject({ roles: [], crest: undefined });
    expect(resolveIngredientMetadata({ name: 'soy sauce', roles: ['sweet'] })).toMatchObject({ roles: ['sweet'], crest: undefined });
  });

  it('exports metadata that is structurally optional on the shared stored ingredient type', () => {
    const oldIngredient: TareIngredient = { name: 'shoyu', grams: 100, saltPct: 16 };
    const newIngredient: TareIngredient = {
      ...oldIngredient, roles: ['salt', 'extract'], crest: 'glutamate', color: '#123456',
    };
    expect(resolveIngredientMetadata(oldIngredient).crest).toBe('glutamate');
    expect(resolveIngredientMetadata(newIngredient).color).toBe('#123456');
  });

  it('assigns no green ingredient colors', () => {
    for (const definition of TARE_INGREDIENTS) {
      expect(definition.color.toLowerCase()).not.toMatch(/green|#0f0|#00ff00/);
    }
  });
});

describe('one-core rules (owner decisions 2026-11-26)', () => {
  it('keeps each selected core when no overriding ingredient is present', () => {
    expect(resolve('shoyu', [ingredient('table salt')]).coreType).toBe('shoyu');
    expect(resolve('shio', [ingredient('table salt')]).coreType).toBe('shio');
    expect(resolve('miso', [ingredient('table salt')]).coreType).toBe('miso');
  });

  it('resolves miso first and soy sauce changes only shio to shoyu', () => {
    expect(resolve('shio', [ingredient('soy sauce')]).coreType).toBe('shoyu');
    expect(resolve('shoyu', [ingredient('soy sauce')]).coreType).toBe('shoyu');
    expect(resolve('shio', [ingredient('miso'), ingredient('soy sauce')]).coreType).toBe('miso');
    expect(resolve('shoyu', [ingredient('miso')]).coreType).toBe('miso');
  });

  it('gives plain salt no shoyu crest but an unknown crest around miso', () => {
    expect(resolve('shoyu', [ingredient('table salt')]).extractContributions).toHaveLength(0);
    const misoSalt = resolve('miso', [ingredient('table salt')]);
    expect(misoSalt.extractContributions).toHaveLength(1);
    expect(misoSalt.extractContributions[0]).toMatchObject({ source: 'ingredient', crest: 'unknown' });
    expect(resolve('miso', [ingredient('soy sauce')]).extractContributions[0].crest).toBe('glutamate');
  });

  it('returns only the original upright core figures', () => {
    const shoyu = resolve('shoyu', []);
    const shio = resolve('shio', []);
    const miso = resolve('miso', []);
    expect(shoyu.coreFigure).toBe('upright-pentagram');
    expect(shio.coreFigure).toBe('seed-flower');
    expect(miso.coreFigure).toBe('triquetra');
    expect(shoyu.core.type === 'shoyu' && shoyu.core.points[0].y).toBeLessThan(CIRCLE_CENTER);
    expect(shoyu.core.type === 'shoyu' && shoyu.core.points.at(-1)).toEqual(shoyu.core.type === 'shoyu' && shoyu.core.points[0]);
    expect(miso.core.type === 'miso' && miso.core.path.startsWith('M ')).toBe(true);
    expect(miso.core.type === 'miso' && miso.core.path.endsWith(' Z')).toBe(true);
  });
});

describe('circle completeness and descriptive state', () => {
  it('requires salt, sweet and an extract, while incomplete circles remain ordinary data', () => {
    const complete = resolve('shoyu', [ingredient('table salt'), ingredient('white sugar'), ingredient('sake')]);
    expect(complete.roles).toEqual({ salt: true, sweet: true, extract: true });
    expect(complete.complete).toBe(true);
    expect(resolve('shoyu', [ingredient('table salt'), ingredient('sake')]).complete).toBe(false);
    expect(resolve('shoyu', [ingredient('table salt'), ingredient('white sugar')]).complete).toBe(false);
    expect(resolve('shoyu', [ingredient('white sugar'), ingredient('sake')]).complete).toBe(false);
  });

  it('lets a paired broth supply the extract contribution for completeness', () => {
    const circle = resolve('shio', [ingredient('table salt'), ingredient('white sugar')], 'regular', ['chicken_chintan']);
    expect(circle.complete).toBe(true);
    expect(circle.pairedBrothCrests).toHaveLength(1);
    expect(circle.pairedBrothCrests[0]).toMatchObject({ source: 'broth', name: 'chicken_chintan', crest: 'inosinate' });
    expect(circle.ingredients).toHaveLength(2);
  });

  it('maps every paired broth to its owner-defined crest', () => {
    const soups: SoupKey[] = ['chicken_chintan', 'chicken_paitan', 'pork', 'katsuobushi', 'niboshi', 'kombu', 'shellfish'];
    expect(resolve('shio', [], 'regular', soups).pairedBrothCrests.map((entry) => entry.crest)).toEqual([
      'inosinate', 'inosinate', 'inosinate', 'inosinate', 'inosinate', 'glutamate', 'succinate',
    ]);
  });

  it('detects the recommended umami pair, excluding unknown and succinate', () => {
    expect(resolve('shio', [ingredient('MSG'), ingredient('niboshi')]).umamiPair).toBe(true);
    expect(resolve('shio', [ingredient('kombu'), ingredient('dried mushrooms')]).umamiPair).toBe(true);
    expect(resolve('shio', [ingredient('kombu'), ingredient('sake')]).umamiPair).toBe(false);
    expect(resolve('shio', [ingredient('kombu'), ingredient('custom')]).umamiPair).toBe(false);
    expect(resolve('shio', [], 'regular', ['kombu', 'pork']).umamiPair).toBe(true);
  });

  it('makes acid brighten the descriptive glow without affecting completeness rules', () => {
    const without = resolve('shoyu', [ingredient('table salt'), ingredient('white sugar'), ingredient('sake')]);
    const withAcid = resolve('shoyu', [...without.ingredients.map(({ name, roles, crest }) => ingredient(name, roles, crest)), ingredient('vinegar')]);
    expect(without).toMatchObject({ acidGlow: false, glow: 'normal', complete: true });
    expect(withAcid).toMatchObject({ acidGlow: true, glow: 'bright', complete: true });
    expect(resolve('shoyu', [ingredient('table salt'), ingredient('white sugar'), ingredient('vinegar')]).complete).toBe(true);
  });
});

describe('circle geometry', () => {
  it('uses the fixed strength radii', () => {
    expect(ALL_STRENGTHS.map((strength) => resolveCircle({ tareType: 'shio', ingredients: [], strength }).outerRadius)).toEqual([170, 180, 190]);
    expect(OUTER_RADIUS).toEqual({ regular: 170, firm: 180, strong: 190 });
  });

  it('draws exactly 39 decorative beads and puts the two-sweet join at the bottom', () => {
    const beads = resolve('shoyu', [ingredient('white sugar'), ingredient('honey')]).sweetBeads;
    expect(beads).toHaveLength(SWEET_BEAD_COUNT);
    expect(beads.map((bead) => bead.icon).slice(0, 6)).toEqual(['sugar-pot', 'bee', 'sugar-pot', 'bee', 'sugar-pot', 'bee']);
    expect(beads[0].ingredientName).toBe(beads.at(-1)?.ingredientName);
    expect(beads[0].markRadius).toBe(SWEET_BEAD_MARK_RADIUS);
    expect(beads.every((bead) => bead.markRadius === SWEET_BEAD_MARK_RADIUS)).toBe(true);
    const first = normalizedAngle(beads[0].angleDeg);
    const last = normalizedAngle(beads.at(-1)?.angleDeg ?? 0);
    expect((first + last) / 2).toBeCloseTo(180, 10);
    expect(beads[0].y).toBeGreaterThan(CIRCLE_CENTER);
    expect(beads.at(-1)?.y).toBeGreaterThan(CIRCLE_CENTER);
  });

  it('repeats one sweetener and cycles multiple sweeteners independent of amount', () => {
    const one = resolve('shio', [ingredient('mirin')]).sweetBeads;
    expect(new Set(one.map((bead) => bead.icon))).toEqual(new Set(['rice-ear']));
    const three = resolve('shio', [ingredient('white sugar'), ingredient('mirin'), ingredient('honey')]).sweetBeads;
    expect(three.slice(0, 9).map((bead) => bead.icon)).toEqual([
      'sugar-pot', 'rice-ear', 'bee', 'sugar-pot', 'rice-ear', 'bee', 'sugar-pot', 'rice-ear', 'bee',
    ]);
  });

  it('has no sweet beads when no sweet role is present', () => {
    expect(resolve('shio', [ingredient('table salt'), ingredient('sake')]).sweetBeads).toEqual([]);
  });

  it('places exactly two equal, larger, opposite icons for every extract contribution (property)', () => {
    fc.assert(fc.property(fc.integer({ min: 1, max: 30 }), (count) => {
      const ingredients = Array.from({ length: count }, (_, index) => ingredient(`extract-${index}`, ['extract'], 'unknown'));
      const circle = resolve('shoyu', ingredients);
      if (circle.extractContributions.length !== count) return false;
      for (const contribution of circle.extractContributions) {
        if (contribution.icons.length !== EXTRACT_ICONS_PER_CONTRIBUTION) return false;
        const [a, b] = contribution.icons;
        if (a.markRadius !== EXTRACT_ICON_MARK_RADIUS || b.markRadius !== EXTRACT_ICON_MARK_RADIUS) return false;
        if (a.markRadius <= SWEET_BEAD_MARK_RADIUS) return false;
        if (Math.abs(a.x + b.x - 2 * CIRCLE_CENTER) > 1e-8) return false;
        if (Math.abs(a.y + b.y - 2 * CIRCLE_CENTER) > 1e-8) return false;
      }
      const angles = circle.extractContributions.flatMap((entry) => entry.icons.map((icon) => normalizedAngle(icon.angleDeg))).sort((a, b) => a - b);
      const expectedStep = 360 / angles.length;
      return angles.every((angle, index) => {
        const next = index === angles.length - 1 ? angles[0] + 360 : angles[index + 1];
        return Math.abs(next - angle - expectedStep) < 1e-8;
      });
    }));
  });

  it('uses six icons at 60-degree spacing for three extract contributions', () => {
    const circle = resolve('shoyu', [ingredient('sake'), ingredient('kombu'), ingredient('niboshi')]);
    const angles = circle.extractContributions.flatMap((entry) => entry.icons.map((icon) => normalizedAngle(icon.angleDeg))).sort((a, b) => a - b);
    expect(angles).toEqual([0, 60, 120, 180, 240, 300]);
  });

  it('grows shio from seven circles by two per extract and caps at nineteen (property)', () => {
    fc.assert(fc.property(fc.integer({ min: 0, max: 40 }), (count) => {
      const ingredients = Array.from({ length: count }, (_, index) => ingredient(`extract-${index}`, ['extract'], 'unknown'));
      const circle = resolve('shio', ingredients);
      const expected = Math.min(SHIO_MAX_CIRCLES, SHIO_MIN_CIRCLES + count * 2);
      return circle.shioCircleCount === expected && circle.core.type === 'shio' && circle.core.circles.length === expected;
    }));
  });

  it('changes only the corresponding geometry when single-role ingredients are added', () => {
    const base = resolve('shoyu', [ingredient('table salt')], 'firm');
    const sweet = resolve('shoyu', [ingredient('table salt'), ingredient('white sugar')], 'firm');
    expect(sweet.outerRadius).toBe(base.outerRadius);
    expect(sweet.core).toEqual(base.core);
    expect(sweet.extractContributions).toEqual(base.extractContributions);
    expect(sweet.sweetBeads).toHaveLength(39);

    const extract = resolve('shoyu', [ingredient('table salt'), ingredient('sake')], 'firm');
    expect(extract.outerRadius).toBe(base.outerRadius);
    expect(extract.core).toEqual(base.core);
    expect(extract.sweetBeads).toEqual(base.sweetBeads);
    expect(extract.extractContributions).toHaveLength(1);
  });

  it('keeps all generated coordinates finite for arbitrary role metadata (property)', () => {
    const roleArbitrary = fc.uniqueArray(fc.constantFrom<IngredientRole>('salt', 'sweet', 'extract'), { maxLength: 3 });
    fc.assert(fc.property(fc.array(roleArbitrary, { maxLength: 50 }), (roleLists) => {
      const ingredients = roleLists.map((roles, index) => ingredient(`custom-${index}`, roles, roles.includes('extract') ? 'unknown' : undefined));
      const circle = resolve('shio', ingredients);
      const points = [
        ...circle.sweetBeads,
        ...circle.extractContributions.flatMap((entry) => entry.icons),
        ...(circle.core.type === 'shio' ? circle.core.circles : []),
      ];
      return points.every((point) => Number.isFinite(point.x) && Number.isFinite(point.y));
    }));
  });
});

import { summonSpeedMultiplier } from './circle';
describe('approved summon timing (owner 2026-11-24)', () => {
  it('runs 1x, eases to 3x, then 10x and holds without slowing', () => {
    expect(summonSpeedMultiplier(0)).toBe(1);
    expect(summonSpeedMultiplier(1999)).toBe(1);
    expect(summonSpeedMultiplier(5000)).toBe(3);
    expect(summonSpeedMultiplier(8000)).toBe(10);
    expect(summonSpeedMultiplier(9999)).toBe(10);
    expect(summonSpeedMultiplier(12000)).toBe(10);
    let previous = 0;
    for (let ms = 0; ms <= 10000; ms += 10) {
      const current = summonSpeedMultiplier(ms);
      expect(current).toBeGreaterThanOrEqual(previous);
      previous = current;
    }
  });
});

describe('empty side-panel row', () => {
  it('does not create roles, beads, crests or completeness before a name is entered', () => {
    const circle = resolve('shio', [ingredient('')], 'regular', []);
    expect(circle.roles).toEqual({ salt: false, sweet: false, extract: false });
    expect(circle.sweetBeads).toEqual([]);
    expect(circle.extractContributions).toEqual([]);
    expect(circle.complete).toBe(false);
  });
});

describe('v3.3 salt share and shio sweet guide', () => {
  it('core scale rises linearly from 45% to 85%, clamps, and never changes the outer frame', () => {
    const noSalt = resolveCircle({ tareType: 'shoyu', strength: 'firm', ingredients: [{ name: 'white sugar', grams: 100 }] });
    const half = resolveCircle({ tareType: 'shoyu', strength: 'firm', ingredients: [{ name: 'soy sauce', grams: 50 }, { name: 'white sugar', grams: 50 }] });
    const allSalt = resolveCircle({ tareType: 'shoyu', strength: 'firm', ingredients: [{ name: 'soy sauce', grams: 100 }] });
    expect(noSalt.coreScale).toBeCloseTo(0.45);
    expect(half).toMatchObject({ saltShare: 0.5, coreScale: 0.65 });
    expect(allSalt.saltShare).toBe(1);
    expect(allSalt.coreScale).toBeCloseTo(0.85);
    expect([noSalt.outerRadius, half.outerRadius, allSalt.outerRadius]).toEqual([180, 180, 180]);
  });
  it('shio sweet ratio uses carrier-liquid ml and is descriptive outside the guide', () => {
    const circle = resolveCircle({ tareType: 'shio', strength: 'regular', ingredients: [
      { name: 'clam stock', grams: 300, carrierLiquidMl: 300 },
      { name: 'table salt', grams: 20 },
      { name: 'mirin', grams: 100 },
    ] });
    expect(circle.sweetRatioPct).toBeCloseTo(33.333, 2);
    const high = resolveCircle({ tareType: 'shio', strength: 'regular', ingredients: [
      { name: 'water', grams: 100, carrierLiquidMl: 100, roles: [] }, { name: 'white sugar', grams: 190 },
    ] });
    expect(high.sweetRatioPct).toBe(190); // accepted; no pass/fail field exists
    expect(high.complete).toBe(false);
  });
  it('shoyu and miso ratios use the salt-core amount converted by the hidden tare density', () => {
    expect(resolveCircle({ tareType: 'shoyu', strength: 'regular', ingredients: [
      { name: 'soy sauce', grams: 115 }, { name: 'mirin', grams: 25 },
    ] }).sweetRatioPct).toBeCloseTo(25);
    expect(resolveCircle({ tareType: 'miso', strength: 'regular', ingredients: [
      { name: 'miso', grams: 120 }, { name: 'white sugar', grams: 20 },
    ] }).sweetRatioPct).toBeCloseTo(20);
  });
});

describe('v3.3 final-weight core share', () => {
  it('uses the same final-weight denominator as tare salinity when present', () => {
    const ordinary = resolveCircle({ tareType: 'shoyu', strength: 'regular', ingredients: [{ name: 'soy sauce', grams: 50 }, { name: 'mirin', grams: 50 }] });
    const reduced = resolveCircle({ tareType: 'shoyu', strength: 'regular', finalG: 80, ingredients: [{ name: 'soy sauce', grams: 50 }, { name: 'mirin', grams: 50 }] });
    expect(ordinary.saltShare).toBeCloseTo(.5);
    expect(reduced.saltShare).toBeCloseTo(.625);
    expect(reduced.coreScale).toBeGreaterThan(ordinary.coreScale);
    expect(reduced.outerRadius).toBe(ordinary.outerRadius);
  });
});

describe('shio Flower of Life grows evenly (owner, 2026-12-01)', () => {
  const extracts = ['kombu', 'katsuobushi', 'dried mushrooms', 'niboshi', 'clam stock', 'sake'];
  const stage = (n: number) => {
    const core = resolve('shio', [ingredient('table salt'), ...extracts.slice(0, n).map((x) => ingredient(x))]).core;
    if (core.type !== 'shio') throw new Error('not shio');
    return core.circles;
  };

  it('every stage is balanced around the centre, so no side grows a lump', () => {
    for (let n = 0; n <= extracts.length; n++) {
      const circles = stage(n);
      expect(circles.length).toBe(Math.min(SHIO_MAX_CIRCLES, SHIO_MIN_CIRCLES + 2 * n));
      const cx = circles.reduce((s, c) => s + c.x, 0) / circles.length;
      const cy = circles.reduce((s, c) => s + c.y, 0) / circles.length;
      expect(cx).toBeCloseTo(CIRCLE_CENTER, 6);
      expect(cy).toBeCloseTo(CIRCLE_CENTER, 6);
    }
  });

  it('starts as the Seed of Life, is a six-fold rosette at thirteen and the Flower of Life at nineteen', () => {
    const dist = (c: { x: number; y: number; radius: number }) => Math.hypot(c.x - CIRCLE_CENTER, c.y - CIRCLE_CENTER) / c.radius;
    expect(stage(0).map((c) => c.ring)).toEqual([0, 1, 1, 1, 1, 1, 1]);
    // Thirteen: the six outer ones all sit between petals, at the same distance.
    const thirteen = stage(3).filter((c) => c.ring === 2).map(dist);
    expect(thirteen).toHaveLength(6);
    for (const d of thirteen) expect(d).toBeCloseTo(Math.sqrt(3), 6);
    // Nineteen: the full hexagonal layout, twelve outer circles, each position once.
    const all = stage(6);
    expect(all).toHaveLength(19);
    expect(new Set(all.map((c) => `${c.x.toFixed(3)},${c.y.toFixed(3)}`)).size).toBe(19);
    expect(all.filter((c) => c.ring === 2)).toHaveLength(12);
  });
});
