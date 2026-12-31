// ─────────────────────────────────────────────────────────────
// EventList — the other limited-time events with who came 1st, so past events
// stay easy to find. Each card opens that event's board.
// ─────────────────────────────────────────────────────────────
import { Link } from 'react-router';
import { recordKey, useBoardRecords, type BoardRecord } from '../../hooks/useRuns';
import { boardMonsters, boardPeriod, formatTime, hasCoOp, isLive, weekLabel, type RunBoard } from '../../lib/runs';
import EventArt from './EventArt';
import { ResultBadge } from './parts';

export default function EventList({ events }: { events: RunBoard[] }) {
  const { data: records } = useBoardRecords(events.map((b) => b.id));
  if (!events.length) return null;

  return (
    <section aria-label="Other events" className="mt-2 flex flex-col gap-2">
      <h2 className="font-display text-base font-bold text-white">{events.some(isLive) ? 'Other events' : 'Previous events'}</h2>
      <ul className="grid grid-cols-1 gap-2 md:grid-cols-2">
        {events.map((b) => {
          const ranked = (hasCoOp(b) ? [false, true] : [false]).flatMap((coOp): BoardRecord[] => {
            const record = records?.get(recordKey(b.id, coOp));
            return record ? [record] : [];
          });
          // An event with only co-op runs opens on those
          const coOpOnly = ranked.length === 1 && ranked[0].co_op;
          return (
            <li key={b.id} data-event={b.id} className="mho-panel mho-panel-interactive relative isolate flex min-h-24 items-start gap-3 overflow-hidden p-3">
              <EventArt board={b} faint />
              {b.monster?.icon && <img src={b.monster.icon} alt="" loading="lazy" className="h-12 w-12 shrink-0 object-contain" />}
              <div className="min-w-0 flex-1">
                {/* The link covers the card; hunters' names stay links of their own */}
                <Link to={`/speed-runs?board=${b.id}${coOpOnly ? '&coop=1' : ''}`} className="block text-sm font-semibold text-white after:absolute after:inset-0 after:content-['']">
                  {boardPeriod(b)}
                </Link>
                <p className="text-xs text-mh-slate-300">
                  {boardMonsters(b)}, {weekLabel(b)}{isLive(b) ? ' (now)' : ''}
                </p>
                {ranked.map((r) => (
                  <p key={String(r.co_op)} className="mt-1.5 flex items-center gap-2 text-xs text-mh-slate-300">
                    <span className="min-w-0 flex-1 truncate">
                      1st{hasCoOp(b) ? (r.co_op ? ' co-op' : ' solo') : ''}:{' '}
                      <Link to={`/profile/${r.author_id}`} className="relative z-10 font-semibold text-mh-slate-100 hover:text-white hover:underline">
                        {r.author?.username ?? 'Unknown hunter'}
                      </Link>
                    </span>
                    <span className="font-display text-sm font-bold tabular-nums text-white">{formatTime(r.time_ms)}</span>
                    <ResultBadge board={b} run={r} />
                  </p>
                ))}
                {records && !ranked.length && <p className="mt-1.5 text-xs text-mh-slate-400">1st place is open</p>}
              </div>
            </li>
          );
        })}
      </ul>
    </section>
  );
}
