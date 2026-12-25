// ─────────────────────────────────────────────────────────────
// useScanReader — read one game screenshot or video frame and match it to the card
// data: the light clean-up first, then (when anything is unsure) the gold one, combined.
// Shared by the scan window and the video import.
// ─────────────────────────────────────────────────────────────
import { useCallback, useEffect, useMemo, useRef } from 'react';
import type { DBVisage } from '../data/schemas/visage';
import { useVisageBaseEffects, useVisageResketchPool } from './useVisageCalculatorData';
import { useAdminSkills } from './useAdminSkills';
import { parseVisageScan, mergeOcrLines, type OcrLine, type ScanResult } from '../lib/visageScan';
import { readScreenshot, type ScanProgress } from '../lib/visageScanOcr';
import { normInk } from '../lib/visageCompare';

export interface ScanRead {
  result: ScanResult;
  /** Every line read (both passes when the second was needed), in OCR pixels */
  lines: OcrLine[];
  /** Width of the image the lines are measured on */
  width: number;
}

/** Longest a read waits for the card data to load */
const DATA_WAIT_MS = 30_000;

export function useScanReader(visages: DBVisage[]) {
  const baseQuery = useVisageBaseEffects();
  const poolQuery = useVisageResketchPool();
  const skillsQuery = useAdminSkills({ isSetBonus: true, isActive: true });
  const baseEffects = useMemo(() => baseQuery.data ?? [], [baseQuery.data]);
  const resketchPool = useMemo(() => poolQuery.data ?? [], [poolQuery.data]);
  const setSkills = useMemo(() => skillsQuery.data ?? [], [skillsQuery.data]);

  // Ink → its set bonus texts, so the ink can be told from "[ 2-Piece Set ] …" lines
  const inkBonuses = useMemo(() => {
    const out: Record<string, string> = {};
    for (const sk of setSkills) {
      const m = sk.name.match(/ink of\s+(\w+)/i);
      const ink = m ? normInk(m[1])
        : /tempest/i.test(sk.name) ? 'kushala_daoras_tempest'
        : /lord of the storm/i.test(sk.name) ? 'lord_of_the_storm'
        : /unyielding destroyer/i.test(sk.name) ? 'unyielding_destroyer'
        : null;
      if (ink) out[ink] = (sk.set_thresholds ?? []).map((t) => t.description ?? '').join(' ');
    }
    return out;
  }, [setSkills]);

  // The card data, kept up to date for reads already under way. A read started before the
  // data has loaded waits for it: without the base effects it can't tell tiers (or levels).
  const data = useMemo(
    () => ({
      visages: visages.map((v) => ({ id: v.id, name: v.name, ink_types: v.ink_types, base_effect_pools: v.base_effect_pools ?? null })),
      baseEffects,
      resketchPool,
      inkBonuses,
    }),
    [visages, baseEffects, resketchPool, inkBonuses],
  );
  const settled = (q: { isSuccess: boolean; isError: boolean }) => q.isSuccess || q.isError;
  const ready = visages.length > 0 && settled(baseQuery) && settled(poolQuery) && settled(skillsQuery);
  const dataRef = useRef(data);
  const readyRef = useRef(ready);
  useEffect(() => {
    dataRef.current = data;
    readyRef.current = ready;
  }, [data, ready]);

  return useCallback(async (source: Blob | HTMLCanvasElement, onProgress?: ScanProgress, onPass?: (pass: 1 | 2) => void): Promise<ScanRead> => {
    for (const t0 = Date.now(); !readyRef.current && Date.now() - t0 < DATA_WAIT_MS; ) {
      await new Promise((r) => window.setTimeout(r, 100));
    }
    onPass?.(1);
    const first = await readScreenshot(source, onProgress, 'light');
    let result = parseVisageScan(first.lines, first.width, dataRef.current);
    let lines = first.lines;
    // Anything unsure: read again tuned for text on gold (e.g. the card popup's title) and combine
    const unsure =
      !result.card || !result.cardSure || !result.inkSure || result.base.length === 0 || result.base.some((b) => b.tier === null) || result.slots.some((sl) => !sl.valid);
    if (unsure) {
      onPass?.(2);
      const second = await readScreenshot(source, onProgress, 'gold');
      lines = mergeOcrLines(first.lines, second.lines);
      result = parseVisageScan(lines, first.width, dataRef.current);
    }
    return { result, lines, width: first.width };
  }, []);
}
