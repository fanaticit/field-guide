// ─────────────────────────────────────────────────────────────
// Auth Store — Zustand
// Manages the Supabase session, user object, and DB profile.
// Initialised once in main.tsx via initAuth().
// ─────────────────────────────────────────────────────────────
import { create } from 'zustand';
import type { Session, User } from '@supabase/supabase-js';
import { supabase } from '../lib/supabase';
import { useUIStore } from './uiStore';
import { appNavigate } from '../lib/appNavigate';
import { USERNAME_TAKEN } from '../lib/username';
import { currentBrowserLocale, isLocalizablePath, stripLocale, withLocale, type Locale } from '../i18n/locales';
import { msg } from '../i18n/translate';
import { chosenLanguage, isEnabledLocale, rememberLanguage, takeAuthLanguagePick } from '../i18n/languagePrefs';

/**
 * Where Google / email sign-in sends the hunter back to: the home page in the
 * language they are using (e.g. https://…/ja/). Supabase only allows return
 * addresses on its Redirect URLs list, so that list needs "https://<site>/**"
 * (not just the bare origin) for the language pages to come back to the right place.
 */
/**
 * Right after signing in: a hunter who saved another language in their
 * profile (profiles.locale) is taken to that language. Returns true when it
 * navigated. English pages only, so choosing a language by URL always wins.
 */
function goToPreferredLanguage(profile: UserProfile | null, target: string): boolean {
  const pref = profile?.locale;
  if (!isEnabledLocale(pref) || pref === 'en') return false;
  rememberLanguage(pref);
  if (currentBrowserLocale() !== 'en') return false;
  window.location.assign(withLocale(target, pref));
  return true;
}

/** The home page in a language, as a full address (for sign-in return links). */
function localeHome(locale: Locale = currentBrowserLocale()): string {
  const home = withLocale('/', locale);
  return home === '/' ? window.location.origin : `${window.location.origin}${home}`;
}

/** A profile made in the last few minutes: this sign-in created the account. */
function isNewProfile(profile: UserProfile): boolean {
  const made = Date.parse(profile.created_at ?? '');
  return !Number.isNaN(made) && Date.now() - made < 10 * 60 * 1000;
}

/**
 * Right after signing in, before going to the saved language: saves the
 * language picked when the account was made (email sign-up keeps it in the
 * account's metadata, so it works from the confirmation link on any device),
 * a new Google account's pick, or a language changed in the sign-in form.
 */
async function saveLanguagePickedAtSignIn(user: User): Promise<void> {
  const store = useAuthStore.getState();
  const profile = store.profile;
  if (!profile) return;
  const fromSignUp = user.user_metadata?.signup_locale;
  const pick = takeAuthLanguagePick();
  let want: Locale | null = null;
  if (isEnabledLocale(fromSignUp)) {
    if (profile.locale === 'en' && fromSignUp !== 'en') want = fromSignUp;
    // Used once: later sign-ins follow the profile
    void supabase.auth.updateUser({ data: { signup_locale: null } });
  }
  if (!want && pick) {
    if (pick.chosen && pick.locale !== profile.locale) want = pick.locale;
    else if (isNewProfile(profile) && profile.locale === 'en' && pick.locale !== 'en') want = pick.locale;
  }
  if (want) await store.saveLanguage(want);
}

// Map the stored Page identifier to a route path
export const pageToPath: Record<string, string> = {
  'field-guide': '/',
  'home': '/',
  '/': '/',
  'updates': '/updates',
  'armory': '/armory',
  'build-planner': '/armory/planner',
  'armour': '/armory/armour',
  'gallery': '/gallery',
  'visage-set': '/gallery/set',
  'visage-builder': '/gallery/set',
  'visage-collection': '/gallery/my-cards',
  'visage-my-cards': '/gallery/my-cards',
  'visage-check': '/gallery/check',
  'check-card': '/gallery/check',
  'challenges': '/challenges',
  'adventurers': '/challenges/adventurers',
  'buddies': '/challenges/buddies',
  'monsters': '/challenges/monsters',
  'challenges/monsters': '/challenges/monsters',
  'weapons': '/challenges/weapons',
  'meals': '/challenges/meals',
  'objectives': '/seasonal/objectives',
  'admin': '/admin/feedback',
  'settings': '/settings',
  'profile': '/settings',
  'spoilers': '/spoilers',
  'community-hub': '/armory',
  'investigation-notes': '/armory/armour',
};

