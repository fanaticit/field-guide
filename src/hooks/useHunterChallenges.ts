// ─────────────────────────────────────────────────────────────
// useHunterChallenges — React Query hooks for the personal
// Hunter's Challenge tracker.
//
// Supports both Armour Piece & Weapon challenges. Status evolves in-place:
//   crafting → upgrading → completed / abandoned
// ─────────────────────────────────────────────────────────────
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { supabase } from '../lib/supabase';
import { ADVENTURER_MAX_INSIGHT, adventurerInsightLabel } from '../data/schemas/adventurer';
import { WEAPON_FORGE_MATERIALS } from '../data/core/gear-materials';
import { msg } from '../i18n/translate';

// ── Types ────────────────────────────────────────────────────

export type ChallengeStatus = 'crafting' | 'upgrading' | 'completed' | 'abandoned';
export type ChallengeType   = 'armour_piece' | 'weapon' | 'visage_set' | 'visage_roll' | 'adventurer' | 'buddy' | 'full_build' | 'monster' | 'meal';

export interface HunterChallenge {
  id:               string;
  /** 1 for the first copy of a weapon / armour piece, 2+ for extra copies (one per project, say) */
  copy_number?:     number;
  user_id:          string;
  challenge_type:   ChallengeType;
  game:             string;

  // Armour-specific (denormalised for quick reads)
  armour_piece_id:  string | null;
  monster_id:       string | null;
  armour_slot:      string | null;
  set_variant:      string | null;
  set_name:         string | null;
  piece_image:      string | null;
  set_icon:         string | null;
  monster_name:     string | null;

  // Weapon-specific
  weapon_id:        string | null;
  weapon_type_id:   string | null;
  element_type:     string | null;
  special_skill:    string | null;

  // Visage-specific
  visage_id:        string | null;
  ink_type:         string | null;

  // Visage roll: a new Superior copy of an owned card with the wanted base effects
  roll_visage_id?:  string | null;
  roll_effects?:    string[] | null;
  /** Set roll: every card of the group shares this id and is completed together */
  roll_group_id?:   string | null;
  roll_group_label?: string | null;

  // Adventurer-specific
  adventurer_id:    string | null;

  // Buddy-specific
  buddy_id:         string | null;

  // Meal-specific (recipe to unlock)
  meal_id?:         string | null;

  // Rarity progression (supports up to max 16 for gear, 4 for visages, 1 for recruits)
  craft_rarity:     number;
  current_rarity:   number;
  max_rarity:       number;

  // Status
  status:           ChallengeStatus;
  completed_at:     string | null;

  // Tracking details
  missing_material: string | null;
  missing_material_activity: string | null;

  // Meta
  sort_order:       number;
  notes:            string | null;
  created_at:       string;
  updated_at:       string;
}

export interface AddArmourChallengePayload {
  userId:          string;
  game:            string;
  armourPieceId:   string;
  monsterId:       string | null;
  armourSlot:      string;
  setVariant:      string;
  setName:         string | null;
  pieceImage:      string | null;
  setIcon:         string | null;
  monsterName:     string | null;
  craftRarity:     number;  // default 1
  maxRarity?:      number;  // default 16
}

export interface AddWeaponChallengePayload {
  userId:          string;
  game:            string;
  weaponId:        string;
  weaponName:      string;
  weaponTypeId:    string;
  monsterId:       string | null;
  monsterName:     string | null;
  elementType?:    string | null;
  specialSkill?:   string | null;
  pieceImage:      string | null;
  setIcon:         string | null;
  craftRarity?:    number;  // default 1
  maxRarity?:      number;  // default 16
}

export interface AddVisageChallengePayload {
  userId:          string;
  game?:           string;
  visageId:        string;
  visageName:      string;
  inkType:         string;
  monsterId?:      string | null;
  monsterName?:    string | null;
  pieceImage?:     string | null;
  setIcon?:        string | null;
  currentRarity?:  number;  // 0 = unowned, 1 = fine, 2 = rare, 3 = epic, 4 = superior
  craftRarity?:    number;  // default 1
  maxRarity?:      number;  // default 4
}

export interface AddAdventurerChallengePayload {
  userId:          string;
  game?:           string;
  adventurerId:    string;
  adventurerName:  string;
  pieceImage?:     string | null;
  role?:           string | null;
  element?:        string | null;
  notes?:          string | null;
  /** Current insight level of the adventurer: 0 = not recruited yet. */
  currentInsight?: number;
  /** Goal: 1 = just recruit, 2-7 = reach that insight level (7 = Max). */
  targetInsight?:  number;
}

export interface AddBuddyChallengePayload {
  userId:          string;
  game?:           string;
  buddyId:         string;
  buddyName:       string;
  pieceImage?:     string | null;
  tier?:           string | null;
  role?:           string | null;
  notes?:          string | null;
  /** Current tier level of the buddy: -1 = not collected/owned, 0 = Tier 0, 1 = Tier 1, 2 = Tier 2 (Max). */
  currentTierLevel?: number;
  /** Goal: 1 = just recruit (Tier 0+), 2 = Tier 1, 3 = Tier 2 (Max). */
  targetTierLevel?:  number;
}

export interface AddMonsterChallengePayload {
  userId:          string;
  game?:           string;
  monsterId:       string;
  monsterName:     string;
  pieceImage?:     string | null;
  setIcon?:        string | null;
  notes?:          string | null;
  completed?:      boolean;
}

export interface AddMealChallengePayload {
  userId:          string;
  game?:           string;
  mealId:          string;
  mealName:        string;
  pieceImage?:     string | null;
  notes?:          string | null;
  /** Already unlocked: the challenge is created as completed */
  completed?:      boolean;
}

export interface AddVisageRollChallengePayload {
  userId:          string;
  game?:           string;
  visageId:        string;
  visageName:      string;
  inkType:         string;
  /** Wanted base effect per slot, e.g. ['Affinity', 'Affinity'] */
  effects:         string[];
  monsterId?:      string | null;
  pieceImage?:     string | null;
}

export const VISAGE_RARITY_INDEX: Record<string, number> = {
  fine: 1,
  rare: 2,
  epic: 3,
  superior: 4,
};

export const VISAGE_RARITIES_BY_INDEX: Record<number, string> = {
  1: 'fine',
  2: 'rare',
  3: 'epic',
  4: 'superior',
};

export interface UpdateChallengeStatusPayload {
  challengeId:    string;
  status:         ChallengeStatus;
  currentRarity?: number;
  craftRarity?:   number;
  maxRarity?:     number;
  completedAt?:   string | null;
}

// ── Query Key ────────────────────────────────────────────────

export const HUNTER_CHALLENGES_KEY = 'hunter-challenges';

// ── useHunterChallenges ───────────────────────────────────────

export function useHunterChallenges(userId: string | null | undefined) {
  return useQuery({
    queryKey: [HUNTER_CHALLENGES_KEY, userId],
    enabled: !!userId,
    queryFn: async () => {
      const { data, error } = await supabase
        .from('hunter_challenges')
        .select('*')
        .eq('user_id', userId!)
        .order('status', { ascending: true })       // crafting first
        .order('created_at', { ascending: true });

      if (error) throw error;
      return (data ?? []) as HunterChallenge[];
    },
    staleTime: 1000 * 60 * 2,
    refetchOnWindowFocus: false,
  });
}

