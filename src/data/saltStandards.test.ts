import { describe, expect, it } from 'vitest';
import { outsideStandardRange, SALT_STANDARDS, standardRange, standardVariant } from './saltStandards';
import { TARE_INGREDIENTS } from './tareIngredients';

// Salt equivalent (g/100 g) by food number, as printed in 日本食品標準成分表（八訂）増補2023 (data file of 2026-03-27).
const TABLE: Record<string, number> = {
  '17007': 14.5, '17008': 16.0, '17009': 13.0, '17010': 12.4, '17011': 14.2, '17086': 8.3, '17139': 12.8,
  '17044': 6.1, '17045': 12.4, '17046': 13.0, '17047': 10.7, '17048': 10.9, '17119': 10.7, '17120': 11.9,
  '17107': 22.9, '17135': 24.3, '17134': 21.9, '17133': 21.2,
  '17012': 99.5, '17014': 99.6, '17013': 97.3,
  '16025': 0, '17054': 0.2, '16001': 0, '17138': 2.2,
  '17137': 7.8, '17015': 0, '17016': 0, '03003': 0, '03005': 0, '03001': 0.1, '03022': 0,
};

describe('salt standards from the food composition table (owner, 2026-11-29)', () => {
  it('every value matches the table entry it names', () => {
    for (const [key, s] of Object.entries(SALT_STANDARDS)) {
      for (const v of s!.variants) expect(v.saltPct, `${key}/${v.id} (${v.foodNo})`).toBe(TABLE[v.foodNo]);
      expect(s!.variants.some((v) => v.id === s!.defaultId), key).toBe(true);
    }
  });
  it('covers only catalog ingredients, and never the steeped ones or the products that vary', () => {
    const keys = new Set(TARE_INGREDIENTS.map((x) => x.key));
    for (const key of Object.keys(SALT_STANDARDS)) expect(keys.has(key as never), key).toBe(true);
    for (const key of ['kombu', 'katsuobushi', 'niboshi', 'dried-mushroom', 'kombu-extract', 'katsuobushi-extract', 'niboshi-extract', 'mushroom-extract', 'fish-powder', 'dashi-pack', 'msg', 'clam-stock'] as const) expect(SALT_STANDARDS[key]).toBeUndefined();
  });
  it('defaults: koikuchi soy sauce 14.5%, light-and-salty rice miso 12.4%, nam pla 22.9%', () => {
    expect(standardVariant('soy-sauce')?.saltPct).toBe(14.5);
    expect(standardVariant('miso')?.saltPct).toBe(12.4);
    expect(standardVariant('fish-sauce')?.saltPct).toBe(22.9);
    expect(standardVariant('kombu')).toBeUndefined();
  });
  it('a typed value far outside the table range gets a second look; sea salt is never checked', () => {
    expect(standardRange('soy-sauce')).toEqual({ low: 8.3, high: 16.0 });
    expect(outsideStandardRange('soy-sauce', 15.2)).toBe(false);
    expect(outsideStandardRange('soy-sauce', 25)).toBe(true);
    expect(outsideStandardRange('soy-sauce', 1.5)).toBe(true);
    expect(standardRange('mineral-salt')).toBeNull();
    expect(outsideStandardRange('mineral-salt', 80)).toBe(false);
  });
});
