// ─────────────────────────────────────────────────────────────
// visageBuilderStore — state for the standalone Visage Builder.
// Deliberately separate from buildPlannerStore so the planner is
// unaffected until we link Visage Builds into it.
// ─────────────────────────────────────────────────────────────
import { create } from 'zustand';
import type { DBVisage } from '../data/schemas/visage';
import {
  HUNTING_MASTER_EXCEPTION,
  emptyLoadout,
  firstEmptySlot,
  normalizeInk,
  normalizeMatchedCardIds,
  slotInk,
  slotPoints,
  supportEntry,
  toPlannedLoadout,
  type VisageBuildSlot,
  type VisageLoadout,
  type VisageMatchedCardIds,
  type VisageTargetWeights,
} from '../lib/visageBuild';

export type CardSourceMode = 'mine' | 'any';

interface VisageBuilderState {
  buildId: string | null;
  authorId: string | null;
  title: string;
  description: string;
  isPublished: boolean;
  targetAdventurerId: string | null;
  targetElement: string | null;
  /** Custom or explicit "What stats are you aiming for?" weights saved with the set (null = derive from targetElement) */
  targetWeights: VisageTargetWeights | null;
  /** Assigned My Cards row IDs per slot (personal sets only) */
  matchedCardIds: VisageMatchedCardIds;
  loadout: VisageLoadout;
  buildExceptions: string[];
  sourceMode: CardSourceMode;
  /** True when loadout/meta changed since last load/save */
  dirty: boolean;

  /** Core: that card. Slots 2–5: just the card's ink and points (no monster) */
  setSlot: (slot: VisageBuildSlot, visage: DBVisage | null, ink?: string | null) => void;
  /** Slots 2–5: a card of this ink and points */
  setSupport: (slot: 2 | 3 | 4 | 5, ink: string | null, points: number | null) => void;
  setSlotInk: (slot: VisageBuildSlot, ink: string) => void;
  /** Adds to first empty slot (non-core first unless core empty). Returns slot used or null. */
  addCard: (visage: DBVisage, ink: string | null) => VisageBuildSlot | null;
  removeCard: (visageId: string, ink: string | null) => void;
  setMeta: (
    meta: Partial<
      Pick<
        VisageBuilderState,
        'title' | 'description' | 'isPublished' | 'targetAdventurerId' | 'targetElement' | 'targetWeights'
      >
    >,
  ) => void;
  setMatchedCardIds: (ids: VisageMatchedCardIds, opts?: { markDirty?: boolean }) => void;
  applyMatchedLoadout: (loadout: VisageLoadout, matchedCardIds: VisageMatchedCardIds) => void;
  setBuildExceptions: (exceptions: string[]) => void;
  toggleBuildException: (exceptionId: string) => void;
  setSourceMode: (m: CardSourceMode) => void;
  load: (b: {
    buildId: string | null;
    authorId: string | null;
    title: string;
    description: string;
    isPublished: boolean;
    targetAdventurerId?: string | null;
    targetElement?: string | null;
    targetWeights?: VisageTargetWeights | null;
    matchedCardIds?: VisageMatchedCardIds | null;
    loadout: VisageLoadout;
    buildExceptions?: string[];
  }) => void;
  markSaved: (buildId: string, authorId: string) => void;
  /** Detach from the loaded build so the next save creates a new one */
  detach: () => void;
  reset: () => void;
}

