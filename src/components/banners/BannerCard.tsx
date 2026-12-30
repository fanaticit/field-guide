// ─────────────────────────────────────────────────────────────
// BannerCard — one recruitment banner on the Spoilers page.
// Pure render: the status is passed in so
// the caller decides which clock to use.
// ─────────────────────────────────────────────────────────────
import { useState } from 'react';
import { Link } from '../../i18n/router';
import { ArrowRight, Calendar, Cat, Clock, Maximize2, UserCheck } from 'lucide-react';
import { cn } from '../../lib/utils';
import { TIER_CONFIG, type BuddyTier } from '../../data/schemas/buddy';
import {
  BUDDY_LINK_LABEL,
  CATEGORY_INFO,
  STATE_LABEL,
  countdownText,
  formatBannerDate,
  readable,
  type BannerImage,
  type BannerState,
  type BuddyLinkKind,
  type DBBanner,
} from '../../lib/banners';
import { useT } from '../../i18n/useT';

const ACCENT = {
  gold: { name: 'text-mh-gold-300', chip: 'bg-mh-gold-500/15 border-mh-gold-500/35 text-mh-gold-300 hover:bg-mh-gold-500 hover:text-mh-slate-950' },
  blue: { name: 'text-blue-300', chip: 'bg-blue-500/15 border-blue-500/35 text-blue-300 hover:bg-blue-500 hover:text-white' },
  green: { name: 'text-emerald-300', chip: 'bg-emerald-500/15 border-emerald-500/35 text-emerald-300 hover:bg-emerald-500 hover:text-white' },
  slate: { name: 'text-mh-slate-200', chip: 'bg-white/5 border-white/15 text-mh-slate-200 hover:bg-white/10' },
} as const;

export function StatusBadge({ state }: { state: BannerState }) {
  const t = useT();
  const base = 'inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-bold uppercase tracking-wider border';
  switch (state) {
    case 'live':
      return (
        <span className={cn(base, 'bg-emerald-500/20 text-emerald-400 border-emerald-500/40 shadow-sm')}>
          <span className="h-2 w-2 rounded-full bg-emerald-400 animate-pulse" />
          {t(STATE_LABEL.live)}
        </span>
      );
    case 'upcoming':
      return (
        <span className={cn(base, 'bg-amber-500/20 text-amber-300 border-amber-500/40')}>
          <Clock size={12} />
          {t(STATE_LABEL.upcoming)}
        </span>
      );
    case 'unscheduled':
      return <span className={cn(base, 'bg-purple-500/15 text-purple-300 border-purple-500/40')}>{t(STATE_LABEL.unscheduled)}</span>;
    case 'permanent':
      return <span className={cn(base, 'bg-sky-500/15 text-sky-300 border-sky-500/35')}>{t(STATE_LABEL.permanent)}</span>;
    default:
      return <span className={cn(base, 'bg-mh-slate-800 text-mh-slate-400 border-mh-slate-700')}>{t(STATE_LABEL.ended)}</span>;
  }
}

export interface RelatedBuddy {
  id: string;
  name: string;
  tier: BuddyTier;
  kind: BuddyLinkKind;
  image: string | null;
}

/** Picture, name and tier of a featured adventurer's buddy, linking to the Buddies guide. */
function RelatedBuddyTile({ buddy }: { buddy: RelatedBuddy }) {
  const t = useT();
  const [imageFailed, setImageFailed] = useState(false);
  const tier = TIER_CONFIG[buddy.tier];
  return (
    <Link
      to={`/challenges/buddies?buddy=${buddy.id}`}
      className="group flex items-center gap-3 rounded-xl border border-white/10 bg-black/30 p-2.5 hover:border-emerald-500/50 transition-colors"
    >
      <span className="flex h-16 w-16 shrink-0 items-center justify-center overflow-hidden rounded-lg border border-white/10 bg-black/50">
        {buddy.image && !imageFailed ? (
          <img
            src={buddy.image}
            alt=""
            width={64}
            height={64}
            loading="lazy"
            onError={() => setImageFailed(true)}
            className="h-full w-full object-contain p-1 group-hover:scale-105 transition-transform"
          />
        ) : (
          <Cat size={24} className="text-emerald-400/80" />
        )}
      </span>
      <span className="min-w-0 flex-1">
        <span className="flex flex-wrap items-center gap-2">
          <span className="font-display text-sm font-bold text-white group-hover:text-emerald-300 transition-colors">{t(buddy.name)}</span>
          <span className={cn('px-1.5 py-0.5 rounded text-[10px] uppercase border', tier.badgeBg, tier.badgeText, tier.badgeBorder)}>
            {t(tier.label)}
          </span>
        </span>
        <span className="mt-0.5 block text-[11px] text-mh-slate-400">{t(BUDDY_LINK_LABEL[buddy.kind])}</span>
      </span>
      <ArrowRight size={14} className="shrink-0 text-mh-slate-500 group-hover:text-emerald-300 group-hover:translate-x-0.5 transition-all" />
    </Link>
  );
}