// ── useAddArmourChallenge ─────────────────────────────────────

export function useAddArmourChallenge() {
  const qc = useQueryClient();

  return useMutation({
    mutationFn: async (payload: AddArmourChallengePayload) => {
      // First check if an active challenge already exists for this piece
      const { data: existing } = await supabase
        .from('hunter_challenges')
        .select('id, status, created_at')
        .eq('user_id', payload.userId)
        .eq('armour_piece_id', payload.armourPieceId)
        .in('status', ['crafting', 'upgrading'])
        .order('created_at', { ascending: true }) // the first copy, when there are several
        .limit(1)
        .maybeSingle();

      if (existing) {
        return { challenge: existing as unknown as HunterChallenge, wasAlreadyTracked: true };
      }

      const row = {
        user_id:         payload.userId,
        challenge_type:  'armour_piece' as const,
        game:            payload.game,
        armour_piece_id: payload.armourPieceId,
        monster_id:      payload.monsterId,
        armour_slot:     payload.armourSlot,
        set_variant:     payload.setVariant,
        set_name:        payload.setName,
        piece_image:     payload.pieceImage,
        set_icon:        payload.setIcon,
        monster_name:    payload.monsterName,
        craft_rarity:    payload.craftRarity ?? 1,
        current_rarity:  0,
        max_rarity:      payload.maxRarity ?? 16,
        status:          'crafting' as const,
      };

      const { data, error } = await supabase
        .from('hunter_challenges')
        .insert(row)
        .select()
        .single();

      if (error) throw error;
      return { challenge: data as HunterChallenge, wasAlreadyTracked: false };
    },

    onSuccess: (_data, variables) => {
      qc.invalidateQueries({ queryKey: [HUNTER_CHALLENGES_KEY, variables.userId] });
    },
  });
}

// ── useAddWeaponChallenge ─────────────────────────────────────

export function useAddWeaponChallenge() {
  const qc = useQueryClient();

  return useMutation({
    mutationFn: async (payload: AddWeaponChallengePayload) => {
      // First check if an active challenge already exists for this weapon
      const { data: existing } = await supabase
        .from('hunter_challenges')
        .select('id, status, created_at')
        .eq('user_id', payload.userId)
        .eq('weapon_id', payload.weaponId)
        .in('status', ['crafting', 'upgrading'])
        .order('created_at', { ascending: true }) // the first copy, when there are several
        .limit(1)
        .maybeSingle();

      if (existing) {
        return { challenge: existing as unknown as HunterChallenge, wasAlreadyTracked: true };
      }

      const row = {
        user_id:         payload.userId,
        challenge_type:  'weapon' as const,
        game:            payload.game,
        weapon_id:       payload.weaponId,
        weapon_type_id:  payload.weaponTypeId,
        monster_id:      payload.monsterId,
        set_name:        payload.weaponName,
        piece_image:     payload.pieceImage,
        set_icon:        payload.setIcon,
        monster_name:    payload.monsterName,
        element_type:    payload.elementType ?? null,
        special_skill:   payload.specialSkill ?? null,
        craft_rarity:    payload.craftRarity ?? 1,
        current_rarity:  0,
        max_rarity:      payload.maxRarity ?? 16,
        status:          'crafting' as const,
      };

      const { data, error } = await supabase
        .from('hunter_challenges')
        .insert(row)
        .select()
        .single();

      if (error) throw error;
      return { challenge: data as HunterChallenge, wasAlreadyTracked: false };
    },

    onSuccess: (_data, variables) => {
      qc.invalidateQueries({ queryKey: [HUNTER_CHALLENGES_KEY, variables.userId] });
    },
  });
}

// ── useAddVisageChallenge ─────────────────────────────────────

export function useAddVisageChallenge() {
  const qc = useQueryClient();

  return useMutation({
    mutationFn: async (payload: AddVisageChallengePayload) => {
      const normInk = (payload.inkType || 'flames').toLowerCase();
      // Check if an active challenge already exists for this visage & ink
      const { data: existing } = await supabase
        .from('hunter_challenges')
        .select('id, status, created_at')
        .eq('user_id', payload.userId)
        .eq('visage_id', payload.visageId)
        .eq('ink_type', normInk)
        .in('status', ['crafting', 'upgrading'])
        .maybeSingle();

      if (existing) {
        return { challenge: existing as unknown as HunterChallenge, wasAlreadyTracked: true };
      }

      const curRarity = payload.currentRarity ?? 0;
      const maxR = payload.maxRarity ?? 4;
      const isComplete = curRarity >= maxR;
      const status: ChallengeStatus = isComplete ? 'completed' : curRarity > 0 ? 'upgrading' : 'crafting';

      const row = {
        user_id:         payload.userId,
        challenge_type:  'visage_set' as const,
        game:            payload.game || 'mho',
        visage_id:       payload.visageId,
        ink_type:        normInk,
        monster_id:      payload.monsterId || null,
        set_name:        payload.visageName,
        piece_image:     payload.pieceImage,
        set_icon:        payload.setIcon || payload.pieceImage,
        monster_name:    payload.monsterName || payload.visageName,
        craft_rarity:    payload.craftRarity ?? 1,
        current_rarity:  curRarity,
        max_rarity:      maxR,
        status,
        completed_at:    isComplete ? new Date().toISOString() : null,
      };

      const { data, error } = await supabase
        .from('hunter_challenges')
        .insert(row)
        .select()
        .single();

      if (error) throw error;
      return { challenge: data as HunterChallenge, wasAlreadyTracked: false };
    },

    onSuccess: (_data, variables) => {
      qc.invalidateQueries({ queryKey: [HUNTER_CHALLENGES_KEY, variables.userId] });
    },
  });
}

// ── Visage roll challenges ────────────────────────────────────
// Looking for a new Superior copy of a card the hunter already owns, with the base
// effects they want (e.g. Radiant Odogaron with 2× Affinity).

/** True for a "roll a better Superior copy" challenge. */
export function isVisageRollChallenge(c: Pick<HunterChallenge, 'challenge_type' | 'roll_visage_id'>): boolean {
  return c.challenge_type === 'visage_roll' || Boolean(c.roll_visage_id);
}

/** The open roll challenge for a card + ink, if there is one. */
export function getVisageRollChallenge(
  challenges: HunterChallenge[],
  visageId: string,
  inkType?: string,
): HunterChallenge | undefined {
  const normInk = (inkType || '').toLowerCase();
  return challenges.find(
    (c) =>
      isVisageRollChallenge(c) &&
      c.roll_visage_id === visageId &&
      (!normInk || (c.ink_type || '').toLowerCase() === normInk) &&
      isChallengeOpen(c),
  );
}