export const useVisageBuilderStore = create<VisageBuilderState>((set, get) => ({
  buildId: null,
  authorId: null,
  title: '',
  description: '',
  isPublished: false,
  targetAdventurerId: null,
  targetElement: null,
  targetWeights: null,
  matchedCardIds: {},
  loadout: emptyLoadout(),
  buildExceptions: [HUNTING_MASTER_EXCEPTION],
  sourceMode: 'any',
  dirty: false,

  setSlot: (slot, visage, ink) => {
    if (visage && (visage.is_spoiler || visage.status === 'not_in_game')) return;
    if (slot !== 'core') {
      get().setSupport(slot, visage ? ink ?? visage.ink_types?.[0] ?? null : null, visage ? visage.points : null);
      return;
    }
    set((s) => {
      const nextInk = visage ? normalizeInk(ink ?? visage.ink_types?.[0]) : null;
      const changed = s.loadout[slot].visage?.id !== visage?.id || s.loadout[slot].ink !== nextInk;
      const nextMatched = changed ? { ...s.matchedCardIds } : s.matchedCardIds;
      if (changed) delete nextMatched[slot];
      return {
        dirty: true,
        matchedCardIds: nextMatched,
        loadout: {
          ...s.loadout,
          [slot]: {
            visage,
            ink: nextInk,
          },
        },
      };
    });
  },

  setSupport: (slot, ink, points) =>
    set((s) => {
      const next = supportEntry(ink, points);
      const prev = s.loadout[slot];
      const changed = slotInk(prev) !== next.ink || slotPoints(prev) !== (next.points ?? 0);
      const nextMatched = { ...s.matchedCardIds };
      if (changed) delete nextMatched[slot];
      return { dirty: true, matchedCardIds: nextMatched, loadout: { ...s.loadout, [slot]: next } };
    }),

  setSlotInk: (slot, ink) =>
    set((s) => {
      const nextInk = normalizeInk(ink);
      const nextMatched = { ...s.matchedCardIds };
      if (s.loadout[slot].ink !== nextInk) delete nextMatched[slot];
      return {
        dirty: true,
        matchedCardIds: nextMatched,
        loadout: { ...s.loadout, [slot]: { ...s.loadout[slot], ink: nextInk } },
      };
    }),

  addCard: (visage, ink) => {
    if (visage.is_spoiler || visage.status === 'not_in_game') return null;
    const slot = firstEmptySlot(get().loadout);
    if (!slot) return null;
    get().setSlot(slot, visage, ink);
    return slot;
  },

  removeCard: (visageId, ink) => {
    const { loadout } = get();
    const n = normalizeInk(ink);
    // Remove the last matching slot (keeps core if possible)
    const slots: VisageBuildSlot[] = [5, 4, 3, 2, 'core'];
    const hit = slots.find((s) => loadout[s].visage?.id === visageId && (!n || loadout[s].ink === n));
    if (hit) get().setSlot(hit, null);
  },

  setMeta: (meta) => set({ ...meta, dirty: true }),
  setMatchedCardIds: (ids, opts) =>
    set((s) => ({
      matchedCardIds: normalizeMatchedCardIds(ids),
      dirty: opts?.markDirty === false ? s.dirty : true,
    })),
  applyMatchedLoadout: (loadout, matchedCardIds) =>
    set({
      loadout: toPlannedLoadout(loadout),
      matchedCardIds: normalizeMatchedCardIds(matchedCardIds),
      dirty: true,
    }),
  setBuildExceptions: (buildExceptions) => set({ buildExceptions, dirty: true }),
  toggleBuildException: (exceptionId) =>
    set((s) => ({
      dirty: true,
      buildExceptions: s.buildExceptions.includes(exceptionId)
        ? s.buildExceptions.filter((id) => id !== exceptionId)
        : [...s.buildExceptions, exceptionId],
    })),
  setSourceMode: (sourceMode) => set({ sourceMode }),

  load: (b) =>
    set({
      ...b,
      loadout: toPlannedLoadout(b.loadout),
      targetAdventurerId: b.targetAdventurerId ?? null,
      targetElement: b.targetElement ?? null,
      targetWeights: b.targetWeights ?? null,
      matchedCardIds: normalizeMatchedCardIds(b.matchedCardIds),
      buildExceptions: b.buildExceptions ?? [],
      dirty: false,
    }),
  markSaved: (buildId, authorId) => set({ buildId, authorId, dirty: false }),
  detach: () => set({ buildId: null, authorId: null, dirty: true }),
  reset: () =>
    set({
      buildId: null,
      authorId: null,
      title: '',
      description: '',
      isPublished: false,
      targetAdventurerId: null,
      targetElement: null,
      targetWeights: null,
      matchedCardIds: {},
      loadout: emptyLoadout(),
      buildExceptions: [HUNTING_MASTER_EXCEPTION],
      sourceMode: 'any',
      dirty: false,
    }),
}));
