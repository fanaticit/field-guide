// ─────────────────────────────────────────────────────────────
// PatchCard — renders one data-driven patch (src/data/patches) on the
// /updates/ page. Same look as the hand-written 1.0.9.3 card.
// ─────────────────────────────────────────────────────────────
import type { ReactNode } from 'react';
import { Link } from '../../i18n/router';
import { ArrowRight, Award, CalendarClock, Clock, Coins, Eye, HeartPulse, Info, ListChecks, Sliders, Sparkles, Swords, Wrench } from 'lucide-react';
import type { PatchCardItem, PatchGroup, PatchIcon, PatchNotes, PatchRelease, PatchSection } from '../../data/patches/types';
import { useNow } from '../../hooks/useNow';
import { cn } from '../../lib/utils';
import PatchRating from './PatchRating';
import { patchDateLabel, releaseDateLabel } from '../../data/patches';
import { useT } from '../../i18n/useT';

const ICONS: Record<PatchIcon, { Icon: typeof Info; color: string; dot: string }> = {
  new: { Icon: Sparkles, color: 'text-mh-gold-400', dot: 'bg-mh-gold-400' },
  items: { Icon: Coins, color: 'text-mh-gold-400', dot: 'bg-mh-gold-400' },
  balance: { Icon: Swords, color: 'text-orange-400', dot: 'bg-orange-400' },
  health: { Icon: HeartPulse, color: 'text-rose-400', dot: 'bg-rose-400' },
  progression: { Icon: Award, color: 'text-sky-400', dot: 'bg-sky-400' },
  recruitment: { Icon: ListChecks, color: 'text-emerald-400', dot: 'bg-emerald-400' },
  content: { Icon: Sparkles, color: 'text-teal-400', dot: 'bg-teal-400' },
  fixes: { Icon: Wrench, color: 'text-purple-400', dot: 'bg-purple-400' },
  info: { Icon: Sliders, color: 'text-purple-400', dot: 'bg-purple-400' },
};

/** “Coming 3 Jan” until the start time, then “Out now”. */
function ReleaseChip({ at, now }: { at: string; now: number }) {
  const t = useT();
  const out = now >= Date.parse(at);
  return (
    <span
      className={cn(
        'inline-flex w-fit items-center gap-1 whitespace-nowrap rounded-full border px-2 py-0.5 text-[11px] font-bold',
        out ? 'border-emerald-500/40 bg-emerald-500/15 text-emerald-300' : 'border-orange-500/40 bg-orange-500/15 text-orange-200',
      )}
    >
      {out ? t('Out now') : <>{t('Coming')}{' '}<time dateTime={at}>{t(releaseDateLabel(at))}</time></>}
    </span>
  );
}

function Tile({ item, chip }: { item: PatchCardItem; chip?: ReactNode }) {
  const t = useT();
  const body = (
    <>
      <img src={item.icon} alt="" width={56} height={56} loading="lazy" className="h-14 w-14 shrink-0 object-contain" />
      <span className="min-w-0 flex-1 space-y-1">
        <span className={cn('block text-sm font-bold text-white', item.to && 'group-hover:text-mh-gold-300')}>{t(item.name)}</span>
        {chip}
        {item.detail && <span className="block text-[11px] leading-snug text-mh-slate-400">{t(item.detail)}</span>}
      </span>
    </>
  );
  const box = 'flex h-full items-center gap-3 rounded-xl border border-white/10 bg-mh-slate-900/75 p-3';
  return item.to ? (
    <Link to={item.to} className={cn(box, 'group hover:border-mh-gold-500/50 transition-colors')}>{body}</Link>
  ) : (
    <div className={box}>{body}</div>
  );
}

function Releases({ releases, now }: { releases: PatchRelease[]; now: number }) {
  const t = useT();
  return (
    <section aria-labelledby="coming-this-season" className="mb-6 rounded-xl border border-orange-500/35 bg-orange-500/[0.07] p-4 sm:p-5">
      <h3 id="coming-this-season" className="mb-3 flex items-center gap-2 font-display text-sm font-bold uppercase tracking-wider text-orange-300">
        <CalendarClock size={16} aria-hidden="true" />
        {t('Coming this season')}
      </h3>
      <ul className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
        {releases.map((r) => (
          <li key={r.name}>
            <Tile item={r} chip={<ReleaseChip at={r.at} now={now} />} />
          </li>
        ))}
      </ul>
      <p className="mt-3 text-[11px] text-mh-slate-400">{t('Each one arrives at 21:00 UTC.')}</p>
    </section>
  );
}