interface BannerCardProps {
  banner: DBBanner;
  state: BannerState;
  now: number;
  /** Link to the featured adventurer or buddy */
  featuredLink?: { to: string; label: string } | null;
  /** The featured adventurer's signature and default buddies */
  relatedBuddies?: RelatedBuddy[];
  featuredRole?: string | null;
  /** Smaller layout for ended / permanent banners */
  compact?: boolean;
  onImageClick?: (img: BannerImage) => void;
}

export default function BannerCard({ banner, state, now, featuredLink, relatedBuddies = [], featuredRole, compact, onImageClick }: BannerCardProps) {
  const t = useT();
  const info = CATEGORY_INFO[banner.category] ?? CATEGORY_INFO.other;
  const accent = ACCENT[info.accent];
  const countdown = countdownText(banner, state, now);
  const isBuddy = banner.category === 'buddy';
  const hero = banner.hero_image ?? banner.icon;
  const isPortraitHero = isBuddy || !banner.hero_image || banner.hero_image.includes('/roleportrait-') || banner.hero_image.includes('/petportrait-');
  const heroAlt = `${banner.name}${banner.featured_name ? ` – ${banner.featured_name}` : ''} banner art`;
  const monster = readable(banner.featured_monster);
  const weapon = readable(banner.featured_weapon);
  const showMonsterSub = Boolean(weapon && monster && !banner.featured_name?.includes(monster));
  const isFeaturedRules = banner.category === 'featured' || banner.category === 'festival';

  return (
    <article
      id={`banner-${banner.id}`}
      className={cn(
        'rounded-2xl border shadow-xl relative overflow-hidden transition-all',
        compact ? 'p-4' : 'p-5 sm:p-7',
        state === 'live'
          ? 'border-emerald-500/50 bg-gradient-to-b from-mh-slate-900/95 via-mh-slate-900/90 to-mh-slate-950 ring-1 ring-emerald-500/30'
          : 'border-white/10 bg-mh-slate-900/80',
      )}
    >
      {/* Header: status, name, dates */}
      <div className={cn('flex flex-wrap items-center justify-between gap-3 border-b border-white/10', compact ? 'pb-3 mb-3' : 'pb-4 mb-5')}>
        <div className="flex flex-wrap items-center gap-2.5 min-w-0">
          {banner.icon && (
            <img src={banner.icon} alt="" width={36} height={36} className="h-9 w-9 shrink-0 rounded-lg object-contain" loading="lazy" />
          )}
          <StatusBadge state={state} />
          <h3 className={cn('font-display font-bold text-white', compact ? 'text-lg' : 'text-xl sm:text-2xl')}>{t(banner.name)}</h3>
          <span className="px-2.5 py-0.5 rounded-full text-[10px] font-bold uppercase tracking-wider bg-white/5 text-mh-slate-300 border border-white/10">
            {t(banner.banner_type || t(info.label))}
          </span>
        </div>
        <div className="flex flex-wrap items-center gap-2 text-xs">
          {countdown && <span className="font-semibold text-amber-300">{t(countdown)}</span>}
          {!banner.is_permanent && (
            <span className="flex items-center gap-2 text-mh-slate-300 font-mono bg-black/40 px-3 py-1.5 rounded-lg border border-white/5">
              <Calendar size={13} className="text-mh-gold-400" />
              <time dateTime={banner.start_at ?? undefined}>{t(formatBannerDate(banner.start_at))}</time>
              <span aria-hidden="true">→</span>
              <time dateTime={banner.end_at ?? undefined}>{t(formatBannerDate(banner.end_at))}</time>
            </span>
          )}
        </div>
      </div>

      <div className={cn('grid grid-cols-1 gap-6 items-start', !compact && hero && 'lg:grid-cols-12')}>
        {/* Art */}
        {hero && !compact && (
          <div className="lg:col-span-5 space-y-3">
            <button
              type="button"
              className={cn(
                'group relative block aspect-[16/11] w-full rounded-xl overflow-hidden border border-white/10 bg-black/60 shadow-lg',
                onImageClick ? 'cursor-zoom-in' : 'cursor-default',
              )}
              onClick={() => onImageClick?.({ src: hero, caption: heroAlt })}
            >
              <img
                src={hero}
                alt={t(heroAlt)}
                loading="lazy"
                className={cn(
                  'h-full w-full transition-transform duration-300 group-hover:scale-105',
                  isPortraitHero ? 'object-contain p-3' : 'object-cover object-[50%_30%]',
                )}
              />
              {onImageClick && (
                <span className="absolute inset-0 bg-gradient-to-t from-black/80 via-transparent to-transparent opacity-0 group-hover:opacity-100 transition-opacity flex items-end justify-between p-3">
                  <span className="text-xs font-semibold text-white drop-shadow">{t('Click to inspect')}</span>
                  <Maximize2 size={16} className="text-white drop-shadow" />
                </span>
              )}
            </button>

            {banner.gallery.length > 0 && (
              <ul className="flex flex-wrap items-center gap-2">
                {banner.gallery.map((img) => (
                  <li key={img.src}>
                    <button
                      type="button"
                      onClick={() => onImageClick?.(img)}
                      title={t(img.caption)}
                      className="group relative block h-16 w-16 rounded-lg overflow-hidden border border-white/10 bg-black/60 hover:border-mh-gold-500/60 transition-colors"
                    >
                      <img src={img.src} alt={t(img.caption)} loading="lazy" className="h-full w-full object-cover object-top group-hover:scale-110 transition-transform" />
                    </button>
                  </li>
                ))}
              </ul>
            )}
          </div>
        )}

        {/* Details */}
        <div className={cn('space-y-4', !compact && hero && 'lg:col-span-7')}>
          <div className="grid grid-cols-2 sm:grid-cols-3 gap-3 text-xs">
            {banner.featured_name && (
              <div className="p-3 rounded-xl bg-black/30 border border-white/5">
                <span className="text-mh-slate-400 block text-[10px] uppercase">{t('Featured')}{' '}{banner.featured_type === 'Buddy' ? 'buddy' : 'adventurer'}</span>
                <span className={cn('text-base font-bold', accent.name)}>{t(banner.featured_name)}</span>
              </div>
            )}
            {(weapon || featuredRole || monster) && (
              <div className="p-3 rounded-xl bg-black/30 border border-white/5">
                <span className="text-mh-slate-400 block text-[10px] uppercase">{weapon ? 'Weapon' : 'Monster'}{featuredRole ? t(' / Role') : ''}</span>
                <span className="text-sm font-semibold text-white">
                  {t(weapon ?? monster)}
                  {featuredRole ? ` (${featuredRole})` : ''}
                </span>
                {showMonsterSub && (
                  <span className="block text-[11px] text-mh-slate-400 mt-0.5">{t(monster)}</span>
                )}
              </div>
            )}
            {info.currency && (
              <div className="p-3 rounded-xl bg-black/30 border border-white/5 col-span-2 sm:col-span-1">
                <span className="text-mh-slate-400 block text-[10px] uppercase">{t('Recruitment currency')}</span>
                <span className={cn('text-xs font-semibold', accent.name)}>{t(info.currency)}</span>
              </div>
            )}
          </div>

          {(banner.rate_up_text || banner.notes || isFeaturedRules || banner.ssr_pool.length > 0) && (
            <div className="rounded-xl bg-black/25 p-4 border border-white/5 text-xs text-mh-slate-300 leading-relaxed space-y-2">
              {banner.rate_up_text && <p>{t(banner.rate_up_text)}</p>}
              {banner.notes && <p className="text-mh-slate-200">{t(banner.notes)}</p>}
              {isFeaturedRules && !compact && (
                <ul className="list-disc list-inside space-y-1 text-mh-slate-400">
                  <li>{t('Featured SSR guarantee: within 90 recruits (50% chance the first SSR is the featured adventurer, 100% on the next).')}</li>
                  <li>{t('Featured banner guarantee: {value}, once per banner period.', { value: banner.featured_pity || '120 recruits' })}</li>
                  <li>
                    {banner.category === 'festival'
                      ? t('Festival Recruitments have their own SR (10) and SSR (90) pity counters; SSR pity carries over only to other Festival recruitments.')
                      : t('SSR pity carries over only to other Featured recruitments (not to Festival ones).')}
                  </li>
                </ul>
              )}
              {banner.ssr_pool.length > 0 && (
                <p className="text-mh-slate-400">
                  <span className="font-semibold text-mh-slate-300">{t('SSR pool:')}</span> {t(banner.ssr_pool.join(', '))}
                </p>
              )}
            </div>
          )}

          {relatedBuddies.length > 0 && (
            <div className="space-y-2">
              <p className="text-[10px] uppercase text-mh-slate-400">{t(banner.featured_name)}’s {relatedBuddies.length > 1 ? 'buddies' : 'buddy'}</p>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                {relatedBuddies.map((buddy) => (
                  <RelatedBuddyTile key={buddy.id} buddy={buddy} />
                ))}
              </div>
            </div>
          )}

          {featuredLink && (
            <div className="pt-1 flex flex-wrap items-center gap-2">
              <Link
                to={featuredLink.to}
                className={cn('inline-flex items-center gap-2 rounded-xl border px-4 py-2 text-xs font-bold transition-all shadow-sm group', accent.chip)}
              >
                <UserCheck size={14} className="group-hover:scale-110 transition-transform" />
                <span>{t(featuredLink.label)}</span>
                <ArrowRight size={13} className="opacity-70 group-hover:translate-x-0.5 transition-transform" />
              </Link>
            </div>
          )}
        </div>
      </div>
    </article>
  );
}
