// ─────────────────────────────────────────────────────────────
// ChallengeDetails — opens an item's own pop-up (weapon, armour piece, visage card,
// adventurer, buddy, monster, meal) over the Challenges page, so "Details" no longer
// leaves the page. Each wrapper loads the same data the item's own page uses, only
// once the pop-up is opened. Loaded lazily by the Challenges page.
// ─────────────────────────────────────────────────────────────
import { useCallback, useState, type ReactNode } from 'react';
import { createPortal } from 'react-dom';
import { Link } from '../../i18n/router';
import { ExternalLink } from 'lucide-react';
import { useAuthStore } from '../../store/authStore';
import LoginModal from '../auth/LoginModal';
import {
  useHunterChallenges,
  useAddMealChallenge,
  useDeleteChallenge,
  useUpdateChallengeStatus,
  useAddAdventurerChallenge,
  useAddBuddyChallenge,
  challengeGoalUpdate,
  getMealChallenge,
  getVisageChallenge,
  isChallengeOpen,
  type HunterChallenge,
} from '../../hooks/useHunterChallenges';
import { useAdminWeapons } from '../../hooks/useAdminWeapons';
import { useUserWeaponCollection } from '../../hooks/useUserWeaponCollection';
import { usePublicMonsters } from '../../hooks/useAdminMonsters';
import { usePublicAdventurers } from '../../hooks/useAdminAdventurers';
import { useUserAdventurerCollection } from '../../hooks/useUserAdventurerCollection';
import { usePublicBuddies } from '../../hooks/useAdminBuddies';
import { useUserBuddyCollection } from '../../hooks/useUserBuddyCollection';
import { useVisageSetsData } from '../../hooks/useVisageSets';
import { usePublicMeals } from '../../hooks/useMeals';
import { useUserMealCollection } from '../../hooks/useUserMealCollection';
import { mealTier, type DBMeal } from '../../data/schemas/meal';
import type { DBAdventurer } from '../../data/schemas/adventurer';
import type { DBBuddy } from '../../data/schemas/buddy';
import WeaponModal from '../../pages/investigation-notes/WeaponModal';
import MonsterModal from '../../pages/investigation-notes/MonsterModal';
import AdventurerModal from '../../pages/investigation-notes/AdventurerModal';
import BuddyModal from '../../pages/investigation-notes/BuddyModal';
import VisageModal from '../../pages/investigation-notes/VisageModal';
import MealModal from '../../pages/investigation-notes/MealModal';
import type { AdventurerChallengeActions } from '../../pages/investigation-notes/AdventurerChallengeButton';
import type { BuddyChallengeActions } from '../../pages/investigation-notes/BuddyChallengeButton';
import { useVisageChallengeActions } from '../../pages/investigation-notes/useVisageChallengeActions';
import { SendToChallengesButton } from './SendToChallengesButton';
import { PieceInspector, PieceActions } from '../../features/armour-lab/inspector';
import { useArmourLabData } from '../../features/armour-lab/useArmourLabData';
import { useArmourLabStore } from '../../features/armour-lab/store';
import { useTrackPiece } from '../../features/armour-lab/hooks';
import { useT } from '../../i18n/useT';

interface Props {
  challenge: HunterChallenge;
  /** The item's own page, for "Open full page" */
  fullPageUrl: string;
  onClose: () => void;
}

export default function ChallengeDetails({ challenge: c, fullPageUrl, onClose }: Props) {
  const t = useT();
  const [loginOpen, setLoginOpen] = useState(false);
  const requireLogin = useCallback(() => setLoginOpen(true), []);
  const common = { c, onClose, requireLogin };

  let body: ReactNode = null;
  if (c.armour_piece_id) body = <ArmourDetails {...common} />;
  else if (c.weapon_id) body = <WeaponDetails {...common} />;
  else if (c.adventurer_id) body = <AdventurerDetails {...common} />;
  else if (c.buddy_id) body = <BuddyDetails {...common} />;
  else if (c.meal_id) body = <MealDetails {...common} />;
  else if (c.visage_id || c.roll_visage_id) body = <VisageDetails {...common} />;
  else if (c.monster_id) body = <MonsterDetails {...common} />;

  return (
    <>
      {body}
      {/* Way out to the item's own page, above whichever pop-up is open */}
      {createPortal(
        <Link
          to={fullPageUrl}
          className="fixed bottom-3 left-1/2 z-[160] flex -translate-x-1/2 items-center gap-1.5 rounded-full border border-white/20 bg-black/85 px-3 py-1.5 text-xs font-bold text-sky-200 shadow-2xl backdrop-blur hover:text-white"
        >
          {t('Open full page')}{' '}<ExternalLink size={12} />
        </Link>,
        document.body,
      )}
      <LoginModal open={loginOpen} onClose={() => setLoginOpen(false)} />
    </>
  );
}

