// ─────────────────────────────────────────────────────────────
// useMyVisageCards — "My Cards": the copies of Visage cards a signed-in hunter
// has saved (user_visage_cards), with lock, notes and the set each is in.
// Guests can't save; they compare on their device only.
// ─────────────────────────────────────────────────────────────
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { supabase } from '../lib/supabase';
import { useAuthStore } from '../store/authStore';
import { useCompareStore } from '../store/visageCompareStore';
import { COMPARE_QUALITY, type CardStats } from '../lib/visageCompare';

export const MY_VISAGE_CARDS_KEY = 'user_visage_cards';
export const MY_VISAGE_BUILDS_KEY = 'my_visage_builds';
/** The Visage Collection's query (USER_COLLECTION_QUERY_KEY in useVisageSets; not imported, that file imports this one) */
const USER_COLLECTION_QUERY_KEY = 'user-visage-collection';

/** Most cards a hunter can save (matches the database trigger) */
export const MY_CARDS_LIMIT = 150;

export interface SavedVisageCardRow {
  id: string;
  user_id: string;
  visage_id: string;
  ink_type: string;
  /** Superior cards only, so no quality is stored */
  level: number;
  base: Array<{ effect: string; tier: number | null }>;
  slots: Array<{ effect: string; value: number }>;
  is_locked: boolean;
  notes: string | null;
  build_id: string | null;
  created_at: string;
  updated_at: string;
}

export function rowToStats(row: SavedVisageCardRow): CardStats {
  return {
    visageId: row.visage_id,
    ink: row.ink_type,
    quality: COMPARE_QUALITY,
    level: row.level,
    base: Array.isArray(row.base) ? row.base : [],
    slots: Array.isArray(row.slots) ? row.slots : [],
  };
}

/** The table isn't there yet (migration not applied) */
export function isMissingTable(err: unknown): boolean {
  const e = err as { code?: string; message?: string } | null;
  return Boolean(e && (e.code === '42P01' || e.code === 'PGRST205' || /user_visage_cards/.test(e.message ?? '') && /does not exist|schema cache/.test(e.message ?? '')));
}

/** The hunter's saved cards (empty for guests) */
export function useMyVisageCards() {
  const user = useAuthStore((s) => s.user);
  return useQuery({
    queryKey: [MY_VISAGE_CARDS_KEY, user?.id],
    enabled: Boolean(user),
    queryFn: async () => {
      const { data, error } = await supabase
        .from('user_visage_cards')
        .select('*')
        .eq('user_id', user!.id)
        .order('created_at', { ascending: true });
      if (error) throw error;
      return (data ?? []) as SavedVisageCardRow[];
    },
    staleTime: 1000 * 30,
    retry: (count, err) => !isMissingTable(err) && count < 2,
  });
}

/** The hunter's own personal Visage Sets (to note which set a card is in, and which saved copies each set uses) */
export function useMyVisageBuilds() {
  const user = useAuthStore((s) => s.user);
  return useQuery({
    queryKey: [MY_VISAGE_BUILDS_KEY, user?.id],
    enabled: Boolean(user),
    queryFn: async () => {
      const { data, error } = await supabase
        .from('mho_visage_builds')
        .select('id, title, matched_card_ids')
        .eq('author_id', user!.id)
        .eq('is_published', false)
        .order('updated_at', { ascending: false });
      if (error) throw error;
      return (data ?? []) as Array<{ id: string; title: string; is_published?: boolean; matched_card_ids?: Record<string, string> | null }>;
    },
    staleTime: 1000 * 60,
  });
}

/** Save copies to My Cards. Returns the new row ids in the same order. */
export function useSaveVisageCards() {
  const qc = useQueryClient();
  const user = useAuthStore((s) => s.user);
  return useMutation({
    mutationFn: async (cards: CardStats[]) => {
      if (!user) throw new Error('Sign in to save cards.');
      if (cards.some((c) => c.quality !== COMPARE_QUALITY)) throw new Error('Only Superior cards can be saved.');
      const rows = cards.map((c) => ({
        user_id: user.id,
        visage_id: c.visageId,
        ink_type: c.ink,
        level: Math.min(20, Math.max(1, Math.round(c.level || 1))),
        base: c.base.slice(0, 2),
        slots: c.slots.slice(0, 5),
      }));
      const { data, error } = await supabase.from('user_visage_cards').insert(rows).select('id');
      if (error) {
        if (/visage_card_limit/.test(error.message)) throw new Error(`My Cards is full (${MY_CARDS_LIMIT} cards). Remove some first.`);
        if (isMissingTable(error)) throw new Error('My Cards isn’t set up on the server yet.');
        throw error;
      }
      return (data ?? []).map((r) => (r as { id: string }).id);
    },
    // Saving also marks the card Superior in the Visage Collection (database trigger)
    onSuccess: () => {
      void qc.invalidateQueries({ queryKey: [USER_COLLECTION_QUERY_KEY] });
      return qc.invalidateQueries({ queryKey: [MY_VISAGE_CARDS_KEY] });
    },
  });
}

