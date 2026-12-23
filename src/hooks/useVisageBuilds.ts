// ─────────────────────────────────────────────────────────────
// useVisageBuilds — CRUD for shared Visage Builds (mho_visage_builds)
// ─────────────────────────────────────────────────────────────
import { useMemo } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { supabase } from '../lib/supabase';
import { useAuthStore } from '../store/authStore';
import {
  loadoutToColumns,
  getRowBuildExceptions,
  normalizeMatchedCardIds,
  stripVisageDescriptionMeta,
  appendVisageDescriptionExceptions,
  type VisageBuildRow,
  type VisageLoadout,
  type VisageMatchedCardIds,
  type VisageTargetWeights,
} from '../lib/visageBuild';
import { MY_VISAGE_BUILDS_KEY, MY_VISAGE_CARDS_KEY } from './useMyVisageCards';

export const VISAGE_BUILDS_KEY = 'mho_visage_builds';

const SELECT = '*, author:profiles!mho_visage_builds_author_id_fkey(username)';

/** Published builds plus (if signed in) the user's own drafts — RLS handles visibility. */
export function useVisageBuildsList() {
  return useQuery({
    queryKey: [VISAGE_BUILDS_KEY, 'list'],
    queryFn: async () => {
      const { data, error } = await supabase
        .from('mho_visage_builds')
        .select(SELECT)
        .order('created_at', { ascending: false })
        .limit(500);
      if (error) throw error;
      return (data ?? []) as VisageBuildRow[];
    },
    staleTime: 1000 * 30,
  });
}

export function useVisageBuild(id: string | null | undefined) {
  return useQuery({
    queryKey: [VISAGE_BUILDS_KEY, 'one', id],
    queryFn: async () => {
      const { data, error } = await supabase.from('mho_visage_builds').select(SELECT).eq('id', id!).single();
      if (error) throw error;
      return data as VisageBuildRow;
    },
    enabled: Boolean(id),
  });
}

export interface SaveVisageBuildInput {
  id?: string | null;
  authorId: string;
  title: string;
  description: string;
  isPublished: boolean;
  loadout: VisageLoadout;
  buildExceptions?: string[];
  sourceBuildId?: string | null;
  targetAdventurerId?: string | null;
  targetElement?: string | null;
  targetWeights?: VisageTargetWeights | null;
  matchedCardIds?: VisageMatchedCardIds | null;
}

const OPTIONAL_VISAGE_BUILD_COLUMNS = [
  'target_weights',
  'matched_card_ids',
  'target_adventurer_id',
  'target_element',
  'source_build_id',
  'build_exceptions',
] as const;

/** Insert or update a visage build row, gracefully handling optional newer columns if migrations aren't applied yet. */
async function persistVisageBuildRow(id: string | null | undefined, payload: Record<string, unknown>): Promise<string> {
  const runSave = (body: Record<string, unknown>) =>
    id
      ? supabase.from('mho_visage_builds').update(body).eq('id', id).select('id').single()
      : supabase.from('mho_visage_builds').insert(body).select('id').single();

  const currentBody: Record<string, unknown> = { ...payload };
  const pendingExceptions = Array.isArray(currentBody.build_exceptions)
    ? (currentBody.build_exceptions as string[])
    : [];
  const dropped = new Set<string>();

  let { data, error } = await runSave(currentBody);

  while (error && dropped.size < OPTIONAL_VISAGE_BUILD_COLUMNS.length) {
    const msg = error.message || '';
    const missingCol = OPTIONAL_VISAGE_BUILD_COLUMNS.find(
      (col) => !dropped.has(col) && col in currentBody && msg.includes(col),
    );
    if (!missingCol) break;

    dropped.add(missingCol);
    delete currentBody[missingCol];

    // If `build_exceptions` column isn't in Supabase yet, preserve Proof of Mastery in a hidden description marker
    if (missingCol === 'build_exceptions') {
      currentBody.description = appendVisageDescriptionExceptions(
        currentBody.description as string | null | undefined,
        pendingExceptions,
      );
    }

    ({ data, error } = await runSave(currentBody));
  }

  if (error) throw error;
  return data!.id as string;
}