export function useAddVisageRollChallenge() {
  const qc = useQueryClient();

  return useMutation({
    mutationFn: async (payload: AddVisageRollChallengePayload) => {
      const normInk = (payload.inkType || 'flames').toLowerCase();
      const { data: existing } = await supabase
        .from('hunter_challenges')
        .select('*')
        .eq('user_id', payload.userId)
        .eq('roll_visage_id', payload.visageId)
        .eq('ink_type', normInk)
        .in('status', ['crafting', 'upgrading'])
        .maybeSingle();

      // Already looking for this card: just change the wanted effects
      if (existing) {
        const { data, error } = await supabase
          .from('hunter_challenges')
          .update({ roll_effects: payload.effects })
          .eq('id', existing.id)
          .select()
          .single();
        if (error) throw error;
        return { challenge: data as HunterChallenge, wasAlreadyTracked: true };
      }

      const row = {
        user_id:         payload.userId,
        challenge_type:  'visage_roll' as const,
        game:            payload.game || 'mho',
        roll_visage_id:  payload.visageId,
        roll_effects:    payload.effects,
        ink_type:        normInk,
        monster_id:      payload.monsterId || null,
        set_name:        payload.visageName,
        piece_image:     payload.pieceImage ?? null,
        set_icon:        payload.pieceImage ?? null,
        monster_name:    payload.visageName,
        craft_rarity:    1,
        current_rarity:  0,
        max_rarity:      1,
        status:          'crafting' as const,
      };

      const { data, error } = await supabase
        .from('hunter_challenges')
        .insert(row)
        .select()
        .single();

      if (error) throw error;
      return { challenge: data as HunterChallenge, wasAlreadyTracked: false };
    },

    onSuccess: (_data, variables) => {
      qc.invalidateQueries({ queryKey: [HUNTER_CHALLENGES_KEY, variables.userId] });
    },
  });
}

export interface AddVisageRollChallengesPayload {
  userId:   string;
  game?:    string;
  inkType:  string;
  /** Wanted base effects, the same for every card */
  effects:  string[];
  /** What the group covers, e.g. "Ink of Water · 4-point cards" */
  groupLabel: string;
  cards:    Array<{ visageId: string; visageName: string; monsterId?: string | null; pieceImage?: string | null }>;
}

/**
 * One roll challenge per card for an ink set (or part of one): cards already being
 * rolled in that ink get the new effects, the rest get a new challenge.
 */
export function useAddVisageRollChallenges() {
  const qc = useQueryClient();

  return useMutation({
    mutationFn: async (payload: AddVisageRollChallengesPayload) => {
      const normInk = (payload.inkType || 'flames').toLowerCase();
      const ids = [...new Set(payload.cards.map((c) => c.visageId))];
      if (ids.length === 0) return { challenges: [] as HunterChallenge[], groupId: null, added: 0, updated: 0 };

      const { data: existing, error: readError } = await supabase
        .from('hunter_challenges')
        .select('*')
        .eq('user_id', payload.userId)
        .eq('ink_type', normInk)
        .in('roll_visage_id', ids)
        .in('status', ['crafting', 'upgrading']);
      if (readError) throw readError;

      // One group: shown as a single challenge, completed together
      const groupId = crypto.randomUUID();
      const group = { roll_group_id: groupId, roll_group_label: payload.groupLabel };

      const open = (existing ?? []) as HunterChallenge[];
      const openIds = new Set(open.map((c) => c.roll_visage_id));
      let updated: HunterChallenge[] = [];
      if (open.length) {
        const { data, error } = await supabase
          .from('hunter_challenges')
          .update({ roll_effects: payload.effects, ...group })
          .in('id', open.map((c) => c.id))
          .select();
        if (error) throw error;
        updated = (data ?? []) as HunterChallenge[];
      }

      const seen = new Set<string>();
      const rows = payload.cards
        .filter((c) => !openIds.has(c.visageId) && !seen.has(c.visageId) && seen.add(c.visageId))
        .map((c) => ({
          user_id:         payload.userId,
          challenge_type:  'visage_roll' as const,
          game:            payload.game || 'mho',
          roll_visage_id:  c.visageId,
          roll_effects:    payload.effects,
          ...group,
          ink_type:        normInk,
          monster_id:      c.monsterId || null,
          set_name:        c.visageName,
          piece_image:     c.pieceImage ?? null,
          set_icon:        c.pieceImage ?? null,
          monster_name:    c.visageName,
          craft_rarity:    1,
          current_rarity:  0,
          max_rarity:      1,
          status:          'crafting' as const,
        }));
      let inserted: HunterChallenge[] = [];
      if (rows.length) {
        const { data, error } = await supabase.from('hunter_challenges').insert(rows).select();
        if (error) throw error;
        inserted = (data ?? []) as HunterChallenge[];
      }
      return { challenges: [...updated, ...inserted], groupId, added: inserted.length, updated: updated.length };
    },

    onSettled: () => {
      qc.invalidateQueries({ queryKey: [HUNTER_CHALLENGES_KEY] });
    },
  });
}

/** Change the base effects an open roll challenge is looking for. */
export function useUpdateVisageRollEffects() {
  const qc = useQueryClient();

  return useMutation({
    mutationFn: async ({ challengeId, groupId, effects }: { challengeId: string; groupId?: string | null; effects: string[] }) => {
      // A set roll changes for every card of the group
      const q = supabase.from('hunter_challenges').update({ roll_effects: effects });
      const { data, error } = await (groupId ? q.eq('roll_group_id', groupId) : q.eq('id', challengeId)).select();
      if (error) throw error;
      return ((data ?? []) as HunterChallenge[]).find((c) => c.id === challengeId) ?? (data?.[0] as HunterChallenge);
    },
    onSettled: () => {
      qc.invalidateQueries({ queryKey: [HUNTER_CHALLENGES_KEY] });
    },
  });
}

// ── useAddAdventurerChallenge ─────────────────────────────────

export function useAddAdventurerChallenge() {
  const qc = useQueryClient();

  return useMutation({
    mutationFn: async (payload: AddAdventurerChallengePayload) => {
      const { data: existing } = await supabase
        .from('hunter_challenges')
        .select('id, status, created_at')
        .eq('user_id', payload.userId)
        .eq('adventurer_id', payload.adventurerId)
        .maybeSingle();

      if (existing && (existing.status === 'crafting' || existing.status === 'upgrading')) {
        return { challenge: existing as unknown as HunterChallenge, wasAlreadyTracked: true };
      }

      const curInsight = Math.max(0, Math.min(ADVENTURER_MAX_INSIGHT, payload.currentInsight ?? 0));
      const target = Math.max(1, Math.min(ADVENTURER_MAX_INSIGHT, payload.targetInsight ?? 1));
      const isComplete = curInsight >= target;
      const status: ChallengeStatus = isComplete ? 'completed' : curInsight > 0 ? 'upgrading' : 'crafting';

      const row = {
        user_id:         payload.userId,
        challenge_type:  'adventurer' as const,
        game:            payload.game || 'mho',
        adventurer_id:   payload.adventurerId,
        set_name:        payload.adventurerName,
        piece_image:     payload.pieceImage,
        set_icon:        payload.pieceImage,
        monster_name:    payload.adventurerName,
        craft_rarity:    1,
        current_rarity:  curInsight,
        max_rarity:      target,
        status,
        completed_at:    isComplete ? new Date().toISOString() : null,
        notes:           payload.notes || null,
      };

      // One row per user + adventurer (unique index), so a finished or abandoned goal is reused
      const query = existing
        ? supabase.from('hunter_challenges').update(row).eq('id', existing.id)
        : supabase.from('hunter_challenges').insert(row);

      const { data, error } = await query.select().single();

      if (error) throw error;
      return { challenge: data as HunterChallenge, wasAlreadyTracked: false };
    },

    onSuccess: (_data, variables) => {
      qc.invalidateQueries({ queryKey: [HUNTER_CHALLENGES_KEY, variables.userId] });
    },
  });
}

