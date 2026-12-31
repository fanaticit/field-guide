// ─────────────────────────────────────────────────────────────
// VisageBuilds — Personal & Community Visage Sets Directory (/gallery).
// Defaults to the signed-in user's personal Visage Sets, with instant
// controls to include Community Sets or view Community Sets only.
// Supports sharing a separate copy to Community, copying any Community
// set into My Sets, irreversible delete warnings, Target Adventurer &
// Element tagging, and the Build Planner pick flow.
// ─────────────────────────────────────────────────────────────
import { useEffect, useMemo, useState } from 'react';
import { useNavigate, useSearchParams } from '../i18n/router';
import {
  Search,
  Plus,
  Loader2,
  CheckCircle2,
  AlertCircle,
  ExternalLink,
  Trash2,
  User,
  Calendar,
  Layers,
  LayoutGrid,
  List,
  Star,
  Globe,
  Lock,
  Share2,
  CopyPlus,
  ArrowLeft,
  Users,
  LogIn,
  X,
} from 'lucide-react';
import PageTitlePanel from '../components/layout/PageTitlePanel';
import LoginModal from '../components/auth/LoginModal';
import ElementIcon, { ELEMENT_LABELS } from '../components/ElementIcon';
import { useUIStore } from '../store/uiStore';
import { DEFAULT_SECTION_THEMES } from '../config/themes';
import { useAuthStore } from '../store/authStore';
import { useBuildPlannerStore } from '../store/buildPlannerStore';
import { usePublicAdventurers } from '../hooks/useAdminAdventurers';
import { resolveAdventurerMedia, type DBAdventurer } from '../data/schemas/adventurer';
import { useVisageSetsData } from '../hooks/useVisageSets';
import { useMyVisageCards } from '../hooks/useMyVisageCards';
import {
  useVisageBuildsList,
  useDeleteVisageBuild,
  useShareVisageBuildToCommunity,
  useCopyVisageBuildToPersonal,
  useUserVisageFavorites,
  useUserVisageVotes,
} from '../hooks/useVisageBuilds';
import { useVisageBuilderStore } from '../store/visageBuilderStore';
import {
  rowToLoadout,
  getBuildability,
  missingKeyOf,
  missingLabel,
  getActiveSetBonuses,
  getDuplicateIds,
  getRowBuildExceptions,
  stripVisageDescriptionMeta,
  HUNTING_MASTER_EXCEPTION,
  VISAGE_TARGET_ELEMENTS,
  normalizeTargetElement,
  normalizeInk,
  countAssignedMyCards,
  normalizeMatchedCardIds,
  type VisageBuildRow as TVisageBuildRow,
} from '../lib/visageBuild';
import { getInkConfig, INK_OPTIONS } from '../data/schemas/visage';
import { loadVisageLoadoutIntoPlanner } from '../lib/loadVisageSetIntoPlanner';
import VisageLoadoutStrip from '../components/visage-builder/VisageLoadoutStrip';
import VisageBuildRow from '../components/visage-builder/VisageBuildRow';
import ShareVisageSetModal, { type ShareVisageSetPayload } from '../components/visage-builder/ShareVisageSetModal';
import DeleteVisageSetModal from '../components/visage-builder/DeleteVisageSetModal';
import UpvoteButton from '../components/visage-builder/UpvoteButton';
import RankBadge from '../components/visage-builder/RankBadge';
import AuthorLink from '../components/profile/AuthorLink';
import { InkIconComponent } from './investigation-notes/VisageCard';
import { cn } from '../lib/utils';
import { useT } from '../i18n/useT';
import { CoreEffectSeasonNote } from '../components/visage/CoreEffectSeasonNote';

type SetScope = 'mine' | 'all' | 'community';

function getCookie(name: string): string | null {
  if (typeof document === 'undefined') return null;
  const match = document.cookie.match(new RegExp('(^|;\\s*)(' + name + ')=([^;]*)'));
  return match ? decodeURIComponent(match[3]) : null;
}

function setCookie(name: string, value: string, days = 365) {
  if (typeof document === 'undefined') return;
  const expires = new Date(Date.now() + days * 864e5).toUTCString();
  document.cookie = `${name}=${encodeURIComponent(value)}; expires=${expires}; path=/; SameSite=Lax`;
}

function isMobileDevice(): boolean {
  if (typeof window === 'undefined') return false;
  const ua = navigator.userAgent || navigator.vendor || (window as any).opera || '';
  const isMobileUA = /android|iphone|ipad|ipod|blackberry|iemobile|opera mini/i.test(ua);
  const isSmallScreen = window.innerWidth < 768;
  return isMobileUA || isSmallScreen;
}

const INTRO_HIDDEN_KEY = 'gallery-intro-hidden';