/** Resolves a user's chosen default landing page to a client path, with admin permission safeguards */
export function getLandingPagePath(profile?: UserProfile | null): string {
  const localDefault = typeof localStorage !== 'undefined' ? localStorage.getItem('fg_user_default_page') : null;
  const page = (profile?.default_page && profile.default_page !== 'field-guide')
    ? profile.default_page
    : (localDefault ?? profile?.default_page);
  if (!page) return '/';
  const path = pageToPath[page] ?? '/';
  if (path.startsWith('/admin') && profile?.role !== 'admin') {
    return '/';
  }
  return path;
}

export type EquipmentGender = 'male' | 'female';

export type UserRole = 'member' | 'admin' | 'moderator';

export interface UserProfile {
  id: string;
  username: string;
  display_name: string | null;
  avatar_url: string | null;
  game_ids: string[];
  locale: string;
  role: UserRole;
  default_game?: string;
  default_page?: string;
  equipment_gender?: EquipmentGender;
  show_spoilers?: boolean;
  /** Challenges page default view: 'visage_hunt' = Visage hunt priority list (instead of a focus project) */
  challenges_focus_view?: 'visage_hunt' | null;
  created_at?: string;
}

/** Convenience selector — true if the signed-in user is admin */
export const selectIsAdmin = (state: { profile: UserProfile | null }) =>
  state.profile?.role === 'admin';

/** Convenience selector — true if admin or moderator */
export const selectCanModerate = (state: { profile: UserProfile | null }) =>
  state.profile?.role === 'admin' || state.profile?.role === 'moderator';

export type AuthError = string | null;

interface AuthState {
  session: Session | null;
  user: User | null;
  profile: UserProfile | null;
  loading: boolean;
  authLoading: boolean;
  authError: AuthError;

  setSession: (session: Session | null) => void;
  setProfile: (profile: UserProfile | null) => void;
  clearAuthError: () => void;

  /** `locale`: the language picked in the sign-in form (the page's language by default) */
  signInWithGoogle: (locale?: Locale) => Promise<void>;
  signInWithEmail: (email: string, password: string) => Promise<boolean>;
  signUpWithEmail: (email: string, password: string, username: string, equipmentGender?: EquipmentGender, locale?: Locale) => Promise<{ needsConfirmation: boolean }>;
  /** Saves the site language to the signed-in hunter's profile (no-op when signed out) */
  saveLanguage: (locale: Locale) => Promise<boolean>;
  resetPassword: (email: string) => Promise<boolean>;
  signOut: () => Promise<void>;
  fetchProfile: (userId: string) => Promise<void>;
  updateProfile: (updates: Partial<UserProfile>) => Promise<boolean>;
}