interface DetailProps {
  c: HunterChallenge;
  onClose: () => void;
  requireLogin: () => void;
}

// ── Weapon ───────────────────────────────────────────────────

function WeaponDetails({ c, onClose, requireLogin }: DetailProps) {
  const { data: weapons = [] } = useAdminWeapons({ isActive: true });
  const { isCrafted, getCraftedRarity, setWeaponCrafted, removeWeaponCrafted } = useUserWeaponCollection();
  const weapon = weapons.find((w) => w.id === c.weapon_id) ?? null;
  if (!weapon) return null;
  return (
    <WeaponModal
      weapon={weapon}
      open
      onClose={onClose}
      challenge={c}
      onOpenLogin={requireLogin}
      isCrafted={isCrafted(weapon.id)}
      craftedRarity={getCraftedRarity(weapon.id)}
      onSetCraftedRarity={setWeaponCrafted}
      onRemoveCrafted={removeWeaponCrafted}
    />
  );
}

// ── Armour piece (the armour page's piece pop-up) ────────────

function ArmourDetails({ c, onClose }: DetailProps) {
  const { data } = useArmourLabData();
  const store = useArmourLabStore();
  const tracker = useTrackPiece();
  if (!data || !c.armour_piece_id || !data.piecesById.has(c.armour_piece_id)) return null;
  const myRarity = Math.min(store.myRarity ?? 14, data.maxRarity ?? 14);
  return (
    <>
      <PieceInspector
        data={data}
        pieceId={c.armour_piece_id}
        myRarity={myRarity}
        targets={store.targets}
        onClose={onClose}
        actions={(piece) => <PieceActions piece={piece} data={data} myRarity={myRarity} tracker={tracker} />}
      />
      <LoginModal open={tracker.needsLogin} onClose={tracker.closeLogin} />
    </>
  );
}

// ── Visage card (also used for set rolls) ────────────────────

function VisageDetails({ c, onClose, requireLogin }: DetailProps) {
  const { dbVisages = [], getCardCollection, setCardRarity, setCardQuantity, removeCardFromCollection } = useVisageSetsData();
  const user = useAuthStore((s) => s.user);
  const { data: challenges = [] } = useHunterChallenges(user?.id);
  const challengeActions = useVisageChallengeActions(requireLogin);
  const cardId = c.visage_id ?? c.roll_visage_id ?? null;
  const card = dbVisages.find((v) => v.id === cardId) ?? null;
  if (!card) return null;
  const ink = (c.ink_type || card.ink_types?.[0] || 'flames').toLowerCase();
  return (
    <VisageModal
      card={card}
      currentInk={ink}
      open
      onClose={onClose}
      collectionEntry={getCardCollection(card.id, ink)}
      challenge={getVisageChallenge(challenges, card.id, ink)}
      onSetRarity={(rarity, qty) => setCardRarity(card.id, ink, rarity, qty)}
      onSetQuantity={(qty) => setCardQuantity(card.id, ink, qty)}
      onRemoveFromCollection={() => removeCardFromCollection(card.id, ink)}
      challengeActions={challengeActions}
    />
  );
}

// ── Adventurer ───────────────────────────────────────────────

