// ─────────────────────────────────────────────────────────────
// profileImage.ts — Turns a screenshot of the in-game Profile screen into the
// two small images the site keeps: the middle panels ("card") and the hunter's
// icon. Everything happens in the browser. The full screenshot, which shows the
// player ID, is never uploaded.
//
// Stored in the public "profiles" bucket as <user id>/card and <user id>/icon.
// The names never change, so a hunter always has at most two files.
// ─────────────────────────────────────────────────────────────
import { supabase } from './supabase';

const BUCKET = 'profiles';

/** Saved sizes. The card is always 2:1; the icon is about its size in the screenshot. */
export const CARD_WIDTH = 1200;
export const CARD_HEIGHT = 600;
const ICON_SIZE = 128;

/** Keep below the bucket's file_size_limit (512 KB). */
const MAX_BYTES = 450_000;
const MAX_INPUT_BYTES = 30 * 1024 * 1024;

/** The card's position in the screenshot, in screenshot pixels. Its height is half its width. */
export interface CardBox {
  x: number;
  y: number;
  width: number;
}

// Measured on a 2556 × 1179 iPhone screenshot (IMG_7946). The box holds the profile
// panels and leaves out the left menu, the right buttons and both copies of the player ID.
const REF = { width: 2556, height: 1179, box: { x: 608, y: 121, width: 1568 } };

/** The icon's top-left corner inside the card, as fractions of the card's width. */
export interface IconPos {
  x: number;
  y: number;
}

// The icon's size follows the frame; only its position can be changed. By default it
// leaves out most of the level number, which would soon be out of date.
const ICON_FRACTION = 122 / 1568;
export const DEFAULT_ICON: IconPos = { x: 51 / 1568, y: 22 / 1568 };

/** Keep the icon inside the card. */
export const clampIcon = (pos: IconPos): IconPos => ({
  x: Math.min(Math.max(pos.x, 0), 1 - ICON_FRACTION),
  y: Math.min(Math.max(pos.y, 0), 0.5 - ICON_FRACTION),
});

/** True when the screen has the shape the box was measured on (current iPhones, many Android phones). */
export function isKnownShape(width: number, height: number): boolean {
  return Math.abs(width / height - REF.width / REF.height) < 0.03;
}

/** Keep the box inside the screenshot and at a usable size. */
export function clampBox(box: CardBox, imgWidth: number, imgHeight: number): CardBox {
  const max = Math.min(imgWidth, imgHeight * 2);
  const width = Math.min(Math.max(box.width, max * 0.3), max);
  return {
    width,
    x: Math.min(Math.max(box.x, 0), imgWidth - width),
    y: Math.min(Math.max(box.y, 0), imgHeight - width / 2),
  };
}

/**
 * Where the card should be. Exact for the measured shape. On other shapes it is a
 * starting point (scaled by height, or by width on screens narrower than 16:9) that
 * the hunter can move.
 */
export function defaultBox(imgWidth: number, imgHeight: number): CardBox {
  const scale = Math.min(imgHeight / REF.height, imgWidth / ((REF.height * 16) / 9));
  const centreOffset = REF.box.x + REF.box.width / 2 - REF.width / 2;
  const width = REF.box.width * scale;
  return clampBox({ x: imgWidth / 2 + centreOffset * scale - width / 2, y: REF.box.y * scale, width }, imgWidth, imgHeight);
}

export function iconBox(box: CardBox, pos: IconPos): { x: number; y: number; size: number } {
  return { x: box.x + pos.x * box.width, y: box.y + pos.y * box.width, size: ICON_FRACTION * box.width };
}

