// ─────────────────────────────────────────────────────────────
// Seasonal › Objectives — /seasonal/objectives
// Track the Anonymous Requests you hold (max 10), see which ones you can
// clear in the same hunt, spot duplicates, and count today's guaranteed
// rewards. Journey: load your first quests → complete a few (one tap) →
// buy more and add them (duplicates are called out).
// ─────────────────────────────────────────────────────────────
import { Suspense, lazy, useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { AlertTriangle, ChevronDown, Cloud, Copy, HardDrive, Info, Layers, MapPinned, Plus, Trash2, Undo2, X } from 'lucide-react';
import PageTitlePanel from '../../components/layout/PageTitlePanel';
import { useUIStore } from '../../store/uiStore';
import { DEFAULT_SECTION_THEMES } from '../../config/themes';
import { cn } from '../../lib/utils';
import { useAnonymousRequests } from '../../hooks/useAnonymousRequests';
import { useAreas } from '../../hooks/useAreas';
import {
  useActiveSeasonalAppearanceRewards,
  type SeasonalAppearanceReward,
} from '../../hooks/useSeasonalAppearanceRewards';
import { useToolState } from '../../hooks/useToolState';
import { useAdminMonsters } from '../../hooks/useAdminMonsters';
import { useAdminVisages } from '../../hooks/useAdminVisages';
import { useUserVisageCollection } from '../../hooks/useVisageSets';
import { useHunterChallenges, isVisageRollChallenge, type HunterChallenge } from '../../hooks/useHunterChallenges';
import { useArmourSetUpgrades } from '../../hooks/useArmourPieces';
import { useWeaponUpgradeSteps } from '../../hooks/useChallengeProjects';
import { getChallengeRequiredMaterials, type GearMaterialRequirement } from '../../data/core/gear-materials';
import { useUserMonsterStudy, type StandardStudyKey } from '../../hooks/useUserMonsterStudy';
import { buildJourneyPath } from '../../hooks/useInvestigationJourney';
import { useAuthStore } from '../../store/authStore';
import type { VisageRarity } from '../../data/schemas/visage';
import { MonsterInfoContext, VISAGE_RARITY_ORDER, type ChallengeCornerIcon, type MonsterInfo, type VisageOwnership } from '../../features/seasonal/monsterInfoContext';
import {
  DIFFICULTIES,
  MAX_HELD,
  ROMAN,
  SEASON,
  buildAreas,
  buildGroups,
  buildIndex,
  countDuplicates,
  fieldQuestLabel,
  resolveHeld,
  targetsFor,
  type MonsterLite,
  type HeldEntry,
} from '../../features/seasonal/objectivesLogic';
import {
  OBJECTIVES_TOOL_KEY,
  normalizeObjectivesState,
  newUid,
  readDifficulty,
  saveDifficulty,
} from '../../features/seasonal/objectivesState';
import QuestPicker, { type AddRequest } from '../../features/seasonal/QuestPicker';
import { AreaView, CombinedView } from '../../features/seasonal/QuestList';
import DailyRewards, { RewardsMini } from '../../features/seasonal/DailyRewards';
import AppearanceRewards, { AppearanceRewardsMini } from '../../features/seasonal/AppearanceRewards';
import OptionsPanel, { OptionsButton } from '../../features/seasonal/OptionsPanel';
import { OBJECTIVES_OPTIONS_KEY, detectOptions, hasUnsetOption, normalizeOptions } from '../../features/seasonal/objectivesOptions';
import { monsterStudyCount } from '../../hooks/useInvestigationJourney';

// The full Monster view, loaded only when a hunter opens a monster
import type { MonsterModalTab } from '../investigation-notes/MonsterModal';
import { useT } from '../../i18n/useT';
import { msg } from '../../i18n/translate';
const MonsterModal = lazy(() => import('../investigation-notes/MonsterModal'));

const INTRO_KEY = 'fg-seasonal-objectives-intro-hidden';

/** Study tasks in the order the monster page lists them (labels match study challenges' notes) */
const STUDY_TASKS: { key: StandardStudyKey; label: string; icon?: string }[] = [
  { key: 'unlocked', label: 'Unlocked', icon: '/img/ui/lock.png' },
  { key: 'first_field_hunt', label: msg('Hunt in field for the first time') },
  { key: 'photo_taken', label: msg('Photo Taken'), icon: '/img/ui/camera.png' },
  { key: 'witnessed_behavior', label: msg('Witness ecological behavior'), icon: '/img/ui/eye.png' },
  { key: 'hunted_10_plus', label: msg('Hunted 10+') },
  { key: 'miniature_crown', label: msg('Miniature Gold Crown'), icon: '/img/ui/Crown_Miniature_Gold.png' },
  { key: 'giant_crown', label: msg('Giant Gold Crown'), icon: '/img/ui/Crown_Giant_Gold.png' },
  { key: 'finished', label: 'Finished', icon: '/img/ui/my_challenges_selected.png' },
];
/** Shown in place of the Weapon / Armour icon when its next step needs a tail */
const TAIL_ICON = '/images/gifts/ItemIcon_DragonTail.png';
const VIEW_KEY = 'fg-seasonal-objectives-view';
const DIFF_STYLE = [
  '',
  'bg-slate-500/15 text-slate-200 border-slate-500/40',
  'bg-emerald-500/15 text-emerald-300 border-emerald-500/40',
  'bg-blue-500/15 text-blue-300 border-blue-500/40',
  'bg-purple-500/15 text-purple-300 border-purple-500/40',
  'bg-amber-500/15 text-amber-300 border-amber-500/40',
  'bg-red-500/15 text-red-300 border-red-500/40',
];

interface Toast {
  id: number;
  tone: 'ok' | 'warn' | 'error' | 'info' | 'dup';
  text: string;
  undo?: () => void;
}

function useLocalFlag(key: string, initial: string) {
  const [v, setV] = useState(() => (typeof window === 'undefined' ? initial : localStorage.getItem(key) ?? initial));
  const set = (next: string) => {
    setV(next);
    try {
      localStorage.setItem(key, next);
    } catch {
      /* storage unavailable */
    }
  };
  return [v, set] as const;
}

export default function SeasonalObjectives() {
  const tx = useT();
  const theme = useUIStore((s) => s.sectionThemes['/seasonal'] ?? DEFAULT_SECTION_THEMES['/seasonal']);
  const [introHidden, setIntroHidden] = useLocalFlag(INTRO_KEY, '0');
  const [view, setView] = useLocalFlag(VIEW_KEY, 'combine');

  const { data, isLoading, error } = useAnonymousRequests(SEASON);
  const { byName: areasByName } = useAreas();
  const { data: activeAppearanceRewards = [] } = useActiveSeasonalAppearanceRewards();
  const idx = useMemo(() => (data ? buildIndex(data.quests, data.monsters) : null), [data]);
  const { state, setState, signedIn, saving, saveError } = useToolState(OBJECTIVES_TOOL_KEY, normalizeObjectivesState);
  const ownedAppearanceSet = useMemo(() => new Set(state.ownedAppearance), [state.ownedAppearance]);

  // Free Hunt difficulty — one for every Free Hunt, saved in this browser
  const [savedDifficulty, setSavedDifficulty] = useState(() => readDifficulty());
  const difficulty = savedDifficulty || 1;
  const [diffOpen, setDiffOpen] = useState(() => readDifficulty() === 0);
  const closeTimer = useRef<ReturnType<typeof setTimeout>>(undefined);
  const pickDifficulty = (d: number) => {
    setSavedDifficulty(d);
    saveDifficulty(d);
    clearTimeout(closeTimer.current);
    closeTimer.current = setTimeout(() => setDiffOpen(false), 300);
  };

  // Toast (with Undo) and the "just added" highlight
  const [toast, setToast] = useState<Toast | null>(null);
  const toastTimer = useRef<ReturnType<typeof setTimeout>>(undefined);
  const showToast = useCallback((t: Omit<Toast, 'id'>) => {
    clearTimeout(toastTimer.current);
    setToast({ ...t, id: Date.now() });
    toastTimer.current = setTimeout(() => setToast(null), t.undo ? 6000 : 4000);
  }, []);
  const [flash, setFlash] = useState<string | null>(null);
  const flashTimer = useRef<ReturnType<typeof setTimeout>>(undefined);
  useEffect(() => () => {
    clearTimeout(toastTimer.current);
    clearTimeout(flashTimer.current);
    clearTimeout(closeTimer.current);
  }, []);

  const resolved = useMemo(() => (idx ? resolveHeld(state.held, idx, difficulty) : []), [idx, state.held, difficulty]);
  const dupCount = useMemo(() => countDuplicates(resolved), [resolved]);
  const groups = useMemo(() => (idx ? buildGroups(resolved, idx, difficulty) : []), [idx, resolved, difficulty]);
  const areas = useMemo(() => (idx ? buildAreas(resolved, idx) : []), [idx, resolved]);
  const dupTotal = [...dupCount.values()].reduce((n, c) => n + (c > 1 ? c - 1 : 0), 0);

  // ── Actions ──
  const addQuest = (r: AddRequest) => {
    if (!idx) return;
    if (state.held.length >= MAX_HELD) {
      showToast({ tone: 'error', text: `You can only hold ${MAX_HELD}. Complete one first.` });
      return;
    }
    const uid = newUid();
    const entry: HeldEntry = r.kind === 'free_hunt' ? { uid, kind: 'free_hunt', monsterId: r.monsterId, action: r.action, addedAt: Date.now() } : { uid, kind: 'field', questId: r.questId, addedAt: Date.now() };
    const dup = state.held.some((h) =>
      r.kind === 'free_hunt' ? h.kind === 'free_hunt' && h.monsterId === r.monsterId && h.action === r.action : h.kind === 'field' && h.questId === r.questId,
    );
    const name =
      r.kind === 'free_hunt'
        ? `${r.action === 'capture' ? 'Capture' : 'Hunt'} ${idx.monsters.get(r.monsterId)?.name ?? 'monster'}`
        : (() => {
            const q = idx.byId.get(r.questId);
            return q ? fieldQuestLabel(q) : 'quest';
          })();
    setState((s) => ({ ...s, held: [...s.held, entry] }));
    clearTimeout(flashTimer.current);
    setFlash(uid);
    flashTimer.current = setTimeout(() => setFlash(null), 2600);
    showToast(
      dup
        ? { tone: 'dup', text: `Duplicate! You already hold “${name}”.`, undo: () => setState((s) => ({ ...s, held: s.held.filter((h) => h.uid !== uid) })) }
        : { tone: 'ok', text: `Added “${name}” (${state.held.length + 1}/${MAX_HELD})`, undo: () => setState((s) => ({ ...s, held: s.held.filter((h) => h.uid !== uid) })) },
    );
  };

  // ── Daily rewards & Appearance rewards panels: folded into the title bar unless needed ──
  const [rewardsOpen, setRewardsOpenRaw] = useState(false);
  const [appearanceOpen, setAppearanceOpenRaw] = useState(false);
  const [appearanceHint, setAppearanceHint] = useState<string | null>(null);
  const [optionsOpen, setOptionsOpenRaw] = useState(false);
  // Only one title-bar panel open at a time (keeps the page short on phones)
  const setRewardsOpen = (v: boolean | ((o: boolean) => boolean)) =>
    setRewardsOpenRaw((o) => {
      const next = typeof v === 'function' ? v(o) : v;
      if (next) {
        setOptionsOpenRaw(false);
        setAppearanceOpenRaw(false);
        setAppearanceHint(null);
      }
      return next;
    });
  const setAppearanceOpen = (v: boolean | ((o: boolean) => boolean)) =>
    setAppearanceOpenRaw((o) => {
      const next = typeof v === 'function' ? v(o) : v;
      if (next) {
        setRewardsOpenRaw(false);
        setOptionsOpenRaw(false);
      } else {
        setAppearanceHint(null);
      }
      return next;
    });
  const setOptionsOpen = (v: boolean | ((o: boolean) => boolean)) =>
    setOptionsOpenRaw((o) => {
      const next = typeof v === 'function' ? v(o) : v;
      if (next) {
        setRewardsOpenRaw(false);
        setAppearanceOpenRaw(false);
        setAppearanceHint(null);
      }
      return next;
    });
  /** Set after completing quests: ask "Did you get a reward?" in a sheet at the bottom */
  const [rewardPrompt, setRewardPrompt] = useState<{ text: string; undo: () => void } | null>(null);
  /** Opened right after selecting a Superior reward in rewardPrompt so the hunter can pick the piece */
  const [appearancePrompt, setAppearancePrompt] = useState<{ text: string; undo?: () => void } | null>(null);
  const promptTimer = useRef<ReturnType<typeof setTimeout>>(undefined);
  useEffect(() => () => clearTimeout(promptTimer.current), []);
  // Scrolling down hides the open panel again
  useEffect(() => {
    if (!rewardsOpen && !appearanceOpen && !optionsOpen) return;
    const start = window.scrollY;
    const onScroll = () => {
      if (window.scrollY > start + 80) {
        setRewardsOpenRaw(false);
        setAppearanceOpenRaw(false);
        setAppearanceHint(null);
        setOptionsOpenRaw(false);
      }
    };
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, [rewardsOpen, appearanceOpen, optionsOpen]);
  const allRewardsTicked = state.superior.every(Boolean) && state.epic.every(Boolean);

  const completeQuests = (uids: string[]) => {
    const removed = state.held.filter((h) => uids.includes(h.uid));
    if (removed.length === 0) return;
    setState((s) => ({ ...s, held: s.held.filter((h) => !uids.includes(h.uid)) }));
    const text = removed.length === 1 ? 'Quest complete' : `${removed.length} quests complete`;
    const undo = () =>
      setState((s) => {
        const have = new Set(s.held.map((h) => h.uid));
        const back = removed.filter((h) => !have.has(h.uid));
        return { ...s, held: [...s.held, ...back].sort((a, b) => a.addedAt - b.addedAt).slice(0, MAX_HELD) };
      });
    if (allRewardsTicked) {
      // Every guarantee is used up today: nothing to ask
      showToast({ tone: 'ok', text, undo });
    } else {
      // The prompt carries the Undo, so no toast on top of it
      setToast(null);
      setRewardsOpen(false);
      setAppearanceOpen(false);
      setAppearancePrompt(null);
      setRewardPrompt({ text, undo });
    }
  };

  const [confirmClear, setConfirmClear] = useState(false);
  const clearAll = () => {
    const before = state.held;
    setConfirmClear(false);
    setState((s) => ({ ...s, held: [] }));
    showToast({ tone: 'ok', text: 'Cleared your quest list', undo: () => setState((s) => ({ ...s, held: before })) });
  };

  const toggleReward = (kind: 'superior' | 'epic', i: number) => {
    const turningOn = !state[kind][i];
    setState((s) => ({ ...s, [kind]: s[kind].map((v, j) => (j === i ? !v : v)) }));

    const hasActiveAppearance = activeAppearanceRewards.length > 0;
    const hasUnownedAppearance = activeAppearanceRewards.some((r) => !ownedAppearanceSet.has(r.id));

    if (rewardPrompt) {
      clearTimeout(promptTimer.current);
      if (kind === 'superior' && turningOn && hasActiveAppearance) {
        // Superior reward selected: transition to the appearance reward picker
        const currentPrompt = rewardPrompt;
        const prevSuperior = state.superior;
        promptTimer.current = setTimeout(() => {
          setRewardPrompt(null);
          setAppearancePrompt({
            text: currentPrompt.text,
            undo: () => {
              setState((s) => ({ ...s, superior: prevSuperior }));
              currentPrompt.undo();
            },
          });
        }, 350);
      } else {
        // Answered the prompt: let the tick show for a moment, then tuck it away
        promptTimer.current = setTimeout(() => setRewardPrompt(null), 700);
      }
      return;
    }

    // Selected a Superior reward from the top Today's guaranteed rewards panel
    if (kind === 'superior' && turningOn && hasActiveAppearance) {
      setAppearanceHint(
        hasUnownedAppearance
          ? 'Superior reward selected — tap the appearance part you received.'
          : 'Superior reward selected — you have already collected all active parts!',
      );
      setAppearanceOpen(true);
    }
  };

  const toggleAppearanceReward = (reward: SeasonalAppearanceReward, fromPrompt = false) => {
    const wasOwned = ownedAppearanceSet.has(reward.id);
    setState((s) => ({
      ...s,
      ownedAppearance: wasOwned
        ? s.ownedAppearance.filter((id) => id !== reward.id)
        : [...new Set([...s.ownedAppearance, reward.id])],
    }));

    if (fromPrompt && !wasOwned) {
      const nextCount =
        activeAppearanceRewards.filter((r) => ownedAppearanceSet.has(r.id) || r.id === reward.id).length;
      clearTimeout(promptTimer.current);
      promptTimer.current = setTimeout(() => {
        setAppearancePrompt(null);
        showToast({
          tone: 'ok',
          text: `Collected “${reward.name}” (${nextCount}/${activeAppearanceRewards.length})`,
          undo: () =>
            setState((s) => ({
              ...s,
              ownedAppearance: s.ownedAppearance.filter((id) => id !== reward.id),
            })),
        });
      }, 400);
    }
  };
  const resetRewards = () => {
    const before = { superior: state.superior, epic: state.epic };
    setState((s) => ({ ...s, superior: s.superior.map(() => false), epic: s.epic.map(() => false) }));
    showToast({ tone: 'ok', text: 'Today’s rewards reset', undo: () => setState((s) => ({ ...s, ...before })) });
  };

  const hunts = groups.length;

  // ── Monster extras: pop-up view, weaknesses, Visage Card rarity ──
  const showSpoilers = useAuthStore((s) => Boolean(s.profile?.show_spoilers));
  const userId = useAuthStore((s) => s.user?.id);
  const { data: hunterChallenges = [], isFetched: challengesFetched } = useHunterChallenges(userId);
  const { studyMap, journey, isLoading: studyLoading } = useUserMonsterStudy();
  const { data: allMonsters = [] } = useAdminMonsters({ isActive: true });
  const { data: dbVisages = [] } = useAdminVisages({ isActive: true, showSpoilers });
  const { collectionMap, isLoadingCollection } = useUserVisageCollection();
  const [openMonsterState, setOpenMonsterState] = useState<{ id: string; tab?: MonsterModalTab } | null>(null);
  const fullMonsters = useMemo(() => new Map(allMonsters.map((m) => [m.id, m])), [allMonsters]);
  const monsterIcons = useMemo(() => new Map(allMonsters.map((m) => [m.id, m.icon])), [allMonsters]);

  const visageByMonster = useMemo(() => {
    const out = new Map<string, VisageOwnership>();
    if (!idx || dbVisages.length === 0) return out;
    for (const m of idx.roster) {
      const name = m.name.toLowerCase().trim();
      const cards = dbVisages.filter(
        (v) => v.monster_id === m.id || v.name?.toLowerCase().trim() === name || v.monster_name?.toLowerCase().trim() === name,
      );
      if (cards.length === 0) continue;
      let best: VisageRarity | null = null;
      const parts: string[] = [];
      for (const card of cards) {
        const inks = card.ink_types?.length ? card.ink_types : ['flames'];
        for (const rawInk of inks) {
          const ink = rawInk === 'fire' ? 'flames' : rawInk;
          const got = collectionMap[`${card.id}:${ink.toLowerCase()}`] ?? null;
          const inkName = ink.charAt(0).toUpperCase() + ink.slice(1);
          parts.push(`${inks.length > 1 || cards.length > 1 ? `${inkName}: ` : ''}${got ? got.rarity.charAt(0).toUpperCase() + got.rarity.slice(1) : 'not collected'}`);
          if (got && (!best || VISAGE_RARITY_ORDER.indexOf(got.rarity) > VISAGE_RARITY_ORDER.indexOf(best))) best = got.rarity;
        }
      }
      out.set(m.id, { best, detail: parts.join(' · ') });
    }
    return out;
  }, [idx, dbVisages, collectionMap]);

  // Which monster a challenge belongs to (directly, through one of its Visage Cards, or by name)
  const challengeMonster = useMemo(() => {
    const visageMonster = new Map(dbVisages.map((v) => [v.id, v.monster_id]));
    const idByName = new Map(allMonsters.map((m) => [m.name.toLowerCase().trim(), m.id]));
    return (c: HunterChallenge): string | null => {
      let mid: string | null = c.monster_id;
      const visageId = c.visage_id ?? c.roll_visage_id ?? null;
      if (!mid && visageId) mid = visageMonster.get(visageId) ?? null;
      if (!mid && c.monster_name) mid = idByName.get(c.monster_name.toLowerCase().trim()) ?? null;
      return mid;
    };
  }, [dbVisages, allMonsters]);

  // Materials for each tracked weapon / armour piece's next step (to spot tails)
  const activeChallenges = useMemo(
    () => hunterChallenges.filter((c) => c.status !== 'completed' && c.status !== 'abandoned'),
    [hunterChallenges],
  );
  const armourPieceIds = useMemo(
    () => [...new Set(activeChallenges.map((c) => c.armour_piece_id).filter((x): x is string => Boolean(x)))],
    [activeChallenges],
  );
  const weaponIds = useMemo(
    () => [...new Set(activeChallenges.map((c) => c.weapon_id).filter((x): x is string => Boolean(x)))],
    [activeChallenges],
  );
  const { data: armourUpgrades = [] } = useArmourSetUpgrades(armourPieceIds);
  const { data: weaponSteps } = useWeaponUpgradeSteps(weaponIds);
  const armourUpgradesMap = useMemo(() => {
    const map = new Map<string, Map<number, GearMaterialRequirement[]>>();
    for (const u of armourUpgrades) {
      if (!map.has(u.armour_piece_id)) map.set(u.armour_piece_id, new Map());
      map.get(u.armour_piece_id)!.set(u.rarity, u.materials || []);
    }
    return map;
  }, [armourUpgrades]);
  const weaponUpgradesMap = useMemo(() => {
    const map = new Map<string, Map<number, GearMaterialRequirement[]>>();
    for (const [id, steps] of weaponSteps ?? []) map.set(id, new Map([...steps].map(([r, st]) => [r, st.materials])));
    return map;
  }, [weaponSteps]);

  // Corner icons per monster: Visage, Weapon, Armour (tail icon if the next step needs a tail), then study tasks
  const challengeIconsByMonster = useMemo(() => {
    type Gear = { names: string[]; tail: string | null };
    const per = new Map<string, { visage: string[]; weapon: Gear | null; armour: Gear | null; study: { order: number; icon: ChallengeCornerIcon }[] }>();
    const entry = (mid: string) => {
      if (!per.has(mid)) per.set(mid, { visage: [], weapon: null, armour: null, study: [] });
      return per.get(mid)!;
    };
    const addGear = (g: Gear | null, c: HunterChallenge): Gear => {
      const out = g ?? { names: [], tail: null };
      if (c.set_name) out.names.push(c.set_name);
      if (!out.tail) {
        const mats = getChallengeRequiredMaterials(c, armourUpgradesMap, weaponUpgradesMap);
        out.tail = mats.find((m) => /\btail/i.test(m.item))?.item ?? null;
      }
      return out;
    };
    for (const c of activeChallenges) {
      const mid = challengeMonster(c);
      if (!mid) continue;
      const e = entry(mid);
      if (c.challenge_type === 'visage_set' || isVisageRollChallenge(c)) {
        e.visage.push(isVisageRollChallenge(c) ? 'reroll' : 'collect');
      } else if (c.challenge_type === 'weapon' || (c.weapon_id && c.challenge_type !== 'full_build')) {
        e.weapon = addGear(e.weapon, c);
      } else if (c.challenge_type === 'armour_piece' || (c.armour_piece_id && c.challenge_type !== 'full_build')) {
        e.armour = addGear(e.armour, c);
      } else if (c.challenge_type === 'monster' && c.notes) {
        const label = c.notes.trim();
        const study = studyMap[mid];
        const std = STUDY_TASKS.findIndex((t) => t.label.toLowerCase() === label.toLowerCase());
        if (std >= 0) {
          const t = STUDY_TASKS[std];
          if (study?.[t.key]) continue; // already done on the monster page
          e.study.push({ order: std, icon: { key: `study-${t.key}`, label: `Study: ${t.label}`, icon: t.icon, tab: 'study' } });
        } else {
          const ci = study?.custom_tasks.findIndex((t) => t.label.trim().toLowerCase() === label.toLowerCase()) ?? -1;
          if (ci >= 0 && study!.custom_tasks[ci].completed) continue;
          e.study.push({
            order: STUDY_TASKS.length + (ci >= 0 ? ci : 99),
            icon: { key: `study-custom-${label}`, label: `Study: ${label}`, icon: '/img/ui/my_challenges.png', tab: 'study' },
          });
        }
      }
    }
    const gearIcon = (kind: 'Weapon' | 'Armour', g: Gear, icon: string): ChallengeCornerIcon => {
      const what = g.names.length ? `${kind} (${[...new Set(g.names)].join(', ')})` : kind;
      return g.tail
        ? { key: kind, label: `${what} needs ${g.tail}`, icon: TAIL_ICON, tab: 'challenges' }
        : { key: kind, label: what, icon, tab: 'challenges', fullSize: kind === 'Armour' };
    };
    const out = new Map<string, ChallengeCornerIcon[]>();
    for (const [mid, e] of per) {
      const list: ChallengeCornerIcon[] = [];
      if (e.visage.length) {
        const kinds = [...new Set(e.visage)];
        list.push({ key: 'Visage', label: `Visage Card (${kinds.map((k) => (k === 'reroll' ? 'reroll' : 'collect')).join(' + ')})`, icon: '/img/ui/Visage%20Icon.png', tab: 'challenges', fullSize: true });
      }
      if (e.weapon) list.push(gearIcon('Weapon', e.weapon, '/img/ui/weapons.png'));
      if (e.armour) list.push(gearIcon('Armour', e.armour, '/img/ui/Equipment%20Icon.png'));
      list.push(...e.study.sort((a, b) => a.order - b.order).map((x) => x.icon));
      if (list.length) out.set(mid, list.slice(0, 3));
    }
    return out;
  }, [activeChallenges, challengeMonster, studyMap, armourUpgradesMap, weaponUpgradesMap]);

  // Active challenges per monster (directly, or through one of its Visage Cards)
  const challengesByMonster = useMemo(() => {
    const out = new Map<string, string[]>();
    const typeName: Record<string, string> = {
      armour_piece: 'Armour',
      weapon: 'Weapon',
      visage_set: 'Visage Card',
      visage_roll: 'Visage Roll',
      full_build: 'Build',
    };
    for (const c of activeChallenges) {
      // Same rules as the monster window's Challenges tab (study challenges live on its Study tab)
      if (c.challenge_type === 'monster') continue;
      const mid = challengeMonster(c);
      if (!mid) continue;
      const what = c.set_name ? `${typeName[c.challenge_type] ?? 'Challenge'} (${c.set_name})` : typeName[c.challenge_type] ?? 'Challenge';
      out.set(mid, [...(out.get(mid) ?? []), what]);
    }
    return out;
  }, [activeChallenges, challengeMonster]);

  // The monster to study next for the Investigation Journey (same rule as the Monsters page)
  const journeyMonsterId = useMemo(() => {
    const path = buildJourneyPath(journey, (id) => studyMap[id]);
    const next = path.find((n) => n.state === 'next');
    return next?.step?.studies_monster_id ?? path.find((n) => n.state === 'current')?.monsterId ?? null;
  }, [journey, studyMap]);

  // ── Options (saved on the account; browser for guests; never imported on login) ──
  const {
    state: options,
    setState: setOptions,
    ready: optionsReady,
  } = useToolState(OBJECTIVES_OPTIONS_KEY, normalizeOptions, { importLocal: false });
  // First time only: switch on what the hunter already uses elsewhere on the site
  const challengesReady = !userId || challengesFetched;
  useEffect(() => {
    if (!optionsReady || !hasUnsetOption(options) || !challengesReady || studyLoading || isLoadingCollection) return;
    setOptions((o) =>
      detectOptions(o, {
        challenges: hunterChallenges.length > 0,
        studyProgress: Object.values(studyMap).some((r) => r.unlocked || r.finished || monsterStudyCount(r) > 0),
        visageCards: Object.keys(collectionMap).length > 0,
      }),
    );
  }, [optionsReady, options, challengesReady, studyLoading, isLoadingCollection, hunterChallenges, studyMap, collectionMap, setOptions]);

  const monsterInfo = useMemo<MonsterInfo>(
    () => ({
      open: (id, tab) => setOpenMonsterState({ id, tab }),
      // Monster icon: the Challenges tab when tracking challenges and it has some, else the monster
      openMonster: (id) =>
        setOpenMonsterState({ id, tab: options.trackChallenges && (challengesByMonster.get(id)?.length ?? 0) > 0 ? 'challenges' : undefined }),
      weaknesses: (id) => (fullMonsters.get(id)?.weaknesses as string[] | undefined) ?? [],
      trackVisage: Boolean(options.trackVisage),
      visage: (id) => (options.trackVisage ? visageByMonster.get(id) ?? null : null),
      challenges: (id) => (options.trackChallenges ? challengesByMonster.get(id) ?? [] : []),
      challengeIcons: (id) => (options.trackChallenges ? challengeIconsByMonster.get(id) ?? [] : []),
      journeyNext: (id) => Boolean(options.trackJourney) && id === journeyMonsterId,
    }),
    [fullMonsters, visageByMonster, challengesByMonster, challengeIconsByMonster, journeyMonsterId, options],
  );

  const targetsByUid = useMemo(() => {
    const m = new Map<string, MonsterLite[]>();
    if (idx) for (const it of resolved) if (it.req.mode === 'field') m.set(it.uid, targetsFor(it.req, idx));
    return m;
  }, [idx, resolved]);
  const openMonster = openMonsterState ? fullMonsters.get(openMonsterState.id) ?? null : null;

  return (
    <MonsterInfoContext.Provider value={monsterInfo}>
    <div data-rarity-theme={theme} className="section-theme mx-auto flex w-full max-w-7xl flex-col gap-3 px-2 pb-24 pt-1 text-white sm:px-3 lg:pb-8">
      <PageTitlePanel
        icon="/img/ui/Objective.png"
        title={tx('Objectives')}
        hidden={introHidden === '1'}
        onToggleHidden={() => setIntroHidden(introHidden === '1' ? '0' : '1')}
        description={
          <>
            {tx('Add the Anonymous Requests you hold (up to 10). We group the ones you can clear in the same hunt and flag duplicates. Tap ✓ when a quest is done, then add the new ones you buy.')}
          </>
        }
      >
        <RewardsMini superior={state.superior} epic={state.epic} open={rewardsOpen} onToggle={() => setRewardsOpen((o) => !o)} />
        {activeAppearanceRewards.length > 0 && (
          <AppearanceRewardsMini
            rewards={activeAppearanceRewards}
            ownedIds={ownedAppearanceSet}
            open={appearanceOpen}
            onToggle={() => {
              setAppearanceHint(null);
              setAppearanceOpen((o) => !o);
            }}
          />
        )}
        <OptionsButton open={optionsOpen} onToggle={() => setOptionsOpen((o) => !o)} />
        <button
          type="button"
          onClick={() => setDiffOpen((o) => !o)}
          aria-expanded={diffOpen}
          title={tx('Change your Free Hunt difficulty')}
          className={cn(
            'flex items-center gap-1.5 rounded-lg border px-2 py-1 text-[11px] font-semibold transition-colors',
            diffOpen ? 'border-[var(--theme-accent)] text-white' : 'border-mh-slate-600 text-mh-slate-300 hover:border-[var(--theme-accent)] hover:text-white',
          )}
        >
          {tx('Free Hunt')}
          <span className={cn('rounded border px-2 py-0.5 font-mono text-xs font-bold', DIFF_STYLE[difficulty])}>{tx(ROMAN[difficulty])}</span>
          <ChevronDown size={13} className={cn('transition-transform', diffOpen && 'rotate-180')} />
        </button>
        <span className="flex items-center gap-1 text-[10px] text-mh-slate-500" title={signedIn ? tx('Saved to your account') : tx('Saved in this browser only. Log in to keep it on every device.')}>
          {signedIn ? <Cloud size={12} /> : <HardDrive size={12} />}
          {saveError ? <span className="text-red-300">{tx('Not saved')}</span> : <span className="hidden sm:inline">{saving ? tx('Saving…') : signedIn ? 'Saved' : tx('This browser')}</span>}
        </span>
      </PageTitlePanel>

      {diffOpen && (
        <div className="rounded-2xl border border-[var(--theme-accent)]/50 bg-mh-slate-900/95 px-3 py-2.5 shadow-xl">
          <div className="flex flex-wrap items-center gap-x-4 gap-y-2">
            <div className="shrink-0">
              <p className="text-[11px] font-bold uppercase tracking-wider text-[var(--theme-accent)]">{tx('Free Hunt difficulty')}</p>
              <p className="text-[11px] text-mh-slate-400">
                {savedDifficulty === 0 ? tx('Pick the difficulty your Free Hunt quests are at') : tx('All your Free Hunt quests use this difficulty')}
              </p>
            </div>
            <div className="flex min-w-[240px] flex-1 gap-1" role="radiogroup" aria-label={tx('Free Hunt difficulty')}>
              {DIFFICULTIES.map((d) => (
                <button
                  key={d}
                  type="button"
                  role="radio"
                  aria-checked={d === savedDifficulty}
                  onClick={() => pickDifficulty(d)}
                  className={cn(
                    'h-8 min-w-0 flex-1 rounded-lg border font-mono text-xs font-bold transition-all',
                    d === savedDifficulty ? cn(DIFF_STYLE[d], 'scale-105 border-current ring-2 ring-current/40') : 'border-mh-slate-700 bg-mh-slate-950 text-mh-slate-400 hover:text-white',
                  )}
                >
                  {tx(ROMAN[d])}
                </button>
              ))}
            </div>
            {savedDifficulty !== 0 && (
              <button type="button" onClick={() => setDiffOpen(false)} className="rounded-lg bg-[var(--theme-accent)] px-3 py-1.5 text-xs font-bold text-[var(--theme-on-accent)]">
                {tx('Done')}
              </button>
            )}
          </div>
        </div>
      )}

      {optionsOpen && (
        <OptionsPanel
          options={options}
          signedIn={signedIn}
          onChange={(key, value) => setOptions((o) => ({ ...o, [key]: value }))}
          onClose={() => setOptionsOpen(false)}
        />
      )}

      {rewardsOpen && !rewardPrompt && (
        <DailyRewards
          superior={state.superior}
          epic={state.epic}
          prompt={false}
          onToggle={toggleReward}
          onReset={resetRewards}
          onCommon={() => setRewardsOpen(false)}
          onClose={() => setRewardsOpen(false)}
        />
      )}

      {appearanceOpen && !appearancePrompt && activeAppearanceRewards.length > 0 && (
        <AppearanceRewards
          rewards={activeAppearanceRewards}
          ownedIds={ownedAppearanceSet}
          hintText={appearanceHint}
          onToggle={(r) => toggleAppearanceReward(r, false)}
          onClose={() => setAppearanceOpen(false)}
        />
      )}

      {/* ── My quests ── */}
      <section className="mho-panel flex flex-col gap-3 px-3 py-3">
        <div className="flex flex-wrap items-center gap-x-3 gap-y-2">
          <h2 className="font-display text-sm font-bold uppercase tracking-wide text-white">
            <span className="text-[var(--theme-accent)]">❖</span>{' '}{tx('My quests')}{' '}
            <span className={cn('font-mono', state.held.length >= MAX_HELD ? 'text-red-300' : 'text-mh-slate-400')}>
              {state.held.length}/{MAX_HELD}
            </span>
          </h2>
          <button
            type="button"
            onClick={() => document.getElementById('add-quests')?.scrollIntoView({ behavior: 'smooth', block: 'start' })}
            title={tx('Add quests')}
            aria-label={tx('Go to Add quests')}
            className="flex h-7 w-7 items-center justify-center rounded-lg bg-[var(--theme-accent)] text-[var(--theme-on-accent)] shadow transition-transform hover:scale-110 active:scale-95"
          >
            <Plus size={16} strokeWidth={3} />
          </button>
          {state.held.length > 0 && (
            <span className="text-[11px] text-mh-slate-300">
              {hunts === state.held.length ? (
                <>{hunts}{' '}{tx('separate hunts')}</>
              ) : (
                <>
                  <strong className="text-[var(--theme-accent)]">{hunts}{' '}{tx('hunts')}</strong>{' '}{tx('clear all')}{' '}{state.held.length}
                </>
              )}
              {dupTotal > 0 && (
                <span className="ml-2 inline-flex items-center gap-1 rounded bg-emerald-600 px-1.5 text-[10px] font-bold text-white">
                  <Copy size={10} /> {dupTotal}{' '}{tx('duplicate')}{dupTotal > 1 ? 's' : ''}
                </span>
              )}
            </span>
          )}
          <div className="ml-auto flex items-center gap-2">
            <div className="flex rounded-xl border border-mh-slate-700 bg-mh-slate-900/90 p-1 text-xs">
              {(
                [
                  ['combine', msg('Combine hunts'), Layers],
                  ['area', msg('By area'), MapPinned],
                ] as const
              ).map(([id, label, Icon]) => (
                <button
                  key={id}
                  type="button"
                  onClick={() => setView(id)}
                  className={cn(
                    'flex items-center gap-1 rounded-lg px-2.5 py-1 font-semibold transition-all',
                    view === id ? 'bg-[var(--theme-accent)] font-bold text-[var(--theme-on-accent)]' : 'text-mh-slate-400 hover:text-white',
                  )}
                >
                  <Icon size={13} /> {tx(label)}
                </button>
              ))}
            </div>
            {state.held.length > 0 &&
              (confirmClear ? (
                <span className="flex items-center gap-1">
                  <button type="button" onClick={clearAll} className="rounded-lg bg-red-500 px-2 py-1 text-xs font-bold text-white">
                    {tx('Clear all')}
                  </button>
                  <button type="button" onClick={() => setConfirmClear(false)} className="rounded-lg border border-mh-slate-600 px-2 py-1 text-xs text-mh-slate-300">
                    {tx('Cancel')}
                  </button>
                </span>
              ) : (
                <button type="button" onClick={() => setConfirmClear(true)} title={tx('Clear your quest list')} className="rounded-lg border border-mh-slate-700 p-1.5 text-mh-slate-400 hover:border-red-400 hover:text-red-300">
                  <Trash2 size={14} />
                </button>
              ))}
          </div>
        </div>

        {isLoading || !idx ? (
          error ? (
            <p className="rounded-xl bg-red-500/10 p-4 text-xs text-red-200">{tx('Couldn’t load the Anonymous Requests. Please refresh the page.')}</p>
          ) : (
            <p className="p-4 text-xs text-mh-slate-400">{tx('Loading quests…')}</p>
          )
        ) : state.held.length === 0 ? (
          <div className="flex flex-col items-center gap-1 rounded-xl border border-dashed border-white/15 p-6 text-center">
            <img src="/img/ui/Objective.png" alt="" className="h-10 w-10 object-contain opacity-80" />
            <p className="text-sm font-bold text-white">{tx('No quests yet')}</p>
            <p className="text-xs text-mh-slate-400">{tx('Tap the quests you hold in “Add quests” below.')}</p>
          </div>
        ) : view === 'area' ? (
          <AreaView areas={areas} targetsByUid={targetsByUid} dupCount={dupCount} flash={flash} difficulty={difficulty} areasByName={areasByName} onDone={completeQuests} />
        ) : (
          <CombinedView groups={groups} dupCount={dupCount} flash={flash} difficulty={difficulty} areasByName={areasByName} onDone={completeQuests} />
        )}
      </section>

      {idx && <QuestPicker idx={idx} difficulty={difficulty} held={state.held} areasByName={areasByName} onAdd={addQuest} onBlocked={(text) => showToast({ tone: 'info', text })} />}

      {rewardPrompt && (
        <div className="fixed inset-x-2 bottom-24 z-50 mx-auto max-w-3xl shadow-2xl lg:bottom-6" role="dialog" aria-label={tx('Did you get a reward?')}>
          <DailyRewards
            superior={state.superior}
            epic={state.epic}
            prompt
            promptText={rewardPrompt.text}
            onUndo={() => {
              rewardPrompt.undo();
              setRewardPrompt(null);
            }}
            onToggle={toggleReward}
            onReset={resetRewards}
            onCommon={() => setRewardPrompt(null)}
            onClose={() => setRewardPrompt(null)}
          />
        </div>
      )}

      {appearancePrompt && activeAppearanceRewards.length > 0 && (
        <div className="fixed inset-x-2 bottom-24 z-50 mx-auto max-w-3xl shadow-2xl lg:bottom-6" role="dialog" aria-label={tx('Which appearance part did you get?')}>
          <AppearanceRewards
            rewards={activeAppearanceRewards}
            ownedIds={ownedAppearanceSet}
            prompt
            promptText={appearancePrompt.text}
            onUndo={
              appearancePrompt.undo
                ? () => {
                    appearancePrompt.undo?.();
                    setAppearancePrompt(null);
                  }
                : undefined
            }
            onToggle={(r) => toggleAppearanceReward(r, true)}
            onClose={() => setAppearancePrompt(null)}
          />
        </div>
      )}

      {toast && (
        <div
          key={toast.id}
          role="status"
          className={cn(
            'fixed bottom-24 left-1/2 z-50 flex max-w-[92vw] -translate-x-1/2 items-center gap-3 rounded-xl border px-3 py-2 text-xs font-semibold shadow-2xl lg:bottom-6',
            toast.tone === 'warn' && 'animate-pulse border-red-400 bg-red-600 text-white',
            toast.tone === 'error' && 'border-red-400 bg-red-950 text-red-100',
            toast.tone === 'dup' && 'border-emerald-400 bg-emerald-700 text-white',
            toast.tone === 'info' && 'max-w-[min(92vw,30rem)] border-amber-400/60 bg-mh-slate-900 text-amber-100',
            toast.tone === 'ok' && 'border-white/15 bg-mh-slate-900 text-white',
          )}
        >
          {toast.tone === 'warn' && <AlertTriangle size={16} className="shrink-0" />}
          {toast.tone === 'dup' && <Copy size={16} className="shrink-0" />}
          {toast.tone === 'info' && <Info size={16} className="shrink-0 text-amber-300" />}
          <span>{tx(toast.text)}</span>
          {toast.undo && (
            <button
              type="button"
              onClick={() => {
                toast.undo?.();
                setToast(null);
              }}
              className="flex items-center gap-1 rounded-lg bg-white/15 px-2 py-1 font-bold hover:bg-white/25"
            >
              <Undo2 size={13} />{' '}{tx('Undo')}
            </button>
          )}
          <button type="button" onClick={() => setToast(null)} aria-label={tx('Dismiss')} className="text-white/60 hover:text-white">
            <X size={14} />
          </button>
        </div>
      )}

      {openMonster && (
        <Suspense fallback={null}>
          <MonsterModal
            monster={openMonster}
            open
            initialTab={openMonsterState?.tab}
            onClose={() => setOpenMonsterState(null)}
            onOpenMonster={(id, tab) => setOpenMonsterState({ id, tab })}
            monsterIcons={monsterIcons}
          />
        </Suspense>
      )}
    </div>
    </MonsterInfoContext.Provider>
  );
}