export function useSaveVisageBuild() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (input: SaveVisageBuildInput) => {
      // Validate that no equipped card is a spoiler or not in game
      for (const slot of ['core', 2, 3, 4, 5] as const) {
        const v = input.loadout[slot]?.visage;
        if (v && (v.is_spoiler || v.status === 'not_in_game')) {
          throw new Error(`Cannot save build: "${v.name}" is not released in game.`);
        }
      }

      const cleanMatched = input.isPublished ? null : normalizeMatchedCardIds(input.matchedCardIds);
      const hasAnyMatched = cleanMatched && Object.keys(cleanMatched).length > 0;

      const payload: Record<string, unknown> = {
        author_id: input.authorId,
        title: input.title.trim(),
        description: stripVisageDescriptionMeta(input.description) || null,
        is_published: input.isPublished,
        build_exceptions: input.buildExceptions ?? [],
        target_adventurer_id: input.targetAdventurerId ?? null,
        target_element: input.targetElement ?? null,
        target_weights: input.targetWeights ?? null,
        matched_card_ids: hasAnyMatched ? cleanMatched : null,
        ...loadoutToColumns(input.loadout),
      };
      if (input.sourceBuildId !== undefined) {
        payload.source_build_id = input.sourceBuildId;
      }
      return persistVisageBuildRow(input.id, payload);
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: [VISAGE_BUILDS_KEY] });
      qc.invalidateQueries({ queryKey: [MY_VISAGE_BUILDS_KEY] });
      // An active set's cards may have moved between sets
      qc.invalidateQueries({ queryKey: [MY_VISAGE_CARDS_KEY] });
    },
  });
}

export interface ShareVisageBuildInput {
  authorId: string;
  sourceBuildId?: string | null;
  /** When provided, updates this existing published Community build owned by the user instead of inserting a new copy. */
  updateBuildId?: string | null;
  title: string;
  description: string;
  loadout: VisageLoadout;
  buildExceptions?: string[];
  targetAdventurerId?: string | null;
  targetElement?: string | null;
  targetWeights?: VisageTargetWeights | null;
}

/**
 * Publishes a separate Community copy (`is_published = true`) of a personal Visage set,
 * or updates an existing Community copy owned by the author when `updateBuildId` is passed.
 */
export function useShareVisageBuildToCommunity() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (input: ShareVisageBuildInput) => {
      for (const slot of ['core', 2, 3, 4, 5] as const) {
        const v = input.loadout[slot]?.visage;
        if (v && (v.is_spoiler || v.status === 'not_in_game')) {
          throw new Error(`Cannot share set: "${v.name}" is not released in game.`);
        }
      }
      const payload: Record<string, unknown> = {
        author_id: input.authorId,
        title: input.title.trim(),
        description: stripVisageDescriptionMeta(input.description) || null,
        is_published: true,
        source_build_id: input.sourceBuildId ?? null,
        target_adventurer_id: input.targetAdventurerId ?? null,
        target_element: input.targetElement ?? null,
        target_weights: input.targetWeights ?? null,
        matched_card_ids: null,
        build_exceptions: input.buildExceptions ?? [],
        ...loadoutToColumns(input.loadout),
      };
      return persistVisageBuildRow(input.updateBuildId ?? null, payload);
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: [VISAGE_BUILDS_KEY] });
    },
  });
}

export interface CopyVisageBuildToPersonalInput {
  userId: string;
  sourceRow: VisageBuildRow;
  title?: string;
}

/**
 * Copies a Community Visage set into the user's own personal sets (`is_published = false`).
 * Preserves target adventurer, element, and target_weights; starts with no personal matched_card_ids.
 */
export function useCopyVisageBuildToPersonal() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async ({ userId, sourceRow, title }: CopyVisageBuildToPersonalInput) => {
      const payload: Record<string, unknown> = {
        author_id: userId,
        title: (title ?? sourceRow.title).trim(),
        description: stripVisageDescriptionMeta(sourceRow.description) || null,
        is_published: false,
        source_build_id: sourceRow.id,
        target_adventurer_id: sourceRow.target_adventurer_id ?? null,
        target_element: sourceRow.target_element ?? null,
        target_weights: sourceRow.target_weights ?? null,
        matched_card_ids: null,
        core_visage_id: sourceRow.core_visage_id,
        visage_2_id: sourceRow.visage_2_id,
        visage_3_id: sourceRow.visage_3_id,
        visage_4_id: sourceRow.visage_4_id,
        visage_5_id: sourceRow.visage_5_id,
        core_ink_type: sourceRow.core_ink_type,
        visage_2_ink_type: sourceRow.visage_2_ink_type,
        visage_3_ink_type: sourceRow.visage_3_ink_type,
        visage_4_ink_type: sourceRow.visage_4_ink_type,
        visage_5_ink_type: sourceRow.visage_5_ink_type,
        visage_2_points: sourceRow.visage_2_points ?? null,
        visage_3_points: sourceRow.visage_3_points ?? null,
        visage_4_points: sourceRow.visage_4_points ?? null,
        visage_5_points: sourceRow.visage_5_points ?? null,
        total_points: sourceRow.total_points,
        build_exceptions: getRowBuildExceptions(sourceRow),
      };
      return persistVisageBuildRow(null, payload);
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: [VISAGE_BUILDS_KEY] });
      qc.invalidateQueries({ queryKey: [MY_VISAGE_BUILDS_KEY] });
      // An active set's cards may have moved between sets
      qc.invalidateQueries({ queryKey: [MY_VISAGE_CARDS_KEY] });
    },
  });
}

