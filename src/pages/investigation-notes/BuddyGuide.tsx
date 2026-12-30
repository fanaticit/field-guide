// ─────────────────────────────────────────────────────────────
// BuddyGuide — Investigation Notes view for MHO Companions (Buddies) with Collection
// ─────────────────────────────────────────────────────────────
import { useState, useMemo, useEffect } from 'react';
import { useSearchParams } from '../../i18n/router';
import {
  Search,
  Cat,
  LayoutGrid,
  List,
  Info,
  CheckCircle2,
  Bookmark,
  Layers,
  Plus,
  Check,
} from 'lucide-react';
import {
  type DBBuddy,
  type BuddyTier,
  BUDDY_TIERS,
  BUDDY_TIER_RARITY,
  BUDDY_ROLES,
  TIER_CONFIG,
  ROLE_CONFIG,
  BUDDY_MAX_TIER_LEVEL,
} from '../../data/schemas/buddy';
import { ADVENTURER_RARITY_CONFIG } from '../../data/schemas/adventurer';
import { usePublicBuddies, useAllBuddySkills, useAllTopBuddyPairings } from '../../hooks/useAdminBuddies';
import { usePublicAdventurers } from '../../hooks/useAdminAdventurers';
import type { BuddySkill } from '../../data/schemas/buddy';
import { useUserBuddyCollection } from '../../hooks/useUserBuddyCollection';
import {
  useHunterChallenges,
  useAddBuddyChallenge,
  useUpdateChallengeStatus,
  useDeleteChallenge,
  getBuddyChallenge,
  challengeGoalUpdate,
  type HunterChallenge,
} from '../../hooks/useHunterChallenges';
import { useAuthStore } from '../../store/authStore';
import { useUIStore } from '../../store/uiStore';
import { DEFAULT_SECTION_THEMES } from '../../config/themes';
import BuddyCard from './BuddyCard';
import BuddyModal from './BuddyModal';
import { resolvePairings, type ResolvedPairing } from './BuddyPairings';
import { BuddyTierPicker } from './BuddyTierLevel';
import PageTitlePanel from '../../components/layout/PageTitlePanel';
import type { BuddyChallengeActions } from './BuddyChallengeButton';
import LoginModal from '../../components/auth/LoginModal';
import GuestSaveNotice from '../../components/auth/GuestSaveNotice';
import { ROLE_ICONS } from '../../components/RoleIcon';
import { cn } from '../../lib/utils';
import { useT } from '../../i18n/useT';

type ViewMode = 'grid' | 'table';
type OwnershipFilter = 'all' | 'owned' | 'unowned';
const INTRO_HIDDEN_KEY = 'buddies-intro-hidden';

const TIER_ORDER: Record<BuddyTier, number> = {
  SSR: 3,
  SR: 2,
  R: 1,
};