function AdventurerDetails({ c, onClose, requireLogin }: DetailProps) {
  const user = useAuthStore((s) => s.user);
  const profile = useAuthStore((s) => s.profile);
  const { data: adventurers = [] } = usePublicAdventurers({ showSpoilers: Boolean(profile?.show_spoilers) });
  const { isRecruited, toggleRecruited, getInsightLevel, setInsightLevel } = useUserAdventurerCollection();
  const { data: challenges = [] } = useHunterChallenges(user?.id);
  const addChallenge = useAddAdventurerChallenge();
  const updateChallenge = useUpdateChallengeStatus();
  const deleteChallenge = useDeleteChallenge();
  const adv = adventurers.find((a) => a.id === c.adventurer_id) ?? null;
  if (!adv) return null;

  // The challenge on screen follows the roster, as on the Adventurers page
  const live = challenges.find((x) => x.id === c.id) ?? c;
  const sync = (level: number) => {
    if (!isChallengeOpen(live)) return;
    const done = level >= Math.max(1, live.max_rarity || 1);
    updateChallenge.mutate({
      challengeId: live.id,
      status: done ? 'completed' : level > 0 ? 'upgrading' : 'crafting',
      currentRarity: level,
      completedAt: done ? new Date().toISOString() : null,
    });
  };
  const actions: AdventurerChallengeActions = {
    userId: user?.id,
    onRequireLogin: requireLogin,
    onAdd: async (a: DBAdventurer, targetInsight: number) => {
      if (!user) return null;
      const res = await addChallenge.mutateAsync({
        userId: user.id, adventurerId: a.id, adventurerName: a.name, pieceImage: a.image, role: a.role,
        element: a.element_specialization, currentInsight: getInsightLevel(a), targetInsight,
      });
      return res.challenge;
    },
    onRemove: (x) => deleteChallenge.mutateAsync(x.id),
    onChangeGoal: (x, goal) => updateChallenge.mutateAsync(challengeGoalUpdate(x, goal)),
  };
  return (
    <AdventurerModal
      adventurer={adv}
      open
      onClose={onClose}
      isRecruited={isRecruited(adv)}
      insightLevel={getInsightLevel(adv)}
      challenge={live}
      onToggleRecruit={() => {
        const recruiting = !isRecruited(adv);
        toggleRecruited(adv.id);
        sync(recruiting ? 1 : 0);
      }}
      onSetInsight={(level) => {
        setInsightLevel(adv.id, level);
        sync(level);
      }}
      challengeActions={actions}
    />
  );
}

// ── Buddy ────────────────────────────────────────────────────

function BuddyDetails({ c, onClose, requireLogin }: DetailProps) {
  const user = useAuthStore((s) => s.user);
  const profile = useAuthStore((s) => s.profile);
  const { data: buddies = [] } = usePublicBuddies({ showSpoilers: Boolean(profile?.show_spoilers) });
  const { collectionMap, toggleBuddyCollected, setBuddyTierLevel, removeBuddyFromCollection, getTierLevel } = useUserBuddyCollection();
  const { data: challenges = [] } = useHunterChallenges(user?.id);
  const addChallenge = useAddBuddyChallenge();
  const updateChallenge = useUpdateChallengeStatus();
  const deleteChallenge = useDeleteChallenge();
  const buddy = buddies.find((b) => b.id === c.buddy_id) ?? null;
  if (!buddy) return null;

  const live = challenges.find((x) => x.id === c.id) ?? c;
  // tierLevel: -1 = not owned, 0-2 = Tier 0-2 (as on the Buddies page)
  const sync = (tierLevel: number) => {
    if (!isChallengeOpen(live)) return;
    const cur = tierLevel >= 0 ? Math.min(3, tierLevel + 1) : 0;
    const done = cur >= Math.max(1, Math.min(3, live.max_rarity || 1));
    updateChallenge.mutate({
      challengeId: live.id,
      status: done ? 'completed' : cur > 0 ? 'upgrading' : 'crafting',
      currentRarity: cur,
      completedAt: done ? new Date().toISOString() : null,
    });
  };
  const actions: BuddyChallengeActions = {
    userId: user?.id,
    onRequireLogin: requireLogin,
    onAdd: async (b: DBBuddy, targetGoal: number) => {
      if (!user) return null;
      const res = await addChallenge.mutateAsync({
        userId: user.id, buddyId: b.id, buddyName: b.name, pieceImage: b.image, tier: b.tier, role: b.role,
        currentTierLevel: collectionMap[b.id] ? getTierLevel(b.id) : -1, targetTierLevel: targetGoal,
      });
      return res.challenge;
    },
    onRemove: (x) => deleteChallenge.mutateAsync(x.id),
    onChangeGoal: (x, goal) => updateChallenge.mutateAsync(challengeGoalUpdate(x, goal)),
  };
  return (
    <BuddyModal
      buddy={buddy}
      open
      onClose={onClose}
      collectionEntry={collectionMap[buddy.id]}
      challenge={live}
      onToggleOwned={() => {
        const owned = Boolean(collectionMap[buddy.id]);
        toggleBuddyCollected(buddy.id);
        sync(owned ? -1 : 0);
      }}
      onSetTierLevel={(lvl) => {
        setBuddyTierLevel(buddy.id, lvl);
        sync(lvl);
      }}
      onRemoveFromCollection={() => {
        removeBuddyFromCollection(buddy.id);
        sync(-1);
      }}
      challengeActions={actions}
    />
  );
}