/** Silently persists cleaned `matched_card_ids` when stale My Cards entries were removed on load. */
export function useUpdateVisageMatchedCards() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async ({ id, matchedCardIds }: { id: string; matchedCardIds: VisageMatchedCardIds }) => {
      const clean = normalizeMatchedCardIds(matchedCardIds);
      const nextVal = Object.keys(clean).length > 0 ? clean : null;
      const { error } = await supabase
        .from('mho_visage_builds')
        .update({ matched_card_ids: nextVal })
        .eq('id', id);
      if (error && !error.message?.includes('matched_card_ids')) throw error;
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: [VISAGE_BUILDS_KEY] });
    },
  });
}

export function useDeleteVisageBuild() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (id: string) => {
      const { error } = await supabase.from('mho_visage_builds').delete().eq('id', id);
      if (error) throw error;
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: [VISAGE_BUILDS_KEY] });
      qc.invalidateQueries({ queryKey: [MY_VISAGE_BUILDS_KEY] });
      // An active set's cards may have moved between sets
      qc.invalidateQueries({ queryKey: [MY_VISAGE_CARDS_KEY] });
    },
  });
}

// ─────────────────────────────────────────────────────────────
// useUserVisageVotes — Upvoting shared visage builds (one vote per user)
// ─────────────────────────────────────────────────────────────
export function useUserVisageVotes() {
  const { user } = useAuthStore();
  const qc = useQueryClient();
  const votesKey = [VISAGE_BUILDS_KEY, 'votes', user?.id ?? 'guest'];
  const listKey = [VISAGE_BUILDS_KEY, 'list'];

  const { data: votes = [] } = useQuery({
    queryKey: votesKey,
    enabled: Boolean(user),
    queryFn: async () => {
      const { data, error } = await supabase
        .from('user_visage_build_votes')
        .select('visage_build_id')
        .eq('user_id', user!.id);
      if (error) throw error;
      return (data ?? []).map((r) => r.visage_build_id as string);
    },
    staleTime: 1000 * 60,
  });

  const votedSet = useMemo(() => new Set(votes), [votes]);

  const mutation = useMutation({
    mutationFn: async ({ buildId, vote }: { buildId: string; vote: boolean }) => {
      if (!user) throw new Error('Sign in to upvote');
      if (vote) {
        const { error } = await supabase
          .from('user_visage_build_votes')
          .insert({ user_id: user.id, visage_build_id: buildId });
        if (error && error.code !== '23505') {
          if (error.code === '42501') {
            throw new Error("You cannot upvote your own set or an unpublished set.");
          }
          throw error;
        }
      } else {
        const { error } = await supabase
          .from('user_visage_build_votes')
          .delete()
          .eq('user_id', user.id)
          .eq('visage_build_id', buildId);
        if (error) throw error;
      }
    },
    onMutate: async ({ buildId, vote }) => {
      await Promise.all([qc.cancelQueries({ queryKey: votesKey }), qc.cancelQueries({ queryKey: listKey })]);
      const previousVotes = qc.getQueryData<string[]>(votesKey) ?? [];
      const previousList = qc.getQueryData<VisageBuildRow[]>(listKey);
      qc.setQueryData(votesKey, vote ? [...previousVotes, buildId] : previousVotes.filter((id) => id !== buildId));
      if (previousList) {
        qc.setQueryData(
          listKey,
          previousList.map((r) =>
            r.id === buildId ? { ...r, upvotes: Math.max(0, r.upvotes + (vote ? 1 : -1)) } : r,
          ),
        );
      }
      return { previousVotes, previousList };
    },
    onError: (_err, _vars, ctx) => {
      if (ctx) {
        qc.setQueryData(votesKey, ctx.previousVotes);
        if (ctx.previousList) qc.setQueryData(listKey, ctx.previousList);
      }
    },
    onSettled: () => {
      qc.invalidateQueries({ queryKey: votesKey });
      qc.invalidateQueries({ queryKey: listKey });
    },
  });

  return {
    votedSet,
    toggleVote: (buildId: string) => mutation.mutateAsync({ buildId, vote: !votedSet.has(buildId) }),
  };
}