export const useAuthStore = create<AuthState>((set) => ({
  session: null,
  user: null,
  profile: null,
  loading: true,
  authLoading: false,
  authError: null,

  setSession: (session) =>
    set({ session, user: session?.user ?? null }),

  setProfile: (profile) => set({ profile }),

  clearAuthError: () => set({ authError: null }),

  // ── Google OAuth ────────────────────────────────────────────
  signInWithGoogle: async (locale) => {
    set({ authLoading: true, authError: null });
    const { error } = await supabase.auth.signInWithOAuth({
      provider: 'google',
      options: {
        redirectTo: localeHome(locale),
        queryParams: {
          access_type: 'offline',
          prompt: 'consent',
        },
      },
    });
    if (error) {
      set({ authError: error.message, authLoading: false });
    }
    // If no error, browser redirects — authLoading stays true until redirect
  },

  // ── Email + Password sign-in ────────────────────────────────
  signInWithEmail: async (email, password) => {
    set({ authLoading: true, authError: null });
    const { data, error } = await supabase.auth.signInWithPassword({ email, password });
    if (error) {
      const message =
        error.message.toLowerCase().includes('invalid login')
          ? msg('Incorrect email or password. Please try again.')
          : error.message.toLowerCase().includes('email not confirmed')
          ? msg('Please check your inbox and confirm your email first.')
          : error.message;
      set({ authError: message, authLoading: false });
      return false;
    }
    set({ session: data.session, user: data.user, authLoading: false });
    if (data.user) {
      await useAuthStore.getState().fetchProfile(data.user.id);
      await saveLanguagePickedAtSignIn(data.user);
      const profile = useAuthStore.getState().profile;
      const target = getLandingPagePath(profile);
      const onHome = stripLocale(window.location.pathname) === '/';
      if (goToPreferredLanguage(profile, onHome ? target : window.location.pathname)) return true;
      if (target !== '/' && onHome) {
        appNavigate(target);
      }
    }
    return true;
  },

  // ── Email + Password sign-up ────────────────────────────────
  signUpWithEmail: async (email, password, username, equipmentGender = 'male', locale = currentBrowserLocale()) => {
    set({ authLoading: true, authError: null });
    const { data, error } = await supabase.auth.signUp({
      email,
      password,
      options: {
        // The confirmation link opens the site in the language they picked
        emailRedirectTo: localeHome(locale),
        // signup_locale is copied to profiles.locale at the first sign-in
        data: { username, equipment_gender: equipmentGender, ...(locale !== 'en' ? { signup_locale: locale } : {}) },
      },
    });
    if (error) {
      const message =
        error.message.toLowerCase().includes('already registered')
          ? msg('An account with this email already exists. Try signing in instead.')
          : error.message;
      set({ authError: message, authLoading: false });
      return { needsConfirmation: false };
    }
    set({ authLoading: false });
    const needsConfirmation = !!data.user && !data.session;
    return { needsConfirmation };
  },

  // ── Password reset ──────────────────────────────────────────
  resetPassword: async (email) => {
    set({ authLoading: true, authError: null });
    const { error } = await supabase.auth.resetPasswordForEmail(email, {
      redirectTo: `${window.location.origin}/reset-password`,
    });
    if (error) {
      set({ authError: error.message, authLoading: false });
      return false;
    }
    set({ authLoading: false });
    return true;
  },

  // ── Sign out ────────────────────────────────────────────────
  signOut: async () => {
    set({ authLoading: true, authError: null });
    const { error } = await supabase.auth.signOut();
    if (error) console.error('[Auth] Sign-out error:', error.message);
    set({ session: null, user: null, profile: null, authLoading: false });
  },

  // ── Site language ───────────────────────────────────────────
  saveLanguage: async (locale) => {
    const { user, profile } = useAuthStore.getState();
    if (!user || profile?.locale === locale) return true;
    const { error } = await supabase.from('profiles').update({ locale }).eq('id', user.id);
    if (error) {
      console.error('[Auth] Failed to save language:', error.message);
      return false;
    }
    set((state) => ({ profile: state.profile ? { ...state.profile, locale } : null }));
    return true;
  },

  // ── Profile fetch ───────────────────────────────────────────
  fetchProfile: async (userId: string) => {
    const { data, error } = await supabase
      .from('profiles')
      .select('id, username, display_name, avatar_url, game_ids, locale, role, default_game, default_page, equipment_gender, show_spoilers, challenges_focus_view, created_at')
      .eq('id', userId)
      .single();

    if (error) {
      console.error('[Auth] Failed to fetch profile:', error.message);
      return;
    }
    const profile = data as UserProfile;
    const localDefault = typeof localStorage !== 'undefined' ? localStorage.getItem('fg_user_default_page') : null;
    if (localDefault && (!profile.default_page || profile.default_page === 'field-guide')) {
      profile.default_page = localDefault;
    }
    set({ profile });
    if (profile.default_game) {
      useUIStore.getState().setDefaultGame(profile.default_game);
    }
  },

  // ── Profile update ──────────────────────────────────────────
  updateProfile: async (updates: Partial<UserProfile>) => {
    const { user, profile } = useAuthStore.getState();

    if (updates.default_page && typeof localStorage !== 'undefined') {
      try {
        localStorage.setItem('fg_user_default_page', updates.default_page);
      } catch {}
    }

    if (!user) {
      // Local/guest mode
      if (profile) {
        set({ profile: { ...profile, ...updates } });
      }
      if (updates.default_game) {
        useUIStore.getState().setDefaultGame(updates.default_game);
      }
      return true;
    }

    set({ authLoading: true, authError: null });
    const { error } = await supabase
      .from('profiles')
      .update(updates)
      .eq('id', user.id);

    if (error) {
      // If the remote DB has an outdated profiles_default_page_check constraint,
      // fallback to 'field-guide' in the DB while preserving the user's choice in local storage & client state.
      if (error.message.includes('profiles_default_page_check')) {
        console.warn('[Auth] Remote DB check constraint rejected default_page. Preserving setting locally and saving fallback.');
        const fallbackUpdates = { ...updates, default_page: 'field-guide' };
        const { error: retryError } = await supabase
          .from('profiles')
          .update(fallbackUpdates)
          .eq('id', user.id);

        if (!retryError) {
          set((state) => ({
            profile: state.profile ? { ...state.profile, ...updates } : null,
            authLoading: false,
            authError: null,
          }));
          if (updates.default_game) {
            useUIStore.getState().setDefaultGame(updates.default_game);
          }
          return true;
        }
      }

      console.error('[Auth] Failed to update profile:', error.message);
      // 23505 = already in use; the username is the only such field here
      set({ authError: error.code === '23505' ? USERNAME_TAKEN : error.message, authLoading: false });
      return false;
    }

    set((state) => ({
      profile: state.profile ? { ...state.profile, ...updates } : null,
      authLoading: false,
    }));

    if (updates.default_game) {
      useUIStore.getState().setDefaultGame(updates.default_game);
    }
    return true;
  },
}));

