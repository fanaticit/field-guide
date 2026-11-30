// ─────────────────────────────────────────────────────────────
// useUserMealCollection — the meals a hunter has unlocked.
// Signed in: public.user_meal_collection. Guests: this browser
// (merged into the account on sign-in, see lib/guestCollections).
// Meals known from the start count as unlocked without a row.
// ─────────────────────────────────────────────────────────────
import { useState, useMemo, useCallback, useEffect } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { supabase } from '../lib/supabase';
import { GUEST_COLLECTIONS_CHANGED_EVENT, GUEST_STORAGE_KEYS, readGuestJson, forgetGuestItem } from '../lib/guestCollections';
import { useAuthStore } from '../store/authStore';

const STORAGE_KEY = GUEST_STORAGE_KEYS.meal;
const USER_MEAL_COLLECTION_QUERY_KEY = 'user-meal-collection';

function readLocal(): string[] {
  const raw = readGuestJson<unknown>(STORAGE_KEY);
  return Array.isArray(raw) ? raw.filter((x): x is string => typeof x === 'string' && x.length > 0) : [];
}

export function useUserMealCollection() {
  const user = useAuthStore((s) => s.user);
  const qc = useQueryClient();

  const [localIds, setLocalIds] = useState<string[]>(() => (typeof window === 'undefined' ? [] : readLocal()));

  useEffect(() => {
    const reload = () => setLocalIds(readLocal());
    reload();
    window.addEventListener(GUEST_COLLECTIONS_CHANGED_EVENT, reload);
    return () => window.removeEventListener(GUEST_COLLECTIONS_CHANGED_EVENT, reload);
  }, [user?.id]);

  const saveLocal = (next: string[]) => {
    setLocalIds(next);
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(next));
    } catch (e) {
      console.warn('Failed to save meal collection to local storage', e);
    }
  };

  const { data: dbIds = [], isLoading } = useQuery({
    queryKey: [USER_MEAL_COLLECTION_QUERY_KEY, user?.id],
    queryFn: async (): Promise<string[]> => {
      if (!user) return [];
      const { data, error } = await supabase.from('user_meal_collection').select('meal_id').eq('user_id', user.id);
      if (error) {
        console.warn('user_meal_collection query error:', error);
        return [];
      }
      return (data ?? []).map((r: { meal_id: string }) => r.meal_id);
    },
    enabled: Boolean(user),
    staleTime: 1000 * 60,
  });

  // Signed in: the account, plus anything in this browser still waiting to be imported
  const unlockedIds = useMemo(() => new Set(user ? [...dbIds, ...localIds] : localIds), [user, dbIds, localIds]);

  const setMutation = useMutation({
    mutationFn: async ({ mealId, unlocked }: { mealId: string; unlocked: boolean }) => {
      if (!user) {
        const without = localIds.filter((id) => id !== mealId);
        saveLocal(unlocked ? [...without, mealId] : without);
        return;
      }
      const res = unlocked
        ? await supabase
            .from('user_meal_collection')
            .upsert({ user_id: user.id, meal_id: mealId, updated_at: new Date().toISOString() }, { onConflict: 'user_id,meal_id' })
        : await supabase.from('user_meal_collection').delete().eq('user_id', user.id).eq('meal_id', mealId);
      if (res.error) throw res.error;
      forgetGuestItem('meal', mealId);
    },
    onMutate: async ({ mealId, unlocked }) => {
      if (!user) return;
      const key = [USER_MEAL_COLLECTION_QUERY_KEY, user.id];
      await qc.cancelQueries({ queryKey: key });
      const previous = qc.getQueryData<string[]>(key);
      qc.setQueryData(key, (old: string[] = []) => (unlocked ? [...new Set([...old, mealId])] : old.filter((id) => id !== mealId)));
      return { previous };
    },
    onError: (_err, _vars, context) => {
      if (user && context?.previous) qc.setQueryData([USER_MEAL_COLLECTION_QUERY_KEY, user.id], context.previous);
    },
    onSettled: () => {
      if (user) qc.invalidateQueries({ queryKey: [USER_MEAL_COLLECTION_QUERY_KEY, user.id] });
    },
  });

  const isMarkedUnlocked = useCallback((mealId: string) => unlockedIds.has(mealId), [unlockedIds]);

  const setMealUnlocked = useCallback(
    (mealId: string, unlocked: boolean) => setMutation.mutate({ mealId, unlocked }),
    [setMutation],
  );

  return {
    unlockedIds,
    isLoadingCollection: Boolean(user) && isLoading,
    isMarkedUnlocked,
    setMealUnlocked,
    /** Items saved only in this browser (for the guest save notice) */
    guestCount: user ? 0 : localIds.length,
  };
}
