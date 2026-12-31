// ─────────────────────────────────────────────────────────────
// useRunNotifications — whether speed runs may ask for the visitor's attention:
// the invite to add a run (RunInvite) and the orange dot when somebody overtakes
// them (useOvertaken). Turned off in Profile & Preferences.
// Kept in the hunter's private account data, not in their public profile, and in
// this browser for visitors who aren't signed in.
// ─────────────────────────────────────────────────────────────
import { supabase } from '../lib/supabase';
import { useAuthStore } from '../store/authStore';
import { useRunsSeenStore } from '../store/runsSeenStore';

const KEY = 'speed_run_notifications';

export function useRunNotifications(): boolean {
  const account = useAuthStore((s) => s.user?.user_metadata?.[KEY] as boolean | undefined);
  const browser = useRunsSeenStore((s) => s.notify);
  return account ?? browser;
}

/** Returns what went wrong, or null once it is saved */
export async function saveRunNotifications(on: boolean): Promise<string | null> {
  if (!useAuthStore.getState().user) {
    useRunsSeenStore.setState({ notify: on });
    return null;
  }
  const { data, error } = await supabase.auth.updateUser({ data: { [KEY]: on } });
  if (error) return `Your notification setting couldn’t be saved. ${error.message}`;
  useAuthStore.setState({ user: data.user });
  return null;
}
