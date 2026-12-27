// ─────────────────────────────────────────────────────────────
// Loadout scan — reading the screens in the browser (nothing is uploaded).
//
// readLoadoutScreen reads one screenshot or video frame:
//   1. the right-hand panel and the left part, as sparse labels → which screen it is
//   2. on the Equipment screen, each of the six tiles on its own, enlarged (3× on an iPhone
//      screenshot), with the gold, grey and light clean-ups (the names there are dim grey or
//      white on dark)
//   3. on the Attribute / Buddy / Visage screens, the name close up (big title text).
// The panels sit at fixed places on the (landscape) screen, measured from the screen height
// on a 2556 × 1179 iPhone screenshot: the game scales its UI with the height, so the left
// list and the right panel keep their size on wider or narrower screens.
//
// findLoadoutStills steps through a screen recording and returns the time of each still
// screen (the same idea as the Visage video import, but the middle of each pause), so only
// those frames are read.
// ─────────────────────────────────────────────────────────────
import { readRegion, type ReadRect, type ScanPass } from './visageScanOcr';
import { classifyScreen, type ReadLine, type ScreenReads } from './loadoutScan';
import { drawFrame, seekTo, type OpenedVideo } from './visageVideo';
import type { OcrLine } from './visageScan';

/** Where things are, for a frame W × H (pixels) */
function layout(W: number, H: number) {
  const clampX = (x: number) => Math.max(0, Math.min(W, x));
  const rect = (x0: number, y0: number, x1: number, y1: number): ReadRect => {
    const a = clampX(x0);
    const b = clampX(x1);
    return { x: a, y: Math.max(0, y0), w: Math.max(1, b - a), h: Math.max(1, Math.min(H, y1) - Math.max(0, y0)) };
  };
  return {
    right: rect(W - 0.78 * H, 0.08 * H, W - 0.173 * H, 0.92 * H),
    /** The right panel's header: the adventurer's or buddy's name, element and weapon type */
    head: rect(W - 0.76 * H, 0.1 * H, W - 0.17 * H, 0.23 * H),
    /** The big (Core) card's title and ink on the Visage screen */
    card: rect(0.38 * H, 0.54 * H, 0.8 * H, 0.77 * H),
    left: rect(0.108 * H, 0, 0.8 * H, H),
    /** The six equipment tiles (weapon, head, chest, arms, waist, legs): from the height */
    tiles: Array.from({ length: 6 }, (_, k) => rect(0.386 * H, (0.127 + k * 0.1215) * H, 0.651 * H, (0.242 + k * 0.1215) * H)),
    /** The same tiles placed by the width instead (other screen shapes) */
    tilesByWidth: Array.from({ length: 6 }, (_, k) => rect(0.178 * W, (0.127 + k * 0.1215) * H, 0.3 * W, (0.242 + k * 0.1215) * H)),
  };
}

const toReadLines = (lines: OcrLine[], height: number): ReadLine[] =>
  lines
    .filter((l) => l.text.trim() && (l.conf ?? 100) > 20)
    .sort((a, b) => a.y0 - b.y0 || a.x0 - b.x0)
    .map((l) => ({ text: l.text, y: l.y0 / Math.max(1, height) }));

/** The text of one tile read: its lines, top to bottom */
const tileText = (lines: OcrLine[]) =>
  lines
    .filter((l) => l.text.trim())
    .sort((a, b) => a.y0 - b.y0)
    .map((l) => l.text.trim())
    .join(' / ');

const RARITY = /\d{1,2}\s*[/|]\s*[1l][0-9Ss]/;

async function readTiles(source: HTMLCanvasElement, rects: ReadRect[], onStep?: () => void): Promise<string[][]> {
  const out: string[][] = [];
  for (const r of rects) {
    const texts: string[] = [];
    // Enlarged to ~400 px tall whatever the screen size (3× on a 1179-px-tall iPhone screenshot)
    const scale = Math.max(2, Math.min(6, 400 / r.h));
    // Three clean-ups: each catches words the others miss (video frames especially)
    for (const pass of ['gold', 'mean', 'light'] as ScanPass[]) {
      const { lines } = await readRegion(source, r, { pass, scale, psm: '6' });
      texts.push(tileText(lines));
      onStep?.();
    }
    out.push(texts);
  }
  return out;
}

export interface LoadoutRead {
  reads: ScreenReads;
  screen: ReturnType<typeof classifyScreen>;
}

/** A screenshot (or a frame) as a canvas */
export async function toCanvas(file: Blob): Promise<HTMLCanvasElement> {
  const bmp = await createImageBitmap(file);
  // The game is landscape: a portrait screenshot was taken the other way round
  const portrait = bmp.height > bmp.width;
  const canvas = document.createElement('canvas');
  canvas.width = portrait ? bmp.height : bmp.width;
  canvas.height = portrait ? bmp.width : bmp.height;
  const ctx = canvas.getContext('2d');
  if (!ctx) throw new Error('This browser cannot read images.');
  if (portrait) {
    ctx.translate(canvas.width / 2, canvas.height / 2);
    ctx.rotate(-Math.PI / 2);
    ctx.drawImage(bmp, -bmp.width / 2, -bmp.height / 2);
  } else {
    ctx.drawImage(bmp, 0, 0);
  }
  bmp.close();
  return canvas;
}

/**
 * Read one screen. `skipEquipment`: the equipment tiles were already read well from another
 * frame (video), so a second Equipment frame only needs telling apart.
 */
