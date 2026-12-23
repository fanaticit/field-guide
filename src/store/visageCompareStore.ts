// ─────────────────────────────────────────────────────────────
// visageCompareStore — the compare list: cards waiting to be compared,
// kept in this browser (localStorage) for guests and signed-in hunters alike.
// Cards come in from screenshots (scan window), from Check my Card
// ("Add to compare") and from My Cards ("Compare"). Up to COMPARE_LIMIT.
// Card data only: screenshots are never kept.
// ─────────────────────────────────────────────────────────────
import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import { sameStats, scanToStats, COMPARE_QUALITY, type CardStats, type CompareEntry } from '../lib/visageCompare';

/** Most cards in the compare list */
export const COMPARE_LIMIT = 150;

/** The scan window's list before it became the compare list */
const OLD_SCAN_LIST_KEY = 'visage-scan-list-v1';

export type NewCompareEntry = Omit<CompareEntry, 'id' | 'addedAt'>;

export interface AddResult {
  added: CompareEntry[];
  /** Already in the list (the same card with the same rolls) */
  duplicates: number;
  /** Didn't fit under the limit */
  overLimit: number;
  /** Rare / Epic: only Superior cards are compared */
  notSuperior: number;
  /** The list entry of every card that is now in the list (added, or already there), in order */
  ids: string[];
}

/** The card's rarity (from its stats, or the scan when the card wasn't recognised) */
const isSuperior = (e: Pick<CompareEntry, 'stats' | 'scan'>) => (e.stats?.quality ?? e.scan?.quality ?? COMPARE_QUALITY) === COMPARE_QUALITY;

interface CompareState {
  entries: CompareEntry[];
  add: (items: NewCompareEntry[]) => AddResult;
  remove: (ids: string[]) => void;
  clear: () => void;
  /** The cards of the last group of screenshots sent from the scan window (Compare's "Just scanned") */
  lastScan: string[];
  setLastScan: (ids: string[]) => void;
  /** Link (or unlink with null) entries to a My Cards row */
  setSaved: (pairs: Array<{ id: string; savedId: string | null }>) => void;
  /** A My Cards row was deleted: the copies in the list are no longer saved */
  forgetSaved: (savedIds: string[]) => void;
  /** A saved card was edited: its copy in the compare list gets the new rolls */
  updateSavedStats: (savedId: string, stats: CardStats) => void;
}

const newId = () =>
  typeof crypto !== 'undefined' && 'randomUUID' in crypto ? crypto.randomUUID() : `${Date.now()}-${Math.random()}`;

export const useCompareStore = create<CompareState>()(
  persist(
    (set, get) => ({
      entries: [],
      lastScan: [],

      setLastScan: (ids) => set({ lastScan: ids }),

      add: (items) => {
        const result: AddResult = { added: [], duplicates: 0, overLimit: 0, notSuperior: 0, ids: [] };
        const next = [...get().entries];
        for (const item of items) {
          if (!isSuperior(item)) {
            result.notSuperior += 1;
            continue;
          }
          const dup = next.findIndex(
            (e) =>
              (item.savedId && e.savedId === item.savedId) ||
              (item.stats && e.stats && sameStats(e.stats, item.stats)),
          );
          if (dup !== -1) {
            result.duplicates += 1;
            // A saved copy of a card already in the list: remember it's saved
            if (item.savedId && !next[dup].savedId) next[dup] = { ...next[dup], savedId: item.savedId };
            if (!result.ids.includes(next[dup].id)) result.ids.push(next[dup].id);
            continue;
          }
          if (next.length >= COMPARE_LIMIT) {
            result.overLimit += 1;
            continue;
          }
          const entry: CompareEntry = { ...item, id: newId(), addedAt: Date.now() };
          next.push(entry);
          result.added.push(entry);
          result.ids.push(entry.id);
        }
        set({ entries: next });
        return result;
      },

      remove: (ids) =>
        set({ entries: get().entries.filter((e) => !ids.includes(e.id)), lastScan: get().lastScan.filter((id) => !ids.includes(id)) }),

      clear: () => set({ entries: [], lastScan: [] }),

      setSaved: (pairs) =>
        set({
          entries: get().entries.map((e) => {
            const p = pairs.find((x) => x.id === e.id);
            return p ? { ...e, savedId: p.savedId } : e;
          }),
        }),

      updateSavedStats: (savedId, stats) =>
        set({ entries: get().entries.map((e) => (e.savedId === savedId ? { ...e, stats, needsCheck: false } : e)) }),

      forgetSaved: (savedIds) =>
        set({
          entries: get().entries.map((e) => (e.savedId && savedIds.includes(e.savedId) ? { ...e, savedId: null } : e)),
        }),
    }),
    {
      name: 'visage-compare-list-v1',
      version: 2,
      partialize: (s) => ({ entries: s.entries, lastScan: s.lastScan }),
      // v2: Superior cards only
      migrate: (persisted) => {
        const st = (persisted ?? {}) as { entries?: CompareEntry[]; lastScan?: string[] };
        return { entries: (st.entries ?? []).filter((e) => e && isSuperior(e)), lastScan: st.lastScan ?? [] } as CompareState;
      },
      // First visit since the compare list came in: the scan window's old list is
      // picked up on the Compare page / scan window (see adoptOldScanList).
    },
  ),
);

/**
 * The scan window used to keep its own list ('visage-scan-list-v1': { id, createdAt, result }).
 * Returns those scans once (and removes the old list) so they can be added to the compare list.
 */
export function takeOldScanList(): Array<{ createdAt: number; result: import('../lib/visageScan').ScanResult }> {
  try {
    const raw = localStorage.getItem(OLD_SCAN_LIST_KEY);
    if (!raw) return [];
    localStorage.removeItem(OLD_SCAN_LIST_KEY);
    const list = JSON.parse(raw) as Array<{ createdAt?: number; result?: import('../lib/visageScan').ScanResult }>;
    return Array.isArray(list)
      ? list.filter((e) => e && e.result).map((e) => ({ createdAt: e.createdAt ?? Date.now(), result: e.result! }))
      : [];
  } catch {
    return [];
  }
}

/** Move the scan window's old list (if any) into the compare list. Call once the cards are loaded. */
export function adoptOldScanList(visages: import('../data/schemas/visage').DBVisage[]) {
  if (visages.length === 0) return;
  const old = takeOldScanList();
  if (old.length === 0) return;
  useCompareStore.getState().add(
    old.map(({ result }) => {
      const { stats, needsCheck } = scanToStats(result, visages);
      return { source: 'scan' as const, stats, needsCheck, scan: result };
    }),
  );
}
