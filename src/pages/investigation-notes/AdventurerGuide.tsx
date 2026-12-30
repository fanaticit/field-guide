// ─────────────────────────────────────────────────────────────
// AdventurerGuide — Investigation Notes view for MHO Playable Adventurers with Roster Recruitment Tracking
// ─────────────────────────────────────────────────────────────
import { useState, useMemo, useEffect } from 'react';
import { useSearchParams } from '../../i18n/router';
import {
  User,
  Search,
  Sparkles,
  LayoutGrid,
  List,
  Plus,
  CheckCircle2,
  Eye,
  Bookmark,
  Star,
  Video,
  ExternalLink,
  Users,
  Telescope,
  ChartScatter,
} from 'lucide-react';
import {
  type DBAdventurer,
  type AdventurerRarity,
  ADVENTURER_MAX_INSIGHT,
  ADVENTURER_ROLE_CONFIG,
  ADVENTURER_ROLES,
  ADVENTURER_RARITIES,
  ADVENTURER_RARITY_CONFIG,
  ELEMENT_OPTIONS,
} from '../../data/schemas/adventurer';
import { WEAPON_TYPES } from '../../data/core/weapon-types';
import { useAllFavouriteGifts, usePublicAdventurers, useUpdateAdventurerWeapon } from '../../hooks/useAdminAdventurers';
import { useUserAdventurerCollection } from '../../hooks/useUserAdventurerCollection';
import { useBanners } from '../../hooks/useBanners';
import { bannerState } from '../../lib/banners';
import { useAdventurerCommunityStats, collectorStanding, COLLECTOR_TIER_CONFIG } from '../../hooks/useAdventurerCommunityStats';
import { usePageGuide } from '../../hooks/usePageGuide';
import { getYouTubeEmbedUrl } from '../../lib/youtube';
import {
  useHunterChallenges,
  useAddAdventurerChallenge,
  useUpdateChallengeStatus,
  useDeleteChallenge,
  getAdventurerChallenge,
  challengeGoalUpdate,
} from '../../hooks/useHunterChallenges';
import { useAuthStore } from '../../store/authStore';
import { useUIStore } from '../../store/uiStore';
import { DEFAULT_SECTION_THEMES } from '../../config/themes';
import AdventurerCard, { CommunityStatLine } from './AdventurerCard';
import AdventurerCommunityQuadrants from './AdventurerCommunityQuadrants';
import AdventurerBigPicture, { type AdventurerSource } from './AdventurerBigPicture';
import YouTubeIcon from '../../components/YouTubeIcon';
import AdventurerModal from './AdventurerModal';
import AdventurerRarityBadge from './AdventurerRarityBadge';
import { InsightPicker } from './AdventurerInsight';
import PageTitlePanel from '../../components/layout/PageTitlePanel';
import LoginModal from '../../components/auth/LoginModal';
import type { AdventurerChallengeActions } from './AdventurerChallengeButton';
import GuestSaveNotice from '../../components/auth/GuestSaveNotice';
import SpoilerIndicator from '../../components/spoilers/SpoilerIndicator';
import { useAdventurerSpoilerCounts } from '../../hooks/useAdventurerInsights';
import RoleIcon, { ROLE_ICONS } from '../../components/RoleIcon';
import { cn } from '../../lib/utils';
import { useT } from '../../i18n/useT';

type ViewMode = 'grid' | 'table';
const INTRO_HIDDEN_KEY = 'adventurers-intro-hidden';
type OwnershipFilter = 'all' | 'recruited' | 'missing';

