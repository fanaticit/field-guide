// OvertakenNotice — says who has overtaken the hunter on the mode they are
// looking at. Showing it clears the dot for that mode; the notice stays until
// they close it or leave the mode. Use the mode as its key.
import { useEffect, useState } from 'react';
import { Link } from '../../i18n/router';
import { X } from 'lucide-react';
import { useRivals, type Overtaken, type Rival } from '../../hooks/useOvertaken';
import { useRunsSeenStore } from '../../store/runsSeenStore';
import { boardName, type RunBoard, type RunMode } from '../../lib/runs';
import { ReminderDot, resultText } from './parts';
import { useT } from '../../i18n/useT';

/** The rival and the hunter's own run, so a notice goes once the hunter does better */
const noticeId = (o: Overtaken, r: Rival) => `${r.key}|${o.mine.created_at}`;
const capital = (s: string) => s[0].toUpperCase() + s.slice(1);

export default function OvertakenNotice({ mode, boards }: { mode: RunMode; boards: RunBoard[] }) {
  const t = useT();
  const { data } = useRivals();
  const setSeen = useRunsSeenStore((s) => s.setSeen);
  const [shown, setShown] = useState<string[]>([]);

  useEffect(() => {
    if (!data) return;
    const here = data.filter((o) => o.mode === mode);
    const { seen } = useRunsSeenStore.getState();
    const fresh = here.flatMap((o) => o.rivals.filter((r) => r.passed && seen[r.key] !== o.mine.created_at).map((r) => noticeId(o, r)));
    if (fresh.length) setShown((s) => [...new Set([...s, ...fresh])]);
    // Everyone ahead counts as seen, so a rival who was already in front isn't news when they improve
    setSeen(mode, Object.fromEntries(here.flatMap((o) => o.rivals.map((r) => [r.key, o.mine.created_at]))));
  }, [data, mode, setSeen]);

  const notices = (data ?? []).flatMap((o) => {
    const rivals = o.rivals.filter((r) => shown.includes(noticeId(o, r)));
    const board = boards.find((b) => b.id === o.mine.board_id);
    return rivals.length && board ? [{ ...o, rivals, board }] : [];
  });
  if (!notices.length) return null;

  return (
    <div role="status" className="mho-panel flex items-start gap-3 p-3 text-sm text-mh-slate-200 sm:px-4">
      <ReminderDot className="mt-0.5 shrink-0" />
      <ul className="flex min-w-0 flex-1 flex-col gap-1.5">
        {notices.map(({ mine, rivals, board }) => {
          const { best } = rivals[0];
          const others = rivals.length - 1;
          return (
            <li key={`${board.id}|${mine.co_op}`}>
              <Link to={`/profile/${best.author_id}`} className="font-semibold text-white hover:underline">{t(best.author?.username ?? t('A hunter'))}</Link>
              {others ? t(' and {others} {value} have', { others, value: others === 1 ? 'other' : 'others' }) : t(' has')}{' '}{t('overtaken you in')}{' '}
              <Link to={`/speed-runs?board=${board.id}${mine.co_op ? '&coop=1' : ''}`} replace preventScrollReset className="font-semibold text-[var(--theme-accent)] hover:underline">
                {t(boardName(board, mine.co_op))}
              </Link>
              . {t(capital(resultText(best, board)))}{' '}{t('beats your')}{' '}{t(resultText(mine, board))}.
            </li>
          );
        })}
      </ul>
      <button type="button" aria-label={t('Close')} onClick={() => setShown([])} className="-m-1 shrink-0 rounded p-1 text-mh-slate-400 hover:text-white">
        <X size={16} />
      </button>
    </div>
  );
}
