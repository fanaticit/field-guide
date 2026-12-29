// ─────────────────────────────────────────────────────────────
// Reads the text of a game screenshot in the browser (Tesseract.js). Nothing is uploaded:
// the reader and its English data are served from this site (public/tesseract/) and run
// on the visitor's device. First use downloads ~9 MB (cached by the browser afterwards).
//
// The screenshot is cleaned up first, then the contrast is stretched; small screenshots are
// enlarged. Two clean-ups:
//   'light' — each pixel's brightest colour channel, inverted: the game's light text of any
//             colour (white, gold, green, blue) becomes dark text on light. Used first.
//   'gold'  — the dimmest channel, inverted: gold / yellow backgrounds drop away, so white or
//             grey text on them (the card popup's title and ink) comes through.
//   'mean'  — the average of the channels, inverted: dimmed grey text on dark tiles (the
//             loadout scan's equipment names).
// readRegion reads one part of a screen at a set scale and page mode (the loadout scan).
// ─────────────────────────────────────────────────────────────
import type { OcrLine } from './visageScan';
import { msg } from '../i18n/translate';

const BASE = '/tesseract';

export type ScanPass = 'light' | 'gold' | 'mean';

/** Part of an image, in pixels */
export interface ReadRect {
  x: number;
  y: number;
  w: number;
  h: number;
}

interface TesseractLine {
  text: string;
  confidence?: number;
  bbox: { x0: number; y0: number; x1: number; y1: number };
}
interface TesseractWorker {
  setParameters: (p: Record<string, string>) => Promise<unknown>;
  recognize: (
    image: HTMLCanvasElement,
    options?: Record<string, unknown>,
    output?: Record<string, boolean>,
  ) => Promise<{ data: { blocks?: Array<{ paragraphs: Array<{ lines: TesseractLine[] }> }> | null } }>;
  terminate: () => Promise<unknown>;
}
interface TesseractGlobal {
  createWorker: (
    lang: string,
    oem: number,
    options: Record<string, unknown>,
  ) => Promise<TesseractWorker>;
}

export type ScanProgress = (stage: 'loading' | 'reading', progress: number) => void;

let scriptPromise: Promise<TesseractGlobal> | null = null;

/** Load tesseract.min.js from this site, once. */
function loadTesseract(): Promise<TesseractGlobal> {
  const w = window as unknown as { Tesseract?: TesseractGlobal };
  if (w.Tesseract) return Promise.resolve(w.Tesseract);
  if (!scriptPromise) {
    scriptPromise = new Promise((resolve, reject) => {
      const s = document.createElement('script');
      s.src = `${BASE}/tesseract.min.js`;
      s.async = true;
      s.onload = () => (w.Tesseract ? resolve(w.Tesseract) : reject(new Error('The text reader did not load.')));
      s.onerror = () => {
        scriptPromise = null;
        reject(new Error('Could not load the text reader. Check your connection and try again.'));
      };
      document.head.appendChild(s);
    });
  }
  return scriptPromise;
}

let workerPromise: Promise<TesseractWorker> | null = null;
let onProgress: ScanProgress | null = null;
/** Set while loadScanReader is waiting: how far the reader has got */
let onLoad: ((progress: ReaderLoad) => void) | null = null;
let workerReady = false;

/** Loading the text reader (the first time on a device it downloads about 9 MB) */
export interface ReaderLoad {
  /** 0–1 over the whole load */
  progress: number;
  label: string;
}

/** Tesseract's loading steps → one bar: the engine (≈4 MB), the English data (≈5 MB), then setting up */
const LOAD_STEPS: Array<{ match: RegExp; from: number; to: number; label: string }> = [
  { match: /core/i, from: 0, to: 0.45, label: msg('Downloading the card reader') },
  { match: /traineddata|language/i, from: 0.45, to: 0.9, label: msg('Downloading the text data') },
  { match: /initiali[sz]/i, from: 0.9, to: 1, label: msg('Starting the card reader') },
];

async function getWorker(): Promise<TesseractWorker> {
  if (!workerPromise) {
    workerPromise = (async () => {
      const T = await loadTesseract();
      const worker = await T.createWorker('eng', 1, {
        workerPath: `${BASE}/worker.min.js`,
        corePath: BASE,
        langPath: `${BASE}/lang`,
        gzip: false,
        logger: (m: { status?: string; progress?: number }) => {
          const p = typeof m.progress === 'number' ? m.progress : 0;
          if (m.status === 'recognizing text') {
            onProgress?.('reading', p);
            return;
          }
          onProgress?.('loading', p);
          const step = LOAD_STEPS.find((st) => st.match.test(m.status ?? ''));
          if (step) onLoad?.({ progress: step.from + (step.to - step.from) * Math.min(1, Math.max(0, p)), label: step.label });
        },
      });
      // Sparse text: the game screen is many separate labels, not a page of prose
      await worker.setParameters({ tessedit_pageseg_mode: '11' });
      workerReady = true;
      return worker;
    })().catch((err) => {
      workerPromise = null;
      throw err;
    });
  }
  return workerPromise;
}

/** The text reader is loaded and ready to read */
export const isScanReaderReady = () => workerReady;

/**
 * Load the text reader now (when a scan or video window opens), reporting how far it has
 * got. Tries once more if the first load fails (a dropped connection, or a phone that ran
 * short of memory). Resolves when it's ready; throws if it still can't load.
 */
export async function loadScanReader(progress?: (p: ReaderLoad) => void): Promise<void> {
  if (workerReady) {
    progress?.({ progress: 1, label: msg('Card reader ready') });
    return;
  }
  onLoad = progress ?? null;
  try {
    try {
      await getWorker();
    } catch {
      await getWorker();
    }
    progress?.({ progress: 1, label: msg('Card reader ready') });
  } finally {
    if (onLoad === progress) onLoad = null;
  }
}

