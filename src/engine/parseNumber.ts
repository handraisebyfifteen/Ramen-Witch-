// Parsing what the user types into a number field. Pure functions, tested.

/** Full-width digits and signs (typed with a Japanese keyboard) become ASCII. A comma decimal becomes a dot. */
export function normalizeNumberText(text: string): string {
  return text
    .replace(/[０-９]/g, (c) => String.fromCharCode(c.charCodeAt(0) - 0xfee0))
    .replace(/[．。]/g, '.')
    .replace(/[－ー−]/g, '-')
    .replace(/,/g, '.')
    .replace(/\s+/g, '');
}

/** A plain decimal number, or null. Rejects "", "-", "1.2.3", "1e5", "Infinity" and the like. */
export function parseDecimal(text: string): number | null {
  const s = normalizeNumberText(text);
  if (!/^-?(\d+\.?\d*|\.\d+)$/.test(s)) return null;
  const v = Number(s);
  return Number.isFinite(v) ? v : null;
}

export type AmountUnit = 'kg' | 'g' | 'lb' | 'oz';
const G_PER: Record<AmountUnit, number> = { kg: 1000, g: 1, lb: 453.59237, oz: 28.349523125 };

/**
 * An ingredient amount typed in a display unit, returned in grams (brief 11 rule 9: stored in g).
 * Null unless finite and > 0. There is no upper cap (brief 7.4).
 */
export function parseAmountToGrams(text: string, unit: AmountUnit): number | null {
  const v = parseDecimal(text);
  if (v === null || v <= 0) return null;
  const g = v * G_PER[unit];
  return Number.isFinite(g) && g > 0 ? g : null;
}

/** Grams shown in a display unit, rounded for the field. Small amounts keep two significant digits, never "0". */
export function gramsToUnitText(g: number, unit: AmountUnit): string {
  const v = g / G_PER[unit];
  if (!Number.isFinite(v) || v <= 0) return '';
  if (v >= 0.01) return String(Math.round(v * 100) / 100);
  const decimals = Math.min(20, Math.ceil(-Math.log10(v)) + 1);
  return String(Number(v.toFixed(decimals))).includes('e') ? v.toFixed(decimals) : String(Number(v.toFixed(decimals)));
}

/** Labeled salt % of a tare ingredient: finite, from 0 to 100 (review item 26). Null otherwise. */
export function parseSaltPct(text: string): number | null {
  const v = parseDecimal(text);
  return v !== null && v >= 0 && v <= 100 ? v : null;
}

export type LiquidRowsResult =
  | { ok: true; ingredients: { name: string; grams: number; saltPct: number }[] }
  | { ok: false; badLines: number[] };

/**
 * The braising-liquid ingredients, one per line: "name, grams, salt %". Blank lines are skipped. Any other line that
 * is not a name, grams of 0 or more, and a salt % from 0 to 100 is reported by its line number (1-based), and nothing
 * is saved (review item 26). No line is dropped silently.
 */
export function parseLiquidRows(text: string): LiquidRowsResult {
  const ingredients: { name: string; grams: number; saltPct: number }[] = [];
  const badLines: number[] = [];
  text.split('\n').forEach((line, i) => {
    if (line.trim() === '') return;
    const parts = line.split(/[,、，]/).map((x) => x.trim());
    const grams = parts.length === 3 ? parseDecimal(parts[1]) : null;
    const saltPct = parts.length === 3 ? parseSaltPct(parts[2]) : null;
    if (parts.length !== 3 || !parts[0] || grams === null || grams < 0 || saltPct === null) badLines.push(i + 1);
    else ingredients.push({ name: parts[0], grams, saltPct });
  });
  if (badLines.length > 0) return { ok: false, badLines };
  if (ingredients.length === 0) return { ok: false, badLines: [] };
  return { ok: true, ingredients };
}