// ── useAddBuddyChallenge ──────────────────────────────────────

export function useAddBuddyChallenge() {
  const qc = useQueryClient();

  return useMutation({
    mutationFn: async (payload: AddBuddyChallengePayload) => {
      // Check if an existing challenge exists for this buddy
      const { data: existing } = await supabase
        .from('hunter_challenges')
        .select('id, status, created_at')
        .eq('user_id', payload.userId)
        .eq('buddy_id', payload.buddyId)
        .maybeSingle();

      if (existing && (existing.status === 'crafting' || existing.status === 'upgrading')) {
        return { challenge: existing as unknown as HunterChallenge, wasAlreadyTracked: true };
      }

      // Convert buddy tier level (-1 = unowned, 0 = Tier 0, 1 = Tier 1, 2 = Tier 2) to challenge current_rarity (0..3)
      const curTierLevel = payload.currentTierLevel ?? -1;
      const curRarity = curTierLevel >= 0 ? Math.min(3, curTierLevel + 1) : 0;
      // targetTierLevel: 1 = recruit (Tier 0+), 2 = Tier 1, 3 = Tier 2 (Max)
      const target = Math.max(1, Math.min(3, payload.targetTierLevel ?? 1));
      const isComplete = curRarity >= target;
      const status: ChallengeStatus = isComplete ? 'completed' : curRarity > 0 ? 'upgrading' : 'crafting';

      const row = {
        user_id:         payload.userId,
        challenge_type:  'buddy' as const,
        game:            payload.game || 'mho',
        buddy_id:        payload.buddyId,
        set_name:        payload.buddyName,
        piece_image:     payload.pieceImage,
        set_icon:        payload.pieceImage,
        monster_name:    payload.buddyName,
        craft_rarity:    1,
        current_rarity:  curRarity,
        max_rarity:      target,
        status,
        completed_at:    isComplete ? new Date().toISOString() : null,
        notes:           payload.notes || null,
      };

      const query = existing
        ? supabase.from('hunter_challenges').update(row).eq('id', existing.id)
        : supabase.from('hunter_challenges').insert(row);

      const { data, error } = await query.select().single();

      if (error) throw error;
      return { challenge: data as HunterChallenge, wasAlreadyTracked: false };
    },

    onSuccess: (_data, variables) => {
      qc.invalidateQueries({ queryKey: [HUNTER_CHALLENGES_KEY, variables.userId] });
    },
  });
}

// ── useAddMonsterChallenge ────────────────────────────────────

export function useAddMonsterChallenge() {
  const qc = useQueryClient();

  return useMutation({
    mutationFn: async (payload: AddMonsterChallengePayload) => {
      let query = supabase
        .from('hunter_challenges')
        .select('id, status, created_at, notes')
        .eq('user_id', payload.userId)
        .eq('challenge_type', 'monster')
        .eq('monster_id', payload.monsterId);

      if (payload.notes) {
        query = query.eq('notes', payload.notes);
      }

      const { data: existingList } = await query;
      const existing = existingList?.[0];

      if (existing && (existing.status === 'crafting' || existing.status === 'upgrading')) {
        return { challenge: existing as unknown as HunterChallenge, wasAlreadyTracked: true };
      }

      const isComplete = Boolean(payload.completed);
      const row = {
        user_id:         payload.userId,
        challenge_type:  'monster' as const,
        game:            payload.game || 'mho',
        monster_id:      payload.monsterId,
        set_name:        payload.monsterName,
        piece_image:     payload.pieceImage,
        set_icon:        payload.setIcon || payload.pieceImage,
        monster_name:    payload.monsterName,
        craft_rarity:    1,
        current_rarity:  isComplete ? 1 : 0,
        max_rarity:      1,
        status:          (isComplete ? 'completed' : 'crafting') as ChallengeStatus,
        completed_at:    isComplete ? new Date().toISOString() : null,
        notes:           payload.notes || null,
      };

      const res = existing
        ? await supabase.from('hunter_challenges').update(row).eq('id', existing.id).select().single()
        : await supabase.from('hunter_challenges').insert(row).select().single();

      if (res.error) throw res.error;
      return { challenge: res.data as HunterChallenge, wasAlreadyTracked: false };
    },

    onSuccess: (_data, variables) => {
      qc.invalidateQueries({ queryKey: [HUNTER_CHALLENGES_KEY, variables.userId] });
    },
  });
}

// ── useAddMealChallenge ───────────────────────────────────────
// A meal goal is a single step: unlock the recipe (0 → 1).

export function useAddMealChallenge() {
  const qc = useQueryClient();

  return useMutation({
    mutationFn: async (payload: AddMealChallengePayload) => {
      const { data: existingList } = await supabase
        .from('hunter_challenges')
        .select('id, status, created_at')
        .eq('user_id', payload.userId)
        .eq('meal_id', payload.mealId);
      const existing = existingList?.[0];

      if (existing && (existing.status === 'crafting' || existing.status === 'upgrading')) {
        return { challenge: existing as unknown as HunterChallenge, wasAlreadyTracked: true };
      }

      const isComplete = Boolean(payload.completed);
      const row = {
        user_id:         payload.userId,
        challenge_type:  'meal' as const,
        game:            payload.game || 'mho',
        meal_id:         payload.mealId,
        set_name:        payload.mealName,
        piece_image:     payload.pieceImage ?? null,
        set_icon:        payload.pieceImage ?? null,
        monster_name:    payload.mealName,
        craft_rarity:    1,
        current_rarity:  isComplete ? 1 : 0,
        max_rarity:      1,
        status:          (isComplete ? 'completed' : 'crafting') as ChallengeStatus,
        completed_at:    isComplete ? new Date().toISOString() : null,
        notes:           payload.notes || null,
      };

      const res = existing
        ? await supabase.from('hunter_challenges').update(row).eq('id', existing.id).select().single()
        : await supabase.from('hunter_challenges').insert(row).select().single();

      if (res.error) throw res.error;
      return { challenge: res.data as HunterChallenge, wasAlreadyTracked: false };
    },

    onSuccess: (_data, variables) => {
      qc.invalidateQueries({ queryKey: [HUNTER_CHALLENGES_KEY, variables.userId] });
    },
  });
}