/** Free the reader's memory (it loads again on the next scan, from the browser cache). */
export async function releaseScanReader() {
  const p = workerPromise;
  workerPromise = null;
  workerReady = false;
  if (p) {
    try {
      await (await p).terminate();
    } catch {
      /* already gone */
    }
  }
}

/**
 * Light text of any colour → dark text on light, contrast stretched; small images enlarged.
 * `crop` reads only that part; `fixedScale` replaces the usual enlarging (to ~2400 px wide).
 */
async function prepare(file: Blob | HTMLCanvasElement, pass: ScanPass, crop?: ReadRect, fixedScale?: number): Promise<HTMLCanvasElement> {
  const bmp = await createImageBitmap(file);
  const sx = crop ? Math.max(0, Math.round(crop.x)) : 0;
  const sy = crop ? Math.max(0, Math.round(crop.y)) : 0;
  const sw = crop ? Math.max(1, Math.min(bmp.width - sx, Math.round(crop.w))) : bmp.width;
  const sh = crop ? Math.max(1, Math.min(bmp.height - sy, Math.round(crop.h))) : bmp.height;
  const scale = fixedScale ?? (sw < 2000 ? 2400 / sw : sw > 3200 ? 2600 / sw : 1);
  const W = Math.round(sw * scale);
  const H = Math.round(sh * scale);
  const canvas = document.createElement('canvas');
  canvas.width = W;
  canvas.height = H;
  const ctx = canvas.getContext('2d', { willReadFrequently: true });
  if (!ctx) throw new Error('This browser cannot read images.');
  ctx.imageSmoothingEnabled = true;
  ctx.imageSmoothingQuality = 'high';
  ctx.drawImage(bmp, sx, sy, sw, sh, 0, 0, W, H);
  bmp.close();

  const img = ctx.getImageData(0, 0, W, H);
  const d = img.data;
  const grey = new Uint8Array(W * H);
  const hist = new Uint32Array(256);
  for (let p = 0, i = 0; p < grey.length; p += 1, i += 4) {
    const v =
      255 -
      (pass === 'gold'
        ? Math.min(d[i], d[i + 1], d[i + 2])
        : pass === 'mean'
          ? Math.round((d[i] + d[i + 1] + d[i + 2]) / 3)
          : Math.max(d[i], d[i + 1], d[i + 2]));
    grey[p] = v;
    hist[v] += 1;
  }
  // Stretch between the 1st and 99th percentile
  const total = grey.length;
  let lo = 0;
  let hi = 255;
  for (let acc = 0, v = 0; v < 256; v += 1) {
    acc += hist[v];
    if (acc >= total * 0.01) { lo = v; break; }
  }
  for (let acc = 0, v = 255; v >= 0; v -= 1) {
    acc += hist[v];
    if (acc >= total * 0.01) { hi = v; break; }
  }
  const range = Math.max(1, hi - lo);
  for (let p = 0, i = 0; p < grey.length; p += 1, i += 4) {
    const v = Math.max(0, Math.min(255, ((grey[p] - lo) * 255) / range));
    d[i] = d[i + 1] = d[i + 2] = v;
    d[i + 3] = 255;
  }
  ctx.putImageData(img, 0, 0);
  return canvas;
}

/** Read every line of text on a screenshot (or a video frame drawn on a canvas), with where it sits. */
export async function readScreenshot(
  file: Blob | HTMLCanvasElement,
  progress?: ScanProgress,
  pass: ScanPass = 'light',
): Promise<{ lines: OcrLine[]; width: number }> {
  onProgress = progress ?? null;
  try {
    progress?.('loading', 0);
    const [worker, canvas] = await Promise.all([getWorker(), prepare(file, pass)]);
    progress?.('reading', 0);
    const { data } = await worker.recognize(canvas, {}, { blocks: true });
    const lines: OcrLine[] = [];
    for (const b of data.blocks ?? []) {
      for (const p of b.paragraphs) {
        for (const l of p.lines) {
          lines.push({ text: l.text.trim(), x0: l.bbox.x0, y0: l.bbox.y0, x1: l.bbox.x1, y1: l.bbox.y1, conf: l.confidence });
        }
      }
    }
    return { lines, width: canvas.width };
  } finally {
    onProgress = null;
  }
}

/**
 * Read one part of a screen (the loadout scan). `scale` enlarges the part by that much
 * (default: to ~2400 px wide); `psm` is Tesseract's page mode: '11' sparse labels (the
 * default), '6' one block of text such as an equipment tile. Lines are in the read
 * part's own pixels; `height` is the read part's height.
 */
export async function readRegion(
  file: Blob | HTMLCanvasElement,
  rect: ReadRect,
  { pass = 'light', scale, psm = '11' }: { pass?: ScanPass; scale?: number; psm?: '6' | '11' } = {},
): Promise<{ lines: OcrLine[]; width: number; height: number }> {
  const [worker, canvas] = await Promise.all([getWorker(), prepare(file, pass, rect, scale)]);
  if (psm !== '11') await worker.setParameters({ tessedit_pageseg_mode: psm });
  try {
    const { data } = await worker.recognize(canvas, {}, { blocks: true });
    const lines: OcrLine[] = [];
    for (const b of data.blocks ?? []) {
      for (const p of b.paragraphs) {
        for (const l of p.lines) {
          lines.push({ text: l.text.trim(), x0: l.bbox.x0, y0: l.bbox.y0, x1: l.bbox.x1, y1: l.bbox.y1, conf: l.confidence });
        }
      }
    }
    return { lines, width: canvas.width, height: canvas.height };
  } finally {
    if (psm !== '11') await worker.setParameters({ tessedit_pageseg_mode: '11' });
  }
}