// ── Monster (study tasks, weapons, visages, hitzones …) ──────

function MonsterDetails({ c, onClose }: DetailProps) {
  const { data: monsters = [] } = usePublicMonsters();
  const [monsterId, setMonsterId] = useState(c.monster_id);
  const monster = monsters.find((m) => m.id === monsterId) ?? null;
  if (!monster) return null;
  return (
    <MonsterModal
      monster={monster}
      open
      onClose={onClose}
      onOpenMonster={(id) => setMonsterId(id)}
      monsterIcons={new Map(monsters.map((m) => [m.id, m.icon ?? null]))}
    />
  );
}

// ── Meal ─────────────────────────────────────────────────────

function MealDetails({ c, onClose, requireLogin }: DetailProps) {
  const t = useT();
  const user = useAuthStore((s) => s.user);
  const { data: meals = [] } = usePublicMeals();
  const { isMarkedUnlocked, setMealUnlocked } = useUserMealCollection();
  const { data: challenges = [] } = useHunterChallenges(user?.id);
  const addMealChallenge = useAddMealChallenge();
  const updateChallenge = useUpdateChallengeStatus();
  const deleteChallenge = useDeleteChallenge();
  const [mealId, setMealId] = useState(c.meal_id);
  const meal = meals.find((m) => m.id === mealId) ?? null;
  if (!meal) return null;

  const isUnlocked = (m: DBMeal) => m.unlock_type === 'start' || isMarkedUnlocked(m.id);
  const next = meal.skill_value != null
    ? meals
        .filter((o) => o.skill_line === meal.skill_line && (o.skill_value ?? 0) > meal.skill_value!)
        .sort((a, b) => (a.skill_value ?? 0) - (b.skill_value ?? 0))[0] ?? null
    : null;
  const ch = getMealChallenge(challenges, meal.id);
  const active = isChallengeOpen(ch) ? ch : null;
  return (
    <MealModal
      meal={meal}
      tier={mealTier(meal, meals)}
      next={next}
      onClose={onClose}
      onSelect={(m) => setMealId(m.id)}
      unlocked={isUnlocked(meal)}
      onToggleUnlocked={() => {
        // Same as the Meals page: marking it unlocked finishes its challenge, and back
        if (meal.unlock_type === 'start') return;
        const nextUnlocked = !isMarkedUnlocked(meal.id);
        setMealUnlocked(meal.id, nextUnlocked);
        if (!ch) return;
        if (nextUnlocked && ch.status !== 'completed') {
          updateChallenge.mutate({ challengeId: ch.id, status: 'completed', currentRarity: 1, completedAt: new Date().toISOString() });
        } else if (!nextUnlocked && ch.status === 'completed') {
          updateChallenge.mutate({ challengeId: ch.id, status: 'crafting', currentRarity: 0, completedAt: null });
        }
      }}
      challengeButton={!active && isUnlocked(meal) ? null : (
        <SendToChallengesButton
          userId={user?.id}
          challenge={active}
          itemName={`Unlock ${meal.name}`}
          onAdd={async () => {
            if (!user) return null;
            const res = await addMealChallenge.mutateAsync({ userId: user.id, mealId: meal.id, mealName: meal.name, pieceImage: meal.icon });
            return res.challenge;
          }}
          onRemove={active ? () => deleteChallenge.mutateAsync(active.id) : undefined}
          onRequireLogin={requireLogin}
          label={t('Challenge')}
          trackedLabel="In Challenges"
        />
      )}
    />
  );
}