/** Get the open (not abandoned) challenge for a meal, if one exists */
export function getMealChallenge(challenges: HunterChallenge[], mealId: string): HunterChallenge | undefined {
  return challenges.find((c) => c.meal_id === mealId && c.status !== 'abandoned');
}

/** Highest rarity / level a challenge can reach: adventurer insight goal, 1-3 for buddy tier goals, 1 for monsters, 1-4 for visages. */
export function challengeMaxRarity(c: HunterChallenge): number {
  if (c.challenge_type === 'adventurer' || c.adventurer_id) {
    return Math.min(ADVENTURER_MAX_INSIGHT, Math.max(1, c.max_rarity || 1));
  }
  if (c.challenge_type === 'buddy' || c.buddy_id) {
    return Math.min(3, Math.max(1, c.max_rarity || 1));
  }
  if (c.challenge_type === 'monster' || c.challenge_type === 'meal' || c.meal_id || isVisageRollChallenge(c)) return 1;
  // Visage goals are 1-4 (Fine → Superior); older rows without a goal aim for Superior
  if (c.challenge_type === 'visage_set' || c.visage_id) return Math.min(4, Math.max(1, c.max_rarity || 4));
  return c.max_rarity || 16;
}

// ── Challenge levels ──────────────────────────────────────────
// A challenge's level is current_rarity: 0 = not crafted / found / recruited yet, then the
// rarity (gear), card rarity (visage 1-4), insight (adventurer) or tier (buddy 1-3).

/** Every level the challenge can be set to, in order (gear starts at its craft rarity). */
export function challengeLevels(c: HunterChallenge): number[] {
  const maxR = challengeMaxRarity(c);
  const isGear = c.challenge_type === 'weapon' || c.challenge_type === 'armour_piece' || Boolean(c.weapon_id) || Boolean(c.armour_piece_id);
  const first = isGear ? Math.min(maxR, Math.max(1, c.craft_rarity || 1)) : 1;
  const levels = [0];
  for (let l = first; l <= maxR; l += 1) levels.push(l);
  // Keep a level the hunter already reached even if it is outside the goal
  const cur = c.current_rarity ?? 0;
  if (!levels.includes(cur)) levels.push(cur);
  return levels.sort((a, b) => a - b);
}

/** The level one step up / down from where the challenge is now (null at either end). */
export function stepChallengeLevel(c: HunterChallenge, dir: 1 | -1): number | null {
  const levels = challengeLevels(c);
  const i = levels.indexOf(c.current_rarity ?? 0);
  const next = levels[i + dir];
  return next === undefined ? null : next;
}

function levelUpdates(c: HunterChallenge, level: number) {
  const maxR = challengeMaxRarity(c);
  const status: ChallengeStatus = level >= maxR ? 'completed' : level > 0 ? 'upgrading' : 'crafting';
  return {
    current_rarity: level,
    status,
    completed_at: status === 'completed' ? c.completed_at ?? new Date().toISOString() : null,
  };
}

/** Keep the visage / adventurer / buddy collections in step with the challenge. */
async function syncChallengeCollections(challenge: HunterChallenge, level: number) {
  // Going back to "not owned" leaves the collection alone: the hunter may have owned it before
  if (level <= 0) return;
  const now = new Date().toISOString();
  if ((challenge.challenge_type === 'visage_set' || challenge.visage_id) && challenge.visage_id) {
    const rarityKey = VISAGE_RARITIES_BY_INDEX[level];
    if (rarityKey) {
      await supabase.from('user_visage_collection').upsert(
        { user_id: challenge.user_id, visage_id: challenge.visage_id, ink_type: (challenge.ink_type || 'flames').toLowerCase(), rarity: rarityKey, quantity: 1, updated_at: now },
        { onConflict: 'user_id,visage_id,ink_type' },
      );
    }
  }
  if ((challenge.challenge_type === 'adventurer' || challenge.adventurer_id) && challenge.adventurer_id) {
    await supabase.from('user_adventurer_collection').upsert(
      { user_id: challenge.user_id, adventurer_id: challenge.adventurer_id, insight_level: level, updated_at: now },
      { onConflict: 'user_id,adventurer_id' },
    );
  }
  if (challenge.meal_id) {
    await supabase.from('user_meal_collection').upsert(
      { user_id: challenge.user_id, meal_id: challenge.meal_id, updated_at: now },
      { onConflict: 'user_id,meal_id' },
    );
  }
  if ((challenge.challenge_type === 'buddy' || challenge.buddy_id) && challenge.buddy_id) {
    await supabase.from('user_buddy_collection').upsert(
      { user_id: challenge.user_id, buddy_id: challenge.buddy_id, tier_level: Math.max(0, Math.min(2, level - 1)), quantity: 1, updated_at: now },
      { onConflict: 'user_id,buddy_id' },
    );
  }
}

// ── useSetChallengeLevel ──────────────────────────────────────
// Moves a challenge to any level, up or down (e.g. undo an upgrade tapped by mistake).

export function useSetChallengeLevel() {
  const qc = useQueryClient();

  return useMutation({
    mutationFn: async ({ challenge, level }: { challenge: HunterChallenge; level: number }) => {
      // A set roll moves as one: finding the roll on any card completes the whole group
      if (challenge.roll_group_id) {
        const { data, error } = await supabase
          .from('hunter_challenges')
          .update(levelUpdates(challenge, level))
          .eq('roll_group_id', challenge.roll_group_id)
          .neq('status', 'abandoned')
          .select();
        if (error) throw error;
        return ((data ?? []) as HunterChallenge[]).find((c) => c.id === challenge.id) ?? challenge;
      }
      const { data, error } = await supabase
        .from('hunter_challenges')
        .update(levelUpdates(challenge, level))
        .eq('id', challenge.id)
        .select()
        .single();
      if (error) throw error;
      await syncChallengeCollections(challenge, level);
      return data as HunterChallenge;
    },

    onMutate: async ({ challenge, level }) => {
      await qc.cancelQueries({ queryKey: [HUNTER_CHALLENGES_KEY] });
      const updates = levelUpdates(challenge, level);
      qc.setQueriesData(
        { queryKey: [HUNTER_CHALLENGES_KEY], exact: false },
        (old: unknown) => {
          if (!Array.isArray(old)) return old;
          const gid = challenge.roll_group_id;
          return (old as HunterChallenge[]).map((c) =>
            c.id === challenge.id || (gid && c.roll_group_id === gid && c.status !== 'abandoned') ? { ...c, ...updates } : c,
          );
        },
      );
    },

    onSettled: () => {
      qc.invalidateQueries({ queryKey: [HUNTER_CHALLENGES_KEY] });
      qc.invalidateQueries({ queryKey: ['user-visage-collection'] });
      qc.invalidateQueries({ queryKey: ['user-adventurer-collection'] });
      qc.invalidateQueries({ queryKey: ['user-buddy-collection'] });
      qc.invalidateQueries({ queryKey: ['user-meal-collection'] });
    },
  });
}

// ── useIncrementChallenge ─────────────────────────────────────
// One step up (craft, upgrade, find the next card, raise insight / tier).

