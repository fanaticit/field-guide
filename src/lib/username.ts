// ─────────────────────────────────────────────────────────────
// username.ts — Rules for hunters' usernames, shared by registration,
// Settings and the profile page.
// ─────────────────────────────────────────────────────────────
import { supabase } from './supabase';
import { msg } from '../i18n/translate';

export const USERNAME_MAX = 24;
export const USERNAME_HINT = msg('3–24 letters, numbers, dots, dashes or underscores.');
export const USERNAME_TAKEN = msg('That username is taken. Try another.');
const USERNAME_RULE = msg('Use 3–24 letters, numbers, dots, dashes or underscores.');

/** What's wrong with a username, or null when it can be used. Letters from any language are fine. */
export function usernameProblem(name: string): string | null {
  return /^[\p{L}\p{M}\p{N}._-]{3,24}$/u.test(name.trim()) ? null : USERNAME_RULE;
}

/** Is another hunter using this name? Capitals don't make it different. */
export async function isUsernameTaken(name: string, exceptUserId?: string): Promise<boolean> {
  // _ and % are wildcards in ilike
  const pattern = name.trim().replace(/[\\%_]/g, '\\$&');
  let query = supabase.from('profiles').select('id').ilike('username', pattern).limit(1);
  if (exceptUserId) query = query.neq('id', exceptUserId);
  const { data, error } = await query;
  // If the check fails, let the save go ahead: the database refuses duplicates anyway
  return !error && data.length > 0;
}
