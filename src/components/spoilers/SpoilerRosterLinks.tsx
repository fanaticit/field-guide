// ─────────────────────────────────────────────────────────────
// SpoilerRosterLinks — Upcoming adventurers and buddies pulled live
// from Supabase, linking straight into the Adventurer and Buddy
// guides: everything marked as a spoiler, plus new adventurers (and
// their buddies) until a week after their debut banner starts. Shown only behind login + "Show Spoilers".
// ─────────────────────────────────────────────────────────────
import { useMemo, useState } from 'react';
import { Link } from '../../i18n/router';
import { ArrowRight, Cat, Sparkles, UserCheck } from 'lucide-react';
import { usePublicAdventurers } from '../../hooks/useAdminAdventurers';
import { usePublicBuddies } from '../../hooks/useAdminBuddies';
import { useBanners } from '../../hooks/useBanners';
import { useNow } from '../../hooks/useNow';
import { TIER_CONFIG } from '../../data/schemas/buddy';
import { BUDDY_LINK_LABEL, buddyOwner, buddySpoilerLabel, debutBanners, formatBannerDate } from '../../lib/banners';
import { cn } from '../../lib/utils';
import { useT } from '../../i18n/useT';

function formatWeapon(weapon: string | null | undefined): string | null {
  if (!weapon) return null;
  return weapon
    .split('_')
    .map((w) => w.charAt(0).toUpperCase() + w.slice(1))
    .join(' ');
}

function formatElement(el: string | null | undefined): string | null {
  if (!el) return null;
  return el.charAt(0).toUpperCase() + el.slice(1);
}