export function useIncrementChallenge() {
  const setLevel = useSetChallengeLevel();
  return {
    ...setLevel,
    mutate: (challenge: HunterChallenge) => {
      const next = stepChallengeLevel(challenge, 1);
      if (next !== null) setLevel.mutate({ challenge, level: next });
    },
    mutateAsync: async (challenge: HunterChallenge) => {
      const next = stepChallengeLevel(challenge, 1);
      return next === null ? challenge : setLevel.mutateAsync({ challenge, level: next });
    },
  };
}

/** The update that moves a challenge to a new goal (max_rarity), keeping its progress. */
export function challengeGoalUpdate(challenge: HunterChallenge, goal: number) {
  const cur = challenge.current_rarity ?? 0;
  const done = cur >= goal;
  return {
    challengeId: challenge.id,
    maxRarity: goal,
    status: (done ? 'completed' : cur > 0 ? 'upgrading' : 'crafting') as ChallengeStatus,
    completedAt: done ? challenge.completed_at ?? new Date().toISOString() : null,
  };
}

/** True while a challenge is still being worked on (not finished or dropped). */
export function isChallengeOpen(c: HunterChallenge | null | undefined): c is HunterChallenge {
  return Boolean(c && (c.status === 'crafting' || c.status === 'upgrading'));
}

// ── useUpdateChallengeStatus ──────────────────────────────────

export function useUpdateChallengeStatus() {
  const qc = useQueryClient();

  return useMutation({
    mutationFn: async ({
      challengeId,
      status,
      currentRarity,
      craftRarity,
      maxRarity,
      completedAt,
    }: UpdateChallengeStatusPayload) => {
      const updates: Record<string, unknown> = { status };
      if (currentRarity !== undefined) updates.current_rarity = currentRarity;
      if (craftRarity !== undefined)   updates.craft_rarity   = craftRarity;
      if (maxRarity !== undefined)     updates.max_rarity     = maxRarity;
      if (completedAt !== undefined)   updates.completed_at   = completedAt;

      const { data, error } = await supabase
        .from('hunter_challenges')
        .update(updates)
        .eq('id', challengeId)
        .select()
        .single();

      if (error) throw error;
      return data as HunterChallenge;
    },

    onMutate: async ({ challengeId, status, currentRarity, craftRarity, maxRarity, completedAt }) => {
      await qc.cancelQueries({ queryKey: [HUNTER_CHALLENGES_KEY] });

      qc.setQueriesData(
        { queryKey: [HUNTER_CHALLENGES_KEY], exact: false },
        (old: unknown) => {
          if (!Array.isArray(old)) return old;
          return (old as HunterChallenge[]).map((c) =>
            c.id === challengeId
              ? {
                  ...c,
                  status,
                  current_rarity: currentRarity !== undefined ? currentRarity : c.current_rarity,
                  craft_rarity:   craftRarity   !== undefined ? craftRarity   : c.craft_rarity,
                  max_rarity:     maxRarity     !== undefined ? maxRarity     : c.max_rarity,
                  completed_at:   completedAt   !== undefined ? completedAt   : c.completed_at,
                }
              : c,
          );
        },
      );
    },

    onSettled: () => {
      qc.invalidateQueries({ queryKey: [HUNTER_CHALLENGES_KEY] });
    },
  });
}

// ── useUpdateChallengeMaterial ────────────────────────────────
// Updates the missing_material and missing_material_activity fields

export function useUpdateChallengeMaterial() {
  const qc = useQueryClient();

  return useMutation({
    mutationFn: async (payload: { id: string; material: string | null; activity: string | null }) => {
      const { data, error } = await supabase
        .from('hunter_challenges')
        .update({
          missing_material: payload.material,
          missing_material_activity: payload.activity,
        })
        .eq('id', payload.id)
        .select()
        .single();

      if (error) throw error;
      return data as HunterChallenge;
    },

    onMutate: async (payload) => {
      await qc.cancelQueries({ queryKey: [HUNTER_CHALLENGES_KEY] });
      qc.setQueriesData(
        { queryKey: [HUNTER_CHALLENGES_KEY], exact: false },
        (old: unknown) => {
          if (!Array.isArray(old)) return old;
          return (old as HunterChallenge[]).map((c) =>
            c.id === payload.id
              ? {
                  ...c,
                  missing_material: payload.material,
                  missing_material_activity: payload.activity,
                }
              : c,
          );
        },
      );
    },

    onSettled: () => {
      qc.invalidateQueries({ queryKey: [HUNTER_CHALLENGES_KEY] });
    },
  });
}

// ── useDeleteChallenge ────────────────────────────────────────

export function useDeleteChallenge() {
  const qc = useQueryClient();

  return useMutation({
    mutationFn: async (challengeId: string) => {
      const { error } = await supabase
        .from('hunter_challenges')
        .delete()
        .eq('id', challengeId);

      if (error) throw error;
    },

    onMutate: async (challengeId) => {
      await qc.cancelQueries({ queryKey: [HUNTER_CHALLENGES_KEY] });
      qc.setQueriesData(
        { queryKey: [HUNTER_CHALLENGES_KEY], exact: false },
        (old: unknown) => {
          if (!Array.isArray(old)) return old;
          return (old as HunterChallenge[]).filter((c) => c.id !== challengeId);
        },
      );
    },

    onSettled: () => {
      qc.invalidateQueries({ queryKey: [HUNTER_CHALLENGES_KEY] });
    },
  });
}

/** Remove every card of a set roll group. */
export function useDeleteRollGroup() {
  const qc = useQueryClient();

  return useMutation({
    mutationFn: async (groupId: string) => {
      const { error } = await supabase.from('hunter_challenges').delete().eq('roll_group_id', groupId);
      if (error) throw error;
    },
    onMutate: async (groupId) => {
      await qc.cancelQueries({ queryKey: [HUNTER_CHALLENGES_KEY] });
      qc.setQueriesData(
        { queryKey: [HUNTER_CHALLENGES_KEY], exact: false },
        (old: unknown) => (Array.isArray(old) ? (old as HunterChallenge[]).filter((c) => c.roll_group_id !== groupId) : old),
      );
    },
    onSettled: () => {
      qc.invalidateQueries({ queryKey: [HUNTER_CHALLENGES_KEY] });
    },
  });
}

/**
 * Show each set roll group once: keeps the first challenge of every group (in list order)
 * and drops the other cards of that group.
 */
export function collapseRollGroups<T extends Pick<HunterChallenge, 'roll_group_id'>>(list: T[]): T[] {
  const seen = new Set<string>();
  return list.filter((c) => {
    if (!c.roll_group_id) return true;
    if (seen.has(c.roll_group_id)) return false;
    seen.add(c.roll_group_id);
    return true;
  });
}

// ── Derived helpers ───────────────────────────────────────────

/** True if this armour piece is currently active in hunter's challenges */
export function isArmourPieceTracked(
  challenges: HunterChallenge[],
  armourPieceId: string,
): boolean {
  return challenges.some(
    (c) =>
      c.armour_piece_id === armourPieceId &&
      c.status !== 'abandoned',
  );
}

