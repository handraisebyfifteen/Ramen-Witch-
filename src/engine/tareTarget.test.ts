import { describe, expect, it } from 'vitest';
import { finishedSalinity } from './salinity';
import { BASE_TARE_SHARE, tareMlFor, tareTarget } from './tareTarget';

const shoyu = { density: 1.15 };

describe('tare target: from the taste back to the tare (owner, 2026-11-29)', () => {
  it('350 ml bowl, 30 ml shoyu tare, chicken broth 0-0.1%, Regular: about 8.1-11.3%', () => {
    const r = tareTarget({ bowlG: 350, tareMl: 30, ...shoyu, soupLowPct: 0, soupHighPct: 0.1, strength: 'regular' });
    if (!r.ok) throw new Error(r.reason);
    expect(r.tareG).toBeCloseTo(34.5);
    expect(r.budget.totalLowG).toBeCloseTo(2.8);
    expect(r.budget.totalHighG).toBeCloseTo(4.2);
    expect(r.lowPct).toBeCloseTo(8.12, 2);
    expect(r.highPct).toBeCloseTo(11.26, 2);
    expect(r.centered).toBe(false);
  });
  it('the edges land exactly on the band with the broth at its low and high', () => {
    for (const strength of ['regular', 'firm', 'strong'] as const) {
      const r = tareTarget({ bowlG: 380, tareMl: 33, ...shoyu, soupLowPct: 0.1, soupHighPct: 0.2, strength });
      if (!r.ok) throw new Error(r.reason);
      const band = { regular: [0.8, 1.2], firm: [1.2, 1.5], strong: [1.5, 2.0] }[strength];
      expect(finishedSalinity(r.tareG, r.lowPct, 380 - r.tareG, 0.1)).toBeCloseTo(band[0], 9);
      expect(finishedSalinity(r.tareG, r.highPct, 380 - r.tareG, 0.2)).toBeCloseTo(band[1], 9);
    }
  });
  it('the tare follows the bowl size: 30 ml in 350 ml', () => {
    expect(tareMlFor(350, BASE_TARE_SHARE)).toBe(30);
    expect(tareMlFor(300, BASE_TARE_SHARE)).toBe(25.5);
    expect(tareMlFor(400, BASE_TARE_SHARE)).toBe(34.5);
  });
  it('a broth at the band top leaves no room; a wide broth range aims at the middle', () => {
    expect(tareTarget({ bowlG: 350, tareMl: 30, ...shoyu, soupLowPct: 0.1, soupHighPct: 1.3, strength: 'regular' }))
      .toEqual({ ok: false, reason: 'no-room-for-tare' });
    const wide = tareTarget({ bowlG: 350, tareMl: 30, ...shoyu, soupLowPct: 0.1, soupHighPct: 1.1, strength: 'regular' });
    expect(wide.ok && wide.centered).toBe(true);
  });
  it('too little tare for the band asks for more than water can dissolve', () => {
    const r = tareTarget({ bowlG: 350, tareMl: 10, ...shoyu, soupLowPct: 0, soupHighPct: 0.1, strength: 'strong' });
    expect(r.ok && r.tooSalty).toBe(true);
    const ok = tareTarget({ bowlG: 350, tareMl: 30, ...shoyu, soupLowPct: 0, soupHighPct: 0.1, strength: 'strong' });
    expect(ok.ok && ok.tooSalty).toBe(false);
  });
  it('rejects nonsense input', () => {
    expect(tareTarget({ bowlG: 350, tareMl: 0, ...shoyu, soupLowPct: 0, soupHighPct: 0.1, strength: 'regular' }).ok).toBe(false);
    expect(tareTarget({ bowlG: 350, tareMl: 400, ...shoyu, soupLowPct: 0, soupHighPct: 0.1, strength: 'regular' }).ok).toBe(false);
  });
});
