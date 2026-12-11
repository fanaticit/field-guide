// Admin → Polls: the site star rating (site_ratings). Written feedback from
// people who rated under 5 stars is in Admin → Feedback, titled "Site rating N/5: …".
import { useMemo } from 'react';
import { Star } from 'lucide-react';
import { useAllSiteRatings } from '../../../hooks/useSiteRating';
import { MIN_PUBLIC_RATINGS } from '../../../lib/siteRating';

export default function SiteRatingPanel() {
  const { data: rows = [], isLoading, error } = useAllSiteRatings();

  const stats = useMemo(() => {
    const counts = [0, 0, 0, 0, 0, 0];
    for (const r of rows) counts[r.rating] += 1;
    const total = rows.length;
    const avg = total ? rows.reduce((a, r) => a + r.rating, 0) / total : null;
    const weekAgo = Date.now() - 7 * 24 * 3600 * 1000;
    const recent = rows.filter((r) => Date.parse(r.updated_at) >= weekAgo);
    const recentAvg = recent.length ? recent.reduce((a, r) => a + r.rating, 0) / recent.length : null;
    const changed = rows.filter((r) => r.updated_at !== r.created_at).length;
    return { counts, total, avg, recent: recent.length, recentAvg, changed, loggedIn: rows.filter((r) => r.user_id).length };
  }, [rows]);

  return (
    <section className="mho-panel space-y-3 p-4">
      <div className="flex flex-wrap items-start justify-between gap-2">
        <div>
          <h3 className="flex items-center gap-1.5 text-sm font-bold text-white">
            <Star size={15} className="fill-mh-gold-400 text-mh-gold-400" /> Site rating
          </h3>
          <p className="mt-0.5 text-[11px] text-mh-slate-500">
            Footer stars on every page. Feedback from ratings under 5 stars is in the Feedback tab (“Site rating N/5”).
          </p>
        </div>
        <span className="rounded-full border border-white/10 bg-white/5 px-2 py-0.5 text-[10px] font-bold uppercase tracking-wider text-mh-slate-300">
          {stats.total >= MIN_PUBLIC_RATINGS ? 'Public' : `Hidden until ${MIN_PUBLIC_RATINGS} ratings`}
        </span>
      </div>

      {isLoading && <p className="text-xs text-mh-slate-400">Loading ratings…</p>}
      {error && <p className="text-xs text-red-300">Couldn’t load ratings: {(error as Error).message}</p>}

      <div className="flex flex-wrap items-end gap-6">
        <div>
          <div className="font-display text-3xl font-black text-white tabular-nums">{stats.avg ? stats.avg.toFixed(2) : '–'}</div>
          <div className="text-[11px] text-mh-slate-400">average of {stats.total} rating{stats.total === 1 ? '' : 's'}</div>
        </div>
        <div className="min-w-[200px] flex-1 space-y-1">
          {[5, 4, 3, 2, 1].map((n) => {
            const pct = stats.total ? Math.round((stats.counts[n] / stats.total) * 100) : 0;
            return (
              <div key={n} className="flex items-center gap-2 text-[11px] text-mh-slate-300">
                <span className="w-6 tabular-nums">{n}★</span>
                <div className="relative h-2 flex-1 overflow-hidden rounded-full bg-white/10">
                  <div className="absolute inset-y-0 left-0 rounded-full bg-mh-gold-400" style={{ width: `${pct}%` }} />
                </div>
                <span className="w-16 text-right tabular-nums">
                  {stats.counts[n]} · {pct}%
                </span>
              </div>
            );
          })}
        </div>
      </div>

      <p className="text-[11px] text-mh-slate-400">
        {stats.loggedIn} from logged-in users · {stats.recent} rated or changed in the last 7 days
        {stats.recentAvg !== null && <> (average {stats.recentAvg.toFixed(2)})</>} · {stats.changed} changed their rating
      </p>
      <p className="text-[11px] text-mh-slate-500">
        The home page shows the average and adds it to Google’s structured data at each deploy, once there are {MIN_PUBLIC_RATINGS}+ ratings.
      </p>
    </section>
  );
}