/** Get the challenge for an armour piece, if one exists */
export function getArmourPieceChallenge(
  challenges: HunterChallenge[],
  armourPieceId: string,
): HunterChallenge | undefined {
  return firstCopy(challenges.filter((c) => c.armour_piece_id === armourPieceId && c.status !== 'abandoned'));
}

/** True if this weapon is currently active in hunter's challenges */
export function isWeaponTracked(
  challenges: HunterChallenge[],
  weaponId: string,
): boolean {
  return challenges.some(
    (c) =>
      c.weapon_id === weaponId &&
      c.status !== 'abandoned',
  );
}

/** Get the challenge for a weapon, if one exists */
export function getWeaponChallenge(
  challenges: HunterChallenge[],
  weaponId: string,
): HunterChallenge | undefined {
  return firstCopy(challenges.filter((c) => c.weapon_id === weaponId && c.status !== 'abandoned'));
}

// ── Copies (a weapon / armour piece crafted more than once) ───

/** The lowest-numbered copy of a list of challenges for the same item. */
function firstCopy(list: HunterChallenge[]): HunterChallenge | undefined {
  return [...list].sort((a, b) => (a.copy_number ?? 1) - (b.copy_number ?? 1))[0];
}

/** True for challenge kinds that can have more than one copy. */
export function canHaveCopies(c: Pick<HunterChallenge, 'weapon_id' | 'armour_piece_id'>): boolean {
  return Boolean(c.weapon_id || c.armour_piece_id);
}

/** Every copy of the same weapon / armour piece as `c` (including `c`), lowest first. */
export function challengeCopies(challenges: HunterChallenge[], c: HunterChallenge): HunterChallenge[] {
  if (!canHaveCopies(c)) return [c];
  return challenges
    .filter((x) => x.status !== 'abandoned' && (c.armour_piece_id ? x.armour_piece_id === c.armour_piece_id : x.weapon_id === c.weapon_id))
    .sort((a, b) => (a.copy_number ?? 1) - (b.copy_number ?? 1));
}

/** "2nd", "3rd" … for a copy number. */
export function copyOrdinal(n: number): string {
  const s = ['th', 'st', 'nd', 'rd'];
  const v = n % 100;
  return `${n}${s[(v - 20) % 10] || s[v] || s[0]}`;
}

/**
 * Start another copy of the same weapon / armour piece as an existing challenge:
 * not crafted yet, its own progress. Returns the new challenge.
 */
export async function createChallengeCopy(sourceId: string, maxRarity?: number): Promise<HunterChallenge> {
  const { data: src, error } = await supabase.from('hunter_challenges').select('*').eq('id', sourceId).single();
  if (error) throw error;
  const source = src as HunterChallenge;
  if (!canHaveCopies(source)) throw new Error('Only weapons and armour pieces can have more than one copy.');
  const col = source.armour_piece_id ? 'armour_piece_id' : 'weapon_id';
  const { data: last } = await supabase.from('hunter_challenges')
    .select('copy_number')
    .eq('user_id', source.user_id)
    .eq(col, (source.armour_piece_id ?? source.weapon_id)!)
    .order('copy_number', { ascending: false })
    .limit(1)
    .maybeSingle();
  const { id: _id, created_at: _c, updated_at: _u, completed_at: _d, missing_material: _m, missing_material_activity: _a, ...rest } =
    source as HunterChallenge & { created_at?: string; updated_at?: string; missing_material?: string | null; missing_material_activity?: string | null };
  const { data, error: e2 } = await supabase.from('hunter_challenges').insert({
    ...rest,
    copy_number: ((last as { copy_number?: number } | null)?.copy_number ?? 1) + 1,
    current_rarity: 0,
    max_rarity: maxRarity ?? source.max_rarity,
    status: 'crafting',
    completed_at: null,
  }).select().single();
  if (e2) throw e2;
  return data as HunterChallenge;
}

/** True if this visage card is currently active in hunter's challenges */
export function isVisageTracked(
  challenges: HunterChallenge[],
  visageId: string,
  inkType?: string,
): boolean {
  const normInk = (inkType || '').toLowerCase();
  return challenges.some(
    (c) =>
      c.visage_id === visageId &&
      (!normInk || (c.ink_type || '').toLowerCase() === normInk) &&
      c.status !== 'abandoned',
  );
}

/** Get the challenge for a visage card, if one exists */
export function getVisageChallenge(
  challenges: HunterChallenge[],
  visageId: string,
  inkType?: string,
): HunterChallenge | undefined {
  const normInk = (inkType || '').toLowerCase();
  return challenges.find(
    (c) =>
      c.visage_id === visageId &&
      (!normInk || (c.ink_type || '').toLowerCase() === normInk) &&
      c.status !== 'abandoned',
  );
}

/** True if this adventurer is currently active in hunter's challenges */
export function isAdventurerTracked(
  challenges: HunterChallenge[],
  adventurerId: string,
): boolean {
  return challenges.some(
    (c) =>
      (c.adventurer_id === adventurerId || (c.challenge_type === 'adventurer' && c.set_name === adventurerId)) &&
      c.status !== 'abandoned',
  );
}

/** Get the challenge for an adventurer, if one exists */
export function getAdventurerChallenge(
  challenges: HunterChallenge[],
  adventurerId: string,
): HunterChallenge | undefined {
  return challenges.find(
    (c) =>
      (c.adventurer_id === adventurerId || (c.challenge_type === 'adventurer' && c.set_name === adventurerId)) &&
      c.status !== 'abandoned',
  );
}

/** True if this buddy is currently active in hunter's challenges */
export function isBuddyTracked(
  challenges: HunterChallenge[],
  buddyId: string,
): boolean {
  return challenges.some(
    (c) =>
      (c.buddy_id === buddyId || (c.challenge_type === 'buddy' && c.set_name === buddyId)) &&
      c.status !== 'abandoned',
  );
}

/** Get the challenge for a buddy, if one exists */
export function getBuddyChallenge(
  challenges: HunterChallenge[],
  buddyId: string,
): HunterChallenge | undefined {
  return challenges.find(
    (c) =>
      (c.buddy_id === buddyId || (c.challenge_type === 'buddy' && c.set_name === buddyId)) &&
      c.status !== 'abandoned',
  );
}

export interface MonsterLookup {
  id: string;
  name: string;
  icon?: string | null;
}

export interface WeaponLookup {
  id: string;
  monster_id?: string | null;
  name?: string;
  image?: string | null;
  series?: string | null;
}