export async function readLoadoutScreen(
  canvas: HTMLCanvasElement,
  { onStep, skipEquipment = false }: { onStep?: () => void; skipEquipment?: boolean } = {},
): Promise<LoadoutRead> {
  const L = layout(canvas.width, canvas.height);
  const right = await readRegion(canvas, L.right, { pass: 'light' });
  onStep?.();
  const left = await readRegion(canvas, L.left, { pass: 'light' });
  onStep?.();
  const reads: ScreenReads = { right: toReadLines(right.lines, right.height), left: toReadLines(left.lines, left.height) };
  let screen = classifyScreen(reads);
  // Names in big title text: read again close up, with two clean-ups
  const closeUp = async (r: ReadRect) => {
    const out: ReadLine[] = [];
    // One block of text reads big titles best; the grey clean-up copes with a bright sky behind
    const scale = Math.max(2, Math.min(5, (2 * 1179) / canvas.height));
    for (const pass of ['light', 'mean'] as ScanPass[]) {
      const res = await readRegion(canvas, r, { pass, scale, psm: '6' });
      out.push(...toReadLines(res.lines, res.height));
      onStep?.();
    }
    return out;
  };
  if (screen === 'attribute' || screen === 'buddy') reads.head = await closeUp(L.head);
  if (screen === 'visage') reads.card = await closeUp(L.card);
  if ((screen === 'equipment' || screen === 'unknown') && !skipEquipment) {
    let tiles = await readTiles(canvas, L.tiles, onStep);
    // Nothing that looks like a tile: a different screen shape, try placing them by the width
    if (!tiles.some((t) => t.some((x) => RARITY.test(x)))) {
      const byWidth = await readTiles(canvas, L.tilesByWidth, onStep);
      if (byWidth.some((t) => t.some((x) => RARITY.test(x)))) tiles = byWidth;
    }
    reads.tiles = tiles;
    screen = classifyScreen(reads);
  }
  return { reads, screen };
}

/** About how many reads one screen takes, for the progress bar */
export const STEPS_PER_SCREEN = 22;

// ── Video ───────────────────────────────────────────────────

/** Frames looked at per second of video */
const SAMPLE_FPS = 3;
/** Longest video read (seconds) */
export const MAX_LOADOUT_VIDEO_SECONDS = 180;
/** Most screens read from one video */
export const MAX_LOADOUT_STILLS = 16;
/** A still run changes less than this between samples (mean grey 0–255)… */
const STILL = 1.5;
/** …for at least this many samples */
const MIN_RUN = 2;
const SIG_WIDTH = 256;

/** Small greyscale copy of the right panel and the left list (the 3D model in the middle moves all the time) */
function signature(ctx: CanvasRenderingContext2D, w: number, h: number): Float32Array {
  const L = layout(w, h);
  const regions = [L.right, { x: L.tiles[0].x, y: L.tiles[0].y, w: L.tiles[0].w, h: L.tiles[5].y + L.tiles[5].h - L.tiles[0].y }];
  const grid = 16;
  const out = new Float32Array(regions.length * grid * grid);
  const data = ctx.getImageData(0, 0, w, h).data;
  let o = 0;
  for (const r of regions) {
    for (let gy = 0; gy < grid; gy += 1) {
      for (let gx = 0; gx < grid; gx += 1) {
        const x0 = Math.floor(r.x + (r.w * gx) / grid);
        const x1 = Math.max(x0 + 1, Math.floor(r.x + (r.w * (gx + 1)) / grid));
        const y0 = Math.floor(r.y + (r.h * gy) / grid);
        const y1 = Math.max(y0 + 1, Math.floor(r.y + (r.h * (gy + 1)) / grid));
        let sum = 0;
        let n = 0;
        for (let y = y0; y < y1 && y < h; y += 1) {
          for (let x = x0; x < x1 && x < w; x += 1) {
            const i = (y * w + x) * 4;
            sum += 0.299 * data[i] + 0.587 * data[i + 1] + 0.114 * data[i + 2];
            n += 1;
          }
        }
        out[o] = n ? sum / n : 0;
        o += 1;
      }
    }
  }
  return out;
}

const diff = (a: Float32Array, b: Float32Array) => {
  let s = 0;
  for (let i = 0; i < a.length; i += 1) s += Math.abs(a[i] - b[i]);
  return s / a.length;
};

/**
 * The time of each still screen in a recording: the middle of every still run (its ends can
 * catch the start of the next screen's fade).
 */
export async function findLoadoutStills(v: OpenedVideo, onProgress?: (p: number) => void, signal?: AbortSignal): Promise<number[]> {
  const canvas = document.createElement('canvas');
  const end = Math.min(v.duration, MAX_LOADOUT_VIDEO_SECONDS);
  const times: number[] = [];
  let run: Array<{ t: number; sig: Float32Array }> = [];
  const close = () => {
    if (run.length >= MIN_RUN) times.push(run[Math.floor((run.length - 1) / 2)].t);
  };
  let prev: Float32Array | null = null;
  for (let t = 0; t < end; t += 1 / SAMPLE_FPS) {
    if (signal?.aborted) throw new DOMException('Stopped', 'AbortError');
    await seekTo(v, t);
    const ctx = drawFrame(v, canvas, SIG_WIDTH);
    const sig = signature(ctx, canvas.width, canvas.height);
    if (prev && diff(sig, prev) > STILL) {
      close();
      run = [];
    }
    run.push({ t, sig });
    prev = sig;
    onProgress?.(Math.min(1, t / end));
  }
  close();
  // A long video with many pauses: keep them spread out
  if (times.length <= MAX_LOADOUT_STILLS) return times;
  const step = times.length / MAX_LOADOUT_STILLS;
  return Array.from({ length: MAX_LOADOUT_STILLS }, (_, i) => times[Math.floor(i * step)]);
}

/** The frame at time t, full size */
export async function frameAt(v: OpenedVideo, t: number): Promise<HTMLCanvasElement> {
  await seekTo(v, t);
  const canvas = document.createElement('canvas');
  drawFrame(v, canvas);
  return canvas;
}