// ─────────────────────────────────────────────────────────────
// useUserVisageFavorites — Favoriting shared visage builds
// ─────────────────────────────────────────────────────────────
export function useUserVisageFavorites() {
  const { user } = useAuthStore();
  const qc = useQueryClient();

  const queryKey = [VISAGE_BUILDS_KEY, 'favorites', user?.id ?? 'guest'];

  const { data: favorites = [], isLoading: isLoadingFavorites } = useQuery({
    queryKey,
    queryFn: async () => {
      if (!user) {
        try {
          const raw = localStorage.getItem('mho_visage_build_favorites_guest');
          return raw ? (JSON.parse(raw) as string[]) : [];
        } catch {
          return [];
        }
      }
      const { data, error } = await supabase
        .from('user_visage_build_favorites')
        .select('visage_build_id')
        .eq('user_id', user.id);
      if (error) {
        console.warn('Failed to fetch visage favorites from DB, falling back to local storage', error);
        try {
          const raw = localStorage.getItem(`mho_visage_build_favorites_${user.id}`);
          return raw ? (JSON.parse(raw) as string[]) : [];
        } catch {
          return [];
        }
      }
      const ids = (data ?? []).map((r) => r.visage_build_id as string);
      try {
        localStorage.setItem(`mho_visage_build_favorites_${user.id}`, JSON.stringify(ids));
      } catch {}
      return ids;
    },
    staleTime: 1000 * 60,
  });

  const favoritesSet = useMemo(() => new Set(favorites), [favorites]);

  const toggleFavoriteMutation = useMutation({
    mutationFn: async ({ buildId, makeFavorite }: { buildId: string; makeFavorite: boolean }) => {
      if (!user) {
        const current = new Set(favorites);
        if (makeFavorite) current.add(buildId);
        else current.delete(buildId);
        const arr = Array.from(current);
        try {
          localStorage.setItem('mho_visage_build_favorites_guest', JSON.stringify(arr));
        } catch {}
        return arr;
      }

      if (makeFavorite) {
        const { error } = await supabase
          .from('user_visage_build_favorites')
          .insert({ user_id: user.id, visage_build_id: buildId });
        if (error && error.code !== '23505') throw error;
      } else {
        const { error } = await supabase
          .from('user_visage_build_favorites')
          .delete()
          .eq('user_id', user.id)
          .eq('visage_build_id', buildId);
        if (error) throw error;
      }

      const next = new Set(favorites);
      if (makeFavorite) next.add(buildId);
      else next.delete(buildId);
      const arr = Array.from(next);
      try {
        localStorage.setItem(`mho_visage_build_favorites_${user.id}`, JSON.stringify(arr));
      } catch {}
      return arr;
    },
    onMutate: async ({ buildId, makeFavorite }) => {
      await qc.cancelQueries({ queryKey });
      const previous = qc.getQueryData<string[]>(queryKey) ?? [];
      const next = new Set(previous);
      if (makeFavorite) next.add(buildId);
      else next.delete(buildId);
      qc.setQueryData(queryKey, Array.from(next));
      return { previous };
    },
    onError: (_err, _vars, context) => {
      if (context?.previous) {
        qc.setQueryData(queryKey, context.previous);
      }
    },
    onSettled: () => {
      qc.invalidateQueries({ queryKey });
    },
  });

  const toggleFavorite = (buildId: string) => {
    const isFav = favoritesSet.has(buildId);
    return toggleFavoriteMutation.mutateAsync({ buildId, makeFavorite: !isFav });
  };

  const addFavorite = (buildId: string) => {
    if (favoritesSet.has(buildId)) return Promise.resolve(favorites);
    return toggleFavoriteMutation.mutateAsync({ buildId, makeFavorite: true });
  };

  const removeFavorite = (buildId: string) => {
    if (!favoritesSet.has(buildId)) return Promise.resolve(favorites);
    return toggleFavoriteMutation.mutateAsync({ buildId, makeFavorite: false });
  };

  return {
    favorites,
    favoritesSet,
    isFavorite: (id: string) => favoritesSet.has(id),
    toggleFavorite,
    addFavorite,
    removeFavorite,
    isLoading: toggleFavoriteMutation.isPending || isLoadingFavorites,
  };
}
