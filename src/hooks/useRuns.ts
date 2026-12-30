// ─────────────────────────────────────────────────────────────
// useRuns — speed run boards and runs (/speed-runs and hunter profiles).
// The database only returns boards that have opened and are still kept, and
// the runs on them. See supabase/migrations/20261225000003_speed_runs.sql.
// ─────────────────────────────────────────────────────────────
import { useMemo } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { supabase } from '../lib/supabase';
import { useAuthStore } from '../store/authStore';
import { resolveAdventurerMedia } from '../data/schemas/adventurer';
import { isHunt, MODES, type BoardMonster, type Run, type RunBoard, type RunControls } from '../lib/runs';

const RUN_COLUMNS = `
  id, board_id, author_id, time_ms, video_url, adventurer_id, support_1_id, support_2_id, support_3_id,
  s2_adventurer_id, s2_support_1_id, s2_support_2_id, s2_support_3_id, armour, s2_armour,
  difficulty, modifiers, co_op, controls, hunting_power, tips, hidden, created_at,
  author:profiles!runs_author_id_fkey(username, profile_image_at),
  build:mho_builds!runs_build_id_fkey(id, title),
  support_1_build:mho_builds!runs_support_1_build_id_fkey(id, title),
  support_2_build:mho_builds!runs_support_2_build_id_fkey(id, title),
  support_3_build:mho_builds!runs_support_3_build_id_fkey(id, title),
  s2_build:mho_builds!runs_s2_build_id_fkey(id, title),
  s2_support_1_build:mho_builds!runs_s2_support_1_build_id_fkey(id, title),
  s2_support_2_build:mho_builds!runs_s2_support_2_build_id_fkey(id, title),
  s2_support_3_build:mho_builds!runs_s2_support_3_build_id_fkey(id, title)
`;

const MONSTER_COLUMNS = 'name, icon, weaknesses, is_spoiler, sort_order';

/** Adds the second fight's monster to Monster Challenge boards (the table has no link the API could follow) */
export async function withSecondMonsters<T extends { monster_2_id: string | null }>(boards: T[]): Promise<(T & { monster_2: BoardMonster | null })[]> {
  const ids = [...new Set(boards.flatMap((b) => b.monster_2_id ?? []))];
  const found = new Map<string, BoardMonster>();
  if (ids.length) {
    const { data, error } = await supabase.from('monsters').select(`id, ${MONSTER_COLUMNS}`).in('id', ids);
    if (error) throw error;
    for (const m of data as unknown as (BoardMonster & { id: string })[]) found.set(m.id, m);
  }
  return boards.map((b) => ({ ...b, monster_2: (b.monster_2_id && found.get(b.monster_2_id)) || null }));
}

/** The database shows weekly boards 7 days early and Monster Challenge cycles, which last longer, 21 days early */
const PREVIEW_DAYS = 21;

/**
 * Boards that have started and are still kept, newest first, and each mode's
 * next week, cycle, season or event once it can be seen. A hunt whose monster is marked
 * as a spoiler isn't in the game yet, so it is left out until that is cleared.
 */
export function useRunBoards() {
  return useQuery({
    queryKey: ['run_boards'],
    queryFn: async () => {
      // Admins are also sent later and expired boards, for the admin panel
      const now = Date.now();
      const { data, error } = await supabase
        .from('run_boards')
        .select(
          // Every column, so the page also works while the ones for events (title, max_level) aren't there yet
          `*, monster:monsters(${MONSTER_COLUMNS})`
        )
        .lte('starts_at', new Date(now + PREVIEW_DAYS * 86_400_000).toISOString())
        .gt('visible_until', new Date(now).toISOString())
        .order('starts_at', { ascending: false });
      if (error) throw error;
      const type = (b: Pick<RunBoard, 'mode' | 'variant'>) => MODES[b.mode]?.variants.findIndex((v) => v.id === b.variant) ?? -1;
      // Modes and types the site doesn't cover are left out
      const boards: RunBoard[] = (await withSecondMonsters(data as unknown as Omit<RunBoard, 'monster_2'>[])).filter(
        (b) => type(b) >= 0 && !(isHunt(b.mode) && b.monster?.is_spoiler)
      );
      const order = (b: RunBoard) => b.monster?.sort_order ?? 0;
      boards.sort((a, b) => b.starts_at.localeCompare(a.starts_at) || type(a) - type(b) || order(a) - order(b));
      const started = (b: RunBoard) => Date.parse(b.starts_at) <= now;
      const coming = boards.filter((b) => !started(b));
      const isNext = (b: RunBoard) => !coming.some((x) => x.mode === b.mode && x.starts_at < b.starts_at);
      return { open: boards.filter(started), next: coming.filter(isNext) };
    },
    staleTime: 1000 * 60 * 5,
  });
}