export default function BuddyGuide() {
  const t = useT();
  const [search, setSearch] = useState('');
  const [selectedTier, setSelectedTier] = useState<string>('all');
  const [selectedRole, setSelectedRole] = useState<string>('all');
  const [ownershipFilter, setOwnershipFilter] = useState<OwnershipFilter>('all');
  const [viewMode, setViewMode] = useState<ViewMode>('grid');
  const [inspectedBuddy, setInspectedBuddy] = useState<DBBuddy | null>(null);
  const [loginModalOpen, setLoginModalOpen] = useState(false);

  const { user, profile } = useAuthStore();
  const theme = useUIStore((s) => s.sectionThemes['/challenges'] ?? DEFAULT_SECTION_THEMES['/challenges']);
  const [introHidden, setIntroHidden] = useState(() => localStorage.getItem(INTRO_HIDDEN_KEY) === '1');

  const toggleIntro = () => {
    const next = !introHidden;
    setIntroHidden(next);
    localStorage.setItem(INTRO_HIDDEN_KEY, next ? '1' : '0');
  };

  const [searchParams] = useSearchParams();
  const { data: buddies = [], isLoading } = usePublicBuddies({
    showSpoilers: Boolean(profile?.show_spoilers),
  });
  const { data: allSkills = [] } = useAllBuddySkills();
  const { data: topPairingsByBuddy } = useAllTopBuddyPairings();
  const { data: pairingAdventurers = [] } = usePublicAdventurers({ showSpoilers: Boolean(profile?.show_spoilers) });
  /** Per buddy: its "best" pairings, or its "good" ones when it has no best (named adventurers before Fated styles). */
  const cardPairings = useMemo(() => {
    const map = new Map<string, { rating: 'best' | 'good'; pairings: ResolvedPairing[] }>();
    if (!topPairingsByBuddy) return map;
    for (const [buddyId, list] of topPairingsByBuddy) {
      const resolved = resolvePairings(list, pairingAdventurers).sort((a, b) => Number(a.kind === 'fated') - Number(b.kind === 'fated'));
      for (const rating of ['best', 'good'] as const) {
        const subset = resolved.filter((p) => p.rating === rating);
        if (subset.length) {
          map.set(buddyId, { rating, pairings: subset });
          break;
        }
      }
    }
    return map;
  }, [topPairingsByBuddy, pairingAdventurers]);
  /** Unique skills per buddy, shown on cards that have no best/good adventurer match. */
  const uniqueSkillsByBuddy = useMemo(() => {
    const map = new Map<string, BuddySkill[]>();
    for (const sk of allSkills) {
      if (sk.kind !== 'other') continue;
      map.set(sk.buddy_id, [...(map.get(sk.buddy_id) ?? []), sk]);
    }
    for (const list of map.values()) list.sort((a, b) => a.sort_order - b.sort_order);
    return map;
  }, [allSkills]);

  const [failedImages, setFailedImages] = useState<Record<string, boolean>>({});
  // Open buddy detail modal if specified in URL (?buddy=... or ?id=...)
  useEffect(() => {
    const buddyParam = searchParams.get('buddy') || searchParams.get('id');
    if (!buddyParam || buddies.length === 0) return;

    const query = buddyParam.trim().toLowerCase();
    const matched = buddies.find(
      (b) => b.id.toLowerCase() === query || b.name.toLowerCase() === query,
    );
    if (matched) {
      setInspectedBuddy(matched);
    }
  }, [searchParams, buddies]);

  // Group skills by buddy_id for quick search lookup
  const skillsByBuddyId = useMemo(() => {
    const map = new Map<string, string[]>();
    for (const skill of allSkills) {
      const existing = map.get(skill.buddy_id) || [];
      if (skill.name) existing.push(skill.name.toLowerCase());
      if (skill.description) existing.push(skill.description.toLowerCase());
      map.set(skill.buddy_id, existing);
    }
    return map;
  }, [allSkills]);

  const {
    collectionMap,
    toggleBuddyCollected,
    setBuddyTierLevel,
    removeBuddyFromCollection,
    getTierLevel,
  } = useUserBuddyCollection();

  const { data: challenges = [] } = useHunterChallenges(user?.id);
  const addBuddyChallenge = useAddBuddyChallenge();
  const updateChallenge = useUpdateChallengeStatus();
  const deleteChallenge = useDeleteChallenge();

  // Keep an open buddy challenge in sync when tier level or collection changes
  // tierLevel: -1 = unowned, 0 = Tier 0, 1 = Tier 1, 2 = Tier 2 (Max)
  const syncChallenge = (buddy: DBBuddy, tierLevel: number) => {
    const challenge = getBuddyChallenge(challenges, buddy.id);
    if (!challenge || (challenge.status !== 'crafting' && challenge.status !== 'upgrading')) return;
    const curRarity = tierLevel >= 0 ? Math.min(3, tierLevel + 1) : 0;
    const target = Math.max(1, Math.min(3, challenge.max_rarity || 1));
    const done = curRarity >= target;
    updateChallenge.mutate({
      challengeId: challenge.id,
      status: done ? 'completed' : curRarity > 0 ? 'upgrading' : 'crafting',
      currentRarity: curRarity,
      completedAt: done ? new Date().toISOString() : null,
    });
  };

  const handleToggleCollected = (buddy: DBBuddy) => {
    const isCurrentlyOwned = Boolean(collectionMap[buddy.id]);
    toggleBuddyCollected(buddy.id);
    // If was owned, it's being removed (-1); if was not owned, it starts at Tier 0
    syncChallenge(buddy, isCurrentlyOwned ? -1 : 0);
  };

  const handleSetTier = (buddy: DBBuddy, level: number) => {
    setBuddyTierLevel(buddy.id, level);
    syncChallenge(buddy, level);
  };

  // Send to Challenges pop-up (goal: 1 = recruit, 2 = Tier 1, 3 = Tier 2 Max)
  const challengeActions: BuddyChallengeActions = {
    userId: user?.id,
    onRequireLogin: () => setLoginModalOpen(true),
    onAdd: async (buddy, targetGoal) => {
      if (!user) return null;
      const currentTier = collectionMap[buddy.id] ? getTierLevel(buddy.id) : -1;
      const res = await addBuddyChallenge.mutateAsync({
        userId: user.id,
        buddyId: buddy.id,
        buddyName: buddy.name,
        pieceImage: buddy.image,
        tier: buddy.tier,
        role: buddy.role,
        currentTierLevel: currentTier,
        targetTierLevel: targetGoal,
      });
      return res.challenge;
    },
    onRemove: (challenge) => deleteChallenge.mutateAsync(challenge.id),
    onChangeGoal: (challenge: HunterChallenge, goal: number) => updateChallenge.mutateAsync(challengeGoalUpdate(challenge, goal)),
  };

  // Filter and sort buddies
  const filtered = useMemo(() => {
    let list = [...buddies];

    if (search.trim()) {
      const q = search.toLowerCase();
      list = list.filter((b) => {
        const matchesBasic =
          b.name.toLowerCase().includes(q) ||
          b.id.toLowerCase().includes(q) ||
          (b.name_ja ?? '').toLowerCase().includes(q) ||
          (b.core_passive ?? '').toLowerCase().includes(q) ||
          (b.description ?? '').toLowerCase().includes(q);

        if (matchesBasic) return true;

        // Also check companion's active, passive, and unique skills
        const companionSkills = skillsByBuddyId.get(b.id);
        if (companionSkills && companionSkills.some((text) => text.includes(q))) {
          return true;
        }

        return false;
      });
    }

    if (selectedTier !== 'all') {
      list = list.filter((b) => b.tier === selectedTier);
    }

    if (selectedRole !== 'all') {
      list = list.filter((b) => b.role === selectedRole);
    }

    if (ownershipFilter === 'owned') {
      list = list.filter((b) => Boolean(collectionMap[b.id]));
    } else if (ownershipFilter === 'unowned') {
      list = list.filter((b) => !collectionMap[b.id]);
    }

    // Default sorting: Tier (SSR -> SR -> R) then sort_order then name
    list.sort((a, b) => {
      const tierDiff = (TIER_ORDER[b.tier] || 0) - (TIER_ORDER[a.tier] || 0);
      if (tierDiff !== 0) return tierDiff;
      if (a.sort_order !== b.sort_order) return a.sort_order - b.sort_order;
      return a.name.localeCompare(b.name);
    });

    return list;
  }, [buddies, search, selectedTier, selectedRole, ownershipFilter, collectionMap, skillsByBuddyId]);

  // Statistics
  // Excludes debug and unreleased/not-in-game items from collected metrics
  const stats = useMemo(() => {
    const eligibleBuddies = buddies.filter((b) => {
      if (b.status !== 'in_game') return false;
      if (b.is_spoiler) return false;
      if (b.is_debug) return false;
      const reason = b.status_reason?.toLowerCase() ?? '';
      if (reason.includes('debug') || reason.includes('upcoming') || reason.includes('not in game')) return false;
      const name = b.name?.toLowerCase() ?? '';
      if (name.includes('debug')) return false;
      return true;
    });

    const total = eligibleBuddies.length;
    const eligibleCollected = eligibleBuddies.filter((b) => Boolean(collectionMap[b.id])).length;
    const progressPct = total > 0 ? Math.round((eligibleCollected / total) * 100) : 0;
    const maxTierCount = eligibleBuddies.filter(
      (b) => getTierLevel(b.id) >= BUDDY_MAX_TIER_LEVEL,
    ).length;

    const tiers = {} as Record<BuddyTier, { total: number; owned: number }>;
    for (const tier of BUDDY_TIERS) {
      const inTier = eligibleBuddies.filter((b) => b.tier === tier);
      tiers[tier] = { total: inTier.length, owned: inTier.filter((b) => collectionMap[b.id]).length };
    }

    return { total, totalCollected: eligibleCollected, progressPct, maxTierCount, tiers };
  }, [buddies, collectionMap, getTierLevel]);

  return (
    <div data-rarity-theme={theme} className="challenges-theme flex flex-col gap-6 px-3 sm:px-6 pb-6 pt-2 lg:px-8 lg:pb-8 lg:pt-3 text-white max-w-7xl mx-auto w-full">
      <PageTitlePanel
        icon="/img/ui/Buddy%20Icon.png"
        title={t('Buddies')}
        hidden={introHidden}
        onToggleHidden={toggleIntro}
        description={
          <>
            {t('Collect the Aesoland companions that fight alongside you. Each buddy has a rarity, a combat role (Assault, Disruptor or Support), a core passive, and unique abilities. Search companions by name, combat role, or keywords in their core passive and combat skills. Tap a card to inspect abilities and track your buddy tier level (Tier 0 to Tier 2 Max), or add the ones you\'re missing to your Hunter\'s Challenges')}{' '}
            <span className="text-mh-slate-200 font-semibold">{t('recruitment list')}</span>{' '}{t('so you know who to aim for.')}
          </>
        }
      >
        {/* Collection status */}
        <div className="flex flex-wrap items-center gap-1.5 bg-black/30 rounded-xl p-1 border border-[var(--border-subtle)]">
          <div className="px-2.5 py-0.5 text-center border-r border-[var(--border-subtle)]">
            <div className="flex items-center justify-center gap-1 text-[9px] uppercase font-bold text-[var(--theme-accent)]">
              <Bookmark size={10} />
              <span>{t('Collected')}</span>
            </div>
            <div className="flex items-baseline justify-center gap-1">
              <span className="font-display text-sm font-black text-white">{stats.totalCollected}</span>
              <span className="text-[10px] text-mh-slate-500">/ {stats.total}</span>
              <span className="text-[9px] font-bold text-emerald-400 ml-0.5">({stats.progressPct}%)</span>
            </div>
          </div>

          <div className="px-2.5 py-0.5 text-center border-r border-[var(--border-subtle)]" title={t('Buddies at max tier (Tier 2)')}>
            <div className="flex items-center justify-center gap-1 text-[9px] uppercase font-bold text-[var(--theme-accent)]">
              <Layers size={10} />
              <span>{t('Max Tier')}</span>
            </div>
            <div className="flex items-baseline justify-center gap-1">
              <span className="font-display text-xs font-bold text-white">{stats.maxTierCount}</span>
              <span className="text-[10px] text-mh-slate-500">/ {stats.total}</span>
            </div>
          </div>

          {BUDDY_TIERS.map((tier) => {
            const cfg = ADVENTURER_RARITY_CONFIG[BUDDY_TIER_RARITY[tier]];
            const tierStats = stats.tiers[tier];
            return (
              <div key={tier} className="px-2 py-0.5 text-center" title={t('{owned} of {total} {tier} buddies collected', { owned: tierStats.owned, total: tierStats.total, tier })}>
                <span className="block text-[9px] font-bold" style={{ color: cfg.color }}>{t(cfg.label)}</span>
                <div className="flex items-baseline justify-center gap-1">
                  <span className="font-display text-xs font-bold" style={{ color: cfg.color }}>{tierStats.owned}</span>
                  <span className="text-[9px] text-mh-slate-500 font-bold">/ {tierStats.total}</span>
                </div>
              </div>
            );
          })}
        </div>
      </PageTitlePanel>

      <GuestSaveNotice collection="buddy" count={Object.keys(collectionMap).length} noun="buddies" />

      {/* ── Filter & Search Toolbar ── */}
      <div className="flex flex-col md:flex-row items-stretch md:items-center justify-between gap-4">
        {/* Search */}
        <div className="relative flex-1 max-w-md">
          <Search size={16} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-mh-slate-500" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder={t('Search buddies by name, core passive, or ability keywords...')}
            className="w-full rounded-xl border border-mh-slate-750 bg-mh-slate-900/90 pl-10 pr-4 py-2.5 text-xs text-mh-slate-100 placeholder-mh-slate-500 outline-none focus:border-mh-gold-500/50 shadow-inner"
          />
        </div>

        {/* Filters Toolbar */}
        <div className="flex flex-wrap items-center gap-3">
          {/* Ownership Filter */}
          <div className="flex items-center rounded-xl bg-mh-slate-900/90 p-1 border border-mh-slate-750 text-xs">
            <button
              onClick={() => setOwnershipFilter('all')}
              className={cn(
                'rounded-lg px-2.5 py-1 font-semibold transition-all',
                ownershipFilter === 'all'
                  ? 'bg-mh-gold-500 text-slate-950 font-bold shadow-sm'
                  : 'text-mh-slate-400 hover:text-white',
              )}
            >
              {t('All')}
            </button>
            <button
              onClick={() => setOwnershipFilter('owned')}
              className={cn(
                'flex items-center gap-1 rounded-lg px-2.5 py-1 font-semibold transition-all',
                ownershipFilter === 'owned'
                  ? 'bg-emerald-500 text-slate-950 font-bold shadow-sm'
                  : 'text-mh-slate-400 hover:text-white',
              )}
            >
              <CheckCircle2 size={12} />
              <span>{t('Owned')}</span>
            </button>
            <button
              onClick={() => setOwnershipFilter('unowned')}
              className={cn(
                'rounded-lg px-2.5 py-1 font-semibold transition-all',
                ownershipFilter === 'unowned'
                  ? 'bg-mh-slate-750 text-white font-bold shadow-sm'
                  : 'text-mh-slate-400 hover:text-white',
              )}
            >
              {t('Missing')}
            </button>
          </div>

          {/* Tier Filter Chips */}
          <div className="flex items-center rounded-xl bg-mh-slate-900/90 p-1 border border-mh-slate-750 text-xs">
            <button
              onClick={() => setSelectedTier('all')}
              className={cn(
                'rounded-lg px-2.5 py-1 font-semibold transition-all',
                selectedTier === 'all'
                  ? 'bg-mh-gold-500 text-slate-950 font-bold shadow-sm'
                  : 'text-mh-slate-400 hover:text-white',
              )}
            >
              {t('All Tiers')}
            </button>
            {BUDDY_TIERS.map((tier) => (
              <button
                key={tier}
                onClick={() => setSelectedTier(tier)}
                className={cn(
                  'rounded-lg px-2 py-1 font-bold transition-all',
                  selectedTier === tier
                    ? tier === 'SSR'
                      ? 'bg-amber-500 text-slate-950 shadow-sm'
                      : tier === 'SR'
                        ? 'bg-purple-600 text-white shadow-sm'
                        : 'bg-blue-600 text-white shadow-sm'
                    : 'text-mh-slate-400 hover:text-white',
                )}
              >
                {t(tier)}
              </button>
            ))}
          </div>

          {/* Role Filter Chips */}
          <div className="flex items-center rounded-xl bg-mh-slate-900/90 p-1 border border-mh-slate-750 text-xs">
            <button
              onClick={() => setSelectedRole('all')}
              className={cn(
                'rounded-lg px-2.5 py-1 font-semibold transition-all',
                selectedRole === 'all'
                  ? 'bg-mh-gold-500 text-slate-950 font-bold shadow-sm'
                  : 'text-mh-slate-400 hover:text-white',
              )}
            >
              {t('All Roles')}
            </button>
            {BUDDY_ROLES.map((role) => {
              const RoleIcon = ROLE_ICONS[role];
              return (
                <button
                  key={role}
                  onClick={() => setSelectedRole(role)}
                  className={cn(
                    'flex items-center gap-1 rounded-lg px-2 py-1 font-semibold transition-all',
                    selectedRole === role
                      ? 'bg-mh-slate-750 text-white shadow-sm ring-1 ring-mh-gold-400'
                      : 'text-mh-slate-400 hover:text-white',
                  )}
                >
                  <RoleIcon size={24} />
                  <span>{t(role)}</span>
                </button>
              );
            })}
          </div>

          {/* View Mode Toggle */}
          <div className="flex items-center rounded-xl bg-mh-slate-900/90 p-1 border border-mh-slate-750 text-xs">
            <button
              onClick={() => setViewMode('grid')}
              title={t('Card Grid View')}
              className={cn(
                'rounded-lg p-1.5 transition-all',
                viewMode === 'grid'
                  ? 'bg-mh-slate-750 text-mh-gold-400 shadow-sm'
                  : 'text-mh-slate-400 hover:text-white',
              )}
            >
              <LayoutGrid size={16} />
            </button>
            <button
              onClick={() => setViewMode('table')}
              title={t('Table View')}
              className={cn(
                'rounded-lg p-1.5 transition-all',
                viewMode === 'table'
                  ? 'bg-mh-slate-750 text-mh-gold-400 shadow-sm'
                  : 'text-mh-slate-400 hover:text-white',
              )}
            >
              <List size={16} />
            </button>
          </div>
        </div>
      </div>

      {/* ── Main Content / Buddies Display ── */}
      {isLoading ? (
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4">
          {[...Array(8)].map((_, i) => (
            <div key={i} className="h-56 animate-pulse rounded-2xl border border-mh-slate-800 bg-mh-slate-900/50" />
          ))}
        </div>
      ) : filtered.length === 0 ? (
        <div className="flex flex-col items-center justify-center p-16 text-center text-mh-slate-500 min-h-[300px]">
          <Cat size={48} className="mb-3 opacity-30 text-mh-gold-400" />
          <h3 className="font-display text-base font-bold text-mh-slate-300">
            {t('No Companions Found')}
          </h3>
          <p className="text-xs text-mh-slate-400 mt-1 max-w-md">
            {search || selectedTier !== 'all' || selectedRole !== 'all' || ownershipFilter !== 'all'
              ? t('No buddies matched your active search and filter criteria.')
              : t('No active companions have been registered in the database yet.')}
          </p>
        </div>
      ) : viewMode === 'grid' ? (
        /* ── Grid View ── */
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
          {filtered.map((buddy) => (
            <BuddyCard
              key={buddy.id}
              buddy={buddy}
              collectionEntry={collectionMap[buddy.id]}
              challenge={getBuddyChallenge(challenges, buddy.id)}
              onToggleOwned={() => handleToggleCollected(buddy)}
              onSetTierLevel={(lvl) => handleSetTier(buddy, lvl)}
              challengeActions={challengeActions}
              onClick={() => setInspectedBuddy(buddy)}
              topPairings={cardPairings.get(buddy.id)}
              uniqueSkills={cardPairings.has(buddy.id) ? undefined : uniqueSkillsByBuddy.get(buddy.id)}
            />
          ))}
        </div>
      ) : (
        /* ── Table View ── */
        <div className="overflow-hidden rounded-2xl border border-mh-slate-800 bg-mh-slate-900/80 shadow-md">
          <table className="w-full border-collapse text-left">
            <thead className="border-b border-mh-slate-750 bg-mh-slate-950 text-[11px] font-semibold uppercase tracking-wider text-mh-slate-400">
              <tr>
                <th className="px-5 py-3.5 min-w-[200px]">{t('Companion')}</th>
                <th className="px-4 py-3.5 w-24">{t('Tier')}</th>
                <th className="px-4 py-3.5 w-32">{t('Role')}</th>
                <th className="px-4 py-3.5 w-36">{t('Owned')}</th>
                <th className="px-5 py-3.5 min-w-[250px]">{t('Core Passive Skill')}</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-mh-slate-800 text-xs">
              {filtered.map((buddy) => {
                const tierCfg = TIER_CONFIG[buddy.tier] || TIER_CONFIG.R;
                const roleCfg = ROLE_CONFIG[buddy.role] || ROLE_CONFIG.Support;
                const RoleIcon = ROLE_ICONS[buddy.role] || ROLE_ICONS.Support;
                const entry = collectionMap[buddy.id];
                const isOwned = Boolean(entry);
                const tierLevel = entry?.tier_level ?? 0;

                return (
                  <tr
                    key={buddy.id}
                    onClick={() => setInspectedBuddy(buddy)}
                    className={cn(
                      'hover:bg-mh-slate-800/40 cursor-pointer transition-colors',
                      !isOwned && 'opacity-60',
                    )}
                  >
                    <td className="px-5 py-3">
                      <div className="flex items-center gap-3">
                        <div className="relative h-[60px] w-[60px] shrink-0 flex items-center justify-center">
                          {buddy.image && !failedImages[buddy.id] ? (
                            <img
                              src={buddy.image}
                              alt={t(buddy.name)}
                              onError={() => setFailedImages((prev) => ({ ...prev, [buddy.id]: true }))}
                              className="h-full w-full object-contain drop-shadow-md"
                            />
                          ) : (
                            <Cat size={32} className="text-mh-gold-400" />
                          )}
                        </div>
                        <div>
                          <div className="flex items-center gap-1.5 flex-wrap">
                            <span className="font-bold text-mh-slate-100">
                              {t(buddy.name)}
                            </span>
                            {(buddy.status === 'not_in_game' || buddy.is_spoiler) && (
                              <span
                                className="inline-flex items-center gap-1 rounded bg-amber-500/20 border border-amber-500/40 px-1.5 py-0.2 text-[9px] font-bold text-amber-300 uppercase"
                                title={t('***Spoiler***')}
                              >
                                {t('Coming')}
                              </span>
                            )}
                          </div>
                          {buddy.name_ja && (
                            <span className="text-[11px] text-mh-slate-500">
                              {t(buddy.name_ja)}
                            </span>
                          )}
                        </div>
                      </div>
                    </td>

                    <td className="px-4 py-3.5">
                      <span
                        className={cn(
                          'inline-flex items-center justify-center rounded-lg px-2.5 py-0.5 text-xs font-black tracking-wider border shadow-sm',
                          tierCfg.badgeBg,
                          tierCfg.badgeText,
                          tierCfg.badgeBorder,
                        )}
                      >
                        {t(buddy.tier)}
                      </span>
                    </td>

                    <td className="px-4 py-3.5">
                      <span
                        className={cn(
                          'inline-flex items-center gap-1.5 rounded-lg px-2.5 py-0.5 text-[11px] font-bold border',
                          roleCfg.bg,
                          roleCfg.text,
                          roleCfg.border,
                        )}
                      >
                        <RoleIcon size={24} />
                        <span>{t(buddy.role)}</span>
                      </span>
                    </td>

                    <td className="px-4 py-3.5" onClick={(e) => e.stopPropagation()}>
                      <div className="flex items-center gap-1.5">
                        <button
                          type="button"
                          onClick={() => handleToggleCollected(buddy)}
                          className={cn(
                            'inline-flex items-center gap-1 rounded-lg px-2 py-1 text-[11px] font-bold transition-all shadow-sm border',
                            isOwned
                              ? 'bg-emerald-500/20 text-emerald-300 border-emerald-500/40 hover:bg-emerald-500/30'
                              : 'bg-mh-slate-800/80 text-mh-slate-400 border-mh-slate-700 hover:border-mh-gold-500 hover:text-mh-gold-300',
                          )}
                          title={isOwned ? t('Collected (click to remove)') : t('Click to collect')}
                        >
                          {isOwned ? <Check size={11} /> : <Plus size={11} />}
                          <span>{isOwned ? 'Owned' : 'Collect'}</span>
                        </button>

                        {isOwned && (
                          <BuddyTierPicker
                            level={tierLevel}
                            onChange={(lvl) => handleSetTier(buddy, lvl)}
                          />
                        )}
                      </div>
                    </td>

                    <td className="px-5 py-3.5">
                      <span className="text-mh-slate-200 leading-relaxed font-medium">
                        {t(buddy.core_passive) || <span className="text-mh-slate-600 italic">—</span>}
                      </span>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}

      {/* ── Footer Tip Banner ── */}
      <div className="flex items-start gap-2.5 rounded-xl border border-mh-slate-800/80 bg-mh-slate-950/60 p-4 text-xs text-mh-slate-400">
        <Info size={16} className="text-mh-gold-400 shrink-0 mt-0.5" />
        <p className="leading-relaxed">
          <span className="font-semibold text-mh-slate-300">{t('Companion Tiers:')}</span>{' '}{t('Buddies unlock at')}{' '}<span className="font-bold text-white">{t('Tier 0')}</span>{' '}{t('and can be advanced through')}{' '}<span className="font-bold text-white">{t('Tier 1')}</span>{' '}{t('up to')}{' '}<span className="font-bold text-amber-300">{t('Tier 2 (Max)')}</span>{t('. Use the tier picker on each card or table row to track your current companion tier level.')}
        </p>
      </div>

      {/* ── Detail Modal ── */}
      <BuddyModal
        buddy={inspectedBuddy}
        open={inspectedBuddy !== null}
        collectionEntry={inspectedBuddy ? collectionMap[inspectedBuddy.id] : undefined}
        challenge={inspectedBuddy ? getBuddyChallenge(challenges, inspectedBuddy.id) : undefined}
        onToggleOwned={() => inspectedBuddy && handleToggleCollected(inspectedBuddy)}
        onSetTierLevel={(lvl) => inspectedBuddy && handleSetTier(inspectedBuddy, lvl)}
        onRemoveFromCollection={() => {
          if (!inspectedBuddy) return;
          removeBuddyFromCollection(inspectedBuddy.id);
          syncChallenge(inspectedBuddy, -1);
        }}
        challengeActions={challengeActions}
        onClose={() => setInspectedBuddy(null)}
      />

      {/* ── Login Modal for Guest Hunters ── */}
      <LoginModal
        open={loginModalOpen}
        onClose={() => setLoginModalOpen(false)}
      />
    </div>
  );
}
