// ─────────────────────────────────────────────────────────────
// RunSpotlight — the home page's panel for speed runs: the limited-time event
// while one is running, or else this week's Arena. Part of the page, so there is
// nothing to close.
// ─────────────────────────────────────────────────────────────
import { Link } from 'react-router';
import { recordKey, useBoardRecords, useFeaturedBoards } from '../../hooks/useRuns';
import { addRunPath, boardMonsters, boardPeriod, boardPath, hasCoOp, timeLeft } from '../../lib/runs';
import { useUIStore } from '../../store/uiStore';
import EventArt from './EventArt';
import { MonsterName, resultText } from './parts';

export default function RunSpotlight() {
  const theme = useUIStore((s) => s.getThemeForPath('/speed-runs'));
  const { data } = useFeaturedBoards(true);
  const board = data?.event ?? data?.arena;
  const { data: records } = useBoardRecords(board ? [board.id] : []);
  if (!board) return null;
  const event = board.mode === 'event';
  const best = records?.get(recordKey(board.id, false)) ?? records?.get(recordKey(board.id, true));

  return (
    <section data-rarity-theme={theme} aria-labelledby="run-spotlight-title" className="section-theme mho-panel relative isolate overflow-hidden p-4 sm:p-6">
      <EventArt board={board} />
      <div className="flex max-w-xl flex-col items-start gap-3">
        <div>
          <h2 id="run-spotlight-title" className="font-display text-xl font-bold text-white sm:text-2xl">
            {event ? boardPeriod(board) : 'This week’s Arena'}
          </h2>
          <p className="text-sm text-mh-slate-200">
            {event ? `Limited-time event, ${hasCoOp(board) ? 'solo or co-op' : 'solo only'}` : 'Speed runs, Solo'}. {timeLeft(board)}.
          </p>
        </div>
        <MonsterName monster={board.monster} />
        <p className="text-sm text-mh-slate-100">
          {best ? (
            <>
              <Link to={`/profile/${best.author_id}`} className="font-semibold text-white hover:underline">{best.author?.username ?? 'A hunter'}</Link>
              {' '}is 1st with {resultText(best, board)}. Can you beat it?
            </>
          ) : records ? (
            `Nobody has added a run against ${boardMonsters(board)} yet, so 1st place is open.`
          ) : (
            'Watch the fastest hunts and add your own.'
          )}
        </p>
        <div className="flex flex-wrap items-center gap-3">
          <Link to={addRunPath(board)} className="btn-mho-gold !px-4 !py-2 !text-sm">Add your run</Link>
          <Link to={boardPath(board)} className="px-1 py-2 text-sm font-semibold text-[var(--theme-accent)] hover:underline">
            {best ? 'Watch the runs' : 'See the board'}
          </Link>
        </div>
      </div>
    </section>
  );
}
