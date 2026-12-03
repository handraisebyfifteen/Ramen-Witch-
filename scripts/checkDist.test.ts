import { mkdirSync, mkdtempSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
// @ts-expect-error plain JS module
import { checkDist } from './checkDist.mjs';

function setup() {
  const root = mkdtempSync(join(tmpdir(), 'rw-'));
  const dist = join(root, 'dist');
  const art = join(root, 'art');
  mkdirSync(join(dist, 'assets'), { recursive: true });
  mkdirSync(join(art, 'witches', 'original'), { recursive: true });
  mkdirSync(join(art, 'witches', 'cutout'), { recursive: true });
  writeFileSync(join(art, 'witches', 'original', 'a.jpg'), 'ORIGINAL-A');
  writeFileSync(join(art, 'witches', 'cutout', 'a.png'), 'CUTOUT-A');
  writeFileSync(join(dist, 'index.html'), '<html></html>');
  writeFileSync(join(dist, 'sw.js'), "const BUILD_ID = 'abc';");
  writeFileSync(join(dist, 'assets', 'a-1.webp'), 'small');
  return { dist, art };
}

describe('checkDist', () => {
  it('passes a clean build', () => {
    const { dist, art } = setup();
    expect(checkDist(dist, art)).toEqual([]);
  });
  it('fails when a file from original/ or cutout/ is in dist', () => {
    const a = setup();
    writeFileSync(join(a.dist, 'assets', 'renamed.jpg'), 'ORIGINAL-A');
    expect(checkDist(a.dist, a.art).join()).toMatch(/original/);
    const b = setup();
    writeFileSync(join(b.dist, 'assets', 'x.png'), 'CUTOUT-A');
    expect(checkDist(b.dist, b.art).join()).toMatch(/cutout/);
  });
  it('fails when sw.js keeps its placeholder, or is missing', () => {
    const a = setup();
    writeFileSync(join(a.dist, 'sw.js'), "const BUILD_ID = '__BUILD_ID__';");
    expect(checkDist(a.dist, a.art).join()).toMatch(/__BUILD_ID__/);
    const b = setup();
    writeFileSync(join(b.dist, 'sw.js'), "const BUILD_ID = '__BUILD_ID__';".replace('__BUILD_ID__', 'x'));
    expect(checkDist(b.dist, b.art)).toEqual([]);
  });
  it('fails when either set of witch images passes 600 KB, and counts the sets apart', () => {
    const a = setup();
    writeFileSync(join(a.dist, 'assets', 'big.webp'), Buffer.alloc(601 * 1024));
    expect(checkDist(a.dist, a.art).join()).toMatch(/costume witch images .* over/);
    const b = setup();
    writeFileSync(join(b.dist, 'assets', 'big-plain-x1.webp'), Buffer.alloc(601 * 1024));
    expect(checkDist(b.dist, b.art).join()).toMatch(/plain witch images .* over/);
    const c = setup();
    writeFileSync(join(c.dist, 'assets', 'half.webp'), Buffer.alloc(500 * 1024));
    writeFileSync(join(c.dist, 'assets', 'half-plain-x1.webp'), Buffer.alloc(500 * 1024));
    expect(checkDist(c.dist, c.art)).toEqual([]);
  });

});
