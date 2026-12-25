// ─────────────────────────────────────────────────────────────
// useAdminRunBoards — every speed run board for the admin panel, including
// upcoming and expired ones (the database only sends those to admins), and the
// checks that say when more game data is needed.
// ─────────────────────────────────────────────────────────────
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { supabase } from '../lib/supabase';
import { boardLabel, weekLabel, VARIANTS, type RunBoard, type RunMode } from '../lib/runs';

export interface AdminBoard extends RunBoard {
  monster_id: string | null;
  visible_until: string;
  /** Changed by an admin: importing game data leaves it alone */
  locked: boolean;
  runs: { count: number }[];
}

/** The columns an admin can write */
export interface BoardInput {
  id: string;
  mode: RunMode;
  season: number;
  week: number | null;
  variant: string;
  monster_id: string | null;
  starts_at: string;
  ends_at: string;
  visible_until: string;
  s_ms: number;
  a_ms: number;
  b_ms: number;
  limit_ms: number;
  adventurer_ids: string[];
  note: string | null;
  locked: boolean;
}

export interface BoardMonster {
  id: string;
  name: string;
  icon: string | null;
  is_active: boolean;
  is_spoiler: boolean | null;
}

export function useAdminRunBoards() {
  return useQuery({
    queryKey: ['run_boards', 'admin'],
    queryFn: async () => {
      const { data, error } = await supabase
        .from('run_boards')
        .select('*, monster:monsters(name, icon), runs(count)')
        .order('starts_at')
        .order('variant');
      if (error) throw error;
      return data as unknown as AdminBoard[];
    },
  });
}

export function useBoardMonsters() {
  return useQuery({
    queryKey: ['run_boards', 'monsters'],
    queryFn: async () => {
      const { data, error } = await supabase.from('monsters').select('id, name, icon, is_active, is_spoiler').order('name');
      if (error) throw error;
      return data as BoardMonster[];
    },
    staleTime: 1000 * 60 * 30,
  });
}

export function useRunBoardActions() {
  const qc = useQueryClient();
  const onSuccess = () => {
    void qc.invalidateQueries({ queryKey: ['run_boards'] });
    void qc.invalidateQueries({ queryKey: ['runs'] });
  };
  const save = useMutation({
    mutationFn: async ({ input, isNew }: { input: BoardInput; isNew: boolean }) => {
      const { id, ...rest } = input;
      const { data, error } = isNew
        ? await supabase.from('run_boards').insert(input).select('id')
        : await supabase.from('run_boards').update(rest).eq('id', id).select('id');
      if (error?.code === '23505') throw new Error('That board already exists. Edit it instead.');
      if (error) throw new Error(`The board couldn’t be saved. ${error.message}`);
      if (!data?.length) throw new Error('The board couldn’t be saved. Only admins can change boards.');
    },
    onSuccess,
  });
  const remove = useMutation({
    mutationFn: async (id: string) => {
      const { error } = await supabase.from('run_boards').delete().eq('id', id);
      if (error) throw error;
    },
    onSuccess,
  });
  const moveSeasonEnd = useMutation({
    mutationFn: async ({ season, end }: { season: number; end: string }) => {
      const { data, error } = await supabase.rpc('move_run_season_end', { p_season: season, p_end: end });
      if (error) throw new Error(`The season couldn’t be moved. ${error.message}`);
      return data as number;
    },
    onSuccess,
  });
  return { save, remove, moveSeasonEnd };
}

const DAY = 86_400_000;
/** Warn this long before the boards run out */
const NOTICE_DAYS = 21;
const longDate = (t: string | number) =>
  new Date(t).toLocaleDateString('en-GB', { day: 'numeric', month: 'long', year: 'numeric', timeZone: 'UTC' });

/** Everything an admin should fix or load, most urgent first */
export function boardProblems(
  boards: AdminBoard[],
  adventurers: Map<string, { name: string; is_spoiler: boolean }>,
  monsters: BoardMonster[],
  now: number
): { boardId?: string; text: string }[] {
  const out: { boardId?: string; text: string }[] = [];
  const start = (b: RunBoard) => Date.parse(b.starts_at);
  const end = (b: RunBoard) => Date.parse(b.ends_at);

  for (const mode of ['arena', 'apex'] as const) {
    const name = mode === 'arena' ? 'Arena' : 'Apex Challenge';
    const mine = boards.filter((b) => b.mode === mode);
    const last = Math.max(...mine.map(end));
    if (!mine.some((b) => start(b) <= now && now < end(b))) {
      out.push({ text: `No ${name} board is running now.` });
    }
    if (mine.length && last > now && last - now < NOTICE_DAYS * DAY) {
      out.push({ text: `${name} boards run out on ${longDate(last)}. Load the next ${mode === 'arena' ? 'weeks' : 'season'}.` });
    }
    // Each week or season needs all its boards, and has to follow on from the one before
    const periods = [...new Set(mine.map((b) => (mode === 'arena' ? b.week : b.season)))]
      .map((p) => mine.filter((b) => (mode === 'arena' ? b.week : b.season) === p))
      .filter((p) => end(p[0]) > now)
      .sort((a, b) => start(a[0]) - start(b[0]));
    periods.forEach((p, i) => {
      const missing = VARIANTS[mode].filter((v) => !p.some((b) => b.variant === v.id)).map((v) => v.label);
      const when = mode === 'arena' ? weekLabel(p[0]) : `Season ${p[0].season}`;
      if (missing.length) out.push({ text: `${name}, ${when}: no ${missing.join(' or ')} board.` });
      const next = periods[i + 1];
      if (next && start(next[0]) !== end(p[0])) {
        out.push({ text: `${name}: ${start(next[0]) > end(p[0]) ? 'nothing is loaded between' : 'the dates overlap around'} ${longDate(end(p[0]))} and ${longDate(start(next[0]))}.` });
      }
    });
  }

  for (const b of boards.filter((b) => end(b) > now)) {
    const label = `${boardLabel(b)}, ${b.mode === 'arena' ? weekLabel(b) : `Season ${b.season}`}`;
    const monster = monsters.find((m) => m.id === b.monster_id);
    if (!b.monster_id) out.push({ boardId: b.id, text: `${label}: no monster is set.` });
    else if (monsters.length && (!monster?.is_active || monster.is_spoiler)) {
      out.push({ boardId: b.id, text: `${label}: ${monster?.name ?? b.monster_id} is ${monster?.is_active ? 'marked as a spoiler' : 'not active'} on the site.` });
    }
    if (b.mode === 'arena' && b.variant === 'solo') {
      if (b.adventurer_ids.length !== 3) out.push({ boardId: b.id, text: `${label}: has ${b.adventurer_ids.length} adventurers, not 3.` });
      for (const id of adventurers.size ? b.adventurer_ids : []) {
        const a = adventurers.get(id);
        if (!a) out.push({ boardId: b.id, text: `${label}: adventurer ${id} is not active on the site.` });
        else if (a.is_spoiler) out.push({ boardId: b.id, text: `${label}: ${a.name} is marked as a spoiler on the site.` });
      }
    }
  }
  return out;
}
