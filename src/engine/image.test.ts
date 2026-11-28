import { describe, expect, it } from 'vitest';
import fc from 'fast-check';
import { applyMatrix, clampCrop, drawPlan, fitLongSide, FULL_CROP, isImageType, jpegHasMetadata, MAX_LONG_SIDE, orientationMatrix, readExifOrientation, stripJpegMetadata, uprightSize } from './image';

const seg = (marker: number, payload: number[]) => [0xff, marker, (payload.length + 2) >> 8, (payload.length + 2) & 0xff, ...payload];
const ascii = (s: string) => [...s].map((c) => c.charCodeAt(0));

/** A TIFF block with IFD0 = { Orientation, GPS IFD pointer } and a GPS IFD holding a latitude reference. */
function exifPayload(orientation: number, little = true): number[] {
  const u16 = (v: number) => (little ? [v & 0xff, v >> 8] : [v >> 8, v & 0xff]);
  const u32 = (v: number) => (little ? [v & 0xff, (v >> 8) & 0xff, (v >> 16) & 0xff, v >>> 24] : [v >>> 24, (v >> 16) & 0xff, (v >> 8) & 0xff, v & 0xff]);
  const tiff = [
    ...(little ? [0x49, 0x49] : [0x4d, 0x4d]), ...u16(42), ...u32(8),
    ...u16(2),
    ...u16(0x0112), ...u16(3), ...u32(1), ...u16(orientation), 0, 0,
    ...u16(0x8825), ...u16(4), ...u32(1), ...u32(38),
    ...u32(0),
    ...u16(1), ...u16(0x0001), ...u16(2), ...u32(2), ...ascii('N'), 0, 0, 0, ...u32(0),
  ];
  return [...ascii('Exif'), 0, 0, ...tiff];
}

const SCAN = [0x12, 0x34, 0xff, 0x00, 0x56, 0xff, 0xd9];
function jpeg(opts: { orientation?: number; little?: boolean } = {}): Uint8Array {
  return new Uint8Array([
    0xff, 0xd8,
    ...seg(0xe0, [...ascii('JFIF'), 0, 1, 1, 0, 0, 1, 0, 1, 0, 0]),
    ...(opts.orientation ? seg(0xe1, exifPayload(opts.orientation, opts.little ?? true)) : []),
    ...seg(0xe1, ascii('http://ns.adobe.com/xap/1.0/\u0000<x:xmpmeta GPSLatitude="35"/>')),
    ...seg(0xfe, ascii('taken at home')),
    ...seg(0xdb, [0, ...Array(64).fill(1)]),
    ...seg(0xc0, [8, 0, 2, 0, 3, 1, 1, 0x11, 0]),
    ...seg(0xda, [1, 1, 0, 0, 0x3f, 0]),
    ...SCAN,
  ]);
}

describe('accepted types', () => {
  it('image/* only', () => {
    for (const t of ['image/jpeg', 'image/png', 'image/webp', 'image/heic', 'image/svg+xml']) expect(isImageType(t)).toBe(true);
    for (const t of ['', 'application/pdf', 'text/html', 'image/', 'video/mp4', 'image/jpeg;x']) expect(isImageType(t)).toBe(false);
  });
});

describe('EXIF orientation', () => {
  it('reads every orientation, in both byte orders', () => {
    for (let o = 1; o <= 8; o++) {
      expect(readExifOrientation(jpeg({ orientation: o }))).toBe(o);
      expect(readExifOrientation(jpeg({ orientation: o, little: false }))).toBe(o);
    }
  });
  it('is 1 without EXIF, for an invalid value, and for non-JPEG bytes', () => {
    expect(readExifOrientation(jpeg())).toBe(1);
    expect(readExifOrientation(jpeg({ orientation: 9 }))).toBe(1);
    expect(readExifOrientation(new Uint8Array([0x89, 0x50, 0x4e, 0x47]))).toBe(1);
    expect(readExifOrientation(new Uint8Array(0))).toBe(1);
  });
});

describe('metadata stripping', () => {
  it('removes EXIF (with GPS), XMP, JFIF and comments, and keeps the picture data byte for byte', () => {
    const original = jpeg({ orientation: 6 });
    expect(jpegHasMetadata(original)).toBe(true);
    const clean = stripJpegMetadata(original)!;
    expect(clean).not.toBeNull();
    expect(jpegHasMetadata(clean)).toBe(false);
    const text = String.fromCharCode(...clean);
    for (const leak of ['Exif', 'GPS', 'xmpmeta', 'taken at home', 'JFIF']) expect(text).not.toContain(leak);
    expect([...clean.subarray(0, 2)]).toEqual([0xff, 0xd8]);
    expect([...clean.subarray(clean.length - SCAN.length)]).toEqual(SCAN);
    expect(text).toContain(String.fromCharCode(0xff, 0xdb)); // tables stay
    expect(text).toContain(String.fromCharCode(0xff, 0xc0));
    expect(readExifOrientation(clean)).toBe(1);
    expect(stripJpegMetadata(clean)).toEqual(clean);
  });
  it('rejects bytes that are not a well-formed JPEG', () => {
    expect(stripJpegMetadata(new Uint8Array([1, 2, 3]))).toBeNull();
    const truncated = jpeg({ orientation: 3 }).subarray(0, 30);
    expect(stripJpegMetadata(truncated)).toBeNull();
  });
  it('flags an Exif header anywhere in the bytes', () => {
    const clean = stripJpegMetadata(jpeg())!;
    const smuggled = new Uint8Array([...clean.subarray(0, clean.length - 2), ...ascii('Exif'), 0, 0, 0xff, 0xd9]);
    expect(jpegHasMetadata(smuggled)).toBe(true);
  });
});

