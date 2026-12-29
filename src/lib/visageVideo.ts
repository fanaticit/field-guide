// ─────────────────────────────────────────────────────────────
// visageVideo — find each Visage card in a screen recording of the game's Visage
// screen, in the browser (nothing is uploaded).
//
// The player taps through their cards, pausing on each. We step through the video
// SAMPLE_FPS times a second and compare tiny greyscale copies of the card details
// (right panel + the big card): a tap shows as a jump, a card as a still run.
// Every still run is one card visit; it is read from its middle frame, and if that
// read fails, from other frames of the same run (visageScanOcr + visageScan), so a
// 30 s video needs ~15 reads, not 900.
//
// Also here: the in-game lock (the gold padlock next to "Cost") and planning how a
// video's cards update one ink in My Cards.
// ─────────────────────────────────────────────────────────────
import type { OcrLine } from './visageScan';
import { normInk, sameStats, type CardStats } from './visageCompare';

/** Frames looked at per second of video */
export const SAMPLE_FPS = 5;
/** Longest video read (seconds) */
export const MAX_VIDEO_SECONDS = 300;

/**
 * A still run: the details panel (name, level, effects) changes less than this (mean
 * grey level 0–255) between samples…
 */
const STILL = 1.5;
/**
 * …and the big card less than this. The card art is animated (Superior shimmer and
 * glow), so it only counts as a tap when it changes a lot; a tap always changes the
 * details panel too, so this only splits a run on its own when the card itself changes.
 */
const CARD_STILL = 8;
/** …and last at least this many samples (0.4 s at 5 fps) */
const MIN_RUN = 2;

/** Width of the small copy each sample is compared on */
const SIG_WIDTH = 256;

/** Where the card details sit on the (landscape) Visage screen, as fractions of the frame */
const REGIONS: Array<{ x0: number; x1: number; y0: number; y1: number; gw: number; gh: number }> = [
  { x0: 0.66, x1: 0.95, y0: 0.1, y1: 0.72, gw: 24, gh: 32 }, // name, level, effects
  { x0: 0.42, x1: 0.6, y0: 0.22, y1: 0.76, gw: 12, gh: 16 }, // the big card
];

export class VideoFormatError extends Error {}
/** The video (or a frame of it) took too long: opening it again usually works */
export class VideoSlowError extends VideoFormatError {}

export interface FrameSample {
  t: number;
  sig: Float32Array;
}

