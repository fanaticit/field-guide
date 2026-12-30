// ─────────────────────────────────────────────────────────────
// useOvertaken — who has overtaken the signed-in hunter on the speed run boards.
// A rival has overtaken them if every run that beats the hunter's best was added
// after it: a run's date changes only when its result does (runs_check). Rivals
// who were already ahead don't count.
// ─────────────────────────────────────────────────────────────
import { useMemo } from 'react';
import { useQuery } from '@tanstack/react-query';
import { supabase } from '../lib/supabase';
import { useAuthStore } from '../store/authStore';
import { useRunNotifications } from './useRunNotifications';
import { useRunsSeenStore } from '../store/runsSeenStore';
import { compareResults, type Run, type RunMode } from '../lib/runs';

type RunResult = Pick<Run, 'board_id' | 'co_op' | 'author_id' | 'time_ms' | 'difficulty' | 'modifiers' | 'created_at'>;
type MyRun = RunResult & { run_boards: { mode: RunMode } };
type RivalRun = RunResult & { author: { username: string } | null };

export interface Rival {
  /** For runsSeenStore */
  key: string;
  best: RivalRun;
  /** They were behind when the hunter added their run */
  passed: boolean;
}

/** One board (solo or co-op) where somebody is ahead of the hunter */
export interface Overtaken {
  mode: RunMode;
  mine: MyRun;
  /** Best first */
  rivals: Rival[];
}

const RESULT_COLUMNS = 'board_id, co_op, author_id, time_ms, difficulty, modifiers, created_at';
const boardKey = (r: RunResult) => `${r.board_id}|${r.co_op}`;

function findRivals(myRuns: MyRun[], others: RivalRun[]): Overtaken[] {
  const myBest = new Map<string, MyRun>();
  for (const r of myRuns) {
    const best = myBest.get(boardKey(r));
    if (!best || compareResults(r, best) < 0) myBest.set(boardKey(r), r);
  }
  return [...myBest].flatMap(([board, mine]) => {
    const mode = mine.run_boards.mode;
    const rivals = new Map<string, Rival>();
    const ahead = others.filter((r) => boardKey(r) === board && compareResults(r, mine) < 0).sort(compareResults);
    for (const run of ahead) {
      const after = Date.parse(run.created_at) > Date.parse(mine.created_at);
      const rival = rivals.get(run.author_id);
      if (rival) rival.passed &&= after;
      else rivals.set(run.author_id, { key: `${mode}|${board}|${run.author_id}`, best: run, passed: after });
    }
    return rivals.size ? [{ mode, mine, rivals: [...rivals.values()] }] : [];
  });
}

/** Every board where somebody is ahead of the signed-in hunter. Nothing if they turned speed run notifications off. */
export function useRivals() {
  const notify = useRunNotifications();
  const signedIn = useAuthStore((s) => s.user?.id);
  const userId = notify ? signedIn : undefined;
  return useQuery({
    queryKey: ['runs', 'rivals', userId],
    enabled: Boolean(userId),
    queryFn: async () => {
      const mine = await supabase
        .from('runs')
        .select(`${RESULT_COLUMNS}, run_boards!inner(mode)`)
        .eq('author_id', userId!)
        .eq('hidden', false)
        .gt('run_boards.visible_until', new Date().toISOString()); // admins can also read boards that are off the site
      if (mine.error) throw mine.error;
      const myRuns = mine.data as unknown as MyRun[];
      if (!myRuns.length) return [];
      const others = await supabase
        .from('runs')
        .select(`${RESULT_COLUMNS}, author:profiles!runs_author_id_fkey(username)`)
        .in('board_id', [...new Set(myRuns.map((r) => r.board_id))])
        .neq('author_id', userId!)
        .eq('hidden', false)
        .order('created_at', { ascending: false })
        .limit(1000);
      if (others.error) throw others.error;
      return findRivals(myRuns, others.data as unknown as RivalRun[]);
    },
    staleTime: 1000 * 60,
    refetchInterval: 1000 * 60 * 5,
    refetchOnWindowFocus: true,
  });
}

/** Modes where the hunter has been overtaken and hasn't looked since */
export function useOvertakenModes(): Set<RunMode> {
  const { data } = useRivals();
  const seen = useRunsSeenStore((s) => s.seen);
  return useMemo(
    () => new Set((data ?? []).filter((o) => o.rivals.some((r) => r.passed && seen[r.key] !== o.mine.created_at)).map((o) => o.mode)),
    [data, seen]
  );
}
