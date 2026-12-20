// ─────────────────────────────────────────────────────────────
// useScanReader — read one game screenshot or video frame and match it to the card
// data: the light clean-up first, then (when anything is unsure) the gold one, combined.
// Shared by the scan window and the video import.
// ─────────────────────────────────────────────────────────────
import { useCallback, useMemo } from 'react';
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

export function useScanReader(visages: DBVisage[]) {
  const { data: baseEffects = [] } = useVisageBaseEffects();
  const { data: resketchPool = [] } = useVisageResketchPool();
  const { data: setSkills = [] } = useAdminSkills({ isSetBonus: true, isActive: true });

  // Ink → its set bonus texts, so the ink can be told from "[ 2-Piece Set ] …" lines
  const inkBonuses = useMemo(() => {
    const out: Record<string, string> = {};
    for (const sk of setSkills) {
      const m = sk.name.match(/ink of\s+(\w+)/i);
      const ink = m ? normInk(m[1]) : /tempest/i.test(sk.name) ? 'kushala_daoras_tempest' : null;
      if (ink) out[ink] = (sk.set_thresholds ?? []).map((t) => t.description ?? '').join(' ');
    }
    return out;
  }, [setSkills]);

  return useCallback(
    async (source: Blob | HTMLCanvasElement, onProgress?: ScanProgress, onPass?: (pass: 1 | 2) => void): Promise<ScanRead> => {
      const data = {
        visages: visages.map((v) => ({ id: v.id, name: v.name, ink_types: v.ink_types, base_effect_pools: v.base_effect_pools ?? null })),
        baseEffects,
        resketchPool,
        inkBonuses,
      };
      onPass?.(1);
      const first = await readScreenshot(source, onProgress, 'light');
      let result = parseVisageScan(first.lines, first.width, data);
      let lines = first.lines;
      // Anything unsure: read again tuned for text on gold (e.g. the card popup's title) and combine
      const unsure =
        !result.card || !result.cardSure || !result.inkSure || result.base.length === 0 || result.base.some((b) => b.tier === null) || result.slots.some((sl) => !sl.valid);
      if (unsure) {
        onPass?.(2);
        const second = await readScreenshot(source, onProgress, 'gold');
        lines = mergeOcrLines(first.lines, second.lines);
        result = parseVisageScan(lines, first.width, data);
      }
      return { result, lines, width: first.width };
    },
    [visages, baseEffects, resketchPool, inkBonuses],
  );
}
