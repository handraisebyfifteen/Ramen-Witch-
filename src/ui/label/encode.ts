// Browser side of preparing a label photo (bedrock-label-reader R2.2): decode, rotate, crop, re-encode as JPEG.
// Everything stays in memory. Nothing here writes to localStorage, IndexedDB or any cache.

import { LABEL_IMAGE_MAX_BYTES } from '../../../schema/label-analysis.v1';
import { Crop, drawPlan, FULL_CROP, isImageType, jpegHasMetadata, readExifOrientation, stripJpegMetadata } from '../../engine/image';

export interface DecodedPhoto {
  image: CanvasImageSource;
  width: number;
  height: number;
  orientation: number;
  close: () => void;
}

/** Room under the API limit, so a slightly larger encoder output never reaches the server. */
export const SEND_MAX_BYTES = Math.floor(LABEL_IMAGE_MAX_BYTES * 0.8);

async function decode(blob: Blob): Promise<{ image: CanvasImageSource; width: number; height: number; close: () => void }> {
  if (typeof createImageBitmap === 'function') {
    try {
      const bitmap = await createImageBitmap(blob);
      return { image: bitmap, width: bitmap.width, height: bitmap.height, close: () => bitmap.close() };
    } catch { /* fall through to <img> */ }
  }
  const url = URL.createObjectURL(blob);
  try {
    const img = new Image();
    img.decoding = 'async';
    img.src = url;
    await img.decode();
    return { image: img, width: img.naturalWidth, height: img.naturalHeight, close: () => { img.src = ''; } };
  } finally {
    URL.revokeObjectURL(url);
  }
}

/**
 * Decode a picked file. A JPEG loses its metadata before decoding, so the browser cannot rotate it on its own and the
 * EXIF orientation is applied exactly once, by us. Null when the file is not a readable image.
 */
export async function decodeLabelPhoto(file: Blob): Promise<DecodedPhoto | null> {
  if (!isImageType(file.type)) return null;
  try {
    const bytes = new Uint8Array(await file.arrayBuffer());
    let source: Blob = file;
    let orientation = 1;
    if (bytes[0] === 0xff && bytes[1] === 0xd8) {
      orientation = readExifOrientation(bytes);
      const clean = stripJpegMetadata(bytes);
      if (!clean) return null;
      source = new Blob([clean as Uint8Array<ArrayBuffer>], { type: 'image/jpeg' });
    }
    const decoded = await decode(source);
    if (decoded.width < 1 || decoded.height < 1) { decoded.close(); return null; }
    return { ...decoded, orientation };
  } catch {
    return null;
  }
}

const toBlob = (canvas: HTMLCanvasElement, quality: number) =>
  new Promise<Blob | null>((resolve) => canvas.toBlob(resolve, 'image/jpeg', quality));

async function render(photo: DecodedPhoto, crop: Crop, max: number, quality: number): Promise<{ bytes: Uint8Array; width: number; height: number } | null> {
  const plan = drawPlan(photo.orientation, photo.width, photo.height, crop, max);
  const canvas = document.createElement('canvas');
  canvas.width = plan.width;
  canvas.height = plan.height;
  try {
    const ctx = canvas.getContext('2d');
    if (!ctx) return null;
    ctx.fillStyle = '#ffffff'; // a transparent PNG becomes white, not black
    ctx.fillRect(0, 0, plan.width, plan.height);
    ctx.imageSmoothingEnabled = true;
    ctx.imageSmoothingQuality = 'high';
    ctx.setTransform(...plan.matrix);
    ctx.drawImage(photo.image, 0, 0);
    const blob = await toBlob(canvas, quality);
    if (!blob) return null;
    // The canvas writes no EXIF; stripping again makes that a checked fact, not an assumption.
    const bytes = stripJpegMetadata(new Uint8Array(await blob.arrayBuffer()));
    if (!bytes || jpegHasMetadata(bytes)) return null;
    return { bytes, width: plan.width, height: plan.height };
  } finally {
    canvas.width = 0;
    canvas.height = 0;
  }
}

const STEPS: readonly [max: number, quality: number][] = [[1600, 0.85], [1600, 0.72], [1280, 0.72], [1024, 0.65], [800, 0.6]];

/** The JPEG that is sent: upright, cropped, long side ≤ 1600 px, under the size limit, no metadata. */
export async function encodeLabelPhoto(photo: DecodedPhoto, crop: Crop, maxBytes = SEND_MAX_BYTES): Promise<{ bytes: Uint8Array; width: number; height: number } | null> {
  for (const [max, quality] of STEPS) {
    const out = await render(photo, crop, max, quality);
    if (out && out.bytes.length <= maxBytes) return out;
  }
  return null;
}

/** A small upright preview as an object URL. The caller must revoke it. */
export async function previewUrl(photo: DecodedPhoto): Promise<string | null> {
  const out = await render(photo, FULL_CROP, 720, 0.8);
  return out ? URL.createObjectURL(new Blob([out.bytes as Uint8Array<ArrayBuffer>], { type: 'image/jpeg' })) : null;
}