/** Greyscale block averages of the card-detail regions of a small RGBA frame */
export function frameSignature(data: Uint8ClampedArray, w: number, h: number): Float32Array {
  const out = new Float32Array(REGIONS.reduce((n, r) => n + r.gw * r.gh, 0));
  let o = 0;
  for (const r of REGIONS) {
    const X0 = Math.floor(r.x0 * w);
    const X1 = Math.max(X0 + 1, Math.floor(r.x1 * w));
    const Y0 = Math.floor(r.y0 * h);
    const Y1 = Math.max(Y0 + 1, Math.floor(r.y1 * h));
    for (let gy = 0; gy < r.gh; gy += 1) {
      const ya = Y0 + Math.floor(((Y1 - Y0) * gy) / r.gh);
      const yb = Math.max(ya + 1, Y0 + Math.floor(((Y1 - Y0) * (gy + 1)) / r.gh));
      for (let gx = 0; gx < r.gw; gx += 1) {
        const xa = X0 + Math.floor(((X1 - X0) * gx) / r.gw);
        const xb = Math.max(xa + 1, X0 + Math.floor(((X1 - X0) * (gx + 1)) / r.gw));
        let sum = 0;
        let n = 0;
        for (let y = ya; y < yb; y += 1) {
          for (let x = xa; x < xb; x += 1) {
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

/** Where each region's values start in a signature */
const REGION_START = REGIONS.reduce<number[]>((acc, r, i) => [...acc, i === 0 ? 0 : acc[i - 1] + REGIONS[i - 1].gw * REGIONS[i - 1].gh], []);

const meanAbsDiff = (a: Float32Array, b: Float32Array, from = 0, to = a.length) => {
  let s = 0;
  for (let i = from; i < to; i += 1) s += Math.abs(a[i] - b[i]);
  return s / Math.max(1, to - from);
};

/** Did the screen change between two samples (a tap), or is it the same card? */
export function isTap(a: Float32Array, b: Float32Array): boolean {
  const [details, card] = REGIONS.map((r, i) => meanAbsDiff(a, b, REGION_START[i], REGION_START[i] + r.gw * r.gh));
  return details > STILL || card > CARD_STILL;
}

/** One card visit: the sample times of a still run */
export interface CardStop {
  /** First and last sample of the run */
  start: number;
  end: number;
  /**
   * The times to read, best first: the middle of the run (settled, well away from the
   * taps either side), then other points of the run in case that frame can't be read.
   */
  readTimes: number[];
}

/** The order frames of a run are tried in: the middle, then towards each end */
const READ_POINTS = [0.5, 0.75, 0.25, 1, 0];

/**
 * Every card visit: one per still run. Every jump between runs is a tap, so two copies
 * with the same rolls tapped one after the other are still two visits (the game
 * animates the change).
 */
export function pickCardStops(samples: FrameSample[]): CardStop[] {
  const stops: CardStop[] = [];
  let run: FrameSample[] = [];
  const close = () => {
    if (run.length < MIN_RUN) return;
    const times = [...new Set(READ_POINTS.map((p) => run[Math.round(p * (run.length - 1))].t))];
    stops.push({ start: run[0].t, end: run[run.length - 1].t, readTimes: times });
  };
  for (let i = 0; i < samples.length; i += 1) {
    if (i > 0 && isTap(samples[i].sig, samples[i - 1].sig)) {
      close();
      run = [];
    }
    run.push(samples[i]);
  }
  close();
  return stops;
}

/** The time of each card visit (the middle of each still run) */
export function pickCardTimes(samples: FrameSample[]): number[] {
  return pickCardStops(samples).map((s) => s.readTimes[0]);
}

// ── Playing the video ───────────────────────────────────────

export interface OpenedVideo {
  video: HTMLVideoElement;
  /** Landscape size after turning */
  width: number;
  height: number;
  duration: number;
  /** Degrees to turn each frame (the browser didn't apply the phone's rotation) */
  rotate: 0 | 90 | -90;
  close: () => void;
}

const STOPPED = () => new DOMException('Stopped', 'AbortError');

const once = (el: HTMLMediaElement, ok: string, ms: number) =>
  new Promise<void>((resolve, reject) => {
    const timer = window.setTimeout(() => {
      cleanup();
      reject(new VideoSlowError('The video took too long to load.'));
    }, ms);
    const onOk = () => {
      cleanup();
      resolve();
    };
    const onErr = () => {
      cleanup();
      reject(new VideoFormatError('This browser can’t play this video.'));
    };
    const cleanup = () => {
      window.clearTimeout(timer);
      el.removeEventListener(ok, onOk);
      el.removeEventListener('error', onErr);
    };
    el.addEventListener(ok, onOk);
    el.addEventListener('error', onErr);
  });

const MEDIA_EVENTS = ['loadedmetadata', 'loadeddata', 'canplay', 'canplaythrough', 'seeked', 'progress', 'durationchange'];

/** Wait until `ready()` holds: checked on every media event and every 100 ms */
const waitFor = (el: HTMLMediaElement, ready: () => boolean, ms: number, signal?: AbortSignal) =>
  new Promise<void>((resolve, reject) => {
    if (signal?.aborted) return reject(STOPPED());
    if (ready()) return resolve();
    const check = () => {
      if (!ready()) return;
      cleanup();
      resolve();
    };
    const onErr = () => {
      cleanup();
      reject(new VideoFormatError('This browser can’t play this video.'));
    };
    const onAbort = () => {
      cleanup();
      reject(STOPPED());
    };
    const timer = window.setTimeout(() => {
      cleanup();
      reject(new VideoSlowError('The video took too long to open.'));
    }, ms);
    const poll = window.setInterval(check, 100);
    const cleanup = () => {
      window.clearTimeout(timer);
      window.clearInterval(poll);
      MEDIA_EVENTS.forEach((e) => el.removeEventListener(e, check));
      el.removeEventListener('error', onErr);
      signal?.removeEventListener('abort', onAbort);
    };
    MEDIA_EVENTS.forEach((e) => el.addEventListener(e, check));
    el.addEventListener('error', onErr);
    signal?.addEventListener('abort', onAbort);
  });

/**
 * Load a video file for frame-by-frame reading. Throws VideoFormatError if it can't
 * play, VideoSlowError if it doesn't open within `timeoutMs` (opening it again
 * usually works: iPhones are often slow with a video the first time).
 *
 * iPhone Safari loads little more than the header of a video until it is played or
 * seeked, whatever `preload` says, so once the header is in we play it for a moment
 * (muted) or seek, to get the first frame decoded.
 */
export async function openVideo(
  file: File | Blob,
  { signal, timeoutMs = 30_000 }: { signal?: AbortSignal; timeoutMs?: number } = {},
): Promise<OpenedVideo> {
  const url = URL.createObjectURL(file);
  const video = document.createElement('video');
  video.muted = true;
  video.defaultMuted = true;
  video.playsInline = true;
  video.setAttribute('playsinline', '');
  video.setAttribute('muted', '');
  video.preload = 'auto';
  video.crossOrigin = 'anonymous';
  const close = () => {
    video.pause();
    video.removeAttribute('src');
    video.load();
    URL.revokeObjectURL(url);
  };
  try {
    video.src = url;
    video.load();
    await waitFor(video, () => video.readyState >= 1, timeoutMs, signal);
    if (video.readyState < 2) {
      try {
        await Promise.race([video.play(), new Promise((r) => window.setTimeout(r, 1500))]);
      } catch {
        /* not allowed to play: seeking below still loads a frame */
      }
      video.pause();
      if (video.readyState < 2) {
        try {
          video.currentTime = Math.min(0.05, (video.duration || 0.1) / 2);
        } catch {
          /* not seekable yet */
        }
      }
      await waitFor(video, () => video.readyState >= 2, timeoutMs, signal);
    }
    // Loaded but no picture: the browser can only decode the sound (e.g. an iPhone's HEVC video in Chrome)
    if (!video.videoWidth) {
      try {
        await waitFor(video, () => video.videoWidth > 0, 1500, signal);
      } catch (err) {
        if (err instanceof VideoSlowError) throw new VideoFormatError('This browser can’t show this video’s picture.');
        throw err;
      }
    }
    if (!video.videoWidth || !video.videoHeight || !Number.isFinite(video.duration) || video.duration <= 0) {
      throw new VideoFormatError('This browser can’t play this video.');
    }
    // The game is landscape: a portrait frame means the browser didn't turn it
    const portrait = video.videoHeight > video.videoWidth;
    return {
      video,
      width: portrait ? video.videoHeight : video.videoWidth,
      height: portrait ? video.videoWidth : video.videoHeight,
      duration: video.duration,
      rotate: portrait ? -90 : 0,
      close,
    };
  } catch (err) {
    close();
    if (err instanceof DOMException && err.name === 'AbortError') throw err;
    throw err instanceof VideoFormatError ? err : new VideoFormatError('This browser can’t play this video.');
  }
}

/** Go to a time and wait for the frame */
export async function seekTo(v: OpenedVideo, t: number): Promise<void> {
  const target = Math.max(0, Math.min(v.duration - 0.01, t));
  if (Math.abs(v.video.currentTime - target) < 1e-3 && v.video.readyState >= 2) return;
  const done = once(v.video, 'seeked', 15_000);
  v.video.currentTime = target;
  await done;
}

/** Draw the current frame, turned to landscape, at `width` pixels wide */
export function drawFrame(v: OpenedVideo, canvas: HTMLCanvasElement, width = v.width): CanvasRenderingContext2D {
  const scale = width / v.width;
  canvas.width = Math.round(v.width * scale);
  canvas.height = Math.round(v.height * scale);
  const ctx = canvas.getContext('2d', { willReadFrequently: true });
  if (!ctx) throw new VideoFormatError('This browser can’t read video frames.');
  ctx.save();
  if (v.rotate === 0) {
    ctx.drawImage(v.video, 0, 0, canvas.width, canvas.height);
  } else {
    // Portrait frame (h = landscape width): turn it a quarter
    ctx.translate(canvas.width / 2, canvas.height / 2);
    ctx.rotate((v.rotate * Math.PI) / 180);
    ctx.drawImage(v.video, -canvas.height / 2, -canvas.width / 2, canvas.height, canvas.width);
  }
  ctx.restore();
  return ctx;
}

/** Turn the other way (the first read found no card: the phone was held the other way round) */
export function flipRotation(v: OpenedVideo) {
  if (v.rotate !== 0) v.rotate = v.rotate === 90 ? -90 : 90;
}

/** Step through the video and return each card visit */
export async function findCardStops(
  v: OpenedVideo,
  onProgress?: (p: number) => void,
  signal?: AbortSignal,
): Promise<CardStop[]> {
  const canvas = document.createElement('canvas');
  const end = Math.min(v.duration, MAX_VIDEO_SECONDS);
  const samples: FrameSample[] = [];
  for (let t = 0; t < end; t += 1 / SAMPLE_FPS) {
    if (signal?.aborted) throw new DOMException('Stopped', 'AbortError');
    await seekTo(v, t);
    const ctx = drawFrame(v, canvas, SIG_WIDTH);
    const img = ctx.getImageData(0, 0, canvas.width, canvas.height);
    samples.push({ t, sig: frameSignature(img.data, canvas.width, canvas.height) });
    onProgress?.(Math.min(1, t / end));
  }
  return pickCardStops(samples);
}

/** Step through the video and return the time of each card visit */
export async function findCardTimes(v: OpenedVideo, onProgress?: (p: number) => void, signal?: AbortSignal): Promise<number[]> {
  return (await findCardStops(v, onProgress, signal)).map((s) => s.readTimes[0]);
}

// ── The in-game lock ────────────────────────────────────────

/**
 * Locked cards show a gold padlock button to the right of "Cost: N" (unlocked: a grey
 * outline). Looks for gold pixels on the Cost line, right of the text.
 * `lines` are in OCR pixels (`ocrWidth` wide); returns null when "Cost" wasn't read.
 */
export function detectLocked(canvas: HTMLCanvasElement, lines: OcrLine[], ocrWidth: number): boolean | null {
  const cost = lines.find((l) => /\bcost\b/i.test(l.text) && l.x0 / ocrWidth > 0.5);
  if (!cost) return null;
  const k = canvas.width / ocrWidth;
  const h = (cost.y1 - cost.y0) * k;
  const x0 = Math.round(cost.x1 * k + h);
  const x1 = Math.min(canvas.width, Math.round(x0 + canvas.width * 0.12));
  const y0 = Math.max(0, Math.round(cost.y0 * k - h * 0.6));
  const y1 = Math.min(canvas.height, Math.round(cost.y1 * k + h * 0.6));
  if (x1 <= x0 || y1 <= y0) return null;
  const ctx = canvas.getContext('2d', { willReadFrequently: true });
  if (!ctx) return null;
  const d = ctx.getImageData(x0, y0, x1 - x0, y1 - y0).data;
  let gold = 0;
  for (let i = 0; i < d.length; i += 4) {
    const r = d[i];
    const g = d[i + 1];
    const b = d[i + 2];
    if (r > 170 && g > 140 && b < 120 && r - b > 90) gold += 1;
  }
  // The padlock glyph is roughly a third of a line-height square
  return gold > h * h * 0.12;
}

/** A small JPEG of the card details, for the review screen */
export function detailsThumb(canvas: HTMLCanvasElement, width = 300): string {
  const sx = Math.round(canvas.width * 0.64);
  const sy = Math.round(canvas.height * 0.06);
  const sw = Math.round(canvas.width * 0.34);
  const sh = Math.round(canvas.height * 0.74);
  const out = document.createElement('canvas');
  out.width = width;
  out.height = Math.round((sh / sw) * width);
  out.getContext('2d')?.drawImage(canvas, sx, sy, sw, sh, 0, 0, out.width, out.height);
  return out.toDataURL('image/jpeg', 0.75);
}

// ── Updating one ink in My Cards ────────────────────────────

export type InkUpdateMode = 'replace_unlocked' | 'replace_all' | 'add_only';

export interface ExistingCard {
  id: string;
  stats: CardStats;
  locked: boolean;
}

export interface IncomingCard {
  stats: CardStats;
  /** From the game's padlock; null when it couldn't be seen */
  locked: boolean | null;
}

export interface InkUpdatePlan {
  /** Saved cards that match a card in the video exactly (kept with their notes and set) */
  kept: string[];
  /** Saved cards not in the video that stay (locked, or "add only") */
  untouched: string[];
  remove: string[];
  add: Array<{ stats: CardStats; locked: boolean }>;
  /**
   * The same copy read again with a new level or resketch slots (same card, ink and base
   * effects, which never change): updated where it is, so it stays in its sets.
   */
  update: Array<{ id: string; stats: CardStats; locked: boolean }>;
  /** Kept cards whose lock changed in the game */
  lock: string[];
  unlock: string[];
}

/**
 * How the cards read from a video update one ink in My Cards. A saved card with exactly
 * the same rolls as a card in the video is kept as it is (notes, set) and takes the game's
 * lock. Other saved cards of that ink: replace_all removes them all, replace_unlocked
 * removes the unlocked ones, add_only removes none. Cards in the video with no exact
 * match are added.
 *
 * Only the chosen ink is ever removed from. A card of another ink that the player ticks
 * is added (or, if My Cards already has it with the same rolls, kept): nothing of its
 * own ink is replaced.
 */
export function planInkUpdate(
  existing: ExistingCard[],
  incoming: IncomingCard[],
  ink: string,
  mode: InkUpdateMode,
  /** Copies used in a set: paired first when a changed copy is read again */
  inSet?: Set<string>,
): InkUpdatePlan {
  const mine = existing.filter((c) => normInk(c.stats.ink) === normInk(ink));
  const free = new Set(mine.map((c) => c.id));
  const claimed = new Set<string>();
  const plan: InkUpdatePlan = { kept: [], untouched: [], remove: [], add: [], update: [], lock: [], unlock: [] };
  const unmatched: IncomingCard[] = [];
  for (const card of incoming) {
    // sameStats includes the ink, so a card of another ink only matches its own saved copy
    const match = existing.find((c) => !claimed.has(c.id) && sameStats(c.stats, card.stats));
    if (match) {
      claimed.add(match.id);
      free.delete(match.id);
      plan.kept.push(match.id);
      if (card.locked === true && !match.locked) plan.lock.push(match.id);
      if (card.locked === false && match.locked) plan.unlock.push(match.id);
    } else {
      unmatched.push(card);
    }
  }
  // Not an exact match: the same copy changed in the game (levelled or resketched)? Same card,
  // ink and base effects, at the same level or higher. Copies in a set are paired first.
  const sameBase = (a: CardStats, b: CardStats) =>
    a.visageId === b.visageId &&
    normInk(a.ink) === normInk(b.ink) &&
    a.base.length === b.base.length &&
    a.base.every((x, i) => x.effect === b.base[i].effect && x.tier === b.base[i].tier);
  for (const card of unmatched) {
    const candidates = mine.filter((c) => free.has(c.id) && !claimed.has(c.id) && sameBase(c.stats, card.stats) && c.stats.level <= card.stats.level);
    candidates.sort((a, b) => Number(inSet?.has(b.id) ?? false) - Number(inSet?.has(a.id) ?? false) || b.stats.level - a.stats.level);
    const match = candidates[0];
    if (match) {
      claimed.add(match.id);
      free.delete(match.id);
      plan.update.push({ id: match.id, stats: card.stats, locked: card.locked ?? match.locked });
    } else {
      plan.add.push({ stats: card.stats, locked: card.locked ?? false });
    }
  }
  for (const c of mine) {
    if (!free.has(c.id)) continue;
    const goes = mode === 'replace_all' || (mode === 'replace_unlocked' && !c.locked);
    (goes ? plan.remove : plan.untouched).push(c.id);
  }
  return plan;
}
