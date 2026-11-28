// Pure helpers for preparing a label photo (bedrock-label-reader R2.2). No canvas, no I/O: bytes and numbers in, out.
// The browser part that decodes and re-encodes lives in src/ui/label/encode.ts and uses these.

/** Longest side of the image that is sent. */
export const MAX_LONG_SIDE = 1600;

/** Only image types are accepted; the file picker also says image/*. */
export const isImageType = (type: string): boolean => /^image\/[a-z0-9.+-]+$/i.test(type);

const isJpeg = (b: Uint8Array) => b.length >= 4 && b[0] === 0xff && b[1] === 0xd8 && b[2] === 0xff;

interface Segment { marker: number; start: number; end: number }

/**
 * The segments of a JPEG up to and including the first start-of-scan, or null when the bytes are not a well-formed JPEG.
 * Everything after start-of-scan is compressed picture data.
 */
function jpegSegments(b: Uint8Array): Segment[] | null {
  if (!isJpeg(b)) return null;
  const segments: Segment[] = [];
  let i = 2;
  while (i < b.length) {
    if (b[i] !== 0xff) return null;
    let marker = b[i + 1];
    while (marker === 0xff && i + 2 < b.length) { i += 1; marker = b[i + 1]; } // fill bytes
    if (marker === undefined) return null;
    if (marker === 0xd9) return null; // end of image before any picture data
    if ((marker >= 0xd0 && marker <= 0xd7) || marker === 0x01) { i += 2; continue; }
    if (i + 4 > b.length) return null;
    const length = (b[i + 2] << 8) | b[i + 3];
    if (length < 2 || i + 2 + length > b.length) return null;
    segments.push({ marker, start: i, end: i + 2 + length });
    if (marker === 0xda) return segments;
    i += 2 + length;
  }
  return null;
}

/** APP1-APP15 (Exif, XMP, ICC, maker notes...) and comments. APP0 (JFIF) carries no personal data but is dropped too. */
const isMetadataMarker = (marker: number) => (marker >= 0xe0 && marker <= 0xef) || marker === 0xfe;

/** EXIF orientation 1-8 from a JPEG; 1 when there is none or the bytes are not a JPEG. */
export function readExifOrientation(b: Uint8Array): number {
  const segments = jpegSegments(b);
  if (!segments) return 1;
  for (const s of segments) {
    if (s.marker !== 0xe1) continue;
    const t = s.start + 10; // after FFE1, length, "Exif\0\0"
    const sig = [0x45, 0x78, 0x69, 0x66, 0, 0];
    if (t + 8 > s.end || !sig.every((v, k) => b[s.start + 4 + k] === v)) continue;
    const little = b[t] === 0x49 && b[t + 1] === 0x49;
    if (!little && !(b[t] === 0x4d && b[t + 1] === 0x4d)) continue;
    const u16 = (p: number) => (little ? b[p] | (b[p + 1] << 8) : (b[p] << 8) | b[p + 1]);
    const u32 = (p: number) => (little ? (b[p] | (b[p + 1] << 8) | (b[p + 2] << 16)) + b[p + 3] * 0x1000000 : b[p] * 0x1000000 + ((b[p + 1] << 16) | (b[p + 2] << 8) | b[p + 3]));
    if (u16(t + 2) !== 42) continue;
    const ifd = t + u32(t + 4);
    if (ifd + 2 > s.end) continue;
    const count = u16(ifd);
    for (let k = 0; k < count; k++) {
      const e = ifd + 2 + k * 12;
      if (e + 12 > s.end) break;
      if (u16(e) === 0x0112 && u16(e + 2) === 3) {
        const value = u16(e + 8);
        return value >= 1 && value <= 8 ? value : 1;
      }
    }
  }
  return 1;
}

/**
 * The same JPEG without any metadata segment: no EXIF (so no GPS, camera or time), no XMP, no comments.
 * The picture data is copied byte for byte. Null when the bytes are not a well-formed JPEG.
 */
export function stripJpegMetadata(b: Uint8Array): Uint8Array | null {
  const segments = jpegSegments(b);
  if (!segments) return null;
  const kept = segments.filter((s) => !isMetadataMarker(s.marker));
  const scanStart = segments[segments.length - 1].start;
  const size = 2 + kept.slice(0, -1).reduce((n, s) => n + (s.end - s.start), 0) + (b.length - scanStart);
  const out = new Uint8Array(size);
  out.set([0xff, 0xd8], 0);
  let o = 2;
  for (const s of kept.slice(0, -1)) { out.set(b.subarray(s.start, s.end), o); o += s.end - s.start; }
  out.set(b.subarray(scanStart), o);
  return out;
}

