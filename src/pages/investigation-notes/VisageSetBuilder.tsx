import { useState, useMemo, useEffect, useRef, useCallback } from 'react';
import {
  Search,
  Layers,
  Loader2,
  ArrowLeft,
  Save,
  RotateCcw,
  CheckCircle2,
  ThumbsUp,
  Compass,
  Copy,
  Check,
  Share2,
  CopyPlus,
  ChevronDown,
  X,
  SlidersHorizontal,
  Table2,
  LayoutGrid,
  Info,
  ExternalLink,
  AlertTriangle,
  Sparkles,
  Trash2,
} from 'lucide-react';
import { useVisageSetsData } from '../../hooks/useVisageSets';
import {
  type DBVisage,
  DEFAULT_VISAGE_RARITY,
  getInkConfig,
} from '../../data/schemas/visage';
import { useNavigate, useParams, useSearchParams, Link } from '../../i18n/router';
import { useAuthStore } from '../../store/authStore';
import {
  useHunterChallenges,
  getVisageChallenge,
  type HunterChallenge,
} from '../../hooks/useHunterChallenges';
import VisageCard, { InkIconComponent } from './VisageCard';
import VisageModal from './VisageModal';
import LoginModal from '../../components/auth/LoginModal';
import PageTitlePanel from '../../components/layout/PageTitlePanel';
import VisageBuilderPanel from '../../components/visage-builder/VisageBuilderPanel';
import DuplicateBuildModal from '../../components/visage-builder/DuplicateBuildModal';
import MissingCardsChallengeModal from '../../components/visage-builder/MissingCardsChallengeModal';
import ShareVisageSetModal, { type ShareVisageSetPayload } from '../../components/visage-builder/ShareVisageSetModal';
import DeleteVisageSetModal from '../../components/visage-builder/DeleteVisageSetModal';
import AssignMyCardSlotModal from '../../components/visage-builder/AssignMyCardSlotModal';
import VisageTargetPicker from '../../components/visage-builder/VisageTargetPicker';
import VisageTargetAttributesButton from '../../components/visage-builder/VisageTargetAttributesButton';
import VisageInkSummaryIcon from '../../components/visage-builder/VisageInkSummaryIcon';
import VisageAutoMatchPanel from '../../components/visage-builder/VisageAutoMatchPanel';
import MyCardsCopyGrid from '../../components/visage-builder/MyCardsCopyGrid';
import VisageIcon from '../../components/visage/VisageIcon';
import { useMyVisageCards, useMyVisageBuilds, type SavedVisageCardRow } from '../../hooks/useMyVisageCards';
import { usePublicAdventurers } from '../../hooks/useAdminAdventurers';
import { activeAssignments, activeSetLabel } from '../../lib/visageActiveSets';
import ActiveSetControl from '../../components/visage-builder/ActiveSetControl';
import { FLOATING_BAR_CLASS, useStickyFriendlyRoot } from '../../features/armour-lab/ui';
import { useVisageBuilderStore } from '../../store/visageBuilderStore';
import { loadVisageLoadoutIntoPlanner } from '../../lib/loadVisageSetIntoPlanner';
import { useBuildPlannerStore } from '../../store/buildPlannerStore';
import {
  useVisageBuild,
  useSaveVisageBuild,
  useDeleteVisageBuild,
  useShareVisageBuildToCommunity,
  useUpdateVisageMatchedCards,
  useVisageBuildsList,
  useUserVisageFavorites,
  useUserVisageVotes,
} from '../../hooks/useVisageBuilds';
import {
  VISAGE_BUILD_SLOTS,
  VISAGE_POINT_CAP,
  HUNTING_MASTER_EXCEPTION,
  canPlaceCard,
  firstEmptySlot,
  ownsCardInk,
  rowToLoadout,
  findDuplicateBuild,
  getBuildability,
  getActiveSetBonuses,
  getFilledCount,
  getRowBuildExceptions,
  getTotalPoints,
  countAssignedMyCards,
  normalizeInk,
  isSlotFilled,
  slotInk,
  slotPoints,
  loadoutToColumns,
  normalizeMatchedCardIds,
  slotLabel,
  stripVisageDescriptionMeta,
  type MissingCard,
  type VisageBuildRow,
  type VisageBuildSlot,
  type VisageLoadout,
  type VisageMatchedCardIds,
} from '../../lib/visageBuild';
import { useVisageChallengeActions } from './useVisageChallengeActions';
import { useChallengeProjects, useCreateProject, useAddChallengesToProject, projectErrorMessage } from '../../hooks/useChallengeProjects';
import { cn } from '../../lib/utils';
import SupportSlotTile from '../../components/visage-builder/SupportSlotTile';
import { useUIStore } from '../../store/uiStore';
import { DEFAULT_SECTION_THEMES } from '../../config/themes';
import { useT } from '../../i18n/useT';
import { CoreEffectSeasonNote } from '../../components/visage/CoreEffectSeasonNote';
import { coreEffectTextClass } from '../../lib/visageCoreSeason';

const FIELD_INPUT =
  'w-full border border-[var(--border-subtle)] bg-black/30 text-xs text-white placeholder-[var(--text-secondary)] outline-none focus:border-[#FFD700]/70';

const INTRO_HIDDEN_KEY = 'visage-builder-intro-hidden';
const CARD_DETAILS_KEY = 'visage-builder-card-details';