describe('orientation, crop and size', () => {
  const W = 400;
  const H = 300;
  // Where the stored top-left pixel must end up once upright (EXIF 2.32 orientation table).
  const topLeftGoesTo: Record<number, 'tl' | 'tr' | 'br' | 'bl'> = { 1: 'tl', 2: 'tr', 3: 'br', 4: 'bl', 5: 'tl', 6: 'tr', 7: 'br', 8: 'bl' };
  it('maps the stored image onto the upright canvas for all eight orientations', () => {
    for (let o = 1; o <= 8; o++) {
      const up = uprightSize(o, W, H);
      const m = orientationMatrix(o, W, H);
      const corners = [[0, 0], [W, 0], [0, H], [W, H]].map(([x, y]) => applyMatrix(m, x, y).map((v) => Math.round(v) + 0));
      expect(corners.map(([x]) => x).sort((a, b) => a - b)).toEqual([0, 0, up.width, up.width]);
      expect(corners.map(([, y]) => y).sort((a, b) => a - b)).toEqual([0, 0, up.height, up.height]);
      const [x, y] = corners[0];
      const at = `${y === 0 ? 't' : 'b'}${x === 0 ? 'l' : 'r'}`;
      expect(at, `orientation ${o}`).toBe(topLeftGoesTo[o]);
    }
  });
  it('never sends more than 1600 px on the long side and never upscales', () => {
    expect(fitLongSide(4032, 3024)).toMatchObject({ width: 1600, height: 1200 });
    expect(fitLongSide(800, 600)).toMatchObject({ width: 800, height: 600, scale: 1 });
    fc.assert(fc.property(fc.integer({ min: 1, max: 12000 }), fc.integer({ min: 1, max: 12000 }), fc.integer({ min: 1, max: 8 }),
      fc.record({ left: fc.double({ min: -1, max: 1, noNaN: true }), right: fc.double({ min: -1, max: 1, noNaN: true }), top: fc.double({ min: -1, max: 1, noNaN: true }), bottom: fc.double({ min: -1, max: 1, noNaN: true }) }),
      (w, h, o, crop) => {
        const plan = drawPlan(o, w, h, crop);
        expect(Math.max(plan.width, plan.height)).toBeLessThanOrEqual(MAX_LONG_SIDE);
        expect(Math.min(plan.width, plan.height)).toBeGreaterThanOrEqual(1);
        expect(plan.matrix.every(Number.isFinite)).toBe(true);
      }));
  });
  it('puts the crop corner at the canvas origin and the far crop corner at the canvas size', () => {
    for (let o = 1; o <= 8; o++) {
      const crop = { left: 0.1, top: 0.2, right: 0.3, bottom: 0.05 };
      const plan = drawPlan(o, W, H, crop, 10_000);
      const up = uprightSize(o, W, H);
      // Invert by sampling: the stored point that lands at upright (cropX, cropY) must land at (0, 0).
      const m = orientationMatrix(o, W, H);
      const det = m[0] * m[3] - m[1] * m[2];
      const inv = (ux: number, uy: number) => {
        const x = ux - m[4];
        const y = uy - m[5];
        return [(m[3] * x - m[2] * y) / det, (-m[1] * x + m[0] * y) / det] as const;
      };
      const [sx, sy] = inv(up.width * crop.left, up.height * crop.top);
      expect(applyMatrix(plan.matrix, sx, sy).map((v) => Math.round(v) + 0)).toEqual([0, 0]);
      const [ex, ey] = inv(up.width * (1 - crop.right), up.height * (1 - crop.bottom));
      expect(applyMatrix(plan.matrix, ex, ey).map((v) => Math.round(v))).toEqual([plan.width, plan.height]);
    }
  });
  it('keeps at least a tenth of each side and ignores bad crop numbers', () => {
    expect(clampCrop({ left: 2, right: -1, top: Number.NaN })).toEqual({ left: 0.45, right: 0, top: 0, bottom: 0 });
    expect(clampCrop({})).toEqual(FULL_CROP);
  });
});