export default function VisageBuilds() {
  const t = useT();
  const theme = useUIStore((s) => s.sectionThemes['/gallery'] ?? DEFAULT_SECTION_THEMES['/gallery']);
  const [introHidden, setIntroHidden] = useState(() => localStorage.getItem(INTRO_HIDDEN_KEY) === '1');

  const toggleIntro = () => {
    const next = !introHidden;
    setIntroHidden(next);
    localStorage.setItem(INTRO_HIDDEN_KEY, next ? '1' : '0');
  };

  const { user, profile } = useAuthStore();
  const gender = profile?.equipment_gender ?? 'male';
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const fromPlanner = searchParams.get('from') === 'planner';
  const plannerBuildId = useBuildPlannerStore((s) => s.buildId);

  const { data: rawBuilds = [], isLoading: isLoadingBuilds, error: buildsError } = useVisageBuildsList();
  const { sets, dbVisages, collectionMap, isLoading: isLoadingVisages } = useVisageSetsData();
  const { data: myCards = [], isFetched: myCardsFetched } = useMyVisageCards();
  const liveMyCardIds = useMemo(
    () => (user && myCardsFetched ? new Set(myCards.map((c) => c.id)) : null),
    [user, myCardsFetched, myCards],
  );
  const { data: adventurers = [] } = usePublicAdventurers({ showSpoilers: true });
  const deleteBuild = useDeleteVisageBuild();
  const shareToCommunity = useShareVisageBuildToCommunity();
  const copyToPersonal = useCopyVisageBuildToPersonal();
  const builder = useVisageBuilderStore();
  const { favorites, favoritesSet, toggleFavorite } = useUserVisageFavorites();
  const { votedSet, toggleVote } = useUserVisageVotes();

  // Default view is always My Sets (personal sets); coming from Planner also resets to My Sets first
  const [scope, setScope] = useState<SetScope>('mine');
  useEffect(() => {
    if (fromPlanner) {
      setScope('mine');
    }
  }, [fromPlanner]);

  const [sortMode, setSortMode] = useState<'top' | 'new'>('top');
  const [searchQuery, setSearchQuery] = useState('');
  const [inkFilter, setInkFilter] = useState<string>('all');
  const [elementFilter, setElementFilter] = useState<string>('all');
  const [buildableOnly, setBuildableOnly] = useState(false);
  const [favoritesOnly, setFavoritesOnlyState] = useState(() => getCookie('visage_builds_favorites_only') === '1');

  const [loginModalOpen, setLoginModalOpen] = useState(false);
  const [shareTarget, setShareTarget] = useState<TVisageBuildRow | null>(null);
  const [shareError, setShareError] = useState<string | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<TVisageBuildRow | null>(null);
  const [deleteError, setDeleteError] = useState<string | null>(null);
  const [copyingId, setCopyingId] = useState<string | null>(null);
  const [actionBanner, setActionBanner] = useState<{
    tone: 'emerald' | 'amber';
    message: string;
    actionLabel?: string;
    onAction?: () => void;
    secondaryLabel?: string;
    onSecondary?: () => void;
  } | null>(null);

  const setFavoritesOnly = (value: boolean) => {
    setFavoritesOnlyState(value);
    setCookie('visage_builds_favorites_only', value ? '1' : '0');
  };

  const [viewMode, setViewModeState] = useState<'panel' | 'list'>(() => {
    const saved = getCookie('visage_builds_view_mode');
    if (saved === 'panel' || saved === 'list') {
      return saved;
    }
    return isMobileDevice() ? 'list' : 'panel';
  });

  const setViewMode = (mode: 'panel' | 'list') => {
    setViewModeState(mode);
    setCookie('visage_builds_view_mode', mode);
  };

  const visagesById = useMemo(() => new Map(dbVisages.map((v) => [v.id, v])), [dbVisages]);
  const adventurersById = useMemo(() => {
    const map = new Map<string, DBAdventurer>();
    for (const a of adventurers) {
      map.set(a.id, resolveAdventurerMedia(a, gender) ?? a);
    }
    return map;
  }, [adventurers, gender]);

  // Separate counts for My Personal Sets vs Community Sets
  const { myPersonalBuilds, communityBuilds, sharedCopyCountBySourceId } = useMemo(() => {
    const personal: TVisageBuildRow[] = [];
    const community: TVisageBuildRow[] = [];
    const sharedCounts = new Map<string, number>();

    for (const b of rawBuilds) {
      if (b.is_published) {
        community.push(b);
        if (b.source_build_id) {
          sharedCounts.set(b.source_build_id, (sharedCounts.get(b.source_build_id) ?? 0) + 1);
        }
      } else if (user && b.author_id === user.id) {
        personal.push(b);
      }
    }
    return {
      myPersonalBuilds: personal,
      communityBuilds: community,
      sharedCopyCountBySourceId: sharedCounts,
    };
  }, [rawBuilds, user]);

  // Ranking across all Community sets: more upvotes ranks higher, ties share a rank
  const rankById = useMemo(() => {
    const ranked = communityBuilds
      .filter((b) => b.upvotes > 0)
      .sort((a, b) => b.upvotes - a.upvotes);
    const map = new Map<string, number>();
    ranked.forEach((b, i) => {
      map.set(b.id, i > 0 && ranked[i - 1].upvotes === b.upvotes ? map.get(ranked[i - 1].id)! : i + 1);
    });
    return map;
  }, [communityBuilds]);

  const voteDisabledReason = (row: TVisageBuildRow): string | null => {
    if (!user) return 'Sign in to upvote';
    if (!row.is_published) return 'Only community sets can be upvoted';
    if (row.author_id === user.id) return "You can't upvote your own set";
    return null;
  };
  const handleToggleVote = (row: TVisageBuildRow) => {
    if (!voteDisabledReason(row)) void toggleVote(row.id);
  };

  // Process rows with converted loadout, buildability, set bonuses, and target adventurer/element
  const processedBuilds = useMemo(() => {
    return rawBuilds.map((row) => {
      const loadout = rowToLoadout(row, visagesById);
      const buildability = getBuildability(loadout, collectionMap, visagesById);
      const hasHuntingMaster = getRowBuildExceptions(row).includes(HUNTING_MASTER_EXCEPTION);
      const activeBonuses = getActiveSetBonuses(loadout, sets, { hasHuntingMaster });
      const duplicateIds = getDuplicateIds(loadout);
      const missingKeys = new Set(buildability.missing.map(missingKeyOf));
      const targetAdventurer = row.target_adventurer_id ? adventurersById.get(row.target_adventurer_id) ?? null : null;
      const targetElement = normalizeTargetElement(row.target_element);

      return {
        row,
        loadout,
        buildability,
        activeBonuses,
        duplicateIds,
        missingKeys,
        targetAdventurer,
        targetElement,
      };
    });
  }, [rawBuilds, visagesById, collectionMap, sets, adventurersById]);

  // Canonical, deduplicated Ink options for the filter dropdown (combines INK_OPTIONS + any live set inks)
  const inkFilterOptions = useMemo(() => {
    const seen = new Map<string, string>();
    for (const raw of INK_OPTIONS) {
      const id = normalizeInk(raw);
      if (id && !seen.has(id)) seen.set(id, getInkConfig(id).name);
    }
    for (const s of sets) {
      const id = normalizeInk(s.id);
      if (id && !seen.has(id)) seen.set(id, s.name || getInkConfig(id).name);
    }
    return Array.from(seen.entries()).map(([id, name]) => ({ id, name }));
  }, [sets]);

  // Filtered builds by scope, search, ink, element, buildable, favorites
  const filtered = useMemo(() => {
    const targetInk = inkFilter !== 'all' ? normalizeInk(inkFilter) : null;
    const matches = processedBuilds.filter(
      ({ row, loadout, buildability, activeBonuses, targetAdventurer, targetElement }) => {
        // Scope filter: My Sets (personal only) | My Sets + Community | Community Only
        const isMyPersonal = Boolean(user && row.author_id === user.id && !row.is_published);
        const isCommunity = row.is_published;
        if (scope === 'mine' && !isMyPersonal) return false;
        if (scope === 'community' && !isCommunity) return false;
        if (scope === 'all' && !isMyPersonal && !isCommunity) return false;

        // Favorites only
        if (favoritesOnly && !favoritesSet.has(row.id)) return false;

        // Buildable only
        if (buildableOnly && !buildability.buildable) return false;

        // Ink filter — matches any set that includes this Ink on any card or active bonus
        if (targetInk) {
          const rawRowInks = [
            row.core_ink_type,
            row.visage_2_ink_type,
            row.visage_3_ink_type,
            row.visage_4_ink_type,
            row.visage_5_ink_type,
          ];
          const matchesInk =
            activeBonuses.some((b) => normalizeInk(b.ink) === targetInk) ||
            Object.values(loadout).some((s) => normalizeInk(s.ink) === targetInk) ||
            rawRowInks.some((k) => normalizeInk(k) === targetInk);
          if (!matchesInk) return false;
        }

        // Target Element filter
        if (elementFilter !== 'all' && targetElement !== elementFilter) return false;

        // Search query (title, notes, author, cards, target adventurer, target element)
        if (searchQuery.trim()) {
          const q = searchQuery.toLowerCase().trim();
          const matchesTitle = row.title.toLowerCase().includes(q);
          const matchesDesc = row.description?.toLowerCase().includes(q) ?? false;
          const matchesAuthor = row.author?.username?.toLowerCase().includes(q) ?? false;
          const matchesAdv = targetAdventurer?.name.toLowerCase().includes(q) ?? false;
          const matchesEl = targetElement
            ? (ELEMENT_LABELS[targetElement] ?? targetElement).toLowerCase().includes(q)
            : false;
          const matchesCards = Object.values(loadout).some(
            (s) => s.visage && s.visage.name.toLowerCase().includes(q),
          );
          if (!matchesTitle && !matchesDesc && !matchesAuthor && !matchesAdv && !matchesEl && !matchesCards) {
            return false;
          }
        }

        return true;
      },
    );

    // Your adventurers' active sets first (by adventurer), then the rest as before
    const activeFirst = (a: (typeof matches)[number], b: (typeof matches)[number]) => {
      const aa = Boolean(a.row.is_active && user && a.row.author_id === user.id);
      const ba = Boolean(b.row.is_active && user && b.row.author_id === user.id);
      if (aa !== ba) return aa ? -1 : 1;
      if (aa && ba) return (a.targetAdventurer?.name ?? '').localeCompare(b.targetAdventurer?.name ?? '');
      return 0;
    };
    if (scope === 'mine' || sortMode === 'new') return [...matches].sort(activeFirst);
    // Top rated first; ties stay newest-first
    return [...matches].sort((a, b) => activeFirst(a, b) || b.row.upvotes - a.row.upvotes);
  }, [
    processedBuilds,
    scope,
    user,
    favoritesOnly,
    favoritesSet,
    buildableOnly,
    inkFilter,
    elementFilter,
    searchQuery,
    sortMode,
  ]);

  const handleOpenInBuilder = (row: TVisageBuildRow) => {
    const loadout = rowToLoadout(row, visagesById);
    builder.load({
      buildId: row.id,
      authorId: row.author_id,
      title: row.title,
      description: stripVisageDescriptionMeta(row.description),
      isPublished: row.is_published,
      targetAdventurerId: row.target_adventurer_id ?? null,
      targetElement: row.target_element ?? null,
      targetWeights: row.target_weights ?? null,
      matchedCardIds: normalizeMatchedCardIds(row.matched_card_ids),
      loadout,
      buildExceptions: getRowBuildExceptions(row),
    });
    navigate(`/gallery/set?build=${row.id}`);
  };

  const handleLoadToPlanner = (row: TVisageBuildRow) => {
    navigate(
      loadVisageLoadoutIntoPlanner(rowToLoadout(row, visagesById), {
        buildExceptions: getRowBuildExceptions(row),
      }),
    );
  };

  const handleCopyToPersonal = async (row: TVisageBuildRow) => {
    if (!user) {
      setLoginModalOpen(true);
      return;
    }
    setCopyingId(row.id);
    try {
      const existingTitles = new Set(myPersonalBuilds.map((b) => b.title.trim().toLowerCase()));
      const nextTitle = existingTitles.has(row.title.trim().toLowerCase()) ? `${row.title} (Copy)` : row.title;
      const newId = await copyToPersonal.mutateAsync({
        userId: user.id,
        sourceRow: row,
        title: nextTitle,
      });
      setActionBanner({
        tone: 'emerald',
        message: `Copied "${nextTitle}" into your personal Visage Sets!`,
        actionLabel: 'View My Sets',
        onAction: () => {
          setScope('mine');
          setActionBanner(null);
        },
        secondaryLabel: 'Edit in Builder',
        onSecondary: () => {
          setActionBanner(null);
          navigate(`/gallery/set?build=${newId}`);
        },
      });
    } catch (e) {
      alert(e instanceof Error ? e.message : 'Failed to copy set into My Sets');
    } finally {
      setCopyingId(null);
    }
  };

  const handleConfirmShare = async ({
    title,
    description,
    targetAdventurerId,
    targetElement,
    targetWeights,
    updateCommunityId,
    removeFromPersonal,
  }: ShareVisageSetPayload) => {
    if (!user || !shareTarget) return;
    setShareError(null);
    try {
      const loadout = rowToLoadout(shareTarget, visagesById);
      await shareToCommunity.mutateAsync({
        authorId: user.id,
        sourceBuildId: removeFromPersonal ? null : shareTarget.id,
        updateBuildId: updateCommunityId,
        title,
        description,
        targetAdventurerId,
        targetElement,
        targetWeights,
        loadout,
        buildExceptions: getRowBuildExceptions(shareTarget),
      });
      if (removeFromPersonal) {
        await deleteBuild.mutateAsync(shareTarget.id);
      }
      setShareTarget(null);
      setActionBanner({
        tone: 'amber',
        message: removeFromPersonal
          ? updateCommunityId
            ? `Updated Community set "${title.trim()}" and removed your personal copy from My Sets.`
            : `Shared "${title.trim()}" to the Community Collection and removed it from My Sets.`
          : updateCommunityId
            ? `Updated your existing Community set "${title.trim()}"! Your personal set remains private.`
            : `Shared a separate copy of "${title.trim()}" to the Community Collection! Your personal set remains private and editable.`,
        actionLabel: 'View Community Sets',
        onAction: () => {
          setScope('community');
          setActionBanner(null);
        },
      });
    } catch (e) {
      setShareError(e instanceof Error ? e.message : 'Failed to share set to community');
    }
  };

  const handleConfirmDelete = async () => {
    if (!deleteTarget) return;
    setDeleteError(null);
    try {
      const wasPersonal = !deleteTarget.is_published;
      const title = deleteTarget.title;
      await deleteBuild.mutateAsync(deleteTarget.id);
      setDeleteTarget(null);
      setActionBanner({
        tone: 'amber',
        message: wasPersonal
          ? `Deleted "${title}" from your personal sets. Any previously shared community copy was kept intact.`
          : `Removed "${title}" from the Community Collection.`,
      });
    } catch (e) {
      setDeleteError(e instanceof Error ? e.message : 'Failed to delete set');
    }
  };

  const clearFilters = () => {
    setSearchQuery('');
    setInkFilter('all');
    setElementFilter('all');
    setBuildableOnly(false);
    setFavoritesOnly(false);
  };

  const hasActiveFilters = Boolean(
    searchQuery.trim() || inkFilter !== 'all' || elementFilter !== 'all' || buildableOnly || favoritesOnly,
  );
  const shareTargetLoadout = useMemo(
    () => (shareTarget ? rowToLoadout(shareTarget, visagesById) : null),
    [shareTarget, visagesById],
  );

  const isLoading = isLoadingBuilds || isLoadingVisages;

  return (
    <div data-rarity-theme={theme} className="section-theme flex flex-col min-h-full text-white">
      <div className="shrink-0 max-w-7xl w-full mx-auto px-4 pt-5 lg:px-6 lg:pt-7">
        <PageTitlePanel
          icon="/img/ui/Visage%20Icon.png"
          title={t('Visage Sets')}
          hidden={introHidden}
          onToggleHidden={toggleIntro}
          description={
            <>
              {t('Save and organize your own')}{' '}<span className="text-mh-slate-200 font-semibold">{t('personal Visage Sets')}</span>{' '}
              {t('as you experiment and refine them, or browse')}{' '}
              <span className="text-mh-slate-200 font-semibold">{t('Community Sets')}</span>{' '}{t('and copy any build into your own collection to customize. Tag sets with a target Adventurer & Element, publish a separate copy to the community whenever you want, and send any set straight to the')}{' '}
              <span className="text-mh-slate-200 font-semibold">{t('Build Planner')}</span>.
            </>
          }
        >
          {isLoading && <Loader2 size={14} className="animate-spin text-[var(--theme-accent)]" />}
          <button
            type="button"
            onClick={() => {
              builder.reset();
              navigate('/gallery/set');
            }}
            className="btn-mho-gold shrink-0 !px-3 !py-1.5 !text-xs cursor-pointer"
          >
            <Plus size={15} />
            <span>{t('New Personal Set')}</span>
          </button>
        </PageTitlePanel>
      </div>

      {/* ── Main Content Container ── */}
      <div className="flex-1 max-w-7xl w-full mx-auto px-4 pb-4 pt-5 lg:px-6 lg:pb-6 space-y-4">
        {/* ── Planner Pick Context Banner (when coming from Build Planner) ── */}
        {fromPlanner && (
          <div className="rounded-2xl border border-amber-400/50 bg-gradient-to-r from-amber-500/15 via-amber-500/10 to-black/30 p-3 sm:px-4 flex flex-wrap items-center justify-between gap-3 shadow-lg">
            <div className="flex items-center gap-2.5 min-w-0">
              <div className="p-1.5 rounded-lg bg-amber-500/20 border border-amber-400/40 text-amber-300 shrink-0">
                <Layers size={16} />
              </div>
              <div className="text-xs leading-snug">
                <div className="font-display font-bold text-amber-200 uppercase tracking-wide">
                  {t('Pick a Visage Set for Build Planner')}
                </div>
                <p className="text-mh-slate-300 text-[11px]">
                  {t('Showing your personal sets first. Switch below to also search Community Sets, or click')}{' '}
                  <span className="font-bold text-white">{t('Use in Planner')}</span>{' '}{t('on any set to load it.')}
                </p>
              </div>
            </div>
            <button
              type="button"
              onClick={() => navigate(plannerBuildId ? `/armory/planner/${plannerBuildId}` : '/armory/planner')}
              className="btn-mho-panel !px-3 !py-1.5 !text-xs shrink-0 cursor-pointer"
            >
              <ArrowLeft size={13} />
              <span>{t('Back to Planner')}</span>
            </button>
          </div>
        )}

        {/* ── Action Feedback Banner (Copy / Share / Delete) ── */}
        {actionBanner && (
          <div
            className={cn(
              'rounded-xl border px-3.5 py-2.5 text-xs flex flex-wrap items-center justify-between gap-2 animate-in fade-in duration-150',
              actionBanner.tone === 'emerald'
                ? 'border-emerald-500/40 bg-emerald-500/15 text-emerald-100'
                : 'border-amber-500/40 bg-amber-500/15 text-amber-100',
            )}
          >
            <div className="flex items-center gap-2 min-w-0">
              <CheckCircle2
                size={15}
                className={actionBanner.tone === 'emerald' ? 'text-emerald-300 shrink-0' : 'text-amber-300 shrink-0'}
              />
              <span>{t(actionBanner.message)}</span>
            </div>
            <div className="flex items-center gap-2 shrink-0">
              {actionBanner.actionLabel && actionBanner.onAction && (
                <button
                  type="button"
                  onClick={actionBanner.onAction}
                  className="px-2.5 py-1 rounded-lg bg-white/15 hover:bg-white/25 text-white font-bold text-[11px] transition-colors cursor-pointer"
                >
                  {t(actionBanner.actionLabel)}
                </button>
              )}
              {actionBanner.secondaryLabel && actionBanner.onSecondary && (
                <button
                  type="button"
                  onClick={actionBanner.onSecondary}
                  className="px-2.5 py-1 rounded-lg bg-mh-gold-500 hover:bg-mh-gold-400 text-slate-950 font-bold text-[11px] transition-colors cursor-pointer"
                >
                  {t(actionBanner.secondaryLabel)}
                </button>
              )}
              <button
                type="button"
                onClick={() => setActionBanner(null)}
                className="p-1 text-white/60 hover:text-white cursor-pointer"
                aria-label={t('Dismiss')}
              >
                <X size={14} />
              </button>
            </div>
          </div>
        )}

        {/* ── Scope Selector + Filter Controls Bar ── */}
        <div className="mho-panel p-3 sm:p-4 shadow-md space-y-3">
          {/* Prominent 3-Way Scope Switcher: My Sets (Default) | My Sets + Community | Community Only */}
          <div className="flex flex-wrap items-center justify-between gap-2.5 pb-3 border-b border-white/10">
            <div
              role="tablist"
              aria-label={t('Visage Set Collection Scope')}
              className="inline-flex flex-wrap items-center gap-1 rounded-xl border border-[var(--border-subtle)] bg-black/40 p-1"
            >
              <button
                type="button"
                role="tab"
                aria-selected={scope === 'mine'}
                onClick={() => setScope('mine')}
                className={cn(
                  'flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-bold transition-all cursor-pointer',
                  scope === 'mine'
                    ? 'bg-sky-500/25 border border-sky-400/60 text-sky-100 shadow-[0_0_10px_rgba(56,189,248,0.2)]'
                    : 'border border-transparent text-[var(--text-secondary)] hover:text-white hover:bg-white/5',
                )}
              >
                <img src="/img/ui/RoleAmulet_Ring_NotEnabled.png" alt="" className="w-4 h-4 object-contain shrink-0" />
                <span>{t('My Sets')}</span>
                <span className="font-mono text-[10px] px-1.5 py-0.2 rounded bg-black/40 text-mh-slate-300">
                  {myPersonalBuilds.length}
                </span>
              </button>

              <button
                type="button"
                role="tab"
                aria-selected={scope === 'all'}
                onClick={() => setScope('all')}
                className={cn(
                  'flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-bold transition-all cursor-pointer',
                  scope === 'all'
                    ? 'bg-gradient-to-r from-sky-500/25 to-amber-500/25 border border-amber-400/60 text-white shadow-[0_0_10px_rgba(251,191,36,0.18)]'
                    : 'border border-transparent text-[var(--text-secondary)] hover:text-white hover:bg-white/5',
                )}
              >
                <Users size={12} className={scope === 'all' ? 'text-amber-300' : undefined} />
                <span>{t('My Sets + Community')}</span>
                <span className="font-mono text-[10px] px-1.5 py-0.2 rounded bg-black/40 text-mh-slate-300">
                  {myPersonalBuilds.length + communityBuilds.length}
                </span>
              </button>

              <button
                type="button"
                role="tab"
                aria-selected={scope === 'community'}
                onClick={() => setScope('community')}
                className={cn(
                  'flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-bold transition-all cursor-pointer',
                  scope === 'community'
                    ? 'bg-amber-500/25 border border-amber-400/60 text-amber-100 shadow-[0_0_10px_rgba(251,191,36,0.22)]'
                    : 'border border-transparent text-[var(--text-secondary)] hover:text-white hover:bg-white/5',
                )}
              >
                <img src="/img/ui/RoleAmulet_Ring_Select.png" alt="" className="w-4 h-4 object-contain shrink-0" />
                <span>{t('Community Only')}</span>
                <span className="font-mono text-[10px] px-1.5 py-0.2 rounded bg-black/40 text-mh-slate-300">
                  {communityBuilds.length}
                </span>
              </button>
            </div>

            <p className="text-[11px] text-mh-slate-400">
              {scope === 'mine'
                ? t('Private sets you can edit anytime. Share a copy to Community whenever you want.')
                : scope === 'community'
                  ? t('Sets shared by hunters. Copy any set into My Sets to edit your own version.')
                  : t('Viewing both your personal sets and shared Community sets together.')}
            </p>
          </div>

          {/* Search & Secondary Filters Row */}
          <div className="flex flex-col lg:flex-row items-stretch lg:items-center justify-between gap-3">
            {/* Search Input */}
            <div className="relative flex-1 min-w-[200px]">
              <Search size={14} className="absolute left-3 top-1/2 -translate-y-1/2 text-[var(--text-secondary)]" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder={
                  scope === 'mine'
                    ? t('Search your sets by title, card, adventurer, or element…')
                    : t('Search by title, card, adventurer, element, or author…')
                }
                className="w-full rounded-xl border border-[var(--border-subtle)] bg-black/30 py-2 pl-9 pr-3 text-xs text-white placeholder-[var(--text-secondary)] outline-none focus:border-[#FFD700]/70"
              />
            </div>

            {/* Quick Filters Group */}
            <div className="flex flex-wrap items-center gap-2">
              {/* Sort (shown when community sets are included) */}
              {scope !== 'mine' && (
                <select
                  value={sortMode}
                  onChange={(e) => setSortMode(e.target.value as 'top' | 'new')}
                  aria-label={t('Sort sets')}
                  className="rounded-xl border border-[var(--border-subtle)] bg-black/30 px-3 py-2 text-xs font-semibold text-white outline-none focus:border-[#FFD700]/70"
                >
                  <option value="top">{t('Top rated')}</option>
                  <option value="new">{t('Newest')}</option>
                </select>
              )}

              {/* Ink Set Dropdown */}
              <select
                value={inkFilter}
                onChange={(e) => setInkFilter(e.target.value)}
                aria-label={t('Filter by Ink Set')}
                className="rounded-xl border border-[var(--border-subtle)] bg-black/30 px-3 py-2 text-xs font-semibold text-white outline-none focus:border-[#FFD700]/70"
              >
                <option value="all">{t('All Ink Sets')}</option>
                {inkFilterOptions.map((ink) => (
                  <option key={ink.id} value={ink.id}>
                    {t(ink.name)}
                  </option>
                ))}
              </select>

              {/* Target Element Dropdown */}
              <select
                value={elementFilter}
                onChange={(e) => setElementFilter(e.target.value)}
                aria-label={t('Filter by Target Element')}
                className="rounded-xl border border-[var(--border-subtle)] bg-black/30 px-3 py-2 text-xs font-semibold text-white outline-none focus:border-[#FFD700]/70"
              >
                <option value="all">{t('All Elements')}</option>
                {VISAGE_TARGET_ELEMENTS.map((el) => (
                  <option key={el} value={el}>
                    {t(ELEMENT_LABELS[el])}
                  </option>
                ))}
              </select>

              {/* Favorites toggle */}
              <button
                type="button"
                onClick={() => setFavoritesOnly(!favoritesOnly)}
                className={cn(
                  'flex items-center gap-1.5 rounded-xl border px-3 py-2 text-xs font-bold transition-all select-none cursor-pointer',
                  favoritesOnly
                    ? 'border-[var(--border-active)] bg-[var(--bg-superior)] text-[#FFD700] shadow-[0_0_10px_var(--accent-gold-glow)]'
                    : 'border-[var(--border-subtle)] bg-black/30 text-[var(--text-secondary)] hover:text-white',
                )}
              >
                <Star
                  size={13}
                  className={cn(favoritesOnly ? 'fill-[#FFD700] text-[#FFD700]' : 'text-[var(--text-secondary)]')}
                />
                <span>{t('Favorites')}{' '}{favorites.length > 0 && `(${favorites.length})`}</span>
              </button>

              {/* Buildable with my cards toggle */}
              {user && (
                <button
                  type="button"
                  onClick={() => setBuildableOnly((prev) => !prev)}
                  className={cn(
                    'flex items-center gap-1.5 rounded-xl border px-3 py-2 text-xs font-bold transition-all select-none cursor-pointer',
                    buildableOnly
                      ? 'border-[var(--rarity-fine)] bg-[var(--bg-fine)] text-[var(--rarity-fine)]'
                      : 'border-[var(--border-subtle)] bg-black/30 text-[var(--text-secondary)] hover:text-white',
                  )}
                >
                  <CheckCircle2
                    size={13}
                    className={buildableOnly ? 'text-[var(--rarity-fine)]' : 'text-[var(--text-secondary)]'}
                  />
                  <span>{t('Buildable Only')}</span>
                </button>
              )}

              {/* View Mode Toggle: Panel / List */}
              <div className="flex items-center rounded-xl border border-[var(--border-subtle)] bg-black/30 p-0.5 ml-auto sm:ml-0">
                <button
                  type="button"
                  onClick={() => setViewMode('panel')}
                  title={t('Panel / Grid View')}
                  className={cn(
                    'flex items-center justify-center p-1.5 rounded-lg transition-colors cursor-pointer',
                    viewMode === 'panel'
                      ? 'bg-white/10 text-[#FFD700] shadow-sm'
                      : 'text-[var(--text-secondary)] hover:text-white',
                  )}
                >
                  <LayoutGrid size={15} />
                </button>
                <button
                  type="button"
                  onClick={() => setViewMode('list')}
                  title={t('List View')}
                  className={cn(
                    'flex items-center justify-center p-1.5 rounded-lg transition-colors cursor-pointer',
                    viewMode === 'list'
                      ? 'bg-white/10 text-[#FFD700] shadow-sm'
                      : 'text-[var(--text-secondary)] hover:text-white',
                  )}
                >
                  <List size={15} />
                </button>
              </div>
            </div>
          </div>
        </div>

        {/* Error Alert */}
        {buildsError && (
          <div className="rounded-xl border border-red-500/40 bg-red-500/10 p-3 text-xs text-red-300 flex items-center justify-between">
            <span>{t('Failed to load visage sets:')}{' '}{buildsError instanceof Error ? t(buildsError.message) : t('Unknown error')}</span>
          </div>
        )}

        {/* ── Builds Display (Grid or List) ── */}
        {isLoading ? (
          <div className="flex flex-col items-center justify-center py-20 text-center">
            <Loader2 size={32} className="animate-spin text-[#FFD700] mb-3" />
            <p className="text-sm font-bold text-mh-slate-300">{t('Loading Visage Sets…')}</p>
          </div>
        ) : filtered.length === 0 ? (
          <div className="mho-panel flex flex-col items-center justify-center border-dashed py-14 px-6 text-center">
            {scope === 'mine' && !user ? (
              <>
                <Lock size={38} className="text-sky-400/60 mb-3" />
                <h3 className="font-display text-base font-bold uppercase tracking-wide text-white">
                  {t('Sign In to Save Your Personal Visage Sets')}
                </h3>
                <p className="text-xs text-[var(--text-secondary)] mt-1.5 max-w-md leading-relaxed">
                  {t('Create and edit your own personal Visage Sets anytime, or browse Community Sets shared by other hunters')}{fromPlanner ? t(' and load one straight into the Build Planner') : ''}.
                </p>
                <div className="flex flex-wrap items-center justify-center gap-2.5 mt-5">
                  <button
                    type="button"
                    onClick={() => setScope('community')}
                    className="btn-mho-gold !px-4 !py-2 !text-xs cursor-pointer"
                  >
                    <Globe size={14} />
                    <span>{t('Look at Community Sets (')}{communityBuilds.length})</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => setLoginModalOpen(true)}
                    className="btn-mho-panel !px-4 !py-2 !text-xs cursor-pointer"
                  >
                    <LogIn size={14} />
                    <span>{t('Sign In')}</span>
                  </button>
                </div>
              </>
            ) : scope === 'mine' && myPersonalBuilds.length === 0 ? (
              <>
                <Layers size={40} className="text-[#FFD700]/45 mb-3" />
                <h3 className="font-display text-base font-bold uppercase tracking-wide text-white">
                  {t('Your Personal Visage Set List Is Empty')}
                </h3>
                <p className="text-xs text-[var(--text-secondary)] mt-1.5 max-w-md leading-relaxed">
                  {t('Build your own personal Visage Set from scratch, or look at Community Sets to copy one into your own sets')}{fromPlanner ? t(' or load it directly into the Build Planner') : ''}.
                </p>
                <div className="flex flex-wrap items-center justify-center gap-2.5 mt-5">
                  <button
                    type="button"
                    onClick={() => setScope('community')}
                    className={cn(
                      '!px-4 !py-2 !text-xs cursor-pointer',
                      fromPlanner ? 'btn-mho-gold' : 'btn-mho-panel !border-amber-400/50 !text-amber-200 hover:!text-white',
                    )}
                  >
                    <Globe size={14} />
                    <span>{t('Look at Community Sets (')}{communityBuilds.length})</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      builder.reset();
                      navigate('/gallery/set');
                    }}
                    className={cn('!px-4 !py-2 !text-xs cursor-pointer', fromPlanner ? 'btn-mho-panel' : 'btn-mho-gold')}
                  >
                    <Plus size={14} />
                    <span>{t('Create My First Visage Set')}</span>
                  </button>
                </div>
              </>
            ) : scope === 'mine' && hasActiveFilters ? (
              <>
                <Search size={36} className="text-[#FFD700]/40 mb-3" />
                <h3 className="font-display text-base font-bold uppercase tracking-wide text-white">
                  {t('No Personal Sets Match Your Filters')}
                </h3>
                <p className="text-xs text-[var(--text-secondary)] mt-1 max-w-md">
                  {favoritesOnly
                    ? t('None of your personal sets are in your favorites.')
                    : buildableOnly
                      ? t('None of your personal sets can be built with your owned cards right now.')
                      : t('Try searching Community Sets as well, or clear your current filters.')}
                </p>
                <div className="flex flex-wrap items-center justify-center gap-2.5 mt-4">
                  <button
                    type="button"
                    onClick={() => setScope('all')}
                    className="btn-mho-gold !px-4 !py-2 !text-xs cursor-pointer"
                  >
                    <Users size={14} />
                    <span>{t('Search Community Sets Too')}</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => setScope('community')}
                    className="btn-mho-panel !px-4 !py-2 !text-xs cursor-pointer"
                  >
                    <Globe size={14} />
                    <span>{t('Community Only')}</span>
                  </button>
                  <button
                    type="button"
                    onClick={clearFilters}
                    className="btn-mho-panel !px-3 !py-2 !text-xs cursor-pointer"
                  >
                    {t('Clear Filters')}
                  </button>
                </div>
              </>
            ) : (
              <>
                <Layers size={40} className="text-[#FFD700]/40 mb-3" />
                <h3 className="font-display text-base font-bold uppercase tracking-wide text-white">
                  {scope === 'community' && communityBuilds.length === 0
                    ? t('No Community Sets Shared Yet')
                    : t('No Visage Sets Found')}
                </h3>
                <p className="text-xs text-[var(--text-secondary)] mt-1 max-w-md">
                  {scope === 'community' && communityBuilds.length === 0
                    ? t('No sets have been shared to the community yet. Create a personal Visage Set and click Share to publish a copy for everyone!')
                    : favoritesOnly
                      ? t('You haven\'t favorited any matching visage sets yet. Click the star icon on any set to add it.')
                      : buildableOnly
                        ? t('You don\'t currently have the cards to assemble any matching sets. Try unchecking \'Buildable Only\'.')
                        : t('No visage sets match your current search or filters.')}
                </p>
                <div className="flex flex-wrap items-center justify-center gap-2.5 mt-4">
                  {hasActiveFilters && (
                    <button
                      type="button"
                      onClick={clearFilters}
                      className="btn-mho-panel !px-4 !py-2 !text-xs cursor-pointer"
                    >
                      {t('Clear Filters')}
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={() => {
                      builder.reset();
                      navigate('/gallery/set');
                    }}
                    className="btn-mho-gold !px-4 !py-2 !text-xs cursor-pointer"
                  >
                    <Plus size={14} />
                    <span>{t('Create a Personal Set')}</span>
                  </button>
                </div>
              </>
            )}
          </div>
        ) : viewMode === 'list' ? (
          /* ── List View (Ultra-clean: Ring Icon, Title, Adv/Elem icons, 5 Visages, Single/Split Ink Icon, Responsive Action Buttons) ── */
          <div className="flex flex-col space-y-2">
            {filtered.map(({ row, loadout, activeBonuses, missingKeys, targetAdventurer, targetElement }) => {
              const assignedCardsCount = !row.is_published
                ? countAssignedMyCards(row.matched_card_ids, liveMyCardIds)
                : 0;
              return (
              <VisageBuildRow
                key={row.id}
                row={row}
                loadout={loadout}
                activeBonuses={activeBonuses}
                missingKeys={missingKeys}
                targetAdventurer={targetAdventurer}
                targetElement={targetElement}
                assignedCardsCount={assignedCardsCount}
                isAuthor={user?.id === row.author_id}
                fromPlanner={fromPlanner}
                isCopying={copyingId === row.id}
                onOpenInBuilder={() => handleOpenInBuilder(row)}
                onLoadToPlanner={() => handleLoadToPlanner(row)}
                onShareToCommunity={
                  !row.is_published && user?.id === row.author_id
                    ? () => {
                        setShareError(null);
                        setShareTarget(row);
                      }
                    : undefined
                }
                onCopyToPersonal={row.is_published ? () => handleCopyToPersonal(row) : undefined}
                onDelete={() => {
                  setDeleteError(null);
                  setDeleteTarget(row);
                }}
              />
              );
            })}
          </div>
        ) : (
          /* ── Panel / Grid View ── */
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {filtered.map(
              ({ row, loadout, buildability, activeBonuses, duplicateIds, missingKeys, targetAdventurer, targetElement }) => {
                const isAuthor = user?.id === row.author_id;
                const isCommunity = row.is_published;
                const assignedCardsCount = !isCommunity
                  ? countAssignedMyCards(row.matched_card_ids, liveMyCardIds)
                  : 0;
                const hasAssignedCards = assignedCardsCount > 0;
                const isFav = favoritesSet.has(row.id);
                const sharedCount = sharedCopyCountBySourceId.get(row.id) ?? 0;
                const dateStr = new Date(row.created_at).toLocaleDateString(undefined, {
                  month: 'short',
                  day: 'numeric',
                });

                return (
                  <div
                    key={row.id}
                    onClick={() => handleOpenInBuilder(row)}
                    className="mho-panel mho-panel-interactive flex flex-col justify-between p-4 space-y-3 group cursor-pointer"
                    data-visage-set={row.id}
                    data-active-set={row.is_active && isAuthor ? 'true' : undefined}
                  >
                    {/* Card Header: Ring Icon + Title ONLY on the top row (no points pill in corner) */}
                    <div className="space-y-1.5">
                      <div className="flex items-center gap-2 min-w-0">
                        <img
                          src={
                            isCommunity
                              ? '/img/ui/RoleAmulet_Ring_Select.png'
                              : hasAssignedCards
                                ? '/img/ui/RoleAmulet_Ring_Enabled.png'
                                : '/img/ui/RoleAmulet_Ring_NotEnabled.png'
                          }
                          alt={isCommunity ? t('Community Set') : hasAssignedCards ? t('My Cards Assigned') : t('Personal Set')}
                          title={
                            isCommunity
                              ? t('Community Set')
                              : hasAssignedCards
                                ? t('{assignedCardsCount} card{value} assigned from My Cards', { assignedCardsCount, value: assignedCardsCount === 1 ? '' : 's' })
                                : t('Personal Set')
                          }
                          className="w-6 h-6 object-contain shrink-0 drop-shadow"
                        />
                        <h3
                          onClick={() => handleOpenInBuilder(row)}
                          className="font-display text-base font-bold text-white hover:text-[#FFD700] cursor-pointer transition-colors leading-snug line-clamp-1 min-w-0 flex-1"
                          title={t(row.title)}
                        >
                          {t(row.title)}
                        </h3>
                      </div>

                      {/* Meta Row: Scope badge, Author, Date, Favorite Star, Rank & Upvote */}
                      <div className="flex items-center justify-between gap-2 text-[11px] text-mh-slate-500">
                        <div className="flex items-center flex-wrap gap-1.5 min-w-0">
                          {isCommunity ? (
                            <span className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded text-[10px] font-bold bg-amber-500/15 text-amber-300 border border-amber-500/35">
                              <img src="/img/ui/RoleAmulet_Ring_Select.png" alt="" className="w-3 h-3 object-contain" />
                              {t('Community')}
                            </span>
                          ) : (
                            <span
                              className={cn(
                                'inline-flex items-center gap-1 px-1.5 py-0.5 rounded text-[10px] font-bold border',
                                hasAssignedCards
                                  ? 'bg-emerald-500/15 text-emerald-300 border-emerald-500/35'
                                  : 'bg-sky-500/15 text-sky-300 border-sky-500/35',
                              )}
                              title={
                                hasAssignedCards
                                  ? t('{assignedCardsCount} card{value} assigned from My Cards', { assignedCardsCount, value: assignedCardsCount === 1 ? '' : 's' })
                                  : t('Personal set')
                              }
                            >
                              <img
                                src={
                                  hasAssignedCards
                                    ? '/img/ui/RoleAmulet_Ring_Enabled.png'
                                    : '/img/ui/RoleAmulet_Ring_NotEnabled.png'
                                }
                                alt=""
                                className="w-3.5 h-3.5 object-contain"
                              />
                              {hasAssignedCards ? t('Personal · {assignedCardsCount}/5', { assignedCardsCount }) : 'Personal'}
                            </span>
                          )}

                          {!isCommunity && sharedCount > 0 && (
                            <span
                              className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded text-[9px] font-bold bg-emerald-500/10 text-emerald-300 border border-emerald-500/30"
                              title={t('A separate copy of this set has been shared to the Community Collection')}
                            >
                              <Globe size={9} />
                              {t('Shared copy')}
                            </span>
                          )}

                          <span className="flex items-center gap-1 truncate">
                            <User size={11} />
                            <AuthorLink
                              userId={row.author_id}
                              name={row.author?.username || (isAuthor ? 'You' : 'Hunter')}
                              className="truncate text-mh-slate-400"
                            />
                          </span>
                          <span>{t('•')}</span>
                          <span className="flex items-center gap-1 shrink-0">
                            <Calendar size={11} />
                            <span>{t(dateStr)}</span>
                          </span>
                        </div>

                        <div className="flex items-center gap-1.5 shrink-0">
                          {isCommunity && rankById.has(row.id) && <RankBadge rank={rankById.get(row.id)!} />}
                          {isCommunity && (
                            <UpvoteButton
                              count={row.upvotes}
                              voted={votedSet.has(row.id)}
                              disabledReason={voteDisabledReason(row)}
                              onClick={() => handleToggleVote(row)}
                            />
                          )}
                          <button
                            type="button"
                            onClick={(e) => {
                              e.stopPropagation();
                              toggleFavorite(row.id);
                            }}
                            title={isFav ? t('Remove from favorites') : t('Add to favorites')}
                            className={cn(
                              'p-1 rounded-md transition-colors shrink-0 cursor-pointer',
                              isFav
                                ? 'text-[#FFD700] hover:text-white'
                                : 'text-[var(--text-secondary)] hover:text-[#FFD700] hover:bg-white/10',
                            )}
                          >
                            <Star size={14} className={cn(isFav && 'fill-[#FFD700]')} />
                          </button>
                        </div>
                      </div>

                      {/* Target Adventurer & Element (if set) */}
                      {(targetAdventurer || targetElement) && (
                        <div className="flex flex-wrap items-center gap-2 pt-1">
                          {targetAdventurer && (
                            <div className="inline-flex items-center gap-1.5 px-2 py-0.5 rounded-lg bg-white/5 border border-white/10 text-[11px] font-semibold text-mh-slate-200">
                              <div className="w-5 h-5 rounded overflow-hidden bg-mh-slate-900 border border-amber-500/40 flex items-center justify-center shrink-0">
                                {targetAdventurer.image ? (
                                  <img
                                    src={targetAdventurer.image}
                                    alt={t(targetAdventurer.name)}
                                    className="w-full h-full object-cover"
                                  />
                                ) : (
                                  <User size={11} className="text-amber-300" />
                                )}
                              </div>
                              <span className="truncate max-w-[140px]">{t(targetAdventurer.name)}</span>
                            </div>
                          )}
                          {targetElement && (
                            <div className="inline-flex items-center gap-1.5 px-2 py-0.5 rounded-lg bg-white/5 border border-white/10 text-[11px] font-semibold text-mh-slate-200">
                              <ElementIcon element={targetElement} size={15} />
                              <span>{t(ELEMENT_LABELS[targetElement] ?? targetElement)}</span>
                            </div>
                          )}
                        </div>
                      )}
                    </div>

                    {/* ── 5-Slot Card Artwork Strip ── */}
                    <div className="py-1">
                      <VisageLoadoutStrip loadout={loadout} missingKeys={missingKeys} />
                    </div>

                    {/* ── Active Ink Set Bonuses, Core Effect & Notes Underneath ── */}
                    <div className="space-y-2 pt-1 border-t border-white/10">
                      {/* Active Set Bonuses Badges */}
                      {activeBonuses.length > 0 ? (
                        <div className="flex flex-wrap gap-1.5 items-center">
                          {activeBonuses.map((b) => {
                            const cfg = getInkConfig(b.ink);
                            const activeTier = b.achieved[b.achieved.length - 1];
                            return (
                              <span
                                key={b.ink}
                                className={cn(
                                  'flex items-center gap-1 px-2 py-0.5 rounded-md text-[10px] font-bold border',
                                  cfg.bg,
                                  cfg.border,
                                  cfg.text,
                                )}
                                title={`${b.name} (${b.count} cards)${activeTier ? ` - ${activeTier.pieces}pc effect active` : ''}`}
                              >
                                <InkIconComponent iconName={cfg.iconName} size={10} />
                                <span>{t(cfg.shortName)}</span>
                                <span className="opacity-70 font-mono">({b.count})</span>
                                {activeTier && (
                                  <span className="ml-0.5 bg-black/40 px-1 rounded text-[9px] text-white">
                                    {activeTier.pieces}{t('pc')}
                                  </span>
                                )}
                              </span>
                            );
                          })}
                        </div>
                      ) : (
                        <span className="text-[10px] text-mh-slate-500 italic">{t('No set bonus active')}</span>
                      )}

                      {/* Core effect summary */}
                      {loadout.core.visage && (
                        <p className="text-[11px] text-mh-slate-400 italic leading-relaxed whitespace-pre-line break-words">
                          <span className="text-rarity-5 font-semibold not-italic">{t('Core:')}{' '}</span>
                          {t(loadout.core.visage.core_effect || loadout.core.visage.name)}
                        </p>
                      )}
                      {loadout.core.visage && (
                        <CoreEffectSeasonNote visage={loadout.core.visage} compact />
                      )}

                      {/* Set Notes — placed underneath the Core effect */}
                      {stripVisageDescriptionMeta(row.description) && (
                        <p className="text-[11px] text-mh-slate-300 leading-relaxed whitespace-pre-line break-words pt-1 border-t border-white/5">
                          <span className="text-mh-slate-400 font-semibold">{t('Notes:')}{' '}</span>
                          {t(stripVisageDescriptionMeta(row.description))}
                        </p>
                      )}

                      {/* Duplicate Warning */}
                      {duplicateIds.length > 0 && (
                        <p className="text-[10px] text-amber-400 flex items-center gap-1">
                          <span>{t('⚠ Duplicate cards equip — effects do not stack')}</span>
                        </p>
                      )}
                    </div>

                    {/* ── Buildability Status & Action Bar ── */}
                    <div className="pt-2 border-t border-white/10 space-y-2">
                      <div className="flex items-center justify-between gap-2">
                        {/* Buildability Badge */}
                        <div>
                          {user ? (
                            buildability.buildable ? (
                              <div className="flex items-center gap-1.5 text-xs font-bold text-emerald-400">
                                <CheckCircle2 size={13} />
                                <span>{t('Ready to Build')}</span>
                              </div>
                            ) : (
                              <div
                                className="flex items-center gap-1 text-[11px] font-semibold text-amber-400"
                                title={`Missing: ${buildability.missing.map((m) => (m.visage ? `${missingLabel(m)} (${getInkConfig(m.ink).shortName})` : missingLabel(m))).join(', ')}`}
                              >
                                <AlertCircle size={12} className="shrink-0" />
                                <span>
                                  {t('Missing')}{' '}{buildability.missing.length}{' '}{t('card')}{buildability.missing.length > 1 ? 's' : ''}
                                </span>
                              </div>
                            )
                          ) : (
                            <span className="text-[10px] text-mh-slate-500 whitespace-nowrap">{t('Sign in to check cards')}</span>
                          )}
                        </div>

                        {isAuthor && (
                          <button
                            type="button"
                            onClick={(e) => {
                              e.stopPropagation();
                              setDeleteError(null);
                              setDeleteTarget(row);
                            }}
                            title={isCommunity ? t('Delete community set') : t('Delete personal set')}
                            className="flex h-7 w-7 items-center justify-center rounded-lg border border-[var(--border-subtle)] bg-black/30 text-rose-400 hover:text-rose-300 hover:border-rose-500/40 transition-colors cursor-pointer"
                          >
                            <Trash2 size={13} />
                          </button>
                        )}
                      </div>

                      {/* Action Buttons Row */}
                      <div className="flex flex-wrap items-center gap-1.5">
                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            handleLoadToPlanner(row);
                          }}
                          title={t('Send this set to the Build Planner')}
                          className={cn(
                            'flex h-7 items-center gap-1.5 whitespace-nowrap rounded-lg px-2.5 text-xs font-bold transition-all shadow-sm cursor-pointer',
                            fromPlanner
                              ? 'bg-mh-gold-500 border border-mh-gold-400 text-slate-950 hover:bg-mh-gold-400'
                              : 'bg-amber-500/20 border border-amber-500/40 text-amber-300 hover:bg-amber-500/30 hover:border-amber-400 hover:text-amber-200',
                          )}
                        >
                          <Layers size={12} className={fromPlanner ? 'text-slate-950' : 'text-amber-400'} />
                          <span>{fromPlanner ? t('Use in Planner') : 'Planner'}</span>
                        </button>

                        {/* Personal Set -> Share copy to Community */}
                        {!isCommunity && isAuthor && (
                          <button
                            type="button"
                            onClick={(e) => {
                              e.stopPropagation();
                              setShareError(null);
                              setShareTarget(row);
                            }}
                            title={t('Share a separate copy of this set to the Community Collection')}
                            className="flex h-7 items-center gap-1.5 whitespace-nowrap rounded-lg bg-sky-500/15 border border-sky-400/40 px-2.5 text-xs font-bold text-sky-200 hover:bg-sky-500/25 hover:text-white transition-all cursor-pointer"
                          >
                            <Share2 size={12} />
                            <span>{t('Share')}</span>
                          </button>
                        )}

                        {/* Community Set -> Copy to My Sets */}
                        {isCommunity && (
                          <button
                            type="button"
                            disabled={copyingId === row.id}
                            onClick={(e) => {
                              e.stopPropagation();
                              void handleCopyToPersonal(row);
                            }}
                            title={t('Copy this community set into your personal Visage Sets')}
                            className="flex h-7 items-center gap-1.5 whitespace-nowrap rounded-lg bg-emerald-500/15 border border-emerald-400/40 px-2.5 text-xs font-bold text-emerald-200 hover:bg-emerald-500/25 hover:text-white transition-all disabled:opacity-50 cursor-pointer"
                          >
                            {copyingId === row.id ? (
                              <Loader2 size={12} className="animate-spin" />
                            ) : (
                              <CopyPlus size={12} />
                            )}
                            <span>{t('Copy to My Sets')}</span>
                          </button>
                        )}

                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            handleOpenInBuilder(row);
                          }}
                          className="btn-mho-panel ml-auto !h-7 !gap-1.5 !px-2.5 !py-0 !text-xs whitespace-nowrap cursor-pointer"
                        >
                          <span>{!isCommunity && isAuthor ? 'Edit' : 'View'}</span>
                          <ExternalLink size={12} className="text-[#FFD700]" />
                        </button>
                      </div>
                    </div>
                  </div>
                );
              },
            )}
          </div>
        )}
      </div>

      {/* ── Modals ── */}
      <LoginModal open={loginModalOpen} onClose={() => setLoginModalOpen(false)} />

      {shareTarget && shareTargetLoadout && (
        <ShareVisageSetModal
          open={Boolean(shareTarget)}
          initialTitle={shareTarget.title}
          initialDescription={stripVisageDescriptionMeta(shareTarget.description)}
          initialTargetAdventurerId={shareTarget.target_adventurer_id ?? null}
          initialTargetElement={shareTarget.target_element ?? null}
          initialTargetWeights={shareTarget.target_weights ?? null}
          loadout={shareTargetLoadout}
          buildExceptions={getRowBuildExceptions(shareTarget)}
          communityBuilds={communityBuilds}
          visagesById={visagesById}
          currentUserId={user?.id ?? null}
          alreadySharedCount={sharedCopyCountBySourceId.get(shareTarget.id) ?? 0}
          canRemovePersonal={!shareTarget.is_published && shareTarget.author_id === user?.id}
          sharing={shareToCommunity.isPending || deleteBuild.isPending}
          error={shareError}
          onClose={() => setShareTarget(null)}
          onConfirm={handleConfirmShare}
        />
      )}

      <DeleteVisageSetModal
        target={deleteTarget}
        hasSharedCommunityCopy={deleteTarget ? (sharedCopyCountBySourceId.get(deleteTarget.id) ?? 0) > 0 : false}
        deleting={deleteBuild.isPending}
        error={deleteError}
        onClose={() => setDeleteTarget(null)}
        onConfirm={handleConfirmDelete}
      />
    </div>
  );
}
