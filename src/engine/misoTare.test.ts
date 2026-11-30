import { describe, expect, it } from 'vitest';
import { IngredientForm, TARE_INGREDIENTS, TareIngredientKey, ingredientForm } from '../data/tareIngredients';
import { resolveCircle } from './circle';
import { dilutionToTargetG, misoDissolveHints } from './misoTare';

const row = (name: string, form?: IngredientForm) => ({ name, form });

describe('ingredient forms (owner, 2026-11-29)', () => {
  it('gives every catalog ingredient a form, as the owner sorted them', () => {
    const forms = Object.fromEntries(TARE_INGREDIENTS.map((d) => [d.key, d.form])) as Record<TareIngredientKey, IngredientForm>;
    expect(forms).toEqual({
      'table-salt': 'soluble', 'mineral-salt': 'soluble', 'soy-sauce': 'liquid', miso: 'paste',
      'fish-sauce': 'liquid', 'white-sugar': 'soluble', mirin: 'liquid', honey: 'liquid',
      'unrefined-sweetener': 'soluble', sake: 'liquid', kombu: 'insoluble', msg: 'soluble',
      katsuobushi: 'insoluble', niboshi: 'insoluble', 'dried-mushroom': 'insoluble',
      'kombu-extract': 'liquid', 'katsuobushi-extract': 'liquid', 'niboshi-extract': 'liquid', 'mushroom-extract': 'liquid',
      'fish-powder': 'powder', 'clam-stock': 'liquid', 'acid-seasoning': 'liquid', 'dashi-pack': 'powder',
    });
  });

  it("uses the cook's choice first, then the catalog, and leaves unknown names unknown", () => {
    expect(ingredientForm(row('醤油'))).toBe('liquid');
    expect(ingredientForm(row('はちみつ'))).toBe('liquid');
    expect(ingredientForm(row('豆板醤'))).toBeUndefined();
    expect(ingredientForm(row('豆板醤', 'paste'))).toBe('paste');
    expect(ingredientForm(row('soy sauce', 'paste'))).toBe('paste');
    expect(ingredientForm(row('  '))).toBeUndefined();
    expect(ingredientForm({ name: 'x', form: 'gel' as IngredientForm })).toBeUndefined();
  });
});

describe('miso dissolve hints', () => {
  it('only applies to a miso core', () => {
    expect(misoDissolveHints('shoyu', [row('miso')])).toBeNull();
    expect(misoDissolveHints('shio', [row('table salt')])).toBeNull();
  });

  it('asks for a liquid when miso is alone, and not for an empty circle', () => {
    expect(misoDissolveHints('miso', [row('味噌')])).toEqual({ needsLiquid: true, wholeIndexes: [] });
    expect(misoDissolveHints('miso', [])).toEqual({ needsLiquid: false, wholeIndexes: [] });
  });

  it('counts liquids and water-soluble solids as what dissolves the miso', () => {
    expect(misoDissolveHints('miso', [row('miso'), row('mirin')])?.needsLiquid).toBe(false);
    expect(misoDissolveHints('miso', [row('miso'), row('honey')])?.needsLiquid).toBe(false);
    expect(misoDissolveHints('miso', [row('miso'), row('white sugar')])?.needsLiquid).toBe(false);
    expect(misoDissolveHints('miso', [row('miso'), row('my liquid', 'liquid')])?.needsLiquid).toBe(false);
  });

  it('does not count solids that do not dissolve, pastes, or unknown forms, and points out the whole solids', () => {
    expect(misoDissolveHints('miso', [row('miso'), row('katsuobushi'), row('niboshi')])).toEqual({ needsLiquid: true, wholeIndexes: [1, 2] });
    expect(misoDissolveHints('miso', [row('miso'), row('豆板醤', 'paste')])?.needsLiquid).toBe(true);
    expect(misoDissolveHints('miso', [row('miso'), row('something new')])?.needsLiquid).toBe(true);
    expect(misoDissolveHints('miso', [row('soy sauce'), row('kombu')])).toEqual({ needsLiquid: false, wholeIndexes: [1] });
  });

  it('counts an extract of a dried good as a liquid; a powder goes in as it is (owner, 2026-11-30)', () => {
    expect(misoDissolveHints('miso', [row('味噌'), row('昆布エキス')])).toEqual({ needsLiquid: false, wholeIndexes: [] });
    expect(misoDissolveHints('miso', [row('味噌'), row('鰹エキス'), row('魚粉')])).toEqual({ needsLiquid: false, wholeIndexes: [] });
    expect(misoDissolveHints('miso', [row('味噌'), row('魚粉'), row('だしパック')])).toEqual({ needsLiquid: true, wholeIndexes: [] });
    expect(misoDissolveHints('miso', [row('味噌'), row('my powder', 'powder')])).toEqual({ needsLiquid: true, wholeIndexes: [] });
  });

  it('is part of the resolved circle, including when miso turns another tare into a miso core', () => {
    expect(resolveCircle({ tareType: 'shio', strength: 'regular', ingredients: [row('miso')] }).misoDissolve).toEqual({ needsLiquid: true, wholeIndexes: [] });
    expect(resolveCircle({ tareType: 'shoyu', strength: 'regular', ingredients: [row('soy sauce')] }).misoDissolve).toBeNull();
  });
});

describe('dilution worked back from the target', () => {
  it('owner example: 100 g of miso at 12.4% salt to an 8% target takes about 55 g of salt-free liquid', () => {
    expect(dilutionToTargetG(12.4, 100, 8)).toBeCloseTo(55, 6);
  });

  it('takes more of a salty liquid, and none when the tare is already at or below the target', () => {
    expect(dilutionToTargetG(12.4, 100, 8, 5)).toBeCloseTo(146.667, 3);
    expect(dilutionToTargetG(8, 100, 8)).toBe(0);
    expect(dilutionToTargetG(6, 100, 8)).toBe(0);
  });

  it('returns null when the liquid is as salty as the target, or an input is unusable', () => {
    expect(dilutionToTargetG(12.4, 100, 8, 14.5)).toBeNull();
    expect(dilutionToTargetG(12.4, 100, 8, 8)).toBeNull();
    expect(dilutionToTargetG(12.4, 0, 8)).toBeNull();
    expect(dilutionToTargetG(12.4, 100, 0)).toBeNull();
    expect(dilutionToTargetG(Number.NaN, 100, 8)).toBeNull();
    expect(dilutionToTargetG(12.4, 100, 8, -1)).toBeNull();
  });

  it('lands exactly on the target after adding the amount', () => {
    for (const [salt, tare, target, liquid] of [[12.4, 100, 8, 0], [30, 250, 7, 2], [13, 100, 10, 9.9]] as const) {
      const add = dilutionToTargetG(salt, tare, target, liquid)!;
      expect(((salt + (add * liquid) / 100) / (tare + add)) * 100).toBeCloseTo(target, 9);
    }
  });
});