/** Open a screenshot, or throw an error that can be shown to the hunter. */
export async function readScreenshot(file: File): Promise<ImageBitmap> {
  if (file.type && !file.type.startsWith('image/')) throw new Error('That file isn’t an image. Choose a PNG or JPEG screenshot.');
  if (file.size > MAX_INPUT_BYTES) throw new Error('That image is over 30 MB. Choose the original screenshot.');
  let bmp: ImageBitmap;
  try {
    bmp = await createImageBitmap(file);
  } catch {
    throw new Error('This browser couldn’t open that image. Try a PNG or JPEG screenshot.');
  }
  const { width, height } = bmp;
  if (width <= height || width < 1000) {
    bmp.close();
    throw new Error(
      width <= height
        ? 'That image is upright. Take the screenshot in game, with the phone on its side.'
        : 'That image is too small to read clearly. Use the original screenshot, not a preview.',
    );
  }
  return bmp;
}

function drawTo(canvas: HTMLCanvasElement, bmp: ImageBitmap, sx: number, sy: number, sw: number, sh: number, w: number, h: number) {
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d');
  if (!ctx) throw new Error('This browser cannot edit images.');
  ctx.imageSmoothingQuality = 'high';
  ctx.drawImage(bmp, sx, sy, sw, sh, 0, 0, w, h);
}

export function drawCard(canvas: HTMLCanvasElement, bmp: ImageBitmap, box: CardBox): void {
  drawTo(canvas, bmp, box.x, box.y, box.width, box.width / 2, CARD_WIDTH, CARD_HEIGHT);
}

export function drawIcon(canvas: HTMLCanvasElement, bmp: ImageBitmap, box: CardBox, pos: IconPos): void {
  const i = iconBox(box, pos);
  drawTo(canvas, bmp, i.x, i.y, i.size, i.size, ICON_SIZE, ICON_SIZE);
}

const toBlob = (canvas: HTMLCanvasElement, type: string, quality: number) =>
  new Promise<Blob | null>((resolve) => canvas.toBlob(resolve, type, quality));

/** WebP, or JPEG in browsers that can't write WebP (Safari returns a PNG instead). */
async function encode(canvas: HTMLCanvasElement): Promise<Blob> {
  for (const quality of [0.82, 0.7, 0.55]) {
    let blob = await toBlob(canvas, 'image/webp', quality);
    if (blob?.type !== 'image/webp') blob = await toBlob(canvas, 'image/jpeg', quality);
    if (blob && blob.size <= MAX_BYTES) return blob;
  }
  throw new Error('This browser couldn’t save the image.');
}

const publicUrl = (userId: string, name: 'card' | 'icon', version: string) =>
  // The version makes browsers fetch a replaced image instead of their saved copy
  `${supabase.storage.from(BUCKET).getPublicUrl(`${userId}/${name}`).data.publicUrl}?v=${Date.parse(version)}`;

/** Address of a hunter's card. `updatedAt` is profiles.profile_image_at. */
export const profileCardUrl = (userId: string, updatedAt: string) => publicUrl(userId, 'card', updatedAt);
export const profileIconUrl = (userId: string, updatedAt: string) => publicUrl(userId, 'icon', updatedAt);

/** True for an icon made here (as opposed to a Google photo or a typed address). */
export const isProfileIcon = (url: string | null | undefined, userId: string) =>
  Boolean(url?.includes(`/${BUCKET}/${userId}/icon`));

/** Crop, shrink and upload both images, replacing the old ones. */
export async function uploadProfileImages(userId: string, bmp: ImageBitmap, box: CardBox, pos: IconPos): Promise<void> {
  const card = document.createElement('canvas');
  const icon = document.createElement('canvas');
  drawCard(card, bmp, box);
  drawIcon(icon, bmp, box, pos);
  const blobs = { card: await encode(card), icon: await encode(icon) };
  for (const name of ['card', 'icon'] as const) {
    const { error } = await supabase.storage
      .from(BUCKET)
      .upload(`${userId}/${name}`, blobs[name], { upsert: true, contentType: blobs[name].type, cacheControl: '31536000' });
    if (error) throw new Error(`The image couldn’t be uploaded (${error.message}).`);
  }
}

export async function deleteProfileImages(userId: string): Promise<void> {
  const { error } = await supabase.storage.from(BUCKET).remove([`${userId}/card`, `${userId}/icon`]);
  if (error) throw new Error(`The image couldn’t be removed (${error.message}).`);
}