/** True when a JPEG still has a metadata segment, or the bytes contain an Exif header anywhere. */
export function jpegHasMetadata(b: Uint8Array): boolean {
  const segments = jpegSegments(b);
  if (segments?.some((s) => isMetadataMarker(s.marker))) return true;
  for (let i = 0; i + 6 <= b.length; i++) {
    if (b[i] === 0x45 && b[i + 1] === 0x78 && b[i + 2] === 0x69 && b[i + 3] === 0x66 && b[i + 4] === 0 && b[i + 5] === 0) return true;
  }
  return false;
}

/** Affine matrix as the canvas takes it: x' = a·x + c·y + e, y' = b·x + d·y + f. */
export type Matrix = readonly [a: number, b: number, c: number, d: number, e: number, f: number];

/** m1 after m2: apply m2 first. */
export function compose(m1: Matrix, m2: Matrix): Matrix {
  const [a1, b1, c1, d1, e1, f1] = m1;
  const [a2, b2, c2, d2, e2, f2] = m2;
  return [a1 * a2 + c1 * b2, b1 * a2 + d1 * b2, a1 * c2 + c1 * d2, b1 * c2 + d1 * d2, a1 * e2 + c1 * f2 + e1, b1 * e2 + d1 * f2 + f1];
}

export const applyMatrix = (m: Matrix, x: number, y: number): [number, number] => [m[0] * x + m[2] * y + m[4], m[1] * x + m[3] * y + m[5]];

/** Width and height once upright. Orientations 5-8 swap them. */
export const uprightSize = (orientation: number, w: number, h: number): { width: number; height: number } =>
  (orientation >= 5 && orientation <= 8 ? { width: h, height: w } : { width: w, height: h });

/** Maps stored pixels (w × h) to upright pixels. */
export function orientationMatrix(orientation: number, w: number, h: number): Matrix {
  switch (orientation) {
    case 2: return [-1, 0, 0, 1, w, 0];
    case 3: return [-1, 0, 0, -1, w, h];
    case 4: return [1, 0, 0, -1, 0, h];
    case 5: return [0, 1, 1, 0, 0, 0];
    case 6: return [0, 1, -1, 0, h, 0];
    case 7: return [0, -1, -1, 0, h, w];
    case 8: return [0, -1, 1, 0, 0, w];
    default: return [1, 0, 0, 1, 0, 0];
  }
}

/** Crop as fractions of the upright image: each inset from 0 to 0.45, so at least a tenth of each side stays. */
export interface Crop { left: number; top: number; right: number; bottom: number }
export const FULL_CROP: Crop = { left: 0, top: 0, right: 0, bottom: 0 };
const MAX_INSET = 0.45;

export function clampCrop(c: Partial<Crop>): Crop {
  const f = (v: unknown) => (typeof v === 'number' && Number.isFinite(v) ? Math.min(MAX_INSET, Math.max(0, v)) : 0);
  return { left: f(c.left), top: f(c.top), right: f(c.right), bottom: f(c.bottom) };
}

/** Output size with the long side at most `max`, never upscaled, at least 1 px. */
export function fitLongSide(w: number, h: number, max = MAX_LONG_SIDE): { width: number; height: number; scale: number } {
  const scale = Math.min(1, max / Math.max(w, h));
  return { width: Math.max(1, Math.round(w * scale)), height: Math.max(1, Math.round(h * scale)), scale };
}

export interface DrawPlan { width: number; height: number; matrix: Matrix }

/**
 * How to draw a stored image (w × h, EXIF orientation) onto the output canvas: upright, cropped, long side ≤ max.
 * One canvas transform does all three, so no full-size intermediate canvas is needed.
 */
export function drawPlan(orientation: number, w: number, h: number, crop: Crop, max = MAX_LONG_SIDE): DrawPlan {
  const up = uprightSize(orientation, w, h);
  const c = clampCrop(crop);
  const cropX = c.left * up.width;
  const cropY = c.top * up.height;
  const cropW = up.width * (1 - c.left - c.right);
  const cropH = up.height * (1 - c.top - c.bottom);
  const out = fitLongSide(cropW, cropH, max);
  const sx = out.width / cropW;
  const sy = out.height / cropH;
  const place: Matrix = [sx, 0, 0, sy, -cropX * sx, -cropY * sy];
  return { width: out.width, height: out.height, matrix: compose(place, orientationMatrix(orientation, w, h)) };
}
