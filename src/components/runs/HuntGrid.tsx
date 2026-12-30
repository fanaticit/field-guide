// ─────────────────────────────────────────────────────────────
// HuntGrid — every Extreme Free Hunt with its fastest time, so hunters can see
// at a glance which ones are still open. Each card opens that hunt's board.
// ─────────────────────────────────────────────────────────────
import { Link } from '../../i18n/router';
import { recordKey, useBoardRecords } from '../../hooks/useRuns';
import { formatTime, MODES, type RunBoard } from '../../lib/runs';
import { GradeBadge } from './parts';
import { useT } from '../../i18n/useT';

export default function HuntGrid({ boards, coOp }: { boards: RunBoard[]; coOp: boolean }) {
  const t = useT();
  const { data: records, isLoading, isError } = useBoardRecords(boards.map((b) => b.id));
  const taken = boards.filter((b) => records?.has(recordKey(b.id, coOp))).length;

  return (
    <>
      <p role="status" className="text-sm text-mh-slate-300">
        {isError
          ? t('The fastest times couldn’t be loaded. Refresh the page to try again.')
          : isLoading
            ? t('Loading the fastest times…')
            : taken === boards.length
              ? t('Every hunt has a {value} time. Pick one to beat it.', { value: coOp ? 'co-op' : 'solo' })
              : t('{value} of {count} hunts have no {value2} time yet, so 1st place is open.', { value: boards.length - taken, count: boards.length, value2: coOp ? 'co-op' : 'solo' })}
      </p>
      {MODES.extreme.variants.map((level) => {
        const list = boards.filter((b) => b.variant === level.id);
        if (!list.length) return null;
        return (
          <section key={level.id} aria-label={t(level.label)} className="flex flex-col gap-2">
            <h2 className="font-display text-base font-bold text-white">{t(level.label)}</h2>
            <ul className="grid grid-cols-1 gap-2 sm:grid-cols-2 lg:grid-cols-3">
              {list.map((b) => {
                const record = records?.get(recordKey(b.id, coOp));
                return (
                  <li key={b.id} data-hunt={b.id} className="mho-panel mho-panel-interactive relative flex items-center gap-3 p-3">
                    {b.monster?.icon && <img src={b.monster.icon} alt="" loading="lazy" className="h-12 w-12 shrink-0 object-contain" />}
                    <span className="min-w-0 flex-1">
                      {/* The link covers the card; the hunter's name stays a link of its own */}
                      <Link
                        to={`/speed-runs?board=${b.id}${coOp ? '&coop=1' : ''}`}
                        className="block truncate text-sm font-semibold text-white after:absolute after:inset-0 after:content-['']"
                      >
                        {t(b.monster?.name ?? t('Unknown monster'))}
                      </Link>
                      {record ? (
                        <Link to={`/profile/${record.author_id}`} className="relative z-10 block w-fit max-w-full truncate text-xs text-mh-slate-300 hover:text-white hover:underline">
                          {t(record.author?.username ?? t('Unknown hunter'))}
                        </Link>
                      ) : (
                        records && <span className="block text-xs text-mh-slate-400">{t('1st place is open')}</span>
                      )}
                    </span>
                    {record && (
                      <>
                        <span className="font-display text-base font-bold tabular-nums text-white">{t(formatTime(record.time_ms))}</span>
                        <GradeBadge board={b} ms={record.time_ms} />
                      </>
                    )}
                  </li>
                );
              })}
            </ul>
          </section>
        );
      })}
    </>
  );
}