function Group({ g, now }: { g: PatchGroup; now: number }) {
  const t = useT();
  return (
    <div className="mb-3 break-inside-avoid rounded-lg border border-white/10 bg-white/[0.03] p-3.5">
      <div className="mb-2 flex flex-wrap items-center gap-x-2 gap-y-1">
        <h4 className="text-xs font-bold text-white sm:text-sm">
          {g.to ? <Link to={g.to} className="hover:text-mh-gold-300">{t(g.title)}</Link> : t(g.title)}
        </h4>
        {g.comingAt && <ReleaseChip at={g.comingAt} now={now} />}
      </div>
      {g.note && <p className="mb-2 text-[11px] text-mh-slate-400">{t(g.note)}</p>}
      <ul className="space-y-1.5 text-xs sm:text-sm">
        {g.items.map((it) => (
          <li key={it.label}>
            {it.to ? (
              <Link to={it.to} className="font-medium text-mh-gold-300 underline decoration-mh-gold-500/40 underline-offset-2 hover:text-mh-gold-200">{t(it.label)}</Link>
            ) : (
              <span className="font-medium text-mh-slate-200">{t(it.label)}</span>
            )}
            {it.detail && <span className="text-mh-slate-400"> · {t(it.detail)}</span>}
          </li>
        ))}
      </ul>
    </div>
  );
}