export default function AdventurerGuide() {
  const t = useT();
  const [searchParams, setSearchParams] = useSearchParams();
  const [search, setSearch] = useState('');
  const [roleFilter, setRoleFilter] = useState<string>('all');
  const [elementFilter, setElementFilter] = useState<string>('all');
  const [rarityFilter, setRarityFilter] = useState<'all' | AdventurerRarity>('all');
  const [weaponFilter, setWeaponFilter] = useState<string>('all');
  const [ownershipFilter, setOwnershipFilter] = useState<OwnershipFilter>('all');
  const [viewMode, setViewMode] = useState<ViewMode>('grid');
  const { data: favouriteGiftsByAdventurer } = useAllFavouriteGifts();
  const [inspectedAdventurer, setInspectedAdventurer] = useState<DBAdventurer | null>(null);
  const [loginModalOpen, setLoginModalOpen] = useState(false);
  const [showCommunityInsights, setShowCommunityInsights] = useState(false);
  // Big Picture: full-screen overlay; closing it returns to the grid / table view underneath
  const [bigPicture, setBigPicture] = useState(false);

  const { user, profile } = useAuthStore();
  const theme = useUIStore((s) => s.sectionThemes['/challenges'] ?? DEFAULT_SECTION_THEMES['/challenges']);
  const [introHidden, setIntroHidden] = useState(() => localStorage.getItem(INTRO_HIDDEN_KEY) === '1');

  const toggleIntro = () => {
    const next = !introHidden;
    setIntroHidden(next);
    localStorage.setItem(INTRO_HIDDEN_KEY, next ? '1' : '0');
  };

  const { data: adventurers = [], isLoading } = usePublicAdventurers({
    showSpoilers: Boolean(profile?.show_spoilers),
  });

  // Spoiler indicator: spoiler adventurers + insights not in the game yet
  const { data: spoilerCounts } = useAdventurerSpoilerCounts();
  const spoilerTotal = (spoilerCounts?.adventurers ?? 0) + (spoilerCounts?.insights ?? 0);
  const spoilersShown = adventurers.filter((a) => a.is_spoiler).length + (spoilerCounts?.insights ?? 0);

  // Open adventurer detail modal if specified in URL (?adventurer=midori or ?id=102002)
  useEffect(() => {
    const advParam = searchParams.get('adventurer') || searchParams.get('id');
    if (!advParam || adventurers.length === 0) return;

    const query = advParam.trim().toLowerCase();
    const matched = adventurers.find(
      (a) => a.id.toLowerCase() === query || a.name.toLowerCase() === query,
    );
    if (matched) {
      setInspectedAdventurer(matched);
    }
  }, [searchParams, adventurers]);
  const { data: pageGuide } = usePageGuide('adventurers');
  const guideEmbedUrl = useMemo(
    () => getYouTubeEmbedUrl(pageGuide?.youtube_url),
    [pageGuide?.youtube_url],
  );
  const updateWeaponMutation = useUpdateAdventurerWeapon();
  const { collectionSet, isRecruited, toggleRecruited, getInsightLevel, setInsightLevel } = useUserAdventurerCollection();

  const { data: challenges = [] } = useHunterChallenges(user?.id);
  const addAdventurerChallenge = useAddAdventurerChallenge();
  const updateChallenge = useUpdateChallengeStatus();
  const deleteChallenge = useDeleteChallenge();

  // Keep an open recruit / insight challenge in step with the roster
  const syncChallenge = (adv: DBAdventurer, level: number) => {
    const challenge = getAdventurerChallenge(challenges, adv.id);
    if (!challenge || (challenge.status !== 'crafting' && challenge.status !== 'upgrading')) return;
    const done = level >= Math.max(1, challenge.max_rarity || 1);
    updateChallenge.mutate({
      challengeId: challenge.id,
      status: done ? 'completed' : level > 0 ? 'upgrading' : 'crafting',
      currentRarity: level,
      completedAt: done ? new Date().toISOString() : null,
    });
  };

  const handleToggleRecruit = (adv: DBAdventurer) => {
    const recruiting = !isRecruited(adv);
    toggleRecruited(adv.id);
    syncChallenge(adv, recruiting ? 1 : 0);
  };

  const handleSetInsight = (adv: DBAdventurer, level: number) => {
    setInsightLevel(adv.id, level);
    syncChallenge(adv, level);
  };

  // Send to Challenges pop-up (goal = insight level; 1 = recruit)
  const challengeActions: AdventurerChallengeActions = {
    userId: user?.id,
    onRequireLogin: () => setLoginModalOpen(true),
    onAdd: async (adv, targetInsight) => {
      if (!user) return null;
      const res = await addAdventurerChallenge.mutateAsync({
        userId: user.id,
        adventurerId: adv.id,
        adventurerName: adv.name,
        pieceImage: adv.image,
        role: adv.role,
        element: adv.element_specialization,
        currentInsight: getInsightLevel(adv),
        targetInsight,
      });
      return res.challenge;
    },
    onRemove: (challenge) => deleteChallenge.mutateAsync(challenge.id),
    onChangeGoal: (challenge, goal) => updateChallenge.mutateAsync(challengeGoalUpdate(challenge, goal)),
  };

  const defaultAdventurer = useMemo(
    () => adventurers.find((a) => a.is_default),
    [adventurers],
  );

  // Collection & Statistics Metrics
  // Excludes debug and unreleased/not-in-game items
  const metrics = useMemo(() => {
    const eligibleAdventurers = adventurers.filter((a) => {
      if (a.status !== 'in_game') return false;
      if (a.is_spoiler) return false;
      if (a.is_debug) return false;
      const reason = a.status_reason?.toLowerCase() ?? '';
      if (reason.includes('debug') || reason.includes('upcoming') || reason.includes('not in game')) return false;
      const name = a.name?.toLowerCase() ?? '';
      if (name.includes('debug')) return false;
      return true;
    });

    const total = eligibleAdventurers.length;
    const recruitedCount = eligibleAdventurers.filter((a) => isRecruited(a)).length;
    const percent = total > 0 ? Math.round((recruitedCount / total) * 100) : 0;

    const rarity = {} as Record<AdventurerRarity, { total: number; recruited: number }>;
    for (const r of ADVENTURER_RARITIES) {
      const inTier = eligibleAdventurers.filter((a) => a.rarity === r);
      rarity[r] = { total: inTier.length, recruited: inTier.filter((a) => isRecruited(a)).length };
    }

    const maxInsightCount = eligibleAdventurers.filter((a) => getInsightLevel(a) >= ADVENTURER_MAX_INSIGHT).length;

    // Recruitable roster for the community comparison: the free Fated Adventurer doesn't count
    const recruitable = eligibleAdventurers.filter((a) => !a.is_default);
    const ssr = recruitable.filter((a) => a.rarity === 'superior');
    const sr = recruitable.filter((a) => a.rarity === 'epic');
    const ssrOwned = ssr.filter((a) => isRecruited(a)).length;
    const srOwned = sr.filter((a) => isRecruited(a)).length;
    const hasTracked = recruitable.some((a) => isRecruited(a));
    // Total insight levels (1-7 each) across the SSRs / SRs you own, for the quadrant charts
    const insightSum = (list: DBAdventurer[]) =>
      list.filter((a) => isRecruited(a)).reduce((sum, a) => sum + Math.min(ADVENTURER_MAX_INSIGHT, Math.max(1, getInsightLevel(a))), 0);
    const ssrInsight = insightSum(ssr);
    const srInsight = insightSum(sr);

    return {
      total, recruitedCount, percent, rarity, maxInsightCount,
      ssrOwned, ssrTotal: ssr.length, srOwned, srTotal: sr.length, hasTracked, ssrInsight, srInsight, recruitable,
    };
  }, [adventurers, isRecruited, getInsightLevel]);

  // Anonymous totals from every hunter who tracks adventurers
  const { data: community } = useAdventurerCommunityStats();
  const standing = useMemo(
    () => (community && metrics.hasTracked ? collectorStanding(community, metrics.ssrOwned) : null),
    [community, metrics.hasTracked, metrics.ssrOwned],
  );
  const pctOf = (n: number, of: number) => (of > 0 ? Math.round((100 * n) / of) : 0);

  // Adventurers featured on a banner that is live right now → when that banner ends
  const { data: banners = [] } = useBanners();
  // Where each adventurer is recruited from, for the Big Picture chart:
  // featured / festival banners = limited, rotating banners = rotating, anyone else = standard
  const adventurerSources = useMemo(() => {
    const m = new Map<string, AdventurerSource>();
    for (const b of banners) {
      const id = b.featured_adventurer_id;
      if (!id) continue;
      if (b.category === 'featured' || b.category === 'festival') m.set(id, 'limited');
      else if (b.category === 'rotating' && !m.has(id)) m.set(id, 'rotating');
    }
    return m;
  }, [banners]);

  const liveBannerEnds = useMemo(() => {
    const now = Date.now();
    const ends = new Map<string, number>();
    for (const b of banners) {
      if (!b.featured_adventurer_id || bannerState(b, now) !== 'live') continue;
      const end = b.end_at ? Date.parse(b.end_at) : Number.MAX_SAFE_INTEGER;
      const prev = ends.get(b.featured_adventurer_id);
      if (prev == null || end < prev) ends.set(b.featured_adventurer_id, end);
    }
    return ends;
  }, [banners]);

  // Filtered roster of all adventurers (including player character)
  const filteredAdventurers = useMemo(() => {
    let list = [...adventurers];

    if (search.trim()) {
      const q = search.toLowerCase();
      list = list.filter(
        (a) =>
          a.name.toLowerCase().includes(q) ||
          a.id.toLowerCase().includes(q) ||
          (a.name_ja ?? '').toLowerCase().includes(q) ||
          (a.description ?? '').toLowerCase().includes(q) ||
          (a.notes ?? '').toLowerCase().includes(q),
      );
    }

    if (roleFilter !== 'all') {
      list = list.filter(
        (a) =>
          a.role === roleFilter ||
          (roleFilter === 'Disrupter' && a.role === 'Disruptor') ||
          (roleFilter === 'Disruptor' && a.role === 'Disrupter'),
      );
    }

    if (elementFilter !== 'all') {
      list = list.filter((a) => a.element_specialization === elementFilter);
    }

    if (rarityFilter !== 'all') {
      list = list.filter((a) => a.rarity === rarityFilter);
    }

    if (weaponFilter !== 'all') {
      list = list.filter(
        (a) =>
          a.is_default ||
          a.weapon_type === weaponFilter ||
          (a.allowed_weapon_types && a.allowed_weapon_types.includes(weaponFilter)),
      );
    }

    if (ownershipFilter === 'recruited') {
      list = list.filter((a) => isRecruited(a));
    } else if (ownershipFilter === 'missing') {
      list = list.filter((a) => !isRecruited(a));
    }

    // Default sorting:
    //   1. adventurers on a live recruitment banner (the one ending soonest first)
    //   2. the Fated Adventurer (player character)
    //   3. the most recruited by the community, then sort_order, then name
    const owners = (a: DBAdventurer) => community?.byAdventurer.get(a.id)?.owners ?? -1;
    list.sort((a, b) => {
      const ba = liveBannerEnds.get(a.id);
      const bb = liveBannerEnds.get(b.id);
      if (ba != null || bb != null) {
        if (ba == null) return 1;
        if (bb == null) return -1;
        if (ba !== bb) return ba - bb;
      }
      if (a.is_default && !b.is_default) return -1;
      if (!a.is_default && b.is_default) return 1;
      if (owners(a) !== owners(b)) return owners(b) - owners(a);
      if (a.sort_order !== b.sort_order) return a.sort_order - b.sort_order;
      return a.name.localeCompare(b.name);
    });

    return list;
  }, [adventurers, search, roleFilter, elementFilter, rarityFilter, weaponFilter, ownershipFilter, isRecruited, liveBannerEnds, community]);

  async function handleWeaponSwitch(weaponType: string) {
    if (!defaultAdventurer) return;
    await updateWeaponMutation.mutateAsync({
      id: defaultAdventurer.id,
      weaponType,
    });
  }

  return (
    <div data-rarity-theme={theme} className="challenges-theme px-1 sm:px-3 pb-6 pt-2 lg:px-4 lg:pb-8 lg:pt-3 space-y-6 sm:space-y-8 max-w-7xl mx-auto text-white">
      <PageTitlePanel
        icon="/img/ui/Adventurer%20Icon.png"
        title={t('Adventurers')}
        hidden={introHidden}
        onToggleHidden={toggleIntro}
        description={
          <>
            {t('Build your roster of playable Outlanders adventurers and keep track of who you\'ve recruited. Each adventurer has a combat role, a weapon discipline and an elemental specialty, so a full roster gives you more options for your builds. Tap a card to inspect abilities, weapons and lore, mark the ones you\'ve recruited, or add the ones you\'re missing to your Hunter\'s Challenges')}
            <span className="text-mh-slate-200 font-semibold">{' '}{t('recruitment list')}</span>{' '}{t('so you know who to aim for.')}
          </>
        }
      >
        {/* Collection status */}
        <div className="flex flex-wrap items-center gap-1.5 bg-black/30 rounded-xl p-1 border border-[var(--border-subtle)]">
          <div className="px-2.5 py-0.5 text-center border-r border-[var(--border-subtle)]">
            <div className="flex items-center justify-center gap-1 text-[9px] uppercase font-bold text-[var(--theme-accent)]">
              <Bookmark size={10} />
              <span>{t('Recruited')}</span>
            </div>
            <div className="flex items-baseline justify-center gap-1">
              <span className="font-display text-sm font-black text-white">{metrics.recruitedCount}</span>
              <span className="text-[10px] text-mh-slate-500">/ {metrics.total}</span>
              <span className="text-[9px] font-bold text-emerald-400 ml-0.5">({metrics.percent}%)</span>
            </div>
          </div>

          <div className="px-2.5 py-0.5 text-center border-r border-[var(--border-subtle)]" title={t('Adventurers at max insight (level 7)')}>
            <div className="flex items-center justify-center gap-1 text-[9px] uppercase font-bold text-[var(--theme-accent)]">
              <Star size={10} />
              <span>{t('Max Insight')}</span>
            </div>
            <div className="flex items-baseline justify-center gap-1">
              <span className="font-display text-xs font-bold text-white">{metrics.maxInsightCount}</span>
              <span className="text-[10px] text-mh-slate-500">/ {metrics.total}</span>
            </div>
          </div>

          {/* SSR / SR owned (Fated Adventurer excluded), each against the community average */}
          {([
            { key: 'superior' as const, owned: metrics.ssrOwned, total: metrics.ssrTotal, avg: community?.ready ? community.avgSsr : null },
            { key: 'epic' as const, owned: metrics.srOwned, total: metrics.srTotal, avg: community?.ready ? community.avgSr : null },
          ]).map(({ key, owned, total, avg }) => {
            const cfg = ADVENTURER_RARITY_CONFIG[key];
            return (
              <div
                key={key}
                data-testid={`adventurer-${cfg.short.toLowerCase()}-stat`}
                className="px-2.5 py-0.5 text-center border-r border-[var(--border-subtle)]"
                title={
                  avg != null
                    ? t('You have {owned} of {total} {short} adventurers ({value}%). Hunters who track adventurers have {value2} on average ({value3}%).', { owned, total, short: cfg.short, value: pctOf(owned, total), value2: avg.toFixed(1), value3: pctOf(avg, total) })
                    : t('You have {owned} of {total} {short} adventurers.', { owned, total, short: cfg.short })
                }
              >
                <div className="flex items-baseline justify-center gap-1.5 text-[9px] font-bold uppercase">
                  <span style={{ color: cfg.color }}>{t(cfg.short)}</span>
                  {avg != null && <span className="normal-case font-semibold text-mh-slate-400">{t('avg')}{' '}{pctOf(avg, total)}%</span>}
                </div>
                <div className="flex items-baseline justify-center gap-1">
                  <span className="font-display text-xs font-bold" style={{ color: cfg.color }}>{pctOf(owned, total)}%</span>
                  <span className="text-[9px] text-mh-slate-500 font-bold">{owned}/{total}</span>
                </div>
              </div>
            );
          })}

          {/* Standing among hunters who track adventurers */}
          {community?.ready && (
            <div
              data-testid="adventurer-standing"
              className="px-2.5 py-0.5 text-center"
              title={
                standing
                  ? t('{hint} You have more SSRs than {beatsPct}% of the {trackers} hunters who track adventurers.', { hint: COLLECTOR_TIER_CONFIG[standing.tier].hint, beatsPct: standing.beatsPct, trackers: community.trackers })
                  : t('Mark the adventurers you\'ve recruited to compare your roster with {trackers} other hunters.', { trackers: community.trackers })
              }
            >
              <div className="flex items-center justify-center gap-1 text-[9px] uppercase font-bold text-[var(--theme-accent)]">
                <Users size={10} />
                <span>{t('vs')}{' '}{community.trackers}{' '}{t('hunters')}</span>
              </div>
              <div className="flex items-center justify-center gap-1.5">
                {standing ? (
                  <>
                    <span className={cn('font-display text-xs font-bold', COLLECTOR_TIER_CONFIG[standing.tier].className)}>
                      {t(COLLECTOR_TIER_CONFIG[standing.tier].label)}
                    </span>
                    <span className="text-[9px] text-mh-slate-400">{t('beats')}{' '}{standing.beatsPct}%</span>
                  </>
                ) : (
                  <span className="text-[10px] text-mh-slate-400">{t('Mark recruits to compare')}</span>
                )}
                <button
                  type="button"
                  data-testid="adventurer-more-insights"
                  onClick={() => setShowCommunityInsights((v) => !v)}
                  aria-expanded={showCommunityInsights}
                  aria-label={showCommunityInsights ? t('Hide more insights') : t('More insights: where you sit among other hunters')}
                  title={showCommunityInsights ? t('Hide more insights') : t('More insights: where you sit among other hunters')}
                  className={cn(
                    'flex h-5 w-5 items-center justify-center rounded-md border transition-colors',
                    showCommunityInsights
                      ? 'border-mh-gold-400 bg-mh-gold-500 text-slate-950'
                      : 'border-white/15 bg-white/5 text-[var(--theme-accent)] hover:border-white/30 hover:text-white',
                  )}
                >
                  <ChartScatter size={12} />
                </button>
              </div>
            </div>
          )}
        </div>
      </PageTitlePanel>

      {/* Where you sit among other hunters: SSR and SR quadrant charts */}
      {showCommunityInsights && community?.ready && (
        <AdventurerCommunityQuadrants
          stats={community}
          you={
            metrics.hasTracked
              ? {
                  superior: { owned: metrics.ssrOwned, insight: metrics.ssrInsight },
                  epic: { owned: metrics.srOwned, insight: metrics.srInsight },
                }
              : null
          }
          onClose={() => setShowCommunityInsights(false)}
        />
      )}

      <GuestSaveNotice collection="adventurer" count={collectionSet.size} noun="adventurers" />

      {/* ── Adventurers Roster ── */}
      <div className="space-y-4">
        {/* Toolbar Header */}
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-mh-slate-800 pb-3">
          <div className="flex flex-wrap items-center gap-2">
            <User size={16} className="text-mh-gold-400" />
            <h3 className="font-display text-sm font-bold uppercase tracking-wider text-mh-slate-200">
              {t('Adventurer Roster')}
            </h3>
            <span className="rounded-full bg-mh-slate-800 border border-mh-slate-700 px-2 py-0.5 text-xs text-mh-slate-400 font-semibold">
              {filteredAdventurers.length}{' '}{t('Adventurers')}
            </span>
            <SpoilerIndicator
              shown={spoilersShown}
              hidden={spoilerTotal}
              compact
            />
          </div>

          {/* Search, Filters & View Mode Switcher */}
          <div className="flex flex-wrap items-center gap-2">
            {/* Search */}
            <div className="relative min-w-[180px]">
              <Search size={13} className="absolute left-3 top-1/2 -translate-y-1/2 text-mh-slate-500" />
              <input
                type="text"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder={t('Search adventurers...')}
                className="w-full rounded-xl border border-mh-slate-700 bg-mh-slate-800 py-1.5 pl-8 pr-3 text-xs text-mh-slate-200 placeholder:text-mh-slate-500 focus:border-mh-gold-500/50 focus:outline-none"
              />
            </div>

            {/* Ownership Filter */}
            <div className="flex items-center rounded-xl border border-mh-slate-750 bg-mh-slate-900 p-0.5">
              {(
                [
                  { id: 'all', label: 'All' },
                  { id: 'recruited', label: 'Recruited' },
                  { id: 'missing', label: 'Missing' },
                ] as const
              ).map((opt) => (
                <button
                  key={opt.id}
                  type="button"
                  onClick={() => setOwnershipFilter(opt.id)}
                  className={cn(
                    'rounded-lg px-2.5 py-1 text-xs font-semibold transition-all',
                    ownershipFilter === opt.id
                      ? 'bg-mh-gold-500 text-slate-950 font-bold shadow-sm'
                      : 'text-mh-slate-400 hover:text-white',
                  )}
                >
                  {t(opt.label)}
                </button>
              ))}
            </div>

            {/* Role Filter */}
            <div className="flex items-center rounded-xl border border-mh-slate-750 bg-mh-slate-900 p-0.5">
              <button
                type="button"
                onClick={() => setRoleFilter('all')}
                className={cn(
                  'rounded-lg px-2.5 py-1 text-xs font-semibold transition-all',
                  roleFilter === 'all' ? 'bg-mh-slate-800 text-mh-gold-400' : 'text-mh-slate-400 hover:text-white',
                )}
              >
                {t('All Roles')}
              </button>
              {ADVENTURER_ROLES.map((r) => {
                const cfg = ADVENTURER_ROLE_CONFIG[r];
                const isSelected = roleFilter === r;
                return (
                  <button
                    key={r}
                    type="button"
                    onClick={() => setRoleFilter(isSelected ? 'all' : r)}
                    className={cn(
                      'inline-flex items-center gap-1.5 rounded-lg px-2.5 py-1 text-xs font-semibold transition-all',
                      isSelected ? `${cfg.bg} ${cfg.text} ring-1 ${cfg.border}` : 'text-mh-slate-400 hover:text-white',
                    )}
                  >
                    <RoleIcon role={r} size={26} />
                    <span>{t(r)}</span>
                  </button>
                );
              })}
            </div>

            {/* Element Filter */}
            <select
              value={elementFilter}
              onChange={(e) => setElementFilter(e.target.value)}
              className="rounded-xl border border-mh-slate-700 bg-mh-slate-800 px-3 py-1.5 text-xs text-mh-slate-300 focus:border-mh-gold-500/50 focus:outline-none"
            >
              <option value="all">{t('All Elements')}</option>
              {Object.values(ELEMENT_OPTIONS).map((opt) => (
                <option key={opt.id} value={opt.id}>
                  {t(opt.label)}
                </option>
              ))}
            </select>

            {/* Rarity Filter */}
            <select
              value={rarityFilter}
              onChange={(e) => setRarityFilter(e.target.value as 'all' | AdventurerRarity)}
              className="rounded-xl border border-mh-slate-700 bg-mh-slate-800 px-3 py-1.5 text-xs text-mh-slate-300 focus:border-mh-gold-500/50 focus:outline-none"
            >
              <option value="all">{t('All Rarities')}</option>
              {ADVENTURER_RARITIES.map((r) => (
                <option key={r} value={r}>
                  {t(ADVENTURER_RARITY_CONFIG[r].label)}
                </option>
              ))}
            </select>

            {/* Weapon Filter */}
            <select
              value={weaponFilter}
              onChange={(e) => setWeaponFilter(e.target.value)}
              className="rounded-xl border border-mh-slate-700 bg-mh-slate-800 px-3 py-1.5 text-xs text-mh-slate-300 focus:border-mh-gold-500/50 focus:outline-none"
            >
              <option value="all">{t('All Weapons')}</option>
              {WEAPON_TYPES.map((w) => (
                <option key={w.id} value={w.id}>
                  {t(w.name)}
                </option>
              ))}
            </select>

            {/* View Mode Switcher */}
            <div className="flex items-center rounded-xl border border-mh-slate-700 bg-mh-slate-850 p-0.5">
              <button
                type="button"
                onClick={() => setViewMode('grid')}
                title={t('Grid View')}
                className={cn(
                  'rounded-lg p-1.5 transition-colors',
                  viewMode === 'grid'
                    ? 'bg-mh-gold-500 text-slate-950 font-bold'
                    : 'text-mh-slate-400 hover:text-white',
                )}
              >
                <LayoutGrid size={15} />
              </button>
              <button
                type="button"
                onClick={() => setViewMode('table')}
                title={t('Table View')}
                className={cn(
                  'rounded-lg p-1.5 transition-colors',
                  viewMode === 'table'
                    ? 'bg-mh-gold-500 text-slate-950 font-bold'
                    : 'text-mh-slate-400 hover:text-white',
                )}
              >
                <List size={15} />
              </button>
              <button
                type="button"
                data-testid="adventurer-big-picture-button"
                onClick={() => setBigPicture(true)}
                title={t('Big Picture: every adventurer by how many hunters own them')}
                aria-pressed={bigPicture}
                className={cn(
                  'flex items-center gap-1 rounded-lg px-2 py-1.5 text-xs font-semibold transition-colors',
                  bigPicture ? 'bg-mh-gold-500 text-slate-950 font-bold' : 'text-mh-slate-400 hover:text-white',
                )}
              >
                <Telescope size={15} />
                <span>{t('Big Picture')}</span>
              </button>
            </div>
          </div>
        </div>

        {/* Content Render: Grid vs Table */}
        {isLoading ? (
          <div className="flex h-48 items-center justify-center">
            <span className="text-xs text-mh-gold-400">{t('Loading adventurers...')}</span>
          </div>
        ) : filteredAdventurers.length === 0 ? (
          <div className="flex flex-col items-center justify-center rounded-2xl border border-dashed border-mh-slate-750 bg-mh-slate-900/40 p-12 text-center">
            <User size={36} className="text-mh-slate-600 mb-2" />
            <p className="text-xs font-semibold text-mh-slate-400">{t('No adventurers match your filter criteria.')}</p>
          </div>
        ) : viewMode === 'grid' ? (
          /* Grid View */
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
            {filteredAdventurers.map((adv) => (
              <AdventurerCard
                key={adv.id}
                adventurer={adv}
                isRecruited={isRecruited(adv)}
                insightLevel={getInsightLevel(adv)}
                challenge={getAdventurerChallenge(challenges, adv.id)}
                onToggleRecruit={() => handleToggleRecruit(adv)}
                onSetInsight={(level) => handleSetInsight(adv, level)}
                challengeActions={challengeActions}
                onClick={() => setInspectedAdventurer(adv)}
                favouriteGifts={favouriteGiftsByAdventurer?.get(adv.id)}
                communityStat={adv.is_default ? undefined : community?.byAdventurer.get(adv.id)}
              />
            ))}
          </div>
        ) : (
          /* Table View */
          <div className="w-full max-w-full overflow-x-auto rounded-2xl border border-mh-slate-750 bg-mh-slate-900/80 shadow-md [&_thead_th:first-child]:rounded-tl-2xl [&_thead_th:last-child]:rounded-tr-2xl">
            <table className="w-full text-left text-xs text-mh-slate-300">
              <thead className="border-b border-mh-slate-750 bg-mh-slate-950/80 text-[11px] font-bold uppercase tracking-wider text-mh-slate-400">
                <tr>
                  <th className="py-3 pl-3 pr-2 sm:pl-4">{t('Adventurer')}</th>
                  <th className="px-2 py-3 sm:px-3 whitespace-nowrap">{t('Role')}</th>
                  <th className="px-2 py-3 sm:px-3 text-center whitespace-nowrap">{t('Recruitment')}</th>
                  <th className="px-2 py-3 sm:px-3 text-center whitespace-nowrap">{t('Insight')}</th>
                  <th className="py-3 pl-2 pr-3 sm:pl-3 sm:pr-4 text-right whitespace-nowrap">{t('Details')}</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-mh-slate-800">
                {filteredAdventurers.map((adv) => {
                  const roleKey = (adv.role === 'Disruptor' ? 'Disrupter' : adv.role) as 'Assault' | 'Disrupter' | 'Support';
                  const roleCfg = ADVENTURER_ROLE_CONFIG[roleKey] || ADVENTURER_ROLE_CONFIG.Assault;
                  const RoleIcon = ROLE_ICONS[roleKey] || ROLE_ICONS.Assault;
                  const recruited = isRecruited(adv);

                  return (
                    <tr
                      key={adv.id}
                      onClick={() => setInspectedAdventurer(adv)}
                      className={cn(
                        'hover:bg-mh-slate-800/60 cursor-pointer transition-colors',
                        recruited ? 'bg-mh-slate-900/40' : 'opacity-60',
                      )}
                    >
                      {/* Character Info */}
                      <td className="py-2.5 pl-3 pr-2 sm:py-3 sm:pl-4 min-w-[180px]">
                        <div className="flex items-center gap-2.5 sm:gap-3 min-w-0">
                          <div className="relative h-10 w-10 sm:h-[50px] sm:w-[50px] shrink-0 flex items-center justify-center">
                            {adv.image ? (
                              <img
                                src={adv.image}
                                alt={t(adv.name)}
                                className="h-full w-full object-contain drop-shadow-md"
                              />
                            ) : (
                              <User size={24} className="text-mh-slate-500" />
                            )}
                          </div>
                          <div className="min-w-0 flex-1">
                            <div className="flex items-center gap-1.5 flex-wrap">
                              <p className="font-bold text-mh-slate-100 truncate">{t(adv.name)}</p>
                              <AdventurerRarityBadge rarity={adv.rarity} className="!rounded !px-1.5 !py-0 !text-[9px]" />
                              {adv.is_default && (
                                <span className="rounded bg-mh-gold-500/20 border border-mh-gold-500/40 px-1.5 py-0.2 text-[9px] font-bold text-mh-gold-300 uppercase">
                                  {t('You')}
                                </span>
                              )}
                              {Boolean(adv.youtube_url) && (
                                <span
                                  title={t('Character Guide Video Available')}
                                  className="shrink-0 inline-flex items-center justify-center text-red-500 hover:text-red-400"
                                >
                                  <YouTubeIcon size={16} className="text-red-500 fill-red-500" />
                                </span>
                              )}
                              {(adv.status === 'not_in_game' || adv.is_spoiler) && (
                                <span
                                  className="rounded bg-amber-500/25 border border-amber-500/50 px-1.5 py-0.2 text-[9px] font-bold text-amber-300 uppercase tracking-wider"
                                  title={t('***Spoiler***')}
                                >
                                  {t('Coming')}
                                </span>
                              )}
                            </div>
                            {adv.name_ja && (
                              <p className="text-[10px] text-mh-slate-500 truncate">{t(adv.name_ja)}</p>
                            )}
                            {!adv.is_default && community?.byAdventurer.get(adv.id) && (
                              <CommunityStatLine stat={community.byAdventurer.get(adv.id)!} className="mt-1 w-fit max-w-full" />
                            )}
                          </div>
                        </div>
                      </td>

                      {/* Role */}
                      <td className="px-2 py-2.5 sm:px-3 sm:py-3 whitespace-nowrap">
                        <span className={cn('inline-flex items-center gap-1 sm:gap-1.5 rounded-md px-2 py-0.5 text-[10px] font-bold border', roleCfg.bg, roleCfg.text, roleCfg.border)}>
                          <RoleIcon size={18} />
                          <span>{t(roleCfg.label)}</span>
                        </span>
                      </td>

                      {/* Recruitment Status */}
                      <td className="px-2 py-2.5 sm:px-3 sm:py-3 text-center whitespace-nowrap" onClick={(e) => e.stopPropagation()}>
                        {adv.is_default ? (
                          <span className="inline-flex items-center gap-1 rounded-full bg-mh-gold-500/15 border border-mh-gold-500/35 px-2.5 py-0.5 text-[10px] font-bold text-mh-gold-300">
                            <Sparkles size={11} />
                            <span>{t('Default')}</span>
                          </span>
                        ) : (
                          <button
                            type="button"
                            onClick={() => handleToggleRecruit(adv)}
                            className={cn(
                              'inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-[10px] font-bold transition-transform hover:scale-105 active:scale-95',
                              recruited
                                ? 'bg-emerald-500/20 text-emerald-300 border border-emerald-500/40 shadow-sm'
                                : 'bg-mh-slate-800 text-mh-slate-400 border border-mh-slate-700 hover:bg-mh-slate-700 hover:text-white',
                            )}
                          >
                            {recruited ? (
                              <>
                                <CheckCircle2 size={11} />
                                <span>{t('Recruited')}</span>
                              </>
                            ) : (
                              <>
                                <Plus size={11} />
                                <span>{t('Recruit')}</span>
                              </>
                            )}
                          </button>
                        )}
                      </td>

                      {/* Insight */}
                      <td className="px-2 py-2.5 sm:px-3 sm:py-3 text-center whitespace-nowrap" onClick={(e) => e.stopPropagation()}>
                        {recruited ? (
                          <div className="flex justify-center">
                            <InsightPicker
                              level={Math.max(1, getInsightLevel(adv))}
                              onChange={(level) => handleSetInsight(adv, level)}
                            />
                          </div>
                        ) : (
                          <span className="text-mh-slate-600">—</span>
                        )}
                      </td>

                      {/* Details */}
                      <td className="py-2.5 pl-2 pr-3 sm:py-3 sm:pl-3 sm:pr-4 text-right whitespace-nowrap" onClick={(e) => e.stopPropagation()}>
                        <button
                          type="button"
                          onClick={() => setInspectedAdventurer(adv)}
                          className="rounded-lg p-1 text-mh-slate-400 hover:bg-mh-slate-800 hover:text-white transition-colors"
                          title={t('Inspect character details')}
                        >
                          <Eye size={15} />
                        </button>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* ── Page Guide Video (YouTube) ── */}
      {guideEmbedUrl && (
        <section className="mt-8 rounded-2xl border border-mh-slate-700 bg-mh-slate-850/80 p-5 sm:p-6 shadow-xl backdrop-blur-sm">
          <div className="flex flex-wrap items-center justify-between gap-3 mb-4">
            <div className="flex items-center gap-3">
              <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-red-500/15 text-red-400 border border-red-500/30">
                <Video size={20} />
              </div>
              <div>
                <h3 className="font-display text-base font-bold text-white flex items-center gap-2">
                  <span>{t(pageGuide?.title || t('Adventurer System Guide'))}</span>
                  <span className="rounded-full bg-red-500/20 px-2 py-0.5 text-[10px] font-bold uppercase tracking-wider text-red-300 border border-red-500/30">
                    {t('YouTube Guide')}
                  </span>
                </h3>
                <p className="text-xs text-mh-slate-400 mt-0.5">
                  {t(pageGuide?.description ||
                    t('Watch this video overview to learn more about Outlanders adventurers, roles, recruitment, and insight progression.'))}
                </p>
              </div>
            </div>

            {pageGuide?.youtube_url && (
              <a
                href={pageGuide.youtube_url}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1.5 rounded-xl border border-mh-slate-700 bg-mh-slate-800 px-3.5 py-1.5 text-xs font-semibold text-mh-slate-300 hover:border-red-500/50 hover:bg-red-500/10 hover:text-red-300 transition-all shadow-sm"
              >
                <span>{t('Watch on YouTube')}</span>
                <ExternalLink size={13} />
              </a>
            )}
          </div>

          <div className="relative w-full max-w-4xl mx-auto aspect-video overflow-hidden rounded-xl border border-mh-slate-700 bg-black shadow-2xl">
            <iframe
              src={guideEmbedUrl}
              title={t(pageGuide?.title || t('Adventurer System Guide'))}
              allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share"
              allowFullScreen
              className="absolute inset-0 h-full w-full border-0"
            />
          </div>
        </section>
      )}

      {/* ── Detail Modal ── */}
      {inspectedAdventurer && (
        <AdventurerModal
          adventurer={
            inspectedAdventurer.is_default && defaultAdventurer
              ? defaultAdventurer
              : inspectedAdventurer
          }
          open={Boolean(inspectedAdventurer)}
          onClose={() => {
            setInspectedAdventurer(null);
            if (searchParams.has('adventurer') || searchParams.has('id')) {
              const next = new URLSearchParams(searchParams);
              next.delete('adventurer');
              next.delete('id');
              setSearchParams(next, { replace: true });
            }
          }}
          isRecruited={isRecruited(inspectedAdventurer)}
          insightLevel={getInsightLevel(inspectedAdventurer)}
          challenge={getAdventurerChallenge(challenges, inspectedAdventurer.id)}
          onToggleRecruit={() => handleToggleRecruit(inspectedAdventurer)}
          onSetInsight={(level) => handleSetInsight(inspectedAdventurer, level)}
          challengeActions={challengeActions}
          onSelectWeapon={handleWeaponSwitch}
          communityStat={inspectedAdventurer.is_default ? undefined : community?.byAdventurer.get(inspectedAdventurer.id)}
          communityTrackers={community?.ready ? community.trackers : undefined}
        />
      )}

      {/* ── Big Picture: full-screen overview by community ownership ── */}
      {bigPicture && (
        <AdventurerBigPicture
          adventurers={metrics.recruitable}
          isRecruited={isRecruited}
          community={community}
          sources={adventurerSources}
          onInspect={setInspectedAdventurer}
          onClose={() => setBigPicture(false)}
        />
      )}

      {/* ── Login Modal for Guest Hunters ── */}
      <LoginModal
        open={loginModalOpen}
        onClose={() => setLoginModalOpen(false)}
      />
    </div>
  );
}
