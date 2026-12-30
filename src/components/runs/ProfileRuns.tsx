// ─────────────────────────────────────────────────────────────
// ProfileRuns — a hunter's speed runs on their profile: their place on every
// board they are on, best places first. Each one opens the run on its board.
// ─────────────────────────────────────────────────────────────
import { Link } from '../../i18n/router';
import { useRunAdventurers, useRunBoards, useRunRanks, useRuns } from '../../hooks/useRuns';
import { boardLabel, boardMonsters, boardPeriod, formatTime, ordinal, runPath, runSquads } from '../../lib/runs';
import { AdventurerIcon, Place, ResultBadge } from './parts';
import { useT } from '../../i18n/useT';

/** The hunter's runs with their board and place, best place first */
export function useProfileRuns(authorId: string) {
  const runs = useRuns({ authorId });
  const boards = useRunBoards();
  const ranks = useRunRanks(authorId);
  const list = (runs.data ?? [])
    .flatMap((run) => {
      const board = boards.data?.open.find((b) => b.id === run.board_id);
      const rank = ranks.data?.get(run.id);
      return board && rank ? [{ run, board, rank }] : [];
    })
    .sort((a, b) => a.rank.place - b.rank.place || b.rank.hunters - a.rank.hunters || b.board.starts_at.localeCompare(a.board.starts_at));
  return {
    list,
    isLoading: runs.isLoading || boards.isLoading || ranks.isLoading,
    isError: runs.isError || boards.isError || ranks.isError,
  };
}

export type ProfileRun = ReturnType<typeof useProfileRuns>['list'][number];

/** Medals for the top of the profile: how many 1st, 2nd and 3rd places */
export function RunMedals({ list }: { list: ProfileRun[] }) {
  const t = useT();
  const counts = [1, 2, 3].map((p) => list.filter((r) => r.rank.place === p).length);
  if (!counts.some(Boolean)) return null;
  return (
    <ul className="flex items-center gap-3" aria-label={t('Speed run medals')}>
      {counts.map((n, i) =>
        n ? (
          <li key={i} className="flex items-center gap-1.5 text-sm font-bold text-white" title={t('{value} place on {n} {value2}', { value: ordinal(i + 1), n, value2: n === 1 ? 'board' : 'boards' })}>
            <Place place={i + 1} size={26} />
            <span aria-hidden="true">×{n}</span>
            <span className="sr-only">{t(ordinal(i + 1))}{' '}{t('place on')}{' '}{n} {n === 1 ? 'board' : 'boards'}</span>
          </li>
        ) : null
      )}
    </ul>
  );
}

export default function ProfileRuns({ list }: { list: ProfileRun[] }) {
  const t = useT();
  const adventurers = useRunAdventurers();
  return (
    <ul className="grid grid-cols-1 gap-2 md:grid-cols-2">
      {list.map(({ run, board, rank }) => (
        <li key={run.id}>
          <Link to={runPath(run)} className="mho-panel mho-panel-interactive flex items-center gap-3 p-3">
            <Place place={rank.place} size={40} />
            {board.monster?.icon && <img src={board.monster.icon} alt="" loading="lazy" className="h-11 w-11 shrink-0 object-contain" />}
            <span className="min-w-0 flex-1">
              <span className="block truncate text-sm font-semibold text-white">{t(boardMonsters(board))}</span>
              <span className="block truncate text-xs text-mh-slate-300">
                {t(boardLabel(board))}{run.co_op ? t(', co-op') : ''}
              </span>
              <span className="block truncate text-xs text-mh-slate-400">
                {t(boardPeriod(board))} · {t(ordinal(rank.place))}{' '}{t('of')}{' '}{rank.hunters}
              </span>
            </span>
            {runSquads(run).map((s, i) => (
              <AdventurerIcon key={i} adventurer={adventurers.get(s.members[0].adventurerId)} size={30} />
            ))}
            <span className="font-display text-lg font-bold tabular-nums text-white">{t(formatTime(run.time_ms))}</span>
            <ResultBadge board={board} run={run} />
          </Link>
        </li>
      ))}
    </ul>
  );
}