export default function SpoilerRosterLinks() {
  const t = useT();
  const { data: adventurers = [] } = usePublicAdventurers({ showSpoilers: true });
  const { data: buddies = [] } = usePublicBuddies({ showSpoilers: true });
  const { data: banners = [] } = useBanners();
  const now = useNow(Date.now());
  const [failedImages, setFailedImages] = useState<Record<string, boolean>>({});

  const advNameById = useMemo(
    () => new Map(adventurers.map((a) => [a.id, a.name])),
    [adventurers],
  );

  const debuts = useMemo(() => debutBanners(banners, now), [banners, now]);

  const spoilerAdventurers = useMemo(
    () => adventurers.filter((a) => !a.is_debug && (a.is_spoiler || debuts.has(a.id))),
    [adventurers, debuts],
  );

  const spoilerBuddies = useMemo(
    () => buddies.filter((b) => !b.is_debug && (b.is_spoiler || debuts.has(buddyOwner(b)?.adventurerId ?? ''))),
    [buddies, debuts],
  );

  if (spoilerAdventurers.length === 0 && spoilerBuddies.length === 0) {
    return null;
  }

  return (
    <section className="rounded-xl border border-mh-gold-500/25 bg-black/40 p-5 space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-2 pb-2 border-b border-white/10">
        <div className="flex items-center gap-2.5 text-mh-gold-400">
          <Sparkles size={18} />
          <h3 className="font-display text-sm sm:text-base font-bold text-white">
            {t('Upcoming Adventurers & Buddies')}
          </h3>
        </div>
        <div className="flex items-center gap-3 text-xs">
          {spoilerAdventurers.length > 0 && (
            <Link
              to="/challenges/adventurers"
              className="text-mh-slate-400 hover:text-mh-gold-300 transition-colors"
            >
              {t('Adventurer Guide →')}
            </Link>
          )}
          {spoilerBuddies.length > 0 && (
            <Link
              to="/challenges/buddies"
              className="text-mh-slate-400 hover:text-emerald-300 transition-colors"
            >
              {t('Buddies Guide →')}
            </Link>
          )}
        </div>
      </div>

      {spoilerAdventurers.length > 0 && (
        <div className="space-y-2.5">
          <p className="text-[11px] font-bold uppercase tracking-wider text-mh-gold-300 flex items-center gap-1.5">
            <UserCheck size={13} />
            {t('Upcoming Adventurers (')}{spoilerAdventurers.length})
          </p>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            {spoilerAdventurers.map((adv) => {
              const weapon = formatWeapon(adv.weapon_type);
              const element = formatElement(adv.element_specialization);
              const role = adv.role === 'Disruptor' ? 'Disrupter' : adv.role;
              const debut = debuts.get(adv.id);
              const detail = debut
                ? `${debut.name} · ${formatBannerDate(debut.start_at)}`
                : adv.status_reason?.replace(/^Spoiler\s*[–-]\s*/i, '');
              const imgKey = `adv-${adv.id}`;
              return (
                <Link
                  key={adv.id}
                  to={`/challenges/adventurers?adventurer=${adv.id}`}
                  className="group flex items-center gap-3.5 rounded-xl border border-white/10 bg-mh-slate-900/75 p-3 hover:border-mh-gold-500/50 hover:bg-mh-slate-900 transition-all"
                >
                  <div className="h-14 w-14 shrink-0 rounded-lg overflow-hidden border border-mh-gold-500/30 bg-black/50 flex items-center justify-center">
                    {adv.image && !failedImages[imgKey] ? (
                      <img
                        src={adv.image}
                        alt={t(adv.name)}
                        loading="lazy"
                        onError={() => setFailedImages((prev) => ({ ...prev, [imgKey]: true }))}
                        className="h-full w-full object-cover group-hover:scale-105 transition-transform"
                      />
                    ) : (
                      <UserCheck size={24} className="text-mh-gold-400" />
                    )}
                  </div>
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center gap-2">
                      <span className="font-display font-bold text-white group-hover:text-mh-gold-300 transition-colors truncate">
                        {t(adv.name)}
                      </span>
                      <span className="px-1.5 py-0.5 rounded text-[10px] font-bold uppercase bg-amber-500/15 text-amber-300 border border-amber-500/30">
                        {adv.rarity === 'superior' ? 'SSR' : 'SR'}
                      </span>
                    </div>
                    <p className="text-xs text-mh-slate-300 mt-0.5 truncate">
                      {t([weapon, element, role].filter(Boolean).join(' · '))}
                    </p>
                    {detail && (
                      <p className="text-[11px] text-mh-slate-500 mt-0.5">
                        {t(detail)}
                      </p>
                    )}
                  </div>
                  <ArrowRight
                    size={15}
                    className="shrink-0 text-mh-slate-500 group-hover:text-mh-gold-300 group-hover:translate-x-0.5 transition-all"
                  />
                </Link>
              );
            })}
          </div>
        </div>
      )}

      {spoilerBuddies.length > 0 && (
        <div className="space-y-2.5">
          <p className="text-[11px] font-bold uppercase tracking-wider text-emerald-300 flex items-center gap-1.5">
            <Cat size={13} />
            {t('Upcoming Buddies (')}{spoilerBuddies.length})
          </p>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            {spoilerBuddies.map((buddy) => {
              const tierCfg = TIER_CONFIG[buddy.tier];
              const displayName = buddySpoilerLabel(buddy, advNameById);
              const owner = buddyOwner(buddy);
              const ownerName = owner && advNameById.get(owner.adventurerId);
              const detail = owner && ownerName
                ? `${ownerName}’s ${BUDDY_LINK_LABEL[owner.kind].toLowerCase()}`
                : buddy.status_reason?.replace(/^Spoiler\s*[–-]\s*/i, '');
              const imgKey = `buddy-${buddy.id}`;
              return (
                <Link
                  key={buddy.id}
                  to={`/challenges/buddies?buddy=${buddy.id}`}
                  className="group flex items-center gap-3.5 rounded-xl border border-white/10 bg-mh-slate-900/75 p-3 hover:border-emerald-500/50 hover:bg-mh-slate-900 transition-all"
                >
                  <div className="h-12 w-12 shrink-0 rounded-lg overflow-hidden border border-white/10 bg-black/50 flex items-center justify-center">
                    {buddy.image && !failedImages[imgKey] ? (
                      <img
                        src={buddy.image}
                        alt={t(displayName)}
                        loading="lazy"
                        onError={() => setFailedImages((prev) => ({ ...prev, [imgKey]: true }))}
                        className="h-full w-full object-contain p-1 group-hover:scale-105 transition-transform"
                      />
                    ) : (
                      <Cat size={22} className="text-emerald-400/80" />
                    )}
                  </div>
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center gap-2 flex-wrap">
                      <span className="font-display font-bold text-sm text-white group-hover:text-emerald-300 transition-colors truncate">
                        {t(displayName)}
                      </span>
                      <span
                        className={cn(
                          'px-1.5 py-0.5 rounded text-[10px] uppercase border',
                          tierCfg.badgeBg,
                          tierCfg.badgeText,
                          tierCfg.badgeBorder,
                        )}
                      >
                        {t(tierCfg.label)}
                      </span>
                    </div>
                    <p className="text-xs text-mh-slate-300 mt-0.5 truncate">
                      {t([buddy.species, buddy.role].filter(Boolean).join(' · '))}
                    </p>
                    {detail && (
                      <p className="text-[11px] text-mh-slate-500 mt-0.5 truncate">
                        {t(detail)}
                      </p>
                    )}
                  </div>
                  <ArrowRight
                    size={15}
                    className="shrink-0 text-mh-slate-500 group-hover:text-emerald-300 group-hover:translate-x-0.5 transition-all"
                  />
                </Link>
              );
            })}
          </div>
        </div>
      )}
    </section>
  );
}