export function useUpdateVisageCard() {
  const qc = useQueryClient();
  const user = useAuthStore((s) => s.user);
  return useMutation({
    mutationFn: async ({ id, patch }: { id: string; patch: Partial<Pick<SavedVisageCardRow, 'is_locked' | 'notes' | 'build_id' | 'ink_type' | 'level' | 'base' | 'slots'>> }) => {
      const { error } = await supabase.from('user_visage_cards').update(patch).eq('id', id);
      if (error) throw error;
    },
    // Show the change straight away
    onMutate: async ({ id, patch }) => {
      const key = [MY_VISAGE_CARDS_KEY, user?.id];
      await qc.cancelQueries({ queryKey: key });
      const prev = qc.getQueryData<SavedVisageCardRow[]>(key);
      qc.setQueryData<SavedVisageCardRow[]>(key, (rows) => rows?.map((r) => (r.id === id ? { ...r, ...patch } : r)));
      return { prev, key };
    },
    onError: (_err, _vars, ctx) => {
      if (ctx?.prev) qc.setQueryData(ctx.key, ctx.prev);
    },
    onSettled: () => qc.invalidateQueries({ queryKey: [MY_VISAGE_CARDS_KEY] }),
  });
}

export function useDeleteVisageCards() {
  const qc = useQueryClient();
  const forgetSaved = useCompareStore((s) => s.forgetSaved);
  return useMutation({
    mutationFn: async (ids: string[]) => {
      if (ids.length === 0) return ids;
      const { error } = await supabase.from('user_visage_cards').delete().in('id', ids);
      if (error) throw error;
      return ids;
    },
    onSuccess: (ids) => {
      forgetSaved(ids);
      return qc.invalidateQueries({ queryKey: [MY_VISAGE_CARDS_KEY] });
    },
  });
}

/**
 * Apply a video's update to one ink in one go (database function update_user_visage_cards):
 * remove, re-lock and add cards; nothing changes if any part fails.
 */
export function useApplyInkUpdate() {
  const qc = useQueryClient();
  const user = useAuthStore((s) => s.user);
  const forgetSaved = useCompareStore((s) => s.forgetSaved);
  return useMutation({
    mutationFn: async (plan: { remove: string[]; lock: string[]; unlock: string[]; add: Array<{ stats: CardStats; locked: boolean }> }) => {
      if (!user) throw new Error('Sign in to save cards.');
      const { data, error } = await supabase.rpc('update_user_visage_cards', {
        p_remove: plan.remove,
        p_lock: plan.lock,
        p_unlock: plan.unlock,
        p_insert: plan.add.map(({ stats, locked }) => ({
          visage_id: stats.visageId,
          ink_type: stats.ink,
          level: stats.level,
          base: stats.base.slice(0, 2),
          slots: stats.slots.slice(0, 5),
          is_locked: locked,
        })),
      });
      if (error) {
        if (/visage_card_limit/.test(error.message)) throw new Error(`That would go over ${MY_CARDS_LIMIT} cards in My Cards. Remove some first.`);
        if (isMissingTable(error) || /update_user_visage_cards/.test(error.message)) throw new Error('My Cards isn’t set up on the server yet.');
        throw error;
      }
      return { added: Number(data ?? 0), removed: plan.remove };
    },
    onSuccess: ({ removed }) => {
      forgetSaved(removed);
      void qc.invalidateQueries({ queryKey: [USER_COLLECTION_QUERY_KEY] });
      return qc.invalidateQueries({ queryKey: [MY_VISAGE_CARDS_KEY] });
    },
  });
}