/**
 * Call once at app startup (in main.tsx).
 * Loads the persisted session and subscribes to auth state changes.
 */
export function initAuth() {
  const isOAuthCallback =
    window.location.hash.includes('access_token') ||
    window.location.search.includes('code=');

  supabase.auth
    .getSession()
    .then(async ({ data: { session } }) => {
      const store = useAuthStore.getState();
      store.setSession(session);
      if (session?.user) {
        await store.fetchProfile(session.user.id);
        if (isOAuthCallback) {
          // Back from Google, or from the email confirmation link
          await saveLanguagePickedAtSignIn(session.user);
          const profile = useAuthStore.getState().profile;
          const target = getLandingPagePath(profile);
          if (goToPreferredLanguage(profile, target)) return;
          if (target !== '/') {
            appNavigate(target);
          }
        } else if (!chosenLanguage()) {
          // A browser that has no language saved yet follows the profile
          // (later visits then open in it straight away, see root.tsx).
          const pref = useAuthStore.getState().profile?.locale;
          const path = window.location.pathname;
          if (isEnabledLocale(pref) && pref !== 'en') {
            rememberLanguage(pref);
            if (currentBrowserLocale() === 'en' && isLocalizablePath(path)) {
              window.location.replace(withLocale(path, pref) + window.location.search + window.location.hash);
              return;
            }
          }
        }
      }
    })
    .catch((err) => {
      console.error('[Auth] Failed to get session on init:', err);
    })
    .finally(() => {
      useAuthStore.setState({ loading: false });
    });

  supabase.auth.onAuthStateChange((_event, session) => {
    const store = useAuthStore.getState();
    store.setSession(session);
    if (session?.user) {
      store.fetchProfile(session.user.id);
    } else {
      store.setProfile(null);
    }
  });
}