/** Runs on one board, or by one hunter */
export function useRuns(by: { boardId?: string; authorId?: string }) {
  const { boardId, authorId } = by;
  return useQuery({
    queryKey: ['runs', boardId ?? null, authorId ?? null],
    enabled: Boolean(boardId || authorId),
    queryFn: async () => {
      let query = supabase.from('runs').select(RUN_COLUMNS);
      if (boardId) query = query.eq('board_id', boardId);
      if (authorId) query = query.eq('author_id', authorId);
      const { data, error } = await query.order('time_ms').limit(1000);
      if (error) throw error;
      return data as unknown as Run[];
    },
  });
}

/**
 * The boards that got a run most recently, newest first. It is asked for again on
 * each visit, but not while the page is open, so a new run can't change the board
 * a visitor is reading.
 */
export function useLatestRuns(enabled: boolean) {
  return useQuery({
    queryKey: ['runs', 'latest'],
    enabled,
    queryFn: async () => {
      const { data, error } = await supabase
        .from('runs')
        .select('board_id, co_op')
        .eq('hidden', false)
        .order('created_at', { ascending: false })
        .limit(20);
      if (error) throw error;
      return data as Pick<Run, 'board_id' | 'co_op'>[];
    },
    staleTime: 0,
    gcTime: 0,
    refetchOnWindowFocus: false,
    refetchOnReconnect: false,
  });
}

/** What to point visitors to: the limited-time event that is running, and this week's Arena Solo */
export function useFeaturedBoards(enabled: boolean) {
  return useQuery({
    queryKey: ['run_boards', 'featured'],
    enabled,
    queryFn: async () => {
      const now = new Date().toISOString();
      const { data, error } = await supabase
        .from('run_boards')
        .select(`*, monster:monsters(${MONSTER_COLUMNS})`)
        .in('mode', ['event', 'arena'])
        .lte('starts_at', now)
        .gt('ends_at', now)
        .order('starts_at', { ascending: false });
      if (error) throw error;
      const boards = data as unknown as RunBoard[];
      return {
        event: boards.find((b) => b.mode === 'event') ?? null,
        arena: boards.find((b) => b.mode === 'arena' && b.variant === 'solo') ?? null,
      };
    },
    staleTime: 1000 * 60 * 30,
  });
}

/** Whether a hunter has added a run to a board, hidden ones included */
export function useHasRun(boardId: string | undefined, authorId: string | undefined) {
  return useQuery({
    queryKey: ['runs', 'has', boardId ?? null, authorId ?? null],
    enabled: Boolean(boardId && authorId),
    queryFn: async () => {
      const { data, error } = await supabase.from('runs').select('id').eq('board_id', boardId!).eq('author_id', authorId!).limit(1);
      if (error) throw error;
      return data.length > 0;
    },
  });
}

export interface RunRank {
  run_id: string;
  place: number;
  hunters: number;
}

/** A hunter's place on every board they are on, by run ID (only their best run on a board has one) */
export function useRunRanks(authorId: string) {
  return useQuery({
    queryKey: ['runs', 'ranks', authorId],
    queryFn: async () => {
      const { data, error } = await supabase.from('run_ranks').select('run_id, place, hunters').eq('author_id', authorId);
      if (error) throw error;
      return new Map((data as RunRank[]).map((r) => [r.run_id, r]));
    },
  });
}

export interface BoardRecord {
  board_id: string;
  co_op: boolean;
  time_ms: number;
  difficulty: number;
  modifiers: number;
  author_id: string;
  author: { username: string } | null;
}

/** Who is 1st on each of these boards, by board ID and co-op */
export function useBoardRecords(boardIds: string[]) {
  return useQuery({
    queryKey: ['runs', 'records', boardIds],
    enabled: boardIds.length > 0,
    queryFn: async () => {
      const first = await supabase.from('run_ranks').select('run_id').eq('place', 1).in('board_id', boardIds);
      if (first.error) throw first.error;
      if (!first.data.length) return new Map<string, BoardRecord>();
      const { data, error } = await supabase
        .from('runs')
        .select('board_id, co_op, time_ms, difficulty, modifiers, author_id, author:profiles!runs_author_id_fkey(username)')
        .in('id', first.data.map((r) => r.run_id))
        .order('created_at', { ascending: false }); // of two equal results, the first one posted is kept
      if (error) throw error;
      return new Map((data as unknown as BoardRecord[]).map((r) => [recordKey(r.board_id, r.co_op), r]));
    },
  });
}