function Section({ s, now }: { s: PatchSection; now: number }) {
  const t = useT();
  const { Icon, color, dot } = ICONS[s.icon];
  return (
    <section id={`patch-${s.id}`} className={cn('rounded-xl border border-white/10 bg-black/40 p-5 space-y-3', s.wide && 'md:col-span-2')}>
      <div className={cn('flex items-center gap-2.5 pb-2 border-b border-white/5', color)}>
        <Icon size={18} aria-hidden="true" />
        <h3 className="font-display text-sm sm:text-base font-bold text-white">{t(s.title)}</h3>
      </div>
      {s.summary && <p className="text-xs sm:text-sm text-mh-slate-300 leading-relaxed">{t(s.summary)}</p>}
      {s.cards && (
        <ul className="grid grid-cols-1 gap-2.5 sm:grid-cols-2 lg:grid-cols-3">
          {s.cards.map((c) => (
            <li key={c.name}><Tile item={c} /></li>
          ))}
        </ul>
      )}
      {s.groups && (
        <div className="gap-3 sm:columns-2 lg:columns-3">
          {s.groups.map((g) => (
            <Group key={g.title} g={g} now={now} />
          ))}
        </div>
      )}
      {s.bullets && (
        <ul className="space-y-2 text-xs sm:text-sm text-mh-slate-300">
          {s.bullets.map((b) => (
            <li key={b} className="flex items-start gap-2.5">
              <span className={cn('h-1.5 w-1.5 rounded-full mt-2 shrink-0', dot)} aria-hidden="true" />
              <span>{t(b)}</span>
            </li>
          ))}
        </ul>
      )}
      {s.table && (
        <div className="overflow-x-auto">
          <table className={cn('w-full text-left text-xs', s.table.headers.length > 4 && 'min-w-[420px]')}>
            <caption className="sr-only">{t(s.table.caption)}</caption>
            <thead>
              <tr className="border-b border-white/10 text-mh-slate-400">
                {s.table.headers.map((h) => (
                  <th key={h} scope="col" className="px-2 py-1.5 font-semibold">{t(h)}</th>
                ))}
              </tr>
            </thead>
            <tbody>
              {s.table.rows.map((r, i) => (
                <tr key={i} className="border-b border-white/5 odd:bg-white/[0.02] text-mh-slate-200">
                  {r.map((c, j) =>
                    j === 0 ? (
                      <th key={j} scope="row" className="px-2 py-1.5 font-medium text-white">{typeof c === 'string' ? t(c) : c}</th>
                    ) : (
                      <td key={j} className={cn('px-2 py-1.5 tabular-nums', typeof c === 'string' && c.startsWith('-') && c.endsWith('%') && 'text-emerald-300 font-semibold')}>{typeof c === 'string' ? t(c) : c}</td>
                    ),
                  )}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
      {s.links && (
        <ul className="flex flex-wrap gap-2 pt-1">
          {s.links.map((l) => (
            <li key={l.to}>
              <Link to={l.to} className="inline-flex items-center gap-1.5 rounded-lg border border-white/10 bg-white/5 px-3 py-1.5 text-xs font-semibold text-mh-slate-200 hover:border-mh-gold-500/40 hover:text-mh-gold-300 transition-colors">
                {t(l.label)}
                <ArrowRight size={12} aria-hidden="true" />
              </Link>
            </li>
          ))}
        </ul>
      )}
      {s.note && <p className="text-[11px] text-mh-slate-500">{t(s.note)}</p>}
    </section>
  );
}

export default function PatchCard({ patch, current }: { patch: PatchNotes; current: boolean }) {
  const t = useT();
  // Start from the patch date so the pre-rendered page and the browser agree, then use the real clock.
  const now = useNow(Date.parse(patch.date));
  return (
    <article
      id={`patch-${patch.version}`}
      className={cn(
        'rounded-2xl border p-6 sm:p-8 shadow-xl relative',
        current ? 'border-mh-gold-500/40 bg-gradient-to-b from-mh-slate-900/90 to-mh-slate-950' : 'border-white/10 bg-mh-slate-900/70',
      )}
    >
      <div className="flex flex-wrap items-center justify-between gap-4 border-b border-white/10 pb-5 mb-6">
        <div className="flex items-center gap-3">
          {current && <span className="flex h-3 w-3 rounded-full bg-emerald-400 ring-4 ring-emerald-400/20 animate-pulse" aria-hidden="true" />}
          <div>
            <h2 className="font-display text-xl sm:text-2xl font-bold text-white">{t('Patch')}{' '}{t(patch.version)}</h2>
            {patch.title && <p className="mt-0.5 text-sm font-semibold text-mh-slate-200">{t(patch.title)}</p>}
            <div className="flex items-center gap-2 text-xs text-mh-gold-400 font-medium mt-0.5">
              <Clock size={13} aria-hidden="true" />
              <time dateTime={patch.date}>{t(patchDateLabel(patch.date))}</time>
            </div>
          </div>
        </div>
        <div className="flex flex-wrap items-center gap-3">
          <PatchRating version={patch.version} />
          <span
            className={cn(
              'inline-flex items-center rounded-lg px-3 py-1.5 text-xs font-semibold border',
              current ? 'bg-mh-gold-500/15 text-mh-gold-300 border-mh-gold-500/30' : 'bg-white/5 text-mh-slate-400 border-white/10',
            )}
          >
            {current ? t('Current Live Version') : t('Previous Version')}
          </span>
        </div>
      </div>

      {/* Headlines */}
      <div className="mb-6 rounded-xl border border-mh-gold-500/25 bg-mh-gold-500/[0.06] p-4 sm:p-5">
        <h3 className="mb-2 font-display text-sm font-bold uppercase tracking-wider text-mh-gold-300">{t('Highlights')}</h3>
        <ul className="space-y-1.5 text-xs sm:text-sm text-mh-slate-200">
          {patch.headlines.map((h) => (
            <li key={h} className="flex items-start gap-2.5">
              <span className="h-1.5 w-1.5 rounded-full bg-mh-gold-400 mt-2 shrink-0" aria-hidden="true" />
              <span>{t(h)}</span>
            </li>
          ))}
        </ul>
      </div>

      {patch.releases && <Releases releases={patch.releases} now={now} />}

      {patch.spoilerNotice && (
        <div className="mb-6 flex flex-wrap items-center gap-3 rounded-xl border border-amber-500/30 bg-amber-500/10 p-4 text-xs sm:text-sm text-amber-100/90">
          <Eye size={18} className="shrink-0 text-amber-400" aria-hidden="true" />
          <p className="flex-1 min-w-[220px]">{t(patch.spoilerNotice)}</p>
          <Link to="/spoilers" className="rounded-lg border border-amber-500/40 bg-amber-500/15 px-3 py-1.5 text-xs font-bold text-amber-200 hover:bg-amber-500/25">
            {t('View spoilers')}
          </Link>
        </div>
      )}

      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        {patch.sections.map((s) => (
          <Section key={s.id} s={s} now={now} />
        ))}
      </div>

      {patch.disclaimer && (
        <p className="mt-6 flex items-start gap-2 text-[11px] text-mh-slate-500">
          <Info size={12} className="mt-0.5 shrink-0" aria-hidden="true" />
          {t(patch.disclaimer)}
        </p>
      )}
    </article>
  );
}
