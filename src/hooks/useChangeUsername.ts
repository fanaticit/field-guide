// ─────────────────────────────────────────────────────────────
// useChangeUsername — change the signed-in hunter's username. Builds and sets
// store who made them, not the name, so a new name shows on everything they
// have already shared.
// ─────────────────────────────────────────────────────────────
import { useQueryClient } from '@tanstack/react-query';
import { useAuthStore } from '../store/authStore';
import { isUsernameTaken, USERNAME_TAKEN, usernameProblem } from '../lib/username';

/** Lists that show authors' names */
const AUTHOR_LISTS = ['mho_builds_list', 'mho_visage_builds'];

export function useRefreshAuthorNames() {
  const qc = useQueryClient();
  return () => AUTHOR_LISTS.forEach((key) => void qc.invalidateQueries({ queryKey: [key] }));
}

/** Returns what went wrong, or null when the name was saved. */
export function useChangeUsername() {
  const refreshNames = useRefreshAuthorNames();
  return async (input: string): Promise<string | null> => {
    const { user, profile, updateProfile, clearAuthError } = useAuthStore.getState();
    if (!user || !profile) return 'Sign in to change your username.';
    const username = input.trim();
    if (username === profile.username) return null;
    const problem = usernameProblem(username);
    if (problem) return problem;
    if (await isUsernameTaken(username, user.id)) return USERNAME_TAKEN;
    if (!(await updateProfile({ username }))) {
      const error = useAuthStore.getState().authError;
      clearAuthError();
      return error ?? 'Your username couldn’t be saved. Please try again.';
    }
    refreshNames();
    return null;
  };
}