export default function VisageSetBuilder() {
  const tx = useT();
  const theme = useUIStore((s) => s.sectionThemes['/gallery'] ?? DEFAULT_SECTION_THEMES['/gallery']);
  useStickyFriendlyRoot();

  const [introHidden, setIntroHidden] = useState(() => {
    try {
      const saved = localStorage.getItem(INTRO_HIDDEN_KEY);
      if (saved !== null) return saved === '1';
      return typeof window !== 'undefined' && window.innerWidth < 768;
    } catch {
      return false;
    }
  });

  const toggleIntro = () => {
    const next = !introHidden;
    setIntroHidden(next);
    try {
      localStorage.setItem(INTRO_HIDDEN_KEY, next ? '1' : '0');
    } catch {
      /* ignore */
    }
  };

  // Show details = horizontal cards with Core Details text box next to each card (plus full ink labels).
  // Hide details = compact selectable table view (points, visage & monster icons, core details) + icon-only ink chips.
  // Automatically switches to Hide details whenever the viewport is too narrow to show the Core+4 panel on the right (< xl = 1280px).
  const [showCardDetails, setShowCardDetails] = useState<boolean>(() => {
    try {
      if (typeof window !== 'undefined' && window.innerWidth < 1280) return false;
      return localStorage.getItem(CARD_DETAILS_KEY) !== '0';
    } catch {
      return true;
    }
  });

  useEffect(() => {
    if (typeof window === 'undefined' || typeof window.matchMedia !== 'function') return;
    const mq = window.matchMedia('(max-width: 1279px)');
    const handleResize = (e: MediaQueryListEvent) => {
      if (e.matches) {
        setShowCardDetails(false);
      } else {
        try {
          setShowCardDetails(localStorage.getItem(CARD_DETAILS_KEY) !== '0');
        } catch {
          setShowCardDetails(true);
        }
      }
    };
    mq.addEventListener('change', handleResize);
    return () => mq.removeEventListener('change', handleResize);
  }, []);

  const toggleCardDetails = () => {
    setShowCardDetails((prev) => {
      const next = !prev;
      try {
        if (typeof window === 'undefined' || window.innerWidth >= 1280) {
          localStorage.setItem(CARD_DETAILS_KEY, next ? '1' : '0');
        }
      } catch {
        /* ignore */
      }
      return next;
    });
  };

  // Mobile sheet for inspecting/editing equipped 5 slots & effects (mirrors /armory/armour/)
  const [mobileBuildOpen, setMobileBuildOpen] = useState(false);
  // Inline mobile builder ref + visibility observer (compresses to floating bottom bar when out of view)
  const mobileInlineBuilderRef = useRef<HTMLDivElement>(null);
  const [isInlineBuilderVisible, setIsInlineBuilderVisible] = useState(false);
  // Collapsible details/notes row on mobile phones
  const [mobileMetaOpen, setMobileMetaOpen] = useState(false);

  const { user, profile } = useAuthStore();
  const { data: myCards = [], isFetched: myCardsFetched } = useMyVisageCards();
  const {
    sets,
    dbVisages,
    collectionMap,
    isLoading,
    getCardCollection,
    setCardRarity,
    setCardQuantity,
    removeCardFromCollection,
  } = useVisageSetsData({ showSpoilers: Boolean(profile?.show_spoilers) });
  const builder = useVisageBuilderStore();
  const { loadout, sourceMode } = builder;

  // Auto-open Match My Cards by default when arriving on a personal set that already has saved matched cards
  const [autoMatchOpen, setAutoMatchOpen] = useState<boolean>(
    () => !builder.isPublished && countAssignedMyCards(builder.matchedCardIds) > 0,
  );
  const [staleCardsBanner, setStaleCardsBanner] = useState<{ count: number; slots: string[] } | null>(null);
  const verifiedStaleSigRef = useRef<string>('');
  const navigate = useNavigate();
  const params = useParams();
  const [searchParams, setSearchParams] = useSearchParams();

  const buildParam = params.buildId || searchParams.get('build');

  const [selectedSetId, setSelectedSetId] = useState<string>('');
  const [searchQuery, setSearchQuery] = useState('');
  /** Match mode: the empty slot the hunter tapped in the Target Set bar (its ink is shown below) */
  const [targetSlot, setTargetSlot] = useState<VisageBuildSlot | null>(null);
  const cardsPickerRef = useRef<HTMLElement>(null);
  const [inspectedCard, setInspectedCard] = useState<DBVisage | null>(null);
  /** Ink of the inspected card when it was opened from the set (otherwise the ink shown below) */
  const [inspectedInk, setInspectedInk] = useState<string | null>(null);
  /** A card of the set: open the same card options as the Visage Sets (road to level 25) page */
  const inspectSetCard = (visage: DBVisage, ink: string | null) => {
    setInspectedInk(normalizeInk(ink) ?? null);
    setInspectedCard(visage);
  };
  const [loginModalOpen, setLoginModalOpen] = useState(false);
  const [notice, setNotice] = useState<string | null>(null);
  const [isSaving, setIsSaving] = useState(false);
  const [isJustSaved, setIsJustSaved] = useState(false);
  const [selectionFeedback, setSelectionFeedback] = useState<string | null>(null);
  const feedbackTimeoutRef = useRef<NodeJS.Timeout | null>(null);
  const titleInputRef = useRef<HTMLInputElement>(null);

  const triggerFeedback = (message: string) => {
    if (feedbackTimeoutRef.current) clearTimeout(feedbackTimeoutRef.current);
    setSelectionFeedback(message);
    feedbackTimeoutRef.current = setTimeout(() => {
      setSelectionFeedback(null);
    }, 2200);
  };

  const [duplicateModal, setDuplicateModal] = useState<{
    open: boolean;
    duplicate: VisageBuildRow | null;
    pendingAsNew: boolean;
  }>({ open: false, duplicate: null, pendingAsNew: false });
  const [missingPrompt, setMissingPrompt] = useState<MissingCard[]>([]);
  const [missingError, setMissingError] = useState<string | null>(null);
  const [shareModalOpen, setShareModalOpen] = useState(false);
  const [shareError, setShareError] = useState<string | null>(null);
  const [deleteModalOpen, setDeleteModalOpen] = useState(false);
  const [deleteError, setDeleteError] = useState<string | null>(null);
  const [assignSlotModal, setAssignSlotModal] = useState<{
    card: DBVisage;
    ink: string;
    copies: SavedVisageCardRow[];
  } | null>(null);

  const saveBuild = useSaveVisageBuild();
  const deleteBuild = useDeleteVisageBuild();
  const shareBuildToCommunity = useShareVisageBuildToCommunity();
  const updateMatchedCards = useUpdateVisageMatchedCards();
  const { data: loadedBuild } = useVisageBuild(buildParam);
  const { data: allBuilds = [] } = useVisageBuildsList();
  const { favoritesSet, addFavorite, isLoading: isFavoriting } = useUserVisageFavorites();
  const { votedSet, toggleVote } = useUserVisageVotes();
  const hasUpvoted = Boolean(builder.buildId && votedSet.has(builder.buildId));
  const [isVoting, setIsVoting] = useState(false);
  const [isUpvoteAnimating, setIsUpvoteAnimating] = useState(false);

  const visagesById = useMemo(() => new Map(dbVisages.map((v) => [v.id, v])), [dbVisages]);
  const myCardsById = useMemo(() => new Map(myCards.map((c) => [c.id, c])), [myCards]);

  // Active sets: each adventurer's active set; a My Cards copy can be in one active set only
  const { data: myBuilds = [] } = useMyVisageBuilds();
  const { data: adventurers = [] } = usePublicAdventurers({ showSpoilers: true });
  const adventurerName = useCallback((id: string) => adventurers.find((a) => a.id === id)?.name ?? null, [adventurers]);
  const assignments = useMemo(() => activeAssignments(myBuilds), [myBuilds]);
  const isActiveSet = Boolean(builder.buildId && myBuilds.find((b) => b.id === builder.buildId)?.is_active);
  /** Copies in another active set → "Nia’s set" */
  const elsewhere = useMemo(() => {
    const m = new Map<string, string>();
    for (const [cardId, a] of assignments) if (a.buildId !== builder.buildId) m.set(cardId, activeSetLabel(a, adventurerName));
    return m;
  }, [assignments, builder.buildId, adventurerName]);
  /** Auto-match for an active set only picks copies that aren't in another active set */
  const myCardsForMatch = useMemo(() => (isActiveSet ? myCards.filter((c) => !elsewhere.has(c.id)) : myCards), [isActiveSet, myCards, elsewhere]);
  /** "Move it from Nia’s set?" before an active set takes a copy from another active set */
  const [movePrompt, setMovePrompt] = useState<{ label: string; name: string; proceed: () => void } | null>(null);
  const confirmMove = (copyId: string, name: string, proceed: () => void) => {
    const label = elsewhere.get(copyId);
    if (isActiveSet && label) {
      setMovePrompt({ label, name, proceed });
      return;
    }
    proceed();
  };
  const totalPoints = getTotalPoints(loadout);
  const filled = Object.values(loadout).some(isSlotFilled);
  const isOwner = !builder.buildId || builder.authorId === user?.id;
  const isSavedBuild = Boolean(builder.buildId);
  const isCommunityView = Boolean(isSavedBuild && builder.isPublished);
  const myPersonalBuilds = useMemo(
    () => allBuilds.filter((b) => user && b.author_id === user.id && !b.is_published),
    [allBuilds, user],
  );
  const communityBuilds = useMemo(() => allBuilds.filter((b) => b.is_published), [allBuilds]);
  const sharedCopiesCount = useMemo(() => {
    if (!builder.buildId || isCommunityView) return 0;
    return communityBuilds.filter((b) => b.source_build_id === builder.buildId).length;
  }, [builder.buildId, isCommunityView, communityBuilds]);
  const voteDisabledReason: string | null = useMemo(() => {
    if (!user) return 'Sign in to upvote';
    if (!builder.isPublished) return 'Only published sets can be upvoted';
    if (builder.authorId && user.id === builder.authorId) return "You can't upvote your own set";
    return null;
  }, [user, builder.isPublished, builder.authorId]);
  const [copied, setCopied] = useState(false);

  const handleCopyLink = async () => {
    if (!builder.buildId) return;
    const url = `${window.location.origin}/gallery/set?build=${builder.buildId}`;
    try {
      await navigator.clipboard.writeText(url);
      setCopied(true);
      setTimeout(() => setCopied(false), 1500);
    } catch {
      window.prompt('Copy this link', url);
    }
  };

  // Load a saved build into the builder when buildParam changes
  useEffect(() => {
    if (!loadedBuild || visagesById.size === 0) return;
    if (builder.buildId === loadedBuild.id) return;
    setStaleCardsBanner(null);
    verifiedStaleSigRef.current = '';
    const loadedMatched = normalizeMatchedCardIds(loadedBuild.matched_card_ids);
    const hasSavedMatched = !loadedBuild.is_published && Object.keys(loadedMatched).length > 0;
    // Open Match My Cards automatically (and switch to My Cards source) when loading a personal set with previously matched cards
    setAutoMatchOpen(hasSavedMatched);
    builder.setSourceMode(hasSavedMatched ? 'mine' : 'any');
    builder.load({
      buildId: loadedBuild.id,
      authorId: loadedBuild.author_id,
      title: loadedBuild.title,
      description: stripVisageDescriptionMeta(loadedBuild.description),
      isPublished: loadedBuild.is_published,
      targetAdventurerId: loadedBuild.target_adventurer_id ?? null,
      targetElement: loadedBuild.target_element ?? null,
      targetWeights: loadedBuild.target_weights ?? null,
      matchedCardIds: loadedMatched,
      loadout: rowToLoadout(loadedBuild, visagesById),
      buildExceptions: getRowBuildExceptions(loadedBuild),
    });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [loadedBuild, visagesById]);

  // Two modes only: "Plan the set" (Any cards, edits the planned set) and "Use My Cards"
  // (the Match My Cards panel open: the hunter's own copies fill the set). Keep them in step.
  useEffect(() => {
    const want = autoMatchOpen ? 'mine' : 'any';
    if (builder.sourceMode !== want) builder.setSourceMode(want);
    if (!autoMatchOpen) setTargetSlot(null);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [autoMatchOpen]);

  // Verify assigned My Cards still exist in My Cards when loading a personal set.
  // If the user cleared/re-scanned an Ink after upgrading cards, remove stale IDs & notify them.
  useEffect(() => {
    if (!user || !myCardsFetched || isCommunityView) return;
    const assignedEntries = VISAGE_BUILD_SLOTS.filter((s) => Boolean(builder.matchedCardIds[s]));
    if (assignedEntries.length === 0) return;

    const liveIds = new Set(myCards.map((c) => c.id));
    const missingSlotLabels: string[] = [];
    const cleaned: VisageMatchedCardIds = {};

    for (const slot of VISAGE_BUILD_SLOTS) {
      const cardId = builder.matchedCardIds[slot];
      if (!cardId) continue;
      if (liveIds.has(cardId)) {
        cleaned[slot] = cardId;
      } else {
        missingSlotLabels.push(slotLabel(slot));
      }
    }

    if (missingSlotLabels.length === 0) return;

    const sig = `${builder.buildId ?? 'draft'}:${assignedEntries.map((s) => builder.matchedCardIds[s]).join(',')}`;
    if (verifiedStaleSigRef.current === sig) return;
    verifiedStaleSigRef.current = sig;

    builder.setMatchedCardIds(cleaned, { markDirty: false });
    setStaleCardsBanner({ count: missingSlotLabels.length, slots: missingSlotLabels });

    if (builder.buildId && isOwner) {
      updateMatchedCards.mutate({ id: builder.buildId, matchedCardIds: cleaned });
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [user, myCardsFetched, myCards, isCommunityView, isOwner, builder.buildId, builder.matchedCardIds]);

  /** The hunter's saved copies (My Cards) by ink */
  const myCopiesByInk = useMemo(() => {
    const m = new Map<string, SavedVisageCardRow[]>();
    for (const c of myCards) {
      const ink = normalizeInk(c.ink_type);
      if (!ink) continue;
      const list = m.get(ink) ?? [];
      list.push(c);
      m.set(ink, list);
    }
    return m;
  }, [myCards]);
  const myCopyCount = useCallback((ink: string) => myCopiesByInk.get(normalizeInk(ink) ?? ink)?.length ?? 0, [myCopiesByInk]);

  const getOwnedCopiesForCardInk = useCallback(
    (cardId: string, ink: string): SavedVisageCardRow[] => {
      const normInk = normalizeInk(ink);
      if (!normInk) return [];
      return myCards
        .filter((c) => c.visage_id === cardId && normalizeInk(c.ink_type) === normInk)
        .sort((a, b) => b.level - a.level);
    },
    [myCards],
  );

  const buildCountFor = (cardId: string, ink: string) => {
    const normInk = normalizeInk(ink);
    if (autoMatchOpen) {
      return VISAGE_BUILD_SLOTS.filter((s) => {
        const assignedId = builder.matchedCardIds[s];
        if (!assignedId) return false;
        const row = myCardsById.get(assignedId);
        return Boolean(row && row.visage_id === cardId && normalizeInk(row.ink_type) === normInk);
      }).length;
    }
    return VISAGE_BUILD_SLOTS.filter((s) => loadout[s].visage?.id === cardId && loadout[s].ink === ink).length;
  };

  const getBuildBlock = (card: DBVisage, ink: string): string | null => {
    if (card.status === 'not_in_game' || card.is_spoiler) return 'Not available for builds (unreleased item)';
    if (autoMatchOpen) {
      if (!user) return 'Sign in to assign cards from My Cards';
      if (getOwnedCopiesForCardInk(card.id, ink).length === 0) return 'Not saved in My Cards';
      return null;
    }
    if (sourceMode === 'mine' && !ownsCardInk(collectionMap, card.id, ink)) return 'Not saved in My Cards';
    const slot = firstEmptySlot(loadout);
    if (!slot) return 'All slots are full';
    if (!canPlaceCard(loadout, card, slot)) return `Exceeds ${VISAGE_POINT_CAP} points`;
    return null;
  };

  const handleAssignMyCardToSlot = (slot: VisageBuildSlot, cardRowId: string) => {
    const row = myCardsById.get(cardRowId);
    confirmMove(cardRowId, row ? `${visagesById.get(row.visage_id)?.name ?? 'This card'} (Lv.${row.level})` : 'This card', () =>
      assignMyCardToSlot(slot, cardRowId),
    );
  };

  const assignMyCardToSlot = (slot: VisageBuildSlot, cardRowId: string) => {
    const nextMatched: VisageMatchedCardIds = { ...builder.matchedCardIds };
    // Avoid assigning the exact same physical My Cards copy to two slots at once
    for (const s of VISAGE_BUILD_SLOTS) {
      if (nextMatched[s] === cardRowId && s !== slot) {
        delete nextMatched[s];
      }
    }
    nextMatched[slot] = cardRowId;
    builder.setMatchedCardIds(nextMatched);
    setStaleCardsBanner(null);
    const assignedName = assignSlotModal?.card.name || 'Card';
    setAssignSlotModal(null);
    triggerFeedback(`Assigned ${assignedName} from My Cards to ${slotLabel(slot)}. Save to keep it!`);
  };

  /**
   * "Use My Cards": tap a copy. Already in the set → take it out. Otherwise put it straight
   * into the slot it fits (the Core if it's the planned Core card, or an open support slot of
   * the same ink and cost); if none fits, ask which slot (no "which copy?" step: this copy).
   */
  const handleCopyClick = (card: DBVisage, copy: SavedVisageCardRow) => {
    if (!user) {
      setLoginModalOpen(true);
      return;
    }
    const inSlot = VISAGE_BUILD_SLOTS.find((s) => builder.matchedCardIds[s] === copy.id);
    if (inSlot) {
      const next = { ...builder.matchedCardIds };
      delete next[inSlot];
      builder.setMatchedCardIds(next);
      triggerFeedback(`Took ${card.name} (Lv.${copy.level}) out of ${slotLabel(inSlot)}.`);
      return;
    }
    confirmMove(copy.id, `${card.name} (Lv.${copy.level})`, () => placeCopy(card, copy));
  };

  const placeCopy = (card: DBVisage, copy: SavedVisageCardRow) => {
    const ink = normalizeInk(copy.ink_type) ?? copy.ink_type;
    const coreFits =
      loadout.core.visage?.id === card.id &&
      normalizeInk(loadout.core.ink ?? loadout.core.visage.ink_types?.[0]) === ink &&
      !builder.matchedCardIds.core;
    const supportFits = ([2, 3, 4, 5] as const).find((s) => {
      const bp = loadout[s];
      if (!isSlotFilled(bp) || builder.matchedCardIds[s]) return false;
      return slotInk(bp) === ink && slotPoints(bp) === card.points;
    });
    // The slot the hunter tapped in the Target Set bar comes first, if this copy fits it
    const target = targetSlot && !builder.matchedCardIds[targetSlot] ? targetSlot : null;
    const targetFits =
      target &&
      (target === 'core'
        ? coreFits
        : isSlotFilled(loadout[target]) && slotInk(loadout[target]) === ink && slotPoints(loadout[target]) === card.points);
    const slot: VisageBuildSlot | undefined = targetFits && target ? target : coreFits ? 'core' : supportFits;
    if (slot) {
      if (slot === targetSlot) setTargetSlot(null);
      builder.setMatchedCardIds({ ...builder.matchedCardIds, [slot]: copy.id });
      setStaleCardsBanner(null);
      setNotice(null);
      triggerFeedback(`Using ${card.name} (Lv.${copy.level}) in ${slotLabel(slot)}. Save to keep it!`);
      return;
    }
    setAssignSlotModal({ card, ink, copies: [copy] });
    setNotice(null);
  };

  const handleBuildCardClick = (card: DBVisage, ink: string) => {
    if (autoMatchOpen) {
      if (!user) {
        setLoginModalOpen(true);
        return;
      }
      const normInk = normalizeInk(ink) ?? ink;
      const copies = getOwnedCopiesForCardInk(card.id, normInk);
      if (copies.length === 0) {
        setNotice(`${card.name} (${getInkConfig(normInk).shortName}) is not in your My Cards yet.`);
        return;
      }

      // An active set and the only copy is in another active set: pick the slot, then "Move it?"
      if (copies.length === 1 && isActiveSet && elsewhere.has(copies[0].id)) {
        setAssignSlotModal({ card, ink: normInk, copies });
        setNotice(null);
        return;
      }

      // If the user owns 1 copy and there is a direct unassigned matching slot, place it straight into that slot
      if (copies.length === 1) {
        const singleCopy = copies[0];
        const alreadyAssignedSlot = VISAGE_BUILD_SLOTS.find((s) => builder.matchedCardIds[s] === singleCopy.id);
        if (!alreadyAssignedSlot) {
          const coreMatches =
            loadout.core.visage?.id === card.id &&
            normalizeInk(loadout.core.ink ?? loadout.core.visage.ink_types?.[0]) === normInk &&
            !builder.matchedCardIds.core;
          if (coreMatches) {
            builder.setMatchedCardIds({ ...builder.matchedCardIds, core: singleCopy.id });
            setStaleCardsBanner(null);
            setNotice(null);
            triggerFeedback(`Assigned ${card.name} from My Cards to Core. Save to keep it!`);
            return;
          }

          const matchingOpenSupport = ([2, 3, 4, 5] as const).find((s) => {
            const bp = loadout[s];
            if (!isSlotFilled(bp) || builder.matchedCardIds[s]) return false;
            return slotInk(bp) === normInk && slotPoints(bp) === card.points;
          });
          if (matchingOpenSupport) {
            builder.setMatchedCardIds({ ...builder.matchedCardIds, [matchingOpenSupport]: singleCopy.id });
            setStaleCardsBanner(null);
            setNotice(null);
            triggerFeedback(`Assigned ${card.name} from My Cards to ${slotLabel(matchingOpenSupport)}. Save to keep it!`);
            return;
          }
        }
      }

      // Otherwise (different Ink or points, all matching slots already filled, or multiple copies in My Cards),
      // ask the user which slot they want to place this My Cards card into as a placeholder!
      setAssignSlotModal({ card, ink: normInk, copies });
      setNotice(null);
      return;
    }

    if (buildCountFor(card.id, ink) > 0) {
      builder.removeCard(card.id, ink);
      setNotice(null);
      return;
    }
    const block = getBuildBlock(card, ink);
    if (block) {
      setNotice(`Can't add ${card.name}: ${block}.`);
      return;
    }
    builder.addCard(card, ink);
    setNotice(null);
  };

  const handleUpvote = async () => {
    if (!builder.buildId || isVoting || voteDisabledReason) return;
    if (!user) {
      setLoginModalOpen(true);
      return;
    }
    setIsVoting(true);
    setIsUpvoteAnimating(true);
    try {
      await toggleVote(builder.buildId);
      triggerFeedback(hasUpvoted ? 'Removed upvote' : 'Upvoted set! +1');
    } catch (err: any) {
      console.error('Failed to vote:', err);
      alert(err?.message || 'Failed to register vote.');
    } finally {
      setIsVoting(false);
      setTimeout(() => setIsUpvoteAnimating(false), 1200);
    }
  };

  const handleClearStartNew = () => {
    builder.reset();
    setStaleCardsBanner(null);
    setAutoMatchOpen(false);
    navigate('/gallery/set', { replace: true });
    triggerFeedback('Started new visage set. Pick cards from below!');
    setTimeout(() => {
      titleInputRef.current?.focus();
    }, 80);
  };

  const currentSavedRow: VisageBuildRow | null = useMemo(() => {
    if (!builder.buildId) return null;
    if (loadedBuild && loadedBuild.id === builder.buildId) return loadedBuild;
    const fromList = allBuilds.find((b) => b.id === builder.buildId);
    if (fromList) return fromList;
    if (!user) return null;
    return {
      id: builder.buildId,
      author_id: builder.authorId ?? user.id,
      title: builder.title || 'Untitled Visage Set',
      description: builder.description || null,
      core_visage_id: null,
      visage_2_id: null,
      visage_3_id: null,
      visage_4_id: null,
      visage_5_id: null,
      core_ink_type: null,
      visage_2_ink_type: null,
      visage_3_ink_type: null,
      visage_4_ink_type: null,
      visage_5_ink_type: null,
      ...(loadoutToColumns(loadout) as Partial<VisageBuildRow>),
      total_points: totalPoints,
      upvotes: 0,
      downvotes: 0,
      is_published: builder.isPublished,
      created_at: new Date().toISOString(),
      updated_at: new Date().toISOString(),
    };
  }, [builder.buildId, builder.authorId, builder.title, builder.description, builder.isPublished, loadedBuild, allBuilds, user, loadout, totalPoints]);

  const handleConfirmDelete = async () => {
    if (!builder.buildId) return;
    setDeleteError(null);
    try {
      await deleteBuild.mutateAsync(builder.buildId);
      setDeleteModalOpen(false);
      builder.reset();
      navigate('/gallery/sets', { replace: true });
    } catch (err: any) {
      setDeleteError(err?.message || 'Failed to delete visage set');
    }
  };

  const handleSendToPlanner = () => {
    if (!filled) {
      triggerFeedback('Equip at least one visage card first');
      return;
    }

    const planner = useBuildPlannerStore.getState();
    planner.setBuildId(null);

    // Only the Core card goes across; slots 2–5 go as ink + points
    loadVisageLoadoutIntoPlanner(loadout);
    planner.setBuildExceptions(builder.buildExceptions);

    if (!planner.title && builder.title) {
      planner.setTitle(builder.title);
    }
    if (!planner.description && builder.description) {
      planner.setDescription(builder.description);
    }

    navigate('/armory/planner', { state: { sentVisages: true } });
  };

  /** Save the set as it is now (for making it active); its id, or null when it can't be saved yet */
  const saveCurrentSet = async (): Promise<string | null> => {
    if (!user) {
      setLoginModalOpen(true);
      return null;
    }
    const st = useVisageBuilderStore.getState();
    if (!st.title.trim()) {
      triggerFeedback('Enter a title for the set first');
      titleInputRef.current?.focus();
      return null;
    }
    if (!Object.values(st.loadout).some(isSlotFilled)) {
      triggerFeedback('Equip at least one visage card first');
      return null;
    }
    if (st.buildId && !st.dirty) return st.buildId;
    const id = await saveBuild.mutateAsync({
      id: st.buildId && isOwner && !isCommunityView ? st.buildId : null,
      authorId: user.id,
      title: st.title.trim(),
      description: st.description.trim(),
      isPublished: false,
      targetAdventurerId: st.targetAdventurerId,
      targetElement: st.targetElement,
      targetWeights: st.targetWeights,
      matchedCardIds: st.matchedCardIds,
      loadout: st.loadout,
      buildExceptions: st.buildExceptions,
    });
    builder.markSaved(id, user.id);
    const next = new URLSearchParams(searchParams);
    next.set('build', id);
    setSearchParams(next, { replace: true });
    return id;
  };

  const executeSave = async (asNew: boolean) => {
    if (!user) {
      setLoginModalOpen(true);
      return;
    }
    if (!builder.title.trim()) {
      triggerFeedback('Please enter a title for your visage set');
      titleInputRef.current?.focus();
      return;
    }
    if (!filled) {
      triggerFeedback('Equip at least one visage card to save');
      return;
    }

    setIsSaving(true);
    try {
      // Saving always writes to the user's own personal set (never mutates a Community snapshot)
      const updateExistingPersonal = !asNew && !isCommunityView && Boolean(builder.buildId) && isOwner;
      const sourceCommunityId = isCommunityView ? builder.buildId : undefined;
      const existingTitles = new Set(myPersonalBuilds.map((b) => b.title.trim().toLowerCase()));
      const baseTitle = builder.title.trim();
      const saveTitle =
        !updateExistingPersonal && isCommunityView && existingTitles.has(baseTitle.toLowerCase())
          ? `${baseTitle} (Copy)`
          : baseTitle;

      const id = await saveBuild.mutateAsync({
        id: updateExistingPersonal ? builder.buildId : null,
        authorId: user.id,
        title: saveTitle,
        description: builder.description.trim(),
        isPublished: false,
        targetAdventurerId: builder.targetAdventurerId,
        targetElement: builder.targetElement,
        targetWeights: builder.targetWeights,
        matchedCardIds: isCommunityView ? {} : builder.matchedCardIds,
        loadout,
        buildExceptions: builder.buildExceptions,
        ...(sourceCommunityId ? { sourceBuildId: sourceCommunityId } : {}),
      });
      builder.load({
        buildId: id,
        authorId: user.id,
        title: saveTitle,
        description: builder.description.trim(),
        isPublished: false,
        targetAdventurerId: builder.targetAdventurerId,
        targetElement: builder.targetElement,
        targetWeights: builder.targetWeights,
        matchedCardIds: isCommunityView ? {} : builder.matchedCardIds,
        loadout,
        buildExceptions: builder.buildExceptions,
      });
      setIsJustSaved(true);
      triggerFeedback(
        isCommunityView
          ? 'Copied to My Sets! You can now edit your own version.'
          : updateExistingPersonal
            ? 'Personal set changes saved!'
            : 'Saved to your personal Visage Sets!',
      );
      setTimeout(() => setIsJustSaved(false), 2500);

      const next = new URLSearchParams(searchParams);
      next.set('build', id);
      setSearchParams(next, { replace: true });

      // Only offer to track missing cards when using My Cards mode (never prompt when browsing "Any")
      if (sourceMode === 'mine') {
        // Only the Core is a specific card; slots 2–5 have the ink + points roll challenge in Match My Cards
        const missing = getBuildability(loadout, collectionMap, visagesById).missing.filter(
          (m) => m.visage && !getVisageChallenge(challenges, m.visage.id, m.ink),
        );
        if (missing.length > 0) {
          setMissingError(null);
          setMissingPrompt(missing);
        }
      }
    } catch (err: any) {
      console.error('Failed to save build:', err);
      alert(`Failed to save visage set: ${err.message}`);
    } finally {
      setIsSaving(false);
    }
  };

  const handleSaveRequest = (asNew = false) => {
    if (!user) {
      setLoginModalOpen(true);
      return;
    }
    if (!builder.title.trim()) {
      triggerFeedback('Please enter a title for your visage set');
      titleInputRef.current?.focus();
      return;
    }
    if (!filled) {
      triggerFeedback('Equip at least one visage card to save');
      return;
    }

    // Only check duplicates against the user's own personal sets (never block copying from community)
    const duplicate = !isCommunityView
      ? findDuplicateBuild(loadout, myPersonalBuilds, visagesById, asNew ? null : builder.buildId)
      : null;

    if (duplicate) {
      setDuplicateModal({
        open: true,
        duplicate,
        pendingAsNew: asNew,
      });
      return;
    }

    executeSave(asNew);
  };

  const handleOpenShareModal = () => {
    if (!user) {
      setLoginModalOpen(true);
      return;
    }
    if (!filled) {
      triggerFeedback('Equip at least one visage card before sharing');
      return;
    }
    if (!isSavedBuild || builder.dirty) {
      triggerFeedback('Please save your changes before sharing to the community');
      return;
    }
    if (!builder.title.trim()) {
      triggerFeedback('Please enter a title before sharing to the community');
      titleInputRef.current?.focus();
      return;
    }
    setShareError(null);
    setShareModalOpen(true);
  };

  const handleApplyAndSaveAutoMatch = async (matchedIds: VisageMatchedCardIds) => {
    builder.setMatchedCardIds(matchedIds);
    setStaleCardsBanner(null);
    if (!user) {
      setLoginModalOpen(true);
      return;
    }
    if (!builder.title.trim()) {
      triggerFeedback('Assigned cards! Enter a set title and click Save to keep them.');
      titleInputRef.current?.focus();
      return;
    }
    setIsSaving(true);
    try {
      const updateExistingPersonal = !isCommunityView && Boolean(builder.buildId) && isOwner;
      const id = await saveBuild.mutateAsync({
        id: updateExistingPersonal ? builder.buildId : null,
        authorId: user.id,
        title: builder.title.trim(),
        description: builder.description.trim(),
        isPublished: false,
        targetAdventurerId: builder.targetAdventurerId,
        targetElement: builder.targetElement,
        targetWeights: builder.targetWeights,
        matchedCardIds: matchedIds,
        loadout,
        buildExceptions: builder.buildExceptions,
      });
      builder.load({
        buildId: id,
        authorId: user.id,
        title: builder.title.trim(),
        description: builder.description.trim(),
        isPublished: false,
        targetAdventurerId: builder.targetAdventurerId,
        targetElement: builder.targetElement,
        targetWeights: builder.targetWeights,
        matchedCardIds: matchedIds,
        loadout,
        buildExceptions: builder.buildExceptions,
      });
      const next = new URLSearchParams(searchParams);
      next.set('build', id);
      setSearchParams(next, { replace: true });
      setIsJustSaved(true);
      triggerFeedback('Assigned My Cards saved to your Visage Set!');
      setTimeout(() => setIsJustSaved(false), 2500);
    } catch (err: any) {
      alert(err?.message || 'Failed to save assigned cards to set');
    } finally {
      setIsSaving(false);
    }
  };

  const handleConfirmShareToCommunity = async ({
    title,
    description,
    targetAdventurerId,
    targetElement,
    targetWeights,
    updateCommunityId,
    removeFromPersonal,
  }: ShareVisageSetPayload) => {
    if (!user) return;
    setShareError(null);
    try {
      const personalId = !isCommunityView && isOwner ? builder.buildId : null;

      const publishedId = await shareBuildToCommunity.mutateAsync({
        authorId: user.id,
        sourceBuildId: removeFromPersonal ? null : personalId,
        updateBuildId: updateCommunityId,
        title,
        description,
        targetAdventurerId,
        targetElement,
        targetWeights,
        loadout,
        buildExceptions: builder.buildExceptions,
      });

      if (removeFromPersonal && personalId) {
        await deleteBuild.mutateAsync(personalId);
        setShareModalOpen(false);
        builder.reset();
        navigate(`/gallery/set?build=${publishedId}`, { replace: true });
        triggerFeedback(
          updateCommunityId
            ? 'Updated Community set and removed your personal copy!'
            : 'Shared to Community and removed from My Sets!',
        );
        return;
      }

      setShareModalOpen(false);
      triggerFeedback(
        updateCommunityId
          ? 'Updated your existing Community Visage Set!'
          : 'Shared a separate copy to Community! Your personal set remains private.',
      );
    } catch (err: any) {
      setShareError(err?.message || 'Failed to share set to community');
    }
  };

  const handleFavoriteExistingDuplicate = async (dup: VisageBuildRow) => {
    try {
      await addFavorite(dup.id);
      setNotice(`Favorited "${dup.title}"! Added to your favorites.`);
      setDuplicateModal({ open: false, duplicate: null, pendingAsNew: false });
    } catch (e) {
      alert(e instanceof Error ? e.message : 'Failed to favorite build');
    }
  };

  const handleSaveCustomAnyway = () => {
    const asNew = duplicateModal.pendingAsNew;
    setDuplicateModal({ open: false, duplicate: null, pendingAsNew: false });
    executeSave(asNew);
  };

  const { data: challenges = [] } = useHunterChallenges(user?.id);
  // Standard Send to Challenges pop-up for visage cards (goal, projects, remove)
  const visageChallengeActions = useVisageChallengeActions(useCallback(() => setLoginModalOpen(true), []));

  const { data: challengeProjects = [] } = useChallengeProjects(user?.id);
  const createProject = useCreateProject();
  const addToProject = useAddChallengesToProject();
  const [addingMissing, setAddingMissing] = useState(false);

  const handleConfirmMissingChallenges = async ({ projectId, newProjectName }: { projectId: string | null; newProjectName: string | null }) => {
    if (!user) { setLoginModalOpen(true); return; }
    setAddingMissing(true);
    setMissingError(null);
    try {
      const added: HunterChallenge[] = [];
      for (const m of missingPrompt) {
        if (!m.visage) continue;
        const c = await visageChallengeActions.onAdd({ card: m.visage, ink: m.ink, currentRarity: collectionMap[`${m.visage.id}:${m.ink}`]?.rarity });
        if (c) added.push(c);
      }
      let projectName: string | null = null;
      if (added.length && (projectId || newProjectName)) {
        const project = projectId
          ? challengeProjects.find((p) => p.id === projectId)
          : await createProject.mutateAsync({ userId: user.id, name: newProjectName!, sortOrder: challengeProjects.length });
        if (project) {
          await addToProject.mutateAsync({ project, challenges: added });
          projectName = project.name;
        }
      }
      setNotice(
        `Added ${missingPrompt.length} card${missingPrompt.length > 1 ? 's' : ''} to your Personal Hunter's Challenge${projectName ? ` and “${projectName}”` : ''}.`,
      );
    } catch (err) {
      setMissingError(projectErrorMessage(err) || 'Failed to add one or more challenges. Please try again.');
      return;
    } finally {
      setAddingMissing(false);
    }
    setMissingPrompt([]);
  };

  // Helper to test if a card matches the search query (card name or core effect)
  const cardMatchesSearch = (c: DBVisage, q: string) => {
    if (c.name.toLowerCase().includes(q)) return true;
    if (c.core_effect && c.core_effect.toLowerCase().includes(q)) return true;
    return false;
  };

  // Filter and sort sets (by search query, and in My Cards mode ONLY show Inks you actually own cards in)
  const filteredSets = useMemo(() => {
    return sets.filter((s) => {
      if (sourceMode === 'mine' && myCopyCount(s.id) === 0) return false;
      if (searchQuery.trim() !== '') {
        const q = searchQuery.toLowerCase().trim();
        const matchesName = s.name.toLowerCase().includes(q);
        const matchesShort = (s.shortName || '').toLowerCase().includes(q);
        const matchesCard = s.cards.some((c) => {
          if (sourceMode === 'mine' && getOwnedCopiesForCardInk(c.id, s.id).length === 0) return false;
          return cardMatchesSearch(c, q);
        });
        if (!matchesName && !matchesShort && !matchesCard) return false;
      }
      return true;
    });
  }, [sets, searchQuery, sourceMode, myCopyCount, getOwnedCopiesForCardInk]);

  // Keep selection synced when search or My Cards mode changes
  useEffect(() => {
    if (filteredSets.length > 0) {
      const exists = filteredSets.some((s) => s.id === selectedSetId);
      if (!exists) {
        setSelectedSetId(filteredSets[0].id);
      }
    }
  }, [filteredSets, selectedSetId]);

  const activeSet = useMemo(() => {
    if (sourceMode === 'mine') {
      return filteredSets.find((s) => s.id === selectedSetId) || filteredSets[0] || null;
    }
    return sets.find((s) => s.id === selectedSetId) || filteredSets[0] || sets[0] || null;
  }, [sets, filteredSets, selectedSetId, sourceMode]);
  /** Ink the card options pop-up works with: the set slot's ink, else the ink shown below, else the card's first */
  const inspectedCardInk: string | null = (() => {
    if (inspectedInk) return inspectedInk;
    if (!inspectedCard) return activeSet?.id ?? null;
    if (activeSet && inspectedCard.ink_types.some((i) => normalizeInk(i) === activeSet.id)) return activeSet.id;
    return normalizeInk(inspectedCard.ink_types[0]) ?? activeSet?.id ?? null;
  })();

  // Pick the best Ink tab that actually has cards in My Cards (prefer the set's Core Ink, then other loadout Inks, then first owned Ink)
  const pickBestOwnedSetId = useCallback(
    (candidates: typeof filteredSets, currentLoadout: VisageLoadout): string | null => {
      const preferredInks: string[] = [];
      for (const slot of VISAGE_BUILD_SLOTS) {
        const ink = slotInk(currentLoadout[slot]);
        if (ink && !preferredInks.includes(ink)) preferredInks.push(ink);
      }
      for (const ink of preferredInks) {
        const match = candidates.find((s) => s.id === ink && myCopyCount(s.id) > 0);
        if (match) return match.id;
      }
      const firstOwned = candidates.find((s) => myCopyCount(s.id) > 0);
      return firstOwned ? firstOwned.id : null;
    },
    [myCopyCount],
  );

  // When opening the page directly in My Cards mode (e.g. a saved set with linked cards) or once My Cards finish loading,
  // automatically jump to an Ink that has saved cards so the user never sees an empty Ink tab on load.
  const autoSelectedMineKeyRef = useRef<string | null>(null);
  useEffect(() => {
    if (sourceMode !== 'mine') {
      autoSelectedMineKeyRef.current = null;
      return;
    }
    if (!myCardsFetched || filteredSets.length === 0) return;

    // Wait until sets have reflected the loaded My Cards counts
    const hasAnyOwnedInSets = filteredSets.some((s) => myCopyCount(s.id) > 0);
    if (myCards.length > 0 && !hasAnyOwnedInSets) return;

    const sessionKey = `${builder.buildId ?? 'draft'}:${loadout.core.ink ?? ''}:${myCards.length}`;
    if (autoSelectedMineKeyRef.current === sessionKey) return;
    autoSelectedMineKeyRef.current = sessionKey;

    if (!activeSet || myCopyCount(activeSet.id) === 0) {
      const bestId = pickBestOwnedSetId(filteredSets, loadout);
      if (bestId) setSelectedSetId(bestId);
    }
  }, [
    myCopyCount,
    sourceMode,
    myCardsFetched,
    myCards.length,
    filteredSets,
    activeSet,
    builder.buildId,
    loadout,
    pickBestOwnedSetId,
  ]);

  /**
   * Match mode: tapping an empty slot in the Target Set bar shows that slot's ink in the
   * cards below (its point cost first) and scrolls to them. The next fitting copy tapped goes in that slot.
   */
  const focusTargetSlot = (slot: VisageBuildSlot) => {
    const entry = loadout[slot];
    const ink = normalizeInk(slotInk(entry));
    if (!ink) return;
    const cfg = getInkConfig(ink);
    const pts = slotPoints(entry);
    const what = slot === 'core' && entry.visage ? `${entry.visage.name.replace(/^Visage:\s*/, '')} (${cfg.shortName})` : `${pts}-pt ${cfg.shortName} card`;
    if (myCopyCount(ink) === 0) {
      triggerFeedback(`No ${cfg.shortName} cards in My Cards yet for ${slotLabel(slot)}.`);
      return;
    }
    setTargetSlot(slot);
    setSearchQuery('');
    setSelectedSetId(ink);
    triggerFeedback(`Pick a ${what} for ${slotLabel(slot)}`);
    requestAnimationFrame(() => cardsPickerRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' }));
  };

  /** "Plan the set" (any) ↔ "Use My Cards" (mine, with the Match My Cards panel) */
  const handleSourceModeChange = (mode: 'mine' | 'any') => {
    if (mode === 'mine' && !user) {
      setLoginModalOpen(true);
      return;
    }
    builder.setSourceMode(mode);
    setAutoMatchOpen(mode === 'mine');
    if (mode === 'mine' && (!activeSet || myCopyCount(activeSet.id) === 0)) {
      const bestId = pickBestOwnedSetId(sets.filter((s) => myCopyCount(s.id) > 0), loadout);
      if (bestId) setSelectedSetId(bestId);
    }
    triggerFeedback(mode === 'mine' ? 'Using My Cards: tap a copy to put it in the set' : 'Planning the set: tap any card to add it');
  };

  // Columns for the active set, optionally filtered by My Cards mode and search query
  const displayedColumns = useMemo(() => {
    if (!activeSet) return [];
    const q = searchQuery.trim().toLowerCase();
    const hasCardMatches = q ? activeSet.cards.some((c) => cardMatchesSearch(c, q)) : false;

    return activeSet.groupedColumns
      .map((col) => {
        let cards = col.cards;
        if (sourceMode === 'mine') {
          cards = cards.filter((c) => Boolean(getCardCollection(c.id, activeSet.id)));
        }
        if (q && hasCardMatches) {
          cards = cards.filter((c) => cardMatchesSearch(c, q));
        }
        return {
          ...col,
          cards,
          totalCount: cards.length,
          collectedCount: cards.filter((c) => Boolean(getCardCollection(c.id, activeSet.id))).length,
        };
      })
      .filter((col) => col.cards.length > 0);
  }, [activeSet, searchQuery, sourceMode, getCardCollection]);

  // "Use My Cards": does the active ink have saved copies matching the search?
  const activeInkHasVisibleCopies = useMemo(() => {
    if (!activeSet) return false;
    const q = searchQuery.trim().toLowerCase();
    return (myCopiesByInk.get(activeSet.id) ?? []).some((r) => {
      const c = activeSet.cards.find((x) => x.id === r.visage_id);
      return Boolean(c && (!q || cardMatchesSearch(c, q)));
    });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [activeSet, myCopiesByInk, searchQuery]);

  // Flat list for Hide Details table view (already ordered by Points descending)
  const displayedTableCards = useMemo(
    () => displayedColumns.flatMap((col) => col.cards),
    [displayedColumns],
  );

  // Observe whether the inline mobile builder underneath the cards is in view
  useEffect(() => {
    const el = mobileInlineBuilderRef.current;
    if (!el || typeof IntersectionObserver === 'undefined') return;
    const observer = new IntersectionObserver(
      (entries) => {
        const entry = entries[0];
        if (entry) setIsInlineBuilderVisible(entry.isIntersecting);
      },
      { threshold: 0.05 },
    );
    observer.observe(el);
    return () => observer.disconnect();
  }, []);

  const filledCount = getFilledCount(loadout);
  const hasHuntingMaster = builder.buildExceptions.includes(HUNTING_MASTER_EXCEPTION);
  const activeLoadoutBonuses = useMemo(
    () => getActiveSetBonuses(loadout, sets, { hasHuntingMaster }),
    [loadout, sets, hasHuntingMaster],
  );
  const assignedMyCardsCount = useMemo(
    () => (isCommunityView ? 0 : countAssignedMyCards(builder.matchedCardIds)),
    [isCommunityView, builder.matchedCardIds],
  );
  const hasMetaExtras = Boolean(
    builder.targetAdventurerId || builder.targetElement || builder.targetWeights || builder.description.trim(),
  );

  // Close mobile build sheet on Escape
  useEffect(() => {
    if (!mobileBuildOpen) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setMobileBuildOpen(false);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [mobileBuildOpen]);

  return (
    <div data-rarity-theme={theme} className="section-theme w-full space-y-2.5 px-2 pb-24 pt-2 sm:px-4 lg:px-6 xl:pb-8 text-white">
      {/* ── Top Bar: PageTitlePanel with description, hide/show, and controls ── */}
      <div className="relative z-20 space-y-2">
        <PageTitlePanel
          backButton={
            <Link
              to="/gallery/sets"
              className="btn-mho-panel group !px-2.5 sm:!px-3 !py-1.5 !text-xs shrink-0"
              title={tx('Back to Visage Sets')}
            >
              <ArrowLeft size={14} className="text-[var(--text-secondary)] group-hover:text-white transition-colors" />
              <span className="hidden sm:inline">{tx('Back to Visage Sets')}</span>
              <span className="sm:hidden">{tx('Sets')}</span>
            </Link>
          }
          icon={assignedMyCardsCount > 0 ? '/img/ui/RoleAmulet_Ring_Enabled.png' : '/img/ui/Visage%20Icon.png'}
          title={tx('Building Visage Set')}
          hidden={introHidden}
          onToggleHidden={toggleIntro}
          description={
            <>
              {tx('Assemble a 5-card Visage set (1 Core slot and 4 support slots) within the')}{' '}{VISAGE_POINT_CAP}{tx('-point cap to activate Ink set bonuses and unique core abilities. Search by monster name, set name, or')}{' '}
              <span className="text-mh-slate-200 font-semibold">{tx('Core ability keywords')}</span> (e.g.{' '}
              <span className="text-mh-gold-300 font-semibold">{tx('"water"')}</span>,{' '}
              <span className="text-mh-gold-300 font-semibold">{tx('"affinity"')}</span>{tx(', or')}{' '}
              <span className="text-mh-gold-300 font-semibold">{tx('"coating"')}</span>{tx('). Save sets privately to')}{' '}
              <span className="text-mh-slate-200 font-semibold">{tx('My Sets')}</span>{' '}{tx('so you can edit them anytime, click')}{' '}
              <span className="text-mh-slate-200 font-semibold">{tx('Share to Community')}</span>{' '}{tx('to publish a separate copy for other hunters, or click')}{' '}<span className="text-mh-slate-200 font-semibold">{tx('Send to Planner')}</span>{' '}{tx('to attach your loadout to a build.')}
            </>
          }
        >
          {isLoading && <Loader2 size={14} className="animate-spin text-[var(--theme-accent)] shrink-0" />}

          {/* Upvote Button (only for Community sets) */}
          {isCommunityView && (
            <button
              type="button"
              onClick={handleUpvote}
              disabled={isVoting || Boolean(voteDisabledReason)}
              className={`relative whitespace-nowrap text-xs sm:text-sm py-1.5 px-2 sm:px-2.5 rounded-lg flex items-center gap-1.5 transition-all font-medium border shadow-sm ${
                hasUpvoted
                  ? 'bg-[var(--bg-superior)] text-[var(--theme-accent)] border-[var(--border-active)] cursor-pointer'
                  : voteDisabledReason
                  ? 'bg-black/20 text-white/40 border-[var(--border-subtle)] opacity-60 cursor-not-allowed'
                  : 'bg-black/30 hover:bg-white/10 text-white border-[var(--border-subtle)] hover:border-[var(--theme-accent)] active:scale-95 cursor-pointer'
              }`}
              title={tx(voteDisabledReason ?? (hasUpvoted ? tx('Remove your upvote') : tx('Upvote this set')))}
            >
              {isUpvoteAnimating && (
                <span className="absolute -top-3.5 right-1 text-xs font-black text-amber-300 pointer-events-none animate-bounce drop-shadow-[0_0_6px_rgba(251,191,36,0.9)]">
                  {hasUpvoted ? '+1' : '-1'}
                </span>
              )}
              <ThumbsUp
                size={14}
                className={`transition-transform duration-300 ${
                  isUpvoteAnimating ? 'scale-125 rotate-[-12deg]' : ''
                } ${hasUpvoted ? 'text-amber-400 fill-amber-400/40' : 'text-[var(--text-secondary)]'}`}
              />
              <span className="hidden md:inline">{hasUpvoted ? 'Upvoted' : 'Upvote'}</span>
              <span
                className={`rounded px-1.5 py-0.2 text-[11px] font-bold transition-all duration-300 ${
                  isUpvoteAnimating ? 'scale-125 text-amber-200 bg-amber-500/40' : ''
                } ${
                  hasUpvoted
                    ? 'bg-amber-500/25 text-amber-200 border border-amber-500/40'
                    : 'bg-black/30 text-[var(--rarity-rare)] border border-[var(--border-subtle)]'
                }`}
              >
                {loadedBuild?.upvotes ?? 0}
              </span>
            </button>
          )}

          {/* Copy Link Button (only for Community sets that others can view) */}
          {isCommunityView && (
            <button
              type="button"
              onClick={handleCopyLink}
              className="btn-mho-panel whitespace-nowrap !text-xs sm:!text-sm !py-1.5 !px-2 sm:!px-2.5 flex items-center gap-1.5 text-mh-slate-300 hover:text-white cursor-pointer"
              title={tx('Copy shareable link to this community set')}
            >
              {copied ? <Check size={14} className="text-emerald-400" /> : <Copy size={14} />}
              <span className="hidden md:inline">{copied ? 'Copied' : 'Link'}</span>
            </button>
          )}

          {/* Send to Planner Button */}
          <button
            type="button"
            onClick={handleSendToPlanner}
            disabled={!filled}
            className="btn-mho-panel whitespace-nowrap !text-xs sm:!text-sm !py-1.5 !px-2.5 sm:!px-3 flex items-center gap-1.5 text-amber-300 hover:text-white hover:border-amber-400/50 disabled:opacity-40 cursor-pointer"
            title={tx('Send this visage set to the Build Planner')}
          >
            <Compass size={14} className="text-amber-400" />
            <span className="hidden sm:inline">{tx('Send to Planner')}</span>
            <span className="sm:hidden">{tx('Planner')}</span>
          </button>

          {/* Share Copy to Community (when editing a personal set — disabled while unsaved changes exist) */}
          {!isCommunityView && (
            <button
              type="button"
              onClick={handleOpenShareModal}
              disabled={!filled || isSaving || shareBuildToCommunity.isPending || builder.dirty || !isSavedBuild}
              className="whitespace-nowrap text-xs sm:text-sm py-1.5 px-2.5 sm:px-3 flex items-center gap-1.5 rounded-lg font-bold transition-all bg-sky-500/15 hover:bg-sky-500/25 border border-sky-400/50 text-sky-200 hover:text-white disabled:opacity-40 disabled:cursor-not-allowed cursor-pointer"
              title={
                !isSavedBuild
                  ? tx('Save your set to My Sets first before sharing to the community')
                  : builder.dirty
                    ? tx('Save your changes first before sharing to the community')
                    : tx('Publish a separate copy of this set to the Community Collection')
              }
            >
              <Share2 size={14} className="text-sky-300" />
              <span className="hidden sm:inline">{tx('Share to Community')}</span>
              <span className="sm:hidden">{tx('Share')}</span>
            </button>
          )}

          {/* Primary Save / Copy to My Sets */}
          {isCommunityView ? (
            <button
              type="button"
              onClick={() => handleSaveRequest(true)}
              disabled={!filled || isSaving}
              className="btn-mho-gold whitespace-nowrap !px-2.5 sm:!px-3.5 !py-1.5 !text-xs sm:!text-sm flex items-center gap-1.5 disabled:opacity-40 disabled:cursor-not-allowed cursor-pointer"
              title={tx('Copy this community set into your personal Visage Sets to edit and save')}
            >
              {isSaving ? <Loader2 size={14} className="animate-spin" /> : <CopyPlus size={14} />}
              <span className="hidden sm:inline">
                {builder.dirty ? tx('Save Copy to My Sets') : tx('Copy to My Sets')}
              </span>
              <span className="sm:hidden">{tx('Copy')}</span>
            </button>
          ) : (
            <button
              type="button"
              onClick={() => handleSaveRequest(false)}
              disabled={!filled || isSaving}
              className={`whitespace-nowrap text-xs sm:text-sm py-1.5 px-2.5 sm:px-3.5 flex items-center gap-1.5 rounded-lg font-bold transition-all shadow-sm disabled:opacity-40 disabled:cursor-not-allowed cursor-pointer ${
                isJustSaved
                  ? 'bg-emerald-600/30 text-emerald-300 border border-emerald-500/50 shadow-[0_0_12px_rgba(16,185,129,0.3)] scale-105'
                  : 'btn-mho-gold !px-2.5 sm:!px-3.5 !py-1.5 !text-xs sm:!text-sm'
              }`}
              title={isSavedBuild ? tx('Save changes to your personal set') : tx('Save to My Sets')}
            >
              {isJustSaved ? (
                <CheckCircle2 size={14} className="text-emerald-400 animate-pulse" />
              ) : (
                <Save size={14} />
              )}
              <span className="hidden sm:inline">
                {isJustSaved ? tx('Saved!') : isSavedBuild ? tx('Save Changes') : tx('Save to My Sets')}
              </span>
              <span className="sm:hidden">{isJustSaved ? tx('Saved!') : 'Save'}</span>
            </button>
          )}

          {/* Clear / Start New Button */}
          <button
            type="button"
            onClick={handleClearStartNew}
            className="btn-mho-panel whitespace-nowrap !text-xs sm:!text-sm !py-1.5 !px-2 sm:!px-2.5 cursor-pointer"
            title={tx('Clear all selections and start a new visage set')}
          >
            <RotateCcw size={14} />
            <span className="hidden md:inline">{tx('Clear')}</span>
          </button>

          {/* Delete Saved Set Button (only for saved sets owned by the user) */}
          {isSavedBuild && isOwner && (
            <button
              type="button"
              onClick={() => {
                setDeleteError(null);
                setDeleteModalOpen(true);
              }}
              className="whitespace-nowrap text-xs sm:text-sm py-1.5 px-2 sm:px-2.5 flex items-center gap-1.5 rounded-lg font-bold transition-all bg-rose-500/15 hover:bg-rose-500/25 border border-rose-500/40 text-rose-300 hover:text-rose-100 cursor-pointer"
              title={isCommunityView ? tx('Delete this community set') : tx('Delete this personal set')}
              aria-label={tx('Delete set')}
            >
              <Trash2 size={14} />
              <span className="hidden md:inline">{tx('Delete')}</span>
            </button>
          )}
        </PageTitlePanel>

        {/* ── Compact Builder Meta Dock: Scope Badge, Title, Card Source Toggle, Points, Target & Notes ── */}
        <div className="relative z-20 mho-panel px-2.5 py-2 sm:px-3.5 sm:py-2 shadow-md space-y-2">
          {/* Primary single line: Scope + Title + My Cards/Any + Points + mobile Details button */}
          <div className="flex flex-wrap md:flex-nowrap items-center gap-2">
            <div className="flex items-center gap-2 flex-1 min-w-[200px]">
              {isCommunityView ? (
                <span
                  className="inline-flex items-center gap-1 shrink-0 px-2 py-0.5 rounded-md text-[10px] font-bold bg-amber-500/15 text-amber-300 border border-amber-500/40"
                  title={tx('Shared Community Set — copy to My Sets to customize and save your own version')}
                >
                  <img src="/img/ui/RoleAmulet_Ring_Select.png" alt="" className="w-3.5 h-3.5 object-contain" />
                  <span>{tx('Community')}</span>
                </span>
              ) : (
                <span
                  className={cn(
                    'inline-flex items-center gap-1 shrink-0 px-2 py-0.5 rounded-md text-[10px] font-bold border',
                    assignedMyCardsCount > 0
                      ? 'bg-emerald-500/15 text-emerald-300 border-emerald-500/40'
                      : 'bg-sky-500/15 text-sky-300 border-sky-500/40',
                  )}
                  title={
                    assignedMyCardsCount > 0
                      ? tx('Your personal set · {assignedMyCardsCount} card{value} assigned from My Cards', { assignedMyCardsCount, value: assignedMyCardsCount === 1 ? '' : 's' })
                      : sharedCopiesCount > 0
                        ? tx('Your personal set (a separate copy has been shared to Community)')
                        : tx('Your private personal set — only you can see it until you share a copy')
                  }
                >
                  <img
                    src={
                      assignedMyCardsCount > 0
                        ? '/img/ui/RoleAmulet_Ring_Enabled.png'
                        : '/img/ui/RoleAmulet_Ring_NotEnabled.png'
                    }
                    alt=""
                    className="w-3.5 h-3.5 object-contain"
                  />
                  <span>{assignedMyCardsCount > 0 ? tx('Personal · {assignedMyCardsCount}/5', { assignedMyCardsCount }) : 'Personal'}</span>
                </span>
              )}
              <input
                ref={titleInputRef}
                type="text"
                placeholder={tx('Visage Set Title (e.g. Master\'s Touch Dragon Visage)')}
                className="w-full bg-transparent border-b border-[var(--border-subtle)] hover:border-white/30 focus:border-[#FFD700] font-display text-sm sm:text-base font-bold text-white focus:ring-0 px-1 py-0.5 placeholder-[var(--text-secondary)] transition-colors"
                value={builder.title}
                onChange={(e) => builder.setMeta({ title: e.target.value })}
              />
            </div>

            <div className="flex items-center gap-2 shrink-0 ml-auto">
              {/* This adventurer's active set (always in view; off for a Community set, with the reason on hover) */}
              {user && (
                <ActiveSetControl
                  buildId={builder.buildId}
                  canBeActive={!isCommunityView && isOwner}
                  adventurerId={builder.targetAdventurerId}
                  adventurerName={adventurerName}
                  matchedCardIds={builder.matchedCardIds as Record<string, string>}
                  myBuilds={myBuilds}
                  assignments={assignments}
                  myCardsById={myCardsById}
                  cardName={(id) => visagesById.get(id)?.name.replace(/^Visage:\s*/, '') ?? 'Card'}
                  saveSet={saveCurrentSet}
                  dropSlots={(slots) => {
                    const next = { ...useVisageBuilderStore.getState().matchedCardIds } as Record<string, string>;
                    for (const sl of slots) delete next[sl];
                    builder.setMatchedCardIds(next as VisageMatchedCardIds);
                  }}
                  openSet={(id) => navigate(`/gallery/set?build=${id}`)}
                  onDone={triggerFeedback}
                />
              )}
              {/* Points meter */}
              <span
                className={cn(
                  'px-2 py-0.5 rounded text-[10px] font-bold shrink-0 border tabular-nums',
                  totalPoints > VISAGE_POINT_CAP
                    ? 'bg-red-500/20 text-red-400 border-red-500/30'
                    : 'bg-black/30 text-[var(--rarity-rare)] border border-[var(--border-subtle)]',
                )}
                title={tx('Total visage points: {totalPoints} / {VISAGE_POINT_CAP}', { totalPoints, VISAGE_POINT_CAP })}
              >
                {totalPoints} / {VISAGE_POINT_CAP}{' '}{tx('pts')}
              </span>

              {/* Mobile toggle for Target Adventurer, Element & Notes */}
              <button
                type="button"
                onClick={() => setMobileMetaOpen((o) => !o)}
                aria-expanded={mobileMetaOpen}
                className={cn(
                  'md:hidden inline-flex items-center gap-1 rounded-md border px-2 py-0.5 text-[10px] font-bold transition-colors cursor-pointer',
                  mobileMetaOpen || hasMetaExtras
                    ? 'border-amber-400/60 bg-amber-500/15 text-amber-200'
                    : 'border-[var(--border-subtle)] bg-black/30 text-mh-slate-300',
                )}
              >
                <SlidersHorizontal size={11} />
                <span>{tx('Details')}</span>
                <ChevronDown size={11} className={cn('transition-transform', mobileMetaOpen && 'rotate-180')} />
              </button>
            </div>
          </div>

          {/* Secondary slim line: Target Adventurer, Element, Target Attributes & Notes (always visible on md+, toggled on phones) */}
          <div className={cn('items-center gap-2 pt-1.5 border-t border-white/5', mobileMetaOpen ? 'flex flex-wrap' : 'hidden md:flex md:flex-wrap')}>
            <VisageTargetPicker
              compact
              adventurerId={builder.targetAdventurerId}
              element={builder.targetElement}
              onChangeAdventurer={(id, suggestedEl) => {
                builder.setMeta({
                  targetAdventurerId: id,
                  ...(suggestedEl !== undefined ? { targetElement: suggestedEl } : {}),
                });
              }}
              onChangeElement={(el) => builder.setMeta({ targetElement: el })}
            />
            <VisageTargetAttributesButton
              compact
              targetWeights={builder.targetWeights}
              targetElement={builder.targetElement}
              onChange={(w) => builder.setMeta({ targetWeights: w })}
            />

            <button
              type="button"
              onClick={() => handleSourceModeChange(autoMatchOpen ? 'any' : 'mine')}
              aria-expanded={autoMatchOpen}
              title={
                assignedMyCardsCount > 0
                  ? tx('Match My Cards ({assignedMyCardsCount}/5 linked from My Cards)', { assignedMyCardsCount })
                  : tx('Match this set with your best cards from My Cards')
              }
              className={cn(
                'inline-flex items-center gap-1.5 rounded-lg border px-2 py-1 text-[11px] font-bold transition-all cursor-pointer shrink-0 whitespace-nowrap',
                autoMatchOpen
                  ? 'border-mh-gold-400 bg-mh-gold-500/20 text-mh-gold-300 shadow-[0_0_8px_var(--accent-gold-glow)]'
                  : assignedMyCardsCount > 0
                    ? 'border-emerald-400/50 bg-emerald-500/15 text-emerald-200 hover:border-emerald-300'
                    : 'border-amber-400/50 bg-amber-500/15 text-amber-200 hover:bg-amber-500/25 hover:text-white',
              )}
            >
              {assignedMyCardsCount > 0 ? (
                <img
                  src="/img/ui/RoleAmulet_Ring_Enabled.png"
                  alt=""
                  draggable={false}
                  className="w-3.5 h-3.5 object-contain shrink-0"
                />
              ) : (
                <Sparkles size={12} className="text-amber-300 shrink-0" />
              )}
              <span>{tx('Match My Cards')}</span>
              {assignedMyCardsCount > 0 && (
                <span className="rounded bg-black/40 border border-white/10 px-1 py-0.2 font-mono text-[10px] font-bold text-emerald-300">
                  {assignedMyCardsCount}/5
                </span>
              )}
            </button>
            {assignedMyCardsCount > 0 && !isCommunityView && (
              <button
                type="button"
                onClick={() => {
                  builder.setMatchedCardIds({});
                  triggerFeedback(
                    isActiveSet
                      ? 'Took all your My Cards out of this set. Save to free them for another active set.'
                      : 'Took all your My Cards out of this set. Save to keep it.',
                  );
                }}
                title={tx('Take every My Cards copy out of this set (the planned cards stay)')}
                className="inline-flex shrink-0 items-center gap-1 whitespace-nowrap rounded-lg border border-red-500/30 bg-red-500/10 px-2 py-1 text-[11px] font-semibold text-red-300 hover:bg-red-500/20"
                data-unassign-all=""
              >
                <X size={12} />{' '}{tx('Unassign all cards')}
              </button>
            )}
            <div className="flex-1 min-w-[180px]">
              <input
                type="text"
                placeholder={tx('Notes or strategy description (optional)…')}
                className="w-full bg-black/30 border border-[var(--border-subtle)] hover:border-white/30 rounded-lg text-xs text-white focus:border-[#FFD700]/70 focus:ring-0 px-2.5 py-1 placeholder-[var(--text-secondary)] transition-colors"
                value={builder.description}
                onChange={(e) => builder.setMeta({ description: e.target.value })}
              />
            </div>
          </div>
        </div>
      </div>

      {/* ── Match Mode Sticky Hover Bar (replaces the Core/Builder sidebar like Check my Card's scrolled summary bar) ── */}
      {autoMatchOpen && (
        <div className="sticky top-2 z-30 rounded-2xl border border-mh-gold-400/50 bg-mh-slate-950/92 px-3 py-2 shadow-2xl backdrop-blur-md flex flex-wrap items-center justify-between gap-2.5 animate-in fade-in duration-150">
          {/* 5 Target Cards in the Set + their Inks */}
          <div className="flex items-center gap-1.5 sm:gap-2 min-w-0">
            <span className="hidden sm:inline text-[10px] font-bold uppercase tracking-wider text-mh-slate-400 shrink-0">
              {tx('Target Set')}
            </span>
            <div className="flex items-center gap-1.5 shrink-0">
              {VISAGE_BUILD_SLOTS.map((slot) => {
                const entry = loadout[slot];
                const { visage } = entry;
                const ink = slotInk(entry);
                const pts = slotPoints(entry);
                const isCore = slot === 'core';
                const cfg = getInkConfig(ink);
                const isLinked = Boolean(builder.matchedCardIds[slot]);
                // Slots 2–5 aim for any card of this ink and points
                const aim = !isCore && !visage && isSlotFilled(entry) && ink ? { ink, pts } : null;
                // A planned slot with no My Cards copy yet: tap it to see its ink in the cards below
                const canFocus = !isLinked && isSlotFilled(entry) && Boolean(ink);
                const isTarget = targetSlot === slot && canFocus;
                return (
                  <button
                    type="button"
                    key={slot}
                    data-target-slot={String(slot)}
                    disabled={!canFocus && !visage}
                    onClick={() => (canFocus ? focusTargetSlot(slot) : visage ? inspectSetCard(visage, ink) : undefined)}
                    title={
                      (visage
                        ? `${slotLabel(slot)}: ${visage.name} (${visage.points} pts · ${cfg.shortName})${isLinked ? ' · Linked from My Cards' : ''}`
                        : aim
                          ? `${slotLabel(slot)}: any ${aim.pts}-point ${cfg.name} card${isLinked ? ' · Linked from My Cards' : ''}`
                          : `${slotLabel(slot)}: Empty`) + (canFocus ? ' · Tap to find one in My Cards' : visage ? ' · Tap for card options and challenges' : '')
                    }
                    className={cn(
                      canFocus ? 'cursor-pointer hover:brightness-125 border-dashed' : visage ? 'cursor-pointer hover:brightness-125' : 'cursor-default',
                      isTarget && 'ring-2 ring-mh-gold-400 ring-offset-1 ring-offset-mh-slate-950',
                      'relative w-9 h-11 sm:w-10 sm:h-12 rounded-lg border-2 bg-mh-slate-900 flex items-center justify-center overflow-hidden shrink-0 transition-all',
                      isCore
                        ? 'border-rarity-5 shadow-[0_0_10px_rgba(255,215,0,0.22)]'
                        : isLinked
                          ? 'border-emerald-400/75'
                          : 'border-mh-slate-700',
                    )}
                  >
                    {visage ? (
                      <>
                        <VisageIcon visage={visage} rarity={DEFAULT_VISAGE_RARITY} />
                        <span className="absolute top-0 right-0 bg-amber-400 text-slate-950 px-1 rounded-bl font-display text-[11px] font-black leading-tight shadow">
                          {visage.points}
                        </span>
                        {isCore && (
                          <span className="absolute top-0 left-0 bg-amber-400 text-slate-950 px-0.5 rounded-br text-[8px] font-black leading-tight">
                            ★
                          </span>
                        )}
                        {ink && (
                          <span className="absolute bottom-0 right-0 w-4 h-4 rounded-tl bg-black/80 flex items-center justify-center">
                            <InkIconComponent iconName={cfg.iconName} size={10} />
                          </span>
                        )}
                        {isLinked && (
                          <span
                            className="absolute bottom-0 left-0 w-2.5 h-2.5 rounded-tr bg-emerald-400 border-t border-r border-black/70"
                            aria-label={tx('Linked from My Cards')}
                          />
                        )}
                      </>
                    ) : aim ? (
                      <>
                        <SupportSlotTile ink={aim.ink} points={aim.pts} size="sm" className="border-0" />
                        {isLinked && (
                          <span
                            className="absolute bottom-0 left-0 w-2.5 h-2.5 rounded-tr bg-emerald-400 border-t border-r border-black/70"
                            aria-label={tx('Linked from My Cards')}
                          />
                        )}
                      </>
                    ) : (
                      <span className="text-[10px] text-mh-slate-600 font-bold">{isCore ? '★' : '—'}</span>
                    )}
                  </button>
                );
              })}
            </div>
          </div>

          {/* Right side: Proof of Mastery compact chip + Ink Type Icons with effective counts (incl. Mastery bonus) + Points */}
          <div className="flex flex-wrap items-center gap-1.5 sm:gap-2 ml-auto">
            {/* Proof of Mastery — Hunting Master I small indicator & toggle */}
            <button
              type="button"
              onClick={() => builder.toggleBuildException(HUNTING_MASTER_EXCEPTION)}
              title={tx('Proof of Mastery — Hunting Master I: Core card counts as 2 cards toward its Ink set bonus')}
              className={cn(
                'inline-flex items-center gap-1 rounded-lg border px-2 py-1 text-[10px] font-bold transition-colors cursor-pointer shrink-0',
                hasHuntingMaster
                  ? 'border-amber-400/60 bg-amber-500/15 text-amber-200 hover:bg-amber-500/25'
                  : 'border-white/10 bg-white/5 text-mh-slate-400 hover:text-white',
              )}
            >
              <CheckCircle2
                size={11}
                className={hasHuntingMaster ? 'text-amber-300 shrink-0' : 'text-mh-slate-500 shrink-0'}
              />
              <span>{tx('Mastery I')}</span>
              {hasHuntingMaster && <span className="text-[9px] text-amber-300/90">+1</span>}
            </button>

            {/* Ink type icons + counting numbers (including Proof of Mastery bonus) */}
            {activeLoadoutBonuses.length > 0 && (
              <div className="flex items-center gap-1 flex-wrap">
                {activeLoadoutBonuses.map((bonus) => {
                  const cfg = getInkConfig(bonus.ink);
                  const achieved = bonus.achieved.length > 0;
                  const tip = bonus.thresholds
                    .map((t) => `[${t.pieces}pc${bonus.count >= t.pieces ? ' ✓' : ''}] ${t.description}`)
                    .join('\n');
                  return (
                    <div
                      key={bonus.ink}
                      title={tx('{name}: {count} counting{value}\n{tip}', { name: bonus.name, count: bonus.count, value: bonus.isCoreInk && hasHuntingMaster ? ' (includes +1 from Proof of Mastery)' : '', tip })}
                      className={cn(
                        'inline-flex items-center gap-1 rounded-lg border px-2 py-1 text-xs font-black tabular-nums',
                        achieved
                          ? cn(cfg.bg, cfg.border, cfg.text, 'shadow-sm')
                          : 'border-white/10 bg-black/40 text-mh-slate-300',
                      )}
                    >
                      <InkIconComponent iconName={cfg.iconName} size={13} />
                      <span>{bonus.count}</span>
                    </div>
                  );
                })}
              </div>
            )}

            <span
              className={cn(
                'rounded-lg border px-2 py-1 font-mono text-[10px] font-bold tabular-nums shrink-0',
                totalPoints > VISAGE_POINT_CAP
                  ? 'border-red-500/40 bg-red-500/15 text-red-300'
                  : 'border-white/10 bg-black/40 text-amber-300',
              )}
            >
              {totalPoints}/{VISAGE_POINT_CAP}{' '}{tx('pts')}
            </span>

            <button
              type="button"
              onClick={() => handleSourceModeChange('any')}
              className="inline-flex items-center gap-1 rounded-lg border border-white/15 bg-white/5 hover:bg-white/10 px-2 py-1 text-[10px] font-bold text-mh-slate-200 hover:text-white cursor-pointer shrink-0"
              title={tx('Close Match My Cards and show the full Core & 4-card builder panel')}
            >
              <X size={11} />
              <span className="hidden sm:inline">{tx('Show Builder')}</span>
            </button>
          </div>
        </div>
      )}

      {/* ── Main Workspace (Full-width in Match Mode; 2-Column with Sticky Builder on Right in normal Builder Mode) ── */}
      <div
        className={cn(
          'grid gap-3 items-start',
          autoMatchOpen ? 'grid-cols-1' : 'xl:grid-cols-[minmax(0,1fr)_370px] 2xl:grid-cols-[minmax(0,1fr)_400px]',
        )}
      >
        {/* ── Left Column: Auto Match with My Cards + Compact Ink Selector + Cards ── */}
        <div className="min-w-0 space-y-2.5">
          {/* Stale Assigned My Cards Notification (when cards were cleared/re-scanned in My Cards after upgrading) */}
          {staleCardsBanner && (
            <div className="rounded-xl border border-amber-400/50 bg-amber-500/15 px-3 py-2.5 flex flex-wrap items-center justify-between gap-2 text-xs text-amber-100 shadow-md animate-in fade-in duration-150">
              <div className="flex items-start gap-2 min-w-0 flex-1">
                <AlertTriangle size={15} className="text-amber-300 shrink-0 mt-0.5" />
                <p className="leading-snug">
                  <strong className="text-white">
                    {staleCardsBanner.count}{' '}{tx('assigned card')}{staleCardsBanner.count === 1 ? '' : 's'} ({tx(staleCardsBanner.slots.join(', '))})
                  </strong>{' '}
                  {staleCardsBanner.count === 1 ? 'is' : 'are'}{' '}{tx('no longer in')}{' '}<strong>{tx('My Cards')}</strong>{' '}{tx('(possibly updated or cleared after upgrading) and')}{' '}
                  {staleCardsBanner.count === 1 ? 'was' : 'were'}{' '}{tx('unassigned from this set. Click Match My Cards to reassign your updated cards.')}
                </p>
              </div>
              <div className="flex items-center gap-1.5 shrink-0">
                <button
                  type="button"
                  onClick={() => {
                    setAutoMatchOpen(true);
                    handleSourceModeChange('mine');
                    setStaleCardsBanner(null);
                  }}
                  className="btn-mho-gold !px-2.5 !py-1 !text-xs inline-flex items-center gap-1 cursor-pointer"
                >
                  <Sparkles size={12} />
                  <span>{tx('Match My Cards')}</span>
                </button>
                <button
                  type="button"
                  onClick={() => setStaleCardsBanner(null)}
                  className="p-1 rounded-md text-amber-200 hover:text-white hover:bg-white/10 cursor-pointer"
                  aria-label={tx('Dismiss notification')}
                >
                  <X size={14} />
                </button>
              </div>
            </div>
          )}

          {/* Match My Cards Panel (only shown when opened via Match My Cards button or auto-opened when set has linked cards) */}
          <VisageAutoMatchPanel
            open={autoMatchOpen}
            onClose={() => handleSourceModeChange('any')}
            loadout={loadout}
            sets={sets}
            visages={dbVisages}
            myCards={myCardsForMatch}
            isSignedIn={Boolean(user)}
            hasHuntingMaster={hasHuntingMaster}
            targetElement={builder.targetElement}
            targetWeights={builder.targetWeights}
            assignedCardIds={builder.matchedCardIds}
            onApplyMatched={(matchedIds) => {
              builder.setMatchedCardIds(matchedIds);
              setStaleCardsBanner(null);
              triggerFeedback('Matched best cards from My Cards to your set!');
            }}
            onFocusSlot={focusTargetSlot}
            onUnlinkSlot={(slot) => {
              const next = { ...builder.matchedCardIds };
              delete next[slot];
              builder.setMatchedCardIds(next);
              triggerFeedback(`Unlinked ${slotLabel(slot)} from My Cards.`);
            }}
            onSaveAssigned={!isCommunityView && isOwner ? handleApplyAndSaveAutoMatch : undefined}
            onClearAssigned={() => {
              builder.setMatchedCardIds({});
              triggerFeedback('Cleared assigned My Cards from this set.');
            }}
            isSaving={isSaving}
            isDirty={builder.dirty}
            isCommunityView={isCommunityView}
            challenges={challenges}
            challengeActions={visageChallengeActions}
            onRequireLogin={() => setLoginModalOpen(true)}
          />

          {/* Compact Ink Selector & Search Panel (with My Cards / Any + Show/Hide details) */}
          <section ref={cardsPickerRef} className="mho-panel p-2.5 sm:p-3 space-y-2 shadow-md scroll-mt-24">
            {/* Search + My Cards/Any Mode + Show/Hide Details Toggle */}
            <div className="flex flex-wrap items-center gap-2">
              <div className="relative flex-1 min-w-[160px]">
                <Search size={13} className="absolute left-2.5 top-1/2 -translate-y-1/2 text-[var(--text-secondary)]" />
                <input
                  type="text"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder={tx('Search sets, monsters, or core abilities…')}
                  className={cn(FIELD_INPUT, 'rounded-lg py-1.5 pl-8 pr-7')}
                />
                {searchQuery && (
                  <button
                    type="button"
                    onClick={() => setSearchQuery('')}
                    aria-label={tx('Clear search')}
                    className="absolute right-2 top-1/2 -translate-y-1/2 text-mh-slate-400 hover:text-white cursor-pointer"
                  >
                    <X size={12} />
                  </button>
                )}
              </div>

              <div className="flex items-center gap-2 shrink-0 flex-wrap">
                {/* Two modes: plan the set from any card, or fill it with your own copies from My Cards */}
                <div className="flex rounded-xl border border-[var(--border-subtle)] bg-black/30 p-0.5 text-[11px] font-bold shrink-0" role="tablist" aria-label={tx('Cards to show')}>
                  {(['any', 'mine'] as const).map((m) => {
                    const on = builder.sourceMode === m;
                    return (
                      <button
                        key={m}
                        type="button"
                        role="tab"
                        aria-selected={on}
                        onClick={() => handleSourceModeChange(m)}
                        data-source-mode={m}
                        className={cn(
                          'flex items-center gap-1.5 px-2.5 py-1 rounded-lg transition-all cursor-pointer whitespace-nowrap',
                          on
                            ? m === 'mine'
                              ? 'bg-emerald-500/25 text-emerald-100 ring-1 ring-emerald-400/60'
                              : 'bg-gradient-to-b from-[#EAD17A] to-[#C9A042] text-[#1A1408] shadow-[0_0_10px_var(--accent-gold-glow)]'
                            : 'text-[var(--text-secondary)] hover:text-white',
                        )}
                        title={
                          m === 'mine'
                            ? tx('Only the cards saved in My Cards, every copy shown: tap a copy to use it and see the set’s real power and stats')
                            : tx('Every Visage card: tap a card to add it to the planned set')
                        }
                      >
                        {m === 'mine' ? (
                          <>
                            <img src="/img/ui/Visage%20Icon.png" alt="" className="h-4 w-4 object-contain" />
                            {tx('Use My Cards')}
                            {user && (
                              <span className={cn('rounded px-1 font-mono text-[10px]', on ? 'bg-black/30' : 'bg-white/10')}>{myCards.length}</span>
                            )}
                          </>
                        ) : (
                          <>
                            <Layers size={13} />
                            {tx('Plan the set')}
                          </>
                        )}
                      </button>
                    );
                  })}
                </div>

                {/* Show / Hide details toggle (Show = cards + core details box; Hide = compact table view) */}
                <button
                  type="button"
                  onClick={toggleCardDetails}
                  className={cn(
                    'inline-flex items-center gap-1.5 rounded-lg border px-2.5 py-1 text-[11px] font-semibold transition-colors shrink-0 cursor-pointer whitespace-nowrap',
                    showCardDetails
                      ? 'border-sky-400/40 bg-sky-500/10 text-sky-300 hover:bg-sky-500/20 hover:text-sky-200'
                      : 'border-amber-400/50 bg-amber-500/15 text-amber-200 hover:bg-amber-500/25',
                  )}
                  title={
                    showCardDetails
                      ? tx('Switch to compact table view with points, visage & monster icons, and core details')
                      : tx('Switch to card view with core details alongside each card')
                  }
                >
                  {showCardDetails ? <Table2 size={13} /> : <LayoutGrid size={13} />}
                  <span>{showCardDetails ? tx('Hide details') : tx('Show details')}</span>
                </button>
              </div>
            </div>

            <p
              className={cn(
                'rounded-lg border px-2.5 py-1 text-[11px] leading-snug',
                sourceMode === 'mine' ? 'border-emerald-500/30 bg-emerald-500/10 text-emerald-100' : 'border-white/10 bg-black/25 text-mh-slate-300',
              )}
              data-source-hint={sourceMode}
            >
              {sourceMode === 'mine' ? (
                <>
                  <strong>{tx('Using My Cards:')}</strong>{' '}{tx('only cards you’ve saved, with every copy. Tap a copy to use it in the set (tap again to take it out). Your planned set stays as it is; the panel above shows the real power and stats.')}
                </>
              ) : (
                <>
                  <strong>{tx('Planning the set:')}</strong>{' '}{tx('every Visage card. Tap a card to add it to the planned set (tap again to remove it).')}
                </>
              )}
            </p>

            {/* Ink Tabs Strip (horizontal scroll on phones, clean tight wrap on PC) */}
            {filteredSets.length === 0 ? (
              <p className="text-center text-xs text-mh-slate-400 py-2">
                {sourceMode === 'mine'
                  ? !user
                    ? tx('Sign in to load your saved cards from My Cards.')
                    : searchQuery.trim()
                      ? tx('No saved cards in My Cards match "{searchQuery}".', { searchQuery })
                      : tx('No cards saved in My Cards yet — switch to Any or import cards on My Cards.')
                  : tx('No ink sets match your search criteria.')}
              </p>
            ) : (
              <div className="flex items-center gap-1.5 overflow-x-auto md:overflow-visible md:flex-wrap pt-2 pb-1 pr-1.5 scrollbar-none">
                {filteredSets.map((s) => {
                  const cfg = getInkConfig(s.id);
                  const isSelected = activeSet?.id === s.id;
                  const isComplete = s.collectedCards === s.totalCards && s.totalCards > 0;
                  const matchCount = searchQuery.trim()
                    ? s.cards.filter((c) => {
                        if (sourceMode === 'mine' && getOwnedCopiesForCardInk(c.id, s.id).length === 0) return false;
                        return cardMatchesSearch(c, searchQuery.toLowerCase().trim());
                      }).length
                    : null;
                  const copyCount = myCopyCount(s.id);
                  const labelName = s.shortName || s.name;

                  return (
                    <button
                      key={s.id}
                      type="button"
                      onClick={() => setSelectedSetId(s.id)}
                      title={
                        sourceMode === 'mine'
                          ? tx('{name}: {copyCount} cop{value} in My Cards', { name: s.name, copyCount, value: copyCount === 1 ? 'y' : 'ies' })
                          : tx('{name} ({collectedCards}/{totalCards} collected)', { name: s.name, collectedCards: s.collectedCards, totalCards: s.totalCards })
                      }
                      aria-label={tx(labelName)}
                      aria-pressed={isSelected}
                      className={cn(
                        'relative flex items-center gap-1.5 rounded-xl shrink-0 transition-all text-left border select-none cursor-pointer',
                        showCardDetails ? 'px-2 py-1' : 'p-1.5',
                        isSelected
                          ? 'bg-[var(--bg-superior)] border-[var(--border-active)] shadow-[0_0_10px_var(--accent-gold-glow)] text-white'
                          : 'bg-white/5 border-[var(--border-subtle)] hover:border-[#FFD700]/50 hover:bg-white/10 text-mh-slate-300',
                      )}
                    >
                      <div
                        className={cn(
                          'flex items-center justify-center rounded-lg border shrink-0',
                          showCardDetails ? 'h-5 w-5' : 'h-7 w-7',
                          cfg.bg,
                          cfg.border,
                          cfg.text,
                        )}
                      >
                        <InkIconComponent iconName={s.iconName || cfg.iconName} size={showCardDetails ? 11 : 14} />
                      </div>

                      {showCardDetails && (
                        <>
                          <span
                            className={cn(
                              'text-xs font-bold whitespace-nowrap',
                              isSelected ? 'text-[#FFD700]' : 'text-mh-slate-200',
                            )}
                          >
                            {tx(labelName)}
                          </span>
                          {matchCount !== null ? (
                            <span className="text-[10px] font-mono font-bold px-1 rounded bg-amber-500/20 text-amber-300 border border-amber-500/30">
                              {matchCount}
                            </span>
                          ) : (
                            <span
                              className={cn(
                                'font-mono text-[10px] font-bold px-1 rounded',
                                isComplete
                                  ? 'text-green-400 bg-green-500/15'
                                  : s.collectedCards > 0
                                    ? 'text-amber-300 bg-amber-500/10'
                                    : 'text-mh-slate-500',
                              )}
                            >
                              {sourceMode === 'mine' ? copyCount : `${s.collectedCards}/${s.totalCards}`}
                            </span>
                          )}
                        </>
                      )}

                      {!showCardDetails && (matchCount !== null || sourceMode === 'mine') && (
                        <span className="absolute -top-1.5 -right-1.5 z-10 min-w-[16px] text-center rounded-full bg-amber-400 text-slate-950 font-mono text-[9px] font-black px-1 py-0.2 leading-tight shadow ring-1 ring-black/60">
                          {matchCount !== null ? matchCount : copyCount}
                        </span>
                      )}
                    </button>
                  );
                })}
              </div>
            )}

            {/* Compact Active Ink Set Bonus Strip (always visible right above the cards — no scrolling down!) */}
            {activeSet && activeSet.thresholds.length > 0 && (
              <div className="rounded-xl border border-amber-500/25 bg-black/35 px-3 py-2 flex flex-col lg:flex-row lg:items-center gap-1.5 lg:gap-4">
                <div className="flex items-center gap-1.5 shrink-0">
                  <InkIconComponent iconName={activeSet.iconName || getInkConfig(activeSet.id).iconName} size={13} />
                  <span className="font-display text-xs font-bold text-[#FFD700] whitespace-nowrap">
                    {tx(activeSet.name)}
                  </span>
                </div>
                <div className="flex flex-wrap items-baseline gap-x-4 gap-y-1 text-[11px] sm:text-xs text-mh-slate-200">
                  {activeSet.thresholds.map((tier, idx) => (
                    <div key={idx} className="leading-snug">
                      <span className="font-display font-bold text-mh-gold-300 mr-1.5">
                        [ {tier.pieces}{tx('-Piece Set ]')}
                      </span>
                      <span className="text-mh-slate-100">{tx(tier.description)}</span>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </section>

          {/* ── Cards Picker: Show Details (horizontal cards + core text box) vs Hide Details (compact table) ── */}
          {isLoading ? (
            <div className="mho-panel flex flex-col items-center justify-center py-16 text-center">
              <Loader2 size={28} className="animate-spin text-[#FFD700] mb-2" />
              <p className="text-xs font-bold text-mh-slate-300">{tx('Loading Visage Sets…')}</p>
            </div>
          ) : activeSet ? (
            sourceMode === 'mine' && activeInkHasVisibleCopies ? (
              <MyCardsCopyGrid
                ink={activeSet.id}
                cards={activeSet.cards}
                copies={myCopiesByInk.get(activeSet.id) ?? []}
                loadout={loadout}
                assignedCardIds={builder.matchedCardIds}
                searchQuery={searchQuery}
                matchesSearch={cardMatchesSearch}
                onCopyClick={handleCopyClick}
                onInspect={(card) => setInspectedCard(card)}
                elsewhere={elsewhere}
                focus={
                  targetSlot && !builder.matchedCardIds[targetSlot] && normalizeInk(slotInk(loadout[targetSlot])) === activeSet.id
                    ? {
                        slotLabel: slotLabel(targetSlot),
                        points: slotPoints(loadout[targetSlot]),
                        cardId: targetSlot === 'core' ? loadout.core.visage?.id ?? null : null,
                      }
                    : null
                }
                onClearFocus={() => setTargetSlot(null)}
              />
            ) : sourceMode !== 'mine' && displayedColumns.length > 0 ? (
              showCardDetails ? (
                /* ── SHOW DETAILS: Point-grouped horizontal strips with Core Details text box next to each card ── */
                <div className="space-y-2.5">
                  {displayedColumns.map((col) => (
                    <section key={col.points} className="mho-panel p-2.5 sm:p-3 shadow-md">
                      <div className="flex items-center justify-between border-b border-white/10 pb-1.5 mb-2">
                        <div className="flex items-center gap-1.5">
                          <span className="text-[#FFD700] text-xs">❖</span>
                          <span className="font-display text-xs sm:text-sm font-bold uppercase tracking-wide text-white">
                            {tx('Points:')}{' '}{col.points}
                          </span>
                          <span className="text-[10px] text-mh-slate-400">
                            ({col.totalCount} {col.totalCount === 1 ? 'card' : 'cards'})
                          </span>
                        </div>
                        <span
                          className="font-mono text-[11px] font-semibold text-green-400"
                          title={tx('Owned in My Cards / Total in this tier')}
                        >
                          {col.collectedCount}/{col.totalCount}{' '}{tx('in My Cards')}
                        </span>
                      </div>

                      <div className="flex flex-nowrap gap-2.5 overflow-x-auto overflow-y-hidden pb-1.5">
                        {col.cards.map((card) => {
                          const entry = getCardCollection(card.id, activeSet.id);
                          const countInBuild = buildCountFor(card.id, activeSet.id);
                          const inBuild = countInBuild > 0;
                          const isCore = loadout.core.visage?.id === card.id;
                          const blockReason = getBuildBlock(card, activeSet.id);

                          return (
                            <div
                              key={card.id}
                              className={cn(
                                'flex items-stretch gap-2.5 rounded-xl border p-2 shrink-0 w-[272px] sm:w-[300px] transition-colors',
                                inBuild
                                  ? 'border-mh-gold-400/70 bg-amber-500/10'
                                  : 'border-white/10 bg-black/25 hover:border-white/25',
                              )}
                            >
                              <div className="shrink-0 flex items-center">
                                <VisageCard
                                  card={card}
                                  currentInk={activeSet.id}
                                  collectionEntry={entry}
                                  challenge={getVisageChallenge(challenges, card.id, activeSet.id)}
                                  challengeActions={visageChallengeActions}
                                  onClick={() => handleBuildCardClick(card, activeSet.id)}
                                  buildMode={true}
                                  isCoreCard={isCore}
                                  buildCount={countInBuild}
                                  buildDisabled={Boolean(blockReason)}
                                  buildDisabledReason={blockReason ?? undefined}
                                  onInspect={() => setInspectedCard(card)}
                                />
                              </div>

                              {/* Core Details Text Box right next to the card */}
                              <div
                                onClick={() => handleBuildCardClick(card, activeSet.id)}
                                className={cn(
                                  'flex-1 min-w-0 flex flex-col justify-between rounded-lg border border-white/10 bg-black/40 px-2.5 py-2 transition-colors',
                                  blockReason && !inBuild ? 'cursor-not-allowed opacity-75' : 'cursor-pointer hover:border-amber-400/40',
                                )}
                              >
                                <div className="space-y-1 min-w-0">
                                  <div className="flex items-start justify-between gap-1.5">
                                    <div className="min-w-0">
                                      <div className="flex items-center gap-1.5 flex-wrap">
                                        <span
                                          className={cn(
                                            'text-xs font-bold leading-tight truncate',
                                            inBuild ? 'text-[#FFD700]' : 'text-white',
                                          )}
                                        >
                                          {tx(card.name)}
                                        </span>
                                      </div>
                                      <div className="flex items-center gap-1 mt-0.5 flex-wrap">
                                        {isCore && (
                                          <span className="px-1.5 py-0.2 rounded text-[9px] font-black bg-amber-400 text-slate-950">
                                            {tx('⭐ Core')}
                                          </span>
                                        )}
                                        {!isCore && inBuild && (
                                          <span className="px-1.5 py-0.2 rounded text-[9px] font-black bg-mh-gold-400/90 text-slate-950">
                                            {countInBuild > 1 ? tx('Equipped ×{countInBuild}', { countInBuild }) : tx('✓ Equipped')}
                                          </span>
                                        )}
                                        {entry && (
                                          <span className="px-1.5 py-0.2 rounded text-[9px] font-bold bg-emerald-500/15 text-emerald-300 border border-emerald-500/30">
                                            {tx('My Cards')}{entry.quantity > 1 ? ` ×${entry.quantity >= 5 ? '5+' : entry.quantity}` : ''}
                                          </span>
                                        )}
                                      </div>
                                    </div>
                                    <button
                                      type="button"
                                      onClick={(e) => {
                                        e.stopPropagation();
                                        setInspectedCard(card);
                                      }}
                                      title={tx('Inspect {name}', { name: card.name })}
                                      aria-label={tx('Inspect {name}', { name: card.name })}
                                      className="p-1 rounded-md text-mh-slate-400 hover:text-white hover:bg-white/10 shrink-0 cursor-pointer"
                                    >
                                      <Info size={12} />
                                    </button>
                                  </div>

                                  <div className="text-[11px] leading-snug text-mh-slate-200">
                                    {card.core_effect ? (
                                      <>
                                        <span className={coreEffectTextClass(card)}>{tx(card.core_effect)}</span>
                                        <CoreEffectSeasonNote visage={card} compact className="mt-0.5" />
                                      </>
                                    ) : (
                                      <span className="italic text-mh-slate-500">{tx('No core effect')}</span>
                                    )}
                                  </div>
                                </div>
                              </div>
                            </div>
                          );
                        })}
                      </div>
                    </section>
                  ))}
                </div>
              ) : (
                /* ── HIDE DETAILS: Compact Selectable Table View (Points, Visage & Monster Icons, Core Details) ── */
                <section className="mho-panel overflow-hidden shadow-md">
                  <div className="overflow-x-auto">
                    <table className="w-full text-left border-collapse">
                      <thead>
                        <tr className="border-b border-white/10 bg-black/35 text-[10px] font-bold uppercase tracking-wider text-mh-slate-400">
                          <th className="py-2 pl-2.5 pr-2 w-11 text-center">{tx('Pts')}</th>
                          <th className="py-2 px-2">{tx('Visage & Monster')}</th>
                          <th className="py-2 px-2">{tx('Core Details')}</th>
                          <th className="py-2 pl-1 pr-2.5 w-16 text-right">{tx('Set')}</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-white/5">
                        {displayedTableCards.map((card) => {
                          const entry = getCardCollection(card.id, activeSet.id);
                          const countInBuild = buildCountFor(card.id, activeSet.id);
                          const inBuild = countInBuild > 0;
                          const isCore = loadout.core.visage?.id === card.id;
                          const blockReason = getBuildBlock(card, activeSet.id);
                          const inkCfg = getInkConfig(activeSet.id);

                          return (
                            <tr
                              key={card.id}
                              onClick={() => handleBuildCardClick(card, activeSet.id)}
                              title={
                                inBuild
                                  ? tx('{name} — Click to remove from set', { name: card.name })
                                  : blockReason
                                    ? `${card.name} — ${blockReason}`
                                    : tx('{name} — Click to add to set', { name: card.name })
                              }
                              className={cn(
                                'transition-colors',
                                inBuild
                                  ? 'bg-amber-500/15 hover:bg-amber-500/20 cursor-pointer'
                                  : blockReason
                                    ? 'opacity-50 cursor-not-allowed'
                                    : 'hover:bg-white/5 cursor-pointer',
                              )}
                            >
                              {/* Points Cost */}
                              <td className="py-1.5 pl-2.5 pr-2 text-center align-middle">
                                <span className="inline-flex items-center justify-center w-6 h-6 rounded-md bg-black/50 border border-amber-500/40 font-display text-xs font-bold text-amber-300 tabular-nums">
                                  {card.points}
                                </span>
                              </td>

                              {/* Visage Icon + Monster Icon + Name */}
                              <td className="py-1.5 px-2 align-middle">
                                <div className="flex items-center gap-2 min-w-[135px]">
                                  {/* Visage Card Icon (with Ink corner badge) */}
                                  <div className="relative w-8 h-8 shrink-0">
                                    <VisageIcon
                                      visage={card}
                                      rarity={entry?.rarity ?? DEFAULT_VISAGE_RARITY}
                                      className={cn('rounded-md border border-white/15', !entry && 'opacity-75')}
                                    />
                                    <span
                                      className={cn(
                                        'absolute -bottom-1 -right-1 flex h-4 w-4 items-center justify-center rounded-full bg-mh-slate-950 border border-white/20',
                                        inkCfg.text,
                                      )}
                                    >
                                      <InkIconComponent iconName={activeSet.iconName || inkCfg.iconName} size={9} />
                                    </span>
                                  </div>

                                  {/* Monster Icon */}
                                  {card.monster_icon && (
                                    <img
                                      src={card.monster_icon}
                                      alt={tx(card.monster_name || card.name)}
                                      draggable={false}
                                      className="w-7 h-7 rounded-md bg-black/45 border border-white/10 p-0.5 object-contain shrink-0"
                                    />
                                  )}

                                  <div className="min-w-0">
                                    <div
                                      className={cn(
                                        'text-xs font-bold leading-tight truncate',
                                        inBuild ? 'text-[#FFD700]' : 'text-white',
                                      )}
                                    >
                                      {tx(card.name)}
                                    </div>
                                    <div className="flex items-center gap-1 mt-0.5 flex-wrap">
                                      {isCore && (
                                        <span className="text-[9px] font-black text-amber-300">{tx('⭐ Core')}</span>
                                      )}
                                      {!isCore && inBuild && (
                                        <span className="text-[9px] font-black text-mh-gold-300">
                                          ✓ {countInBuild > 1 ? `×${countInBuild}` : tx('In Set')}
                                        </span>
                                      )}
                                      {entry && (
                                        <span className="text-[9px] font-semibold text-emerald-300">
                                          {tx('My Cards')}{entry.quantity > 1 ? ` ×${entry.quantity >= 5 ? '5+' : entry.quantity}` : ''}
                                        </span>
                                      )}
                                    </div>
                                  </div>
                                </div>
                              </td>

                              {/* Core Details Text */}
                              <td className="py-1.5 px-2 align-middle text-[11px] sm:text-xs text-mh-slate-200 leading-snug">
                                {card.core_effect ? (
                                  <>
                                    <span className={coreEffectTextClass(card)}>{tx(card.core_effect)}</span>
                                    <CoreEffectSeasonNote visage={card} compact className="mt-0.5" />
                                  </>
                                ) : (
                                  <span className="italic text-mh-slate-500">{tx('No core effect')}</span>
                                )}
                              </td>

                              {/* Quick Select / Inspect */}
                              <td className="py-1.5 pl-1 pr-2.5 text-right align-middle whitespace-nowrap">
                                <div className="inline-flex items-center gap-1">
                                  <button
                                    type="button"
                                    onClick={(e) => {
                                      e.stopPropagation();
                                      setInspectedCard(card);
                                    }}
                                    title={tx('Inspect {name}', { name: card.name })}
                                    aria-label={tx('Inspect {name}', { name: card.name })}
                                    className="p-1 rounded-md text-mh-slate-400 hover:text-white hover:bg-white/10 cursor-pointer"
                                  >
                                    <Info size={13} />
                                  </button>
                                  <span
                                    className={cn(
                                      'inline-flex items-center justify-center rounded-md px-1.5 py-0.5 text-[10px] font-black border',
                                      inBuild
                                        ? 'border-rose-400/50 bg-rose-500/20 text-rose-200'
                                        : blockReason
                                          ? 'border-white/10 bg-black/40 text-mh-slate-500'
                                          : 'border-amber-400/50 bg-amber-500/15 text-amber-200',
                                    )}
                                  >
                                    {inBuild ? '−' : blockReason ? '🔒' : '+'}
                                  </span>
                                </div>
                              </td>
                            </tr>
                          );
                        })}
                      </tbody>
                    </table>
                  </div>
                </section>
              )
            ) : (
              <div className="flex flex-col items-center justify-center rounded-2xl border border-dashed border-[var(--border-subtle)] bg-white/5 py-10 px-6 text-center space-y-3">
                <h3 className="font-display text-sm font-bold text-mh-slate-200">
                  {sourceMode === 'mine'
                    ? !user
                      ? tx('Sign in to load your cards from My Cards')
                      : searchQuery.trim()
                        ? tx('No cards in My Cards for {name} match "{searchQuery}"', { name: activeSet.name, searchQuery })
                        : tx('You don\'t have any {name} cards saved in My Cards yet', { name: activeSet.name })
                    : searchQuery.trim()
                      ? tx('No cards in {name} match "{searchQuery}"', { name: activeSet.name, searchQuery })
                      : tx('No Visage cards for {name} in Supabase yet', { name: activeSet.name })}
                </h3>
                {sourceMode === 'mine' && (
                  <div className="flex flex-wrap items-center justify-center gap-2">
                    <Link
                      to="/gallery/my-cards"
                      className="btn-mho-gold !px-3 !py-1.5 !text-xs flex items-center gap-1.5"
                    >
                      <span>{tx('Open My Cards')}</span>
                      <ExternalLink size={12} />
                    </Link>
                    <button
                      type="button"
                      onClick={() => handleSourceModeChange('any')}
                      className="btn-mho-panel !px-3 !py-1.5 !text-xs cursor-pointer"
                    >
                      {tx('Show Any Cards')}
                    </button>
                  </div>
                )}
              </div>
            )
          ) : sourceMode === 'mine' ? (
            <div className="flex flex-col items-center justify-center rounded-2xl border border-dashed border-[var(--border-subtle)] bg-white/5 py-10 px-6 text-center space-y-3">
              <h3 className="font-display text-sm font-bold text-mh-slate-200">
                {!user
                  ? tx('Sign in to load your cards from My Cards')
                  : searchQuery.trim()
                    ? tx('No cards in My Cards match "{searchQuery}"', { searchQuery })
                    : tx('You don\'t have any cards saved in My Cards yet')}
              </h3>
              <div className="flex flex-wrap items-center justify-center gap-2">
                <Link
                  to="/gallery/my-cards"
                  className="btn-mho-gold !px-3 !py-1.5 !text-xs flex items-center gap-1.5"
                >
                  <span>{tx('Open My Cards')}</span>
                  <ExternalLink size={12} />
                </Link>
                <button
                  type="button"
                  onClick={() => handleSourceModeChange('any')}
                  className="btn-mho-panel !px-3 !py-1.5 !text-xs cursor-pointer"
                >
                  {tx('Show Any Cards')}
                </button>
              </div>
            </div>
          ) : (
            <div className="flex flex-col items-center justify-center p-12 text-center text-mh-slate-500 min-h-[260px]">
              <Layers size={44} className="mb-3 opacity-30 text-mh-gold-400" />
              <h3 className="font-display text-base font-bold text-mh-slate-300">
                {tx('No Visage Sets Found in Database')}
              </h3>
            </div>
          )}

          {/* ── Mobile / Tablet (< xl): Full Build & Details Underneath Cards (hidden in Match Mode) ── */}
          {!autoMatchOpen && (
            <div ref={mobileInlineBuilderRef} className="xl:hidden pt-1">
              <VisageBuilderPanel
                sets={sets}
                visages={dbVisages}
                collectionMap={collectionMap}
                notice={notice}
                onNotice={setNotice}
                alwaysShowEffects
                onInspectCard={inspectSetCard}
              />
            </div>
          )}
        </div>

        {/* ── Right Column (Desktop xl+): Sticky Builder Panel (hidden in Match Mode — replaced by sticky hover bar above) ── */}
        {!autoMatchOpen && (
          <aside className="hidden xl:block">
            <div className="sticky top-3 max-h-[calc(100vh-1.5rem)] overflow-y-auto rounded-2xl space-y-2">
              <VisageBuilderPanel
                sets={sets}
                visages={dbVisages}
                collectionMap={collectionMap}
                notice={notice}
                onNotice={setNotice}
                onInspectCard={inspectSetCard}
              />
            </div>
          </aside>
        )}
      </div>

      {/* ── Mobile / Tablet (< xl): Compressed Floating Build Bar when the inline builder below is out of view (hidden in Match Mode) ── */}
      {!autoMatchOpen && !isInlineBuilderVisible && !mobileBuildOpen && (
        <button
          type="button"
          onClick={() => setMobileBuildOpen(true)}
          className={cn(
            FLOATING_BAR_CLASS,
            'z-40 flex items-center gap-2.5 rounded-2xl border border-mh-gold-400/60 bg-mh-slate-900/95 px-3 py-2 text-left shadow-2xl backdrop-blur xl:hidden cursor-pointer animate-in fade-in slide-in-from-bottom-2 duration-150',
          )}
        >
          {/* Mini 5-slot preview strip */}
          <div className="flex items-center gap-1 shrink-0">
            {VISAGE_BUILD_SLOTS.map((slot) => {
              const { visage } = loadout[slot];
              return (
                <div
                  key={slot}
                  className={cn(
                    'w-6 h-7 rounded border bg-mh-slate-800 overflow-hidden flex items-center justify-center',
                    slot === 'core' ? 'border-rarity-5/80' : 'border-mh-slate-700',
                  )}
                >
                  {visage ? (
                    <VisageIcon visage={visage} rarity={DEFAULT_VISAGE_RARITY} />
                  ) : (
                    <span className="text-[9px] text-mh-slate-600">—</span>
                  )}
                </div>
              );
            })}
          </div>

          <div className="min-w-0 flex-1">
            <div className="text-xs font-bold text-white leading-tight truncate">
              {tx('Set')}{' '}{filledCount}/5 ·{' '}
              <span className={totalPoints > VISAGE_POINT_CAP ? 'text-red-400' : 'text-amber-300'}>
                {totalPoints}/{VISAGE_POINT_CAP}{' '}{tx('pts')}
              </span>
            </div>
            <div className="text-[10px] text-mh-slate-400 truncate">
              {filledCount === 0 ? tx('Tap cards to add, or tap here to view set') : tx('Tap to edit slots, inks & bonuses')}
            </div>
          </div>

          <VisageInkSummaryIcon activeBonuses={activeLoadoutBonuses} className="!w-7 !h-7" />
          <ChevronDown size={16} className="rotate-180 text-mh-slate-400 shrink-0" />
        </button>
      )}

      {mobileBuildOpen && (
        <div
          className="fixed inset-0 z-50 flex items-end justify-center bg-black/70 p-0 backdrop-blur-sm sm:items-center sm:p-4 xl:hidden"
          onMouseDown={() => setMobileBuildOpen(false)}
        >
          <div
            role="dialog"
            aria-modal="true"
            aria-label={tx('Your Visage Set')}
            onMouseDown={(e) => e.stopPropagation()}
            className="max-h-[90vh] w-full overflow-y-auto rounded-t-2xl border border-mh-slate-700 bg-mh-slate-900 shadow-2xl sm:max-w-xl sm:rounded-2xl"
          >
            <div className="flex items-center justify-between border-b border-mh-slate-800 px-4 py-3 sticky top-0 bg-mh-slate-900/95 backdrop-blur z-10">
              <div className="flex items-center gap-2">
                <h2 className="font-display text-sm font-bold uppercase tracking-wide text-white">{tx('Your Visage Set')}</h2>
                <span className="text-[11px] font-mono text-amber-300 font-bold">
                  {filledCount}/5 · {totalPoints}/{VISAGE_POINT_CAP}{' '}{tx('pts')}
                </span>
              </div>
              <button
                type="button"
                onClick={() => setMobileBuildOpen(false)}
                className="rounded-lg p-1 text-mh-slate-400 hover:text-white cursor-pointer"
                aria-label={tx('Close')}
              >
                <X size={20} />
              </button>
            </div>
            <div className="p-3">
              <VisageBuilderPanel
                sets={sets}
                visages={dbVisages}
                collectionMap={collectionMap}
                notice={notice}
                onNotice={setNotice}
                alwaysShowEffects
                onInspectCard={inspectSetCard}
              />
            </div>
          </div>
        </div>
      )}

      {/* ── Share Copy to Community Modal ── */}
      <ShareVisageSetModal
        open={shareModalOpen}
        initialTitle={builder.title}
        initialDescription={builder.description}
        initialTargetAdventurerId={builder.targetAdventurerId}
        initialTargetElement={builder.targetElement}
        initialTargetWeights={builder.targetWeights}
        loadout={loadout}
        buildExceptions={builder.buildExceptions}
        communityBuilds={communityBuilds}
        visagesById={visagesById}
        currentUserId={user?.id ?? null}
        alreadySharedCount={sharedCopiesCount}
        canRemovePersonal={!isCommunityView && Boolean(builder.buildId) && isOwner}
        sharing={shareBuildToCommunity.isPending || deleteBuild.isPending || isSaving}
        error={shareError}
        onClose={() => setShareModalOpen(false)}
        onConfirm={handleConfirmShareToCommunity}
      />

      {/* ── Assign My Cards Card to Slot Modal (Match Mode) ── */}
      {/* An active set taking a copy from another active set */}
      {movePrompt && (
        <div className="fixed inset-0 z-[140] flex items-center justify-center p-4" role="dialog" aria-modal="true" aria-label={tx('Move this card?')} data-move-card-dialog="">
          <div className="fixed inset-0 bg-black/75 backdrop-blur-sm" onClick={() => setMovePrompt(null)} />
          <div className="mho-panel relative w-full max-w-sm space-y-3 rounded-2xl border border-sky-400/40 p-4 text-white">
            <h2 className="font-display text-sm font-bold text-sky-200">{tx('Move it from')}{' '}{tx(movePrompt.label)}?</h2>
            <p className="text-xs leading-relaxed text-mh-slate-300">
              <strong className="text-white">{tx(movePrompt.name)}</strong>{' '}{tx('is in')}{' '}{tx(movePrompt.label)}{tx(', an active set. A card can only be in one active set, so when you save this set it leaves')}{' '}{tx(movePrompt.label)}{' '}{tx('(that slot is left open).')}
            </p>
            <div className="flex gap-2">
              <button type="button" onClick={() => setMovePrompt(null)} className="btn-mho-panel flex-1 !py-2 !text-xs font-bold">
                {tx('Cancel')}
              </button>
              <button
                type="button"
                onClick={() => {
                  const go = movePrompt.proceed;
                  setMovePrompt(null);
                  go();
                }}
                className="btn-mho-gold flex-1 !py-2 !text-xs font-bold"
                data-move-card-confirm=""
              >
                {tx('Move it here')}
              </button>
            </div>
          </div>
        </div>
      )}
      <AssignMyCardSlotModal
        open={Boolean(assignSlotModal)}
        card={assignSlotModal?.card ?? null}
        ink={assignSlotModal?.ink ?? null}
        copies={assignSlotModal?.copies ?? []}
        loadout={loadout}
        assignedCardIds={builder.matchedCardIds}
        myCardsById={myCardsById}
        visagesById={visagesById}
        onAssign={handleAssignMyCardToSlot}
        onClose={() => setAssignSlotModal(null)}
      />

      {/* ── Delete Set Confirmation Modal ── */}
      <DeleteVisageSetModal
        target={deleteModalOpen ? currentSavedRow : null}
        hasSharedCommunityCopy={sharedCopiesCount > 0}
        deleting={deleteBuild.isPending}
        error={deleteError}
        onClose={() => setDeleteModalOpen(false)}
        onConfirm={handleConfirmDelete}
      />

      {/* ── Duplicate Build Modal ── */}
      <DuplicateBuildModal
        open={duplicateModal.open}
        duplicate={duplicateModal.duplicate}
        visagesById={visagesById}
        isFavorite={Boolean(duplicateModal.duplicate && favoritesSet.has(duplicateModal.duplicate.id))}
        isFavoriting={isFavoriting}
        onClose={() => setDuplicateModal({ open: false, duplicate: null, pendingAsNew: false })}
        onFavoriteExisting={handleFavoriteExistingDuplicate}
        onSaveCustomAnyway={handleSaveCustomAnyway}
      />

      {/* ── Missing Cards → Personal Hunter's Challenge Prompt ── */}
      <MissingCardsChallengeModal
        open={missingPrompt.length > 0}
        missing={missingPrompt}
        adding={addingMissing}
        error={missingError}
        projects={challengeProjects}
        onConfirm={handleConfirmMissingChallenges}
        onDecline={() => {
          setMissingPrompt([]);
          setIsJustSaved(true);
          triggerFeedback('Visage set saved!');
          setTimeout(() => setIsJustSaved(false), 2500);
        }}
      />

      {/* ── Card Detail Modal (if inspected) ── */}
      {/* Same options as on the Visage Sets (road to level 25) page: collection rarity and challenges */}
      <VisageModal
        card={inspectedCard}
        currentInk={inspectedCardInk ?? undefined}
        open={inspectedCard !== null}
        collectionEntry={inspectedCard && inspectedCardInk ? getCardCollection(inspectedCard.id, inspectedCardInk) : null}
        challenge={inspectedCard && inspectedCardInk ? getVisageChallenge(challenges, inspectedCard.id, inspectedCardInk) : undefined}
        onSetRarity={(rarity, qty) => {
          if (inspectedCard && inspectedCardInk) setCardRarity(inspectedCard.id, inspectedCardInk, rarity, qty);
        }}
        onSetQuantity={(qty) => {
          if (inspectedCard && inspectedCardInk) setCardQuantity(inspectedCard.id, inspectedCardInk, qty);
        }}
        onRemoveFromCollection={() => {
          if (inspectedCard && inspectedCardInk) removeCardFromCollection(inspectedCard.id, inspectedCardInk);
        }}
        challengeActions={visageChallengeActions}
        onClose={() => {
          setInspectedCard(null);
          setInspectedInk(null);
        }}
      />

      {/* ── Auth Login Modal ── */}
      <LoginModal
        open={loginModalOpen}
        onClose={() => setLoginModalOpen(false)}
      />

      {/* ── Selection & Save Feedback Notification Toast ── */}
      {selectionFeedback && (
        <div className="fixed bottom-44 lg:bottom-24 right-6 z-50 flex items-center gap-2 mho-panel-deep !border-[var(--border-active)] text-white text-xs font-semibold px-4 py-2.5 shadow-2xl animate-in fade-in slide-in-from-bottom-2 duration-200">
          <span className="w-2 h-2 rounded-full bg-emerald-400 animate-ping shrink-0" />
          <span>{tx(selectionFeedback)}</span>
        </div>
      )}
    </div>
  );
}