export const recordKey = (boardId: string, coOp: boolean) => `${boardId}|${coOp}`;

export interface RunAdventurer {
  id: string;
  name: string;
  image: string | null;
  is_spoiler: boolean;
}

/** Adventurers by ID, with the Fated Adventurer shown as the visitor's own choice */
export function useRunAdventurers() {
  const gender = useAuthStore((s) => s.profile?.equipment_gender ?? 'male');
  const { data } = useQuery({
    queryKey: ['run_adventurers'],
    queryFn: async () => {
      const { data, error } = await supabase
        .from('adventurers')
        .select('id, name, image, is_spoiler')
        .eq('is_active', true)
        .order('name');
      if (error) throw error;
      return data as RunAdventurer[];
    },
    staleTime: 1000 * 60 * 30,
  });
  return useMemo(() => new Map((data ?? []).map((a) => [a.id, resolveAdventurerMedia(a, gender) ?? a])), [data, gender]);
}

export interface BuildOption {
  id: string;
  title: string;
  adventurer_id: string | null;
  author_id: string | null;
  author: { username: string } | null;
}

/** Published builds, light enough for a picker. The key starts with the build list's, so sharing a build refreshes both. */
export function useBuildOptions(enabled: boolean) {
  return useQuery({
    queryKey: ['mho_builds_list', 'options'],
    enabled,
    queryFn: async () => {
      const { data, error } = await supabase
        .from('mho_builds')
        .select('id, title, adventurer_id, author_id, author:profiles(username)')
        .eq('is_published', true)
        .order('upvotes', { ascending: false });
      if (error) throw error;
      return data as unknown as BuildOption[];
    },
  });
}

type SquadInput = Pick<
  Run,
  | 'adventurer_id' | 'armour' | 'support_1_id' | 'support_2_id' | 'support_3_id'
  | 's2_adventurer_id' | 's2_armour' | 's2_support_1_id' | 's2_support_2_id' | 's2_support_3_id'
> &
  Record<
    | 'build_id' | 'support_1_build_id' | 'support_2_build_id' | 'support_3_build_id'
    | 's2_build_id' | 's2_support_1_build_id' | 's2_support_2_build_id' | 's2_support_3_build_id',
    string | null
  >;

export interface RunInput extends SquadInput {
  board_id: string;
  time_ms: number;
  difficulty: number;
  modifiers: number;
  video_url: string;
  co_op: boolean;
  controls: RunControls | null;
  hunting_power: number | null;
  tips: string | null;
}

/** Add, change, delete or (admins) hide a run */
export function useRunActions() {
  const user = useAuthStore((s) => s.user);
  const qc = useQueryClient();
  const onSuccess = () => qc.invalidateQueries({ queryKey: ['runs'] });

  /** With an `id` that run is changed; without one it is added */
  const save = useMutation({
    mutationFn: async ({ id, input }: { id?: string; input: RunInput }) => {
      if (!user) throw new Error('Sign in to add a run.');
      const { data, error } = id
        ? await supabase.from('runs').update(input).eq('id', id).select('id')
        : await supabase.from('runs').insert({ ...input, author_id: user.id }).select('id');
      if (error?.code === '23505') {
        throw new Error('You already have a run here with that adventurer. Edit that run instead.');
      }
      if (error) throw new Error(`The run couldn’t be saved. ${error.message}`);
      if (!data?.length) throw new Error('The run couldn’t be saved. It may have been removed by an admin.');
      return data[0].id as string;
    },
    onSuccess,
  });

  const remove = useMutation({
    mutationFn: async (id: string) => {
      const { error } = await supabase.from('runs').delete().eq('id', id);
      if (error) throw error;
    },
    onSuccess,
  });

  const setHidden = useMutation({
    mutationFn: async ({ id, hidden }: { id: string; hidden: boolean }) => {
      const { error } = await supabase.from('runs').update({ hidden }).eq('id', id);
      if (error) throw error;
    },
    onSuccess,
  });

  return { save, remove, setHidden };
}