/** Resolves the canonical monster ID for any challenge, resolving weapons and unlinked materials where needed */
export function getChallengeMonsterId(
  challenge: HunterChallenge,
  weaponsMap?: Map<string, WeaponLookup>,
  monstersMap?: Map<string, MonsterLookup>,
): string | null {
  // If explicitly stored on the challenge
  if (challenge.monster_id) return challenge.monster_id;

  // If it's a weapon challenge, look up weapon's monster_id
  if (challenge.weapon_id && weaponsMap) {
    const w = weaponsMap.get(challenge.weapon_id);
    if (w?.monster_id) return w.monster_id;
  }

  // If monster name is known and monstersMap is provided, look up by name
  if (challenge.monster_name && monstersMap) {
    const lower = challenge.monster_name.trim().toLowerCase();
    for (const m of monstersMap.values()) {
      if (m.name.toLowerCase() === lower) return m.id;
    }
  }

  // Check weapon forge materials if available
  if (challenge.weapon_id && monstersMap) {
    const mats = WEAPON_FORGE_MATERIALS[challenge.weapon_id] || [];
    for (const m of monstersMap.values()) {
      if (mats.some((mat) => mat.item.toLowerCase().includes(m.name.toLowerCase()))) {
        return m.id;
      }
    }
  }

  // Check weapon series or name for known monster
  if (monstersMap && challenge.weapon_id && weaponsMap) {
    const w = weaponsMap.get(challenge.weapon_id);
    const candidate = `${w?.series || ''} ${w?.name || ''}`.toLowerCase();
    for (const m of monstersMap.values()) {
      if (candidate.includes(m.name.toLowerCase())) {
        return m.id;
      }
    }
  }

  return null;
}

/** Resolves the display monster name for a challenge */
export function getChallengeMonsterName(
  challenge: HunterChallenge,
  weaponsMap?: Map<string, WeaponLookup>,
  monstersMap?: Map<string, MonsterLookup>,
): string | null {
  const monsterId = getChallengeMonsterId(challenge, weaponsMap, monstersMap);
  if (monsterId && monstersMap) {
    const m = monstersMap.get(monsterId);
    if (m?.name) return m.name;
  }
  if (challenge.monster_name) return challenge.monster_name;
  if (monsterId && monsterId !== '__general__') return monsterId.replace(/_/g, ' ');
  return null;
}

/** Resolves the monster icon for a challenge, guaranteeing weapon images are never used as monster icons */
export function getChallengeMonsterIcon(
  challenge: HunterChallenge,
  weaponsMap?: Map<string, WeaponLookup>,
  monstersMap?: Map<string, MonsterLookup>,
): string | null {
  const monsterId = getChallengeMonsterId(challenge, weaponsMap, monstersMap);
  if (monsterId && monstersMap) {
    const m = monstersMap.get(monsterId);
    if (m?.icon) return m.icon;
  }
  // If set_icon is present on the challenge and is NOT a weapon image
  if (challenge.set_icon && !challenge.set_icon.includes('/weapons/')) {
    return challenge.set_icon;
  }
  return null;
}

/** Group active challenges by monster for the Hunting Targets panel, grouping weapons under their respective monster */
export function groupChallengesByMonster(
  challenges: HunterChallenge[],
  weaponsMap?: Map<string, WeaponLookup>,
  monstersMap?: Map<string, MonsterLookup>,
): Map<string, { monsterName: string; setIcon: string | null; challenges: HunterChallenge[] }> {
  const map = new Map<string, { monsterName: string; setIcon: string | null; challenges: HunterChallenge[] }>();

  for (const c of challenges) {
    if (c.status === 'completed' || c.status === 'abandoned') continue;

    const monsterId = getChallengeMonsterId(c, weaponsMap, monstersMap);
    const monsterName = getChallengeMonsterName(c, weaponsMap, monstersMap);
    const monsterIcon = getChallengeMonsterIcon(c, weaponsMap, monstersMap);

    const key = monsterId ?? (monsterName || '__general__');
    const displayName = monsterName ?? (monsterId ? monsterId.replace(/_/g, ' ') : 'General / Material');

    if (!map.has(key)) {
      map.set(key, {
        monsterName: displayName,
        setIcon:     monsterIcon,
        challenges:  [],
      });
    } else {
      const group = map.get(key)!;
      // Upgrade placeholder/missing icon with the monster icon
      if (!group.setIcon && monsterIcon) {
        group.setIcon = monsterIcon;
      }
    }
    map.get(key)!.challenges.push(c);
  }

  return map;
}

/** Human-readable status label */
export function challengeStatusLabel(c: HunterChallenge): string {
  if (isVisageRollChallenge(c)) {
    if (c.status === 'completed') return 'Rolled';
    if (c.status === 'abandoned') return 'Abandoned';
    return 'Rolling';
  }

  const isVisage = c.challenge_type === 'visage_set' || Boolean(c.visage_id);
  if (isVisage) {
    if (c.status === 'crafting') return 'Find (Fine)';
    if (c.status === 'upgrading') {
      const nextR = c.current_rarity === 1 ? msg('Rare') : c.current_rarity === 2 ? msg('Epic') : msg('Superior');
      return `Find → ${nextR}`;
    }
    if (c.status === 'completed') {
      const reached = ['Fine', msg('Rare'), msg('Epic'), msg('Superior')][Math.min(4, Math.max(1, c.current_rarity || 4)) - 1];
      return `Found (${reached})`;
    }
    return 'Abandoned';
  }

  const isAdventurer = c.challenge_type === 'adventurer' || Boolean(c.adventurer_id);
  if (isAdventurer) {
    const target = challengeMaxRarity(c);
    if (target <= 1) return c.status === 'completed' ? 'Recruited' : 'Recruit';
    if (c.status === 'completed') return `Insight ${adventurerInsightLabel(target)}`;
    if (c.status === 'upgrading') {
      return `Insight ${adventurerInsightLabel(c.current_rarity)} → ${adventurerInsightLabel(target)}`;
    }
    return `Recruit → ${adventurerInsightLabel(target)}`;
  }

  const isBuddy = c.challenge_type === 'buddy' || Boolean(c.buddy_id);
  if (isBuddy) {
    const target = challengeMaxRarity(c);
    const targetLabel = target === 1 ? 'Recruit' : target === 2 ? msg('Tier 1') : 'Tier Max (2)';
    if (target <= 1) return c.status === 'completed' ? 'Recruited' : 'Recruit';
    if (c.status === 'completed') return targetLabel;
    if (c.status === 'upgrading') {
      const curTier = Math.max(0, (c.current_rarity || 1) - 1);
      return `Tier ${curTier} → ${targetLabel}`;
    }
    return `Recruit → ${targetLabel}`;
  }

  if (c.challenge_type === 'monster') {
    if (c.status === 'completed') return 'Done';
    return 'Study';
  }

  if (c.challenge_type === 'meal' || c.meal_id) {
    if (c.status === 'completed') return 'Unlocked';
    if (c.status === 'abandoned') return 'Abandoned';
    return 'Unlock';
  }

  if (c.status === 'crafting')  return 'Craft';
  if (c.status === 'upgrading') return `Upgrade R${c.current_rarity} → R${c.max_rarity}`;
  if (c.status === 'completed') return 'Completed';
  return 'Abandoned';
}

/** Next rarity to unlock after current_rarity, given a list of unlock tiers */
export function nextUnlockRarity(
  currentRarity: number,
  distinctUnlockRarities: number[],
  maxRarity: number = 16,
): number | null {
  const sorted = [...new Set([...distinctUnlockRarities, maxRarity])].sort((a, b) => a - b);
  const next   = sorted.find((r) => r > currentRarity);
  return next ?? null;
}
