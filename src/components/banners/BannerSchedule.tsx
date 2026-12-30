// ─────────────────────────────────────────────────────────────
// BannerSchedule — the recruitment schedule on the Spoilers page,
// read from the banners table. Banners past 1 week from their start
// date are hidden (they're already live in-game). Remaining banners
// are grouped by status: Live now, Coming soon, Not scheduled, etc.
// ─────────────────────────────────────────────────────────────
import { useMemo, useState } from 'react';
import { Calendar, ChevronDown, Loader2 } from 'lucide-react';
import { useBanners } from '../../hooks/useBanners';
import { useNow } from '../../hooks/useNow';
import { usePublicAdventurers } from '../../hooks/useAdminAdventurers';
import { usePublicBuddies } from '../../hooks/useAdminBuddies';
import { bannerState, buddyOwner, buddySpoilerLabel, formatBannerDate, showBannerOnSpoilers, sortBanners, type BannerImage, type BannerState, type DBBanner } from '../../lib/banners';
import BannerCard, { type RelatedBuddy } from './BannerCard';
import { useT } from '../../i18n/useT';
import { msg } from '../../i18n/translate';

const GROUPS: { state: BannerState; title: string; blurb: string }[] = [
  { state: 'live', title: msg('Live Now'), blurb: msg('Recently launched recruitments (hidden 1 week after start).') },
  { state: 'upcoming', title: msg('Coming Soon'), blurb: msg('Scheduled in the game files with start and end times.') },
  { state: 'unscheduled', title: msg('Prepared – Not Scheduled'), blurb: msg('Datamined banners with no dates yet. Details may change before release.') },
  { state: 'permanent', title: msg('Always Available'), blurb: msg('Permanent recruitments.') },
];

export default function BannerSchedule({ onImageClick }: { onImageClick: (img: BannerImage) => void }) {
  const t = useT();
  const { data: banners = [], isLoading, error } = useBanners();
  const { data: adventurers = [] } = usePublicAdventurers({ showSpoilers: true });
  const { data: buddies = [] } = usePublicBuddies({ showSpoilers: true });
  const now = useNow(Date.now());
  const [showPast, setShowPast] = useState(false);

  const roles = useMemo(() => new Map(adventurers.map((a) => [a.id, a.role === 'Disruptor' ? 'Disrupter' : a.role])), [adventurers]);
  const advNameById = useMemo(() => new Map(adventurers.map((a) => [a.id, a.name])), [adventurers]);
  const buddyIds = useMemo(() => new Set(buddies.map((b) => b.id)), [buddies]);

  const grouped = useMemo(() => {
    const map = new Map<BannerState, DBBanner[]>();
    for (const b of banners) {
      if (!showBannerOnSpoilers(b, now)) continue;
      const s = bannerState(b, now);
      map.set(s, [...(map.get(s) ?? []), b]);
    }
    for (const [s, list] of map) map.set(s, sortBanners(list, s));
    return map;
  }, [banners, now]);

  const linkFor = (b: DBBanner) =>
    b.featured_adventurer_id && roles.has(b.featured_adventurer_id)
      ? { to: `/challenges/adventurers?adventurer=${b.featured_adventurer_id}`, label: `View ${b.featured_name} in Adventurer Guide` }
      : b.featured_buddy_id && buddyIds.has(b.featured_buddy_id)
        ? { to: `/challenges/buddies?buddy=${b.featured_buddy_id}`, label: `View ${b.featured_name} in Buddies` }
        : null;

  // The featured adventurer's own buddies, signature buddy first.
  const relatedBuddiesFor = (b: DBBanner): RelatedBuddy[] => {
    if (!b.featured_adventurer_id) return [];
    return buddies
      .flatMap((buddy) => {
        const owner = buddyOwner(buddy);
        if (buddy.is_debug || owner?.adventurerId !== b.featured_adventurer_id) return [];
        return [{
          id: buddy.id,
          name: buddySpoilerLabel(buddy, advNameById),
          tier: buddy.tier,
          kind: owner.kind,
          image: buddy.image,
        }];
      })
      .sort((x, y) => Number(y.kind === 'signature') - Number(x.kind === 'signature'));
  };

  if (isLoading) {
    return (
      <p className="flex items-center gap-2 text-sm text-mh-slate-400">
        <Loader2 size={16} className="animate-spin" />{' '}{t('Loading recruitment schedule…')}
      </p>
    );
  }
  if (error) {
    return <p className="text-sm text-red-300">{t('Couldn\'t load the recruitment schedule. Please refresh the page.')}</p>;
  }

  const past = grouped.get('ended') ?? [];

  return (
    <div className="space-y-10">
      {GROUPS.map(({ state, title, blurb }) => {
        const list = grouped.get(state) ?? [];
        if (!list.length) return null;
        return (
          <section key={state} className="space-y-6">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 border-b border-mh-slate-700/80 pb-3">
              <div className="flex items-center gap-2.5">
                <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-mh-gold-500/10 text-mh-gold-400 border border-mh-gold-500/20">
                  <Calendar size={18} />
                </div>
                <div>
                  <h2 className="text-lg font-bold text-white font-display">
                    {t(title)} <span className="text-sm text-mh-slate-500">({list.length})</span>
                  </h2>
                  <p className="text-xs text-mh-slate-400">{t(blurb)}</p>
                </div>
              </div>
              {state === 'live' && (
                <span className="text-xs text-mh-gold-400 font-mono">{t('Now:')}{' '}{t(formatBannerDate(new Date(now).toISOString()))}</span>
              )}
            </div>
            <div className="grid grid-cols-1 gap-6">
              {list.map((b) => (
                <BannerCard
                  key={b.id}
                  banner={b}
                  state={state}
                  now={now}
                  compact={state === 'permanent'}
                  featuredLink={linkFor(b)}
                  relatedBuddies={relatedBuddiesFor(b)}
                  featuredRole={b.featured_adventurer_id ? roles.get(b.featured_adventurer_id) : null}
                  onImageClick={onImageClick}
                />
              ))}
            </div>
          </section>
        );
      })}

      {past.length > 0 && (
        <section className="space-y-4">
          <button
            type="button"
            onClick={() => setShowPast((v) => !v)}
            className="flex w-full items-center justify-between border-b border-mh-slate-700/80 pb-3 text-left"
            aria-expanded={showPast}
          >
            <span className="text-lg font-bold text-white font-display">
              {t('Past Banners')}{' '}<span className="text-sm text-mh-slate-500">({past.length})</span>
            </span>
            <ChevronDown size={18} className={showPast ? 'rotate-180 transition-transform text-mh-slate-400' : 'transition-transform text-mh-slate-400'} />
          </button>
          {showPast && (
            <div className="grid grid-cols-1 gap-4">
              {past.map((b) => (
                <BannerCard key={b.id} banner={b} state="ended" now={now} compact featuredLink={linkFor(b)} onImageClick={onImageClick} />
              ))}
            </div>
          )}
        </section>
      )}
    </div>
  );
}
