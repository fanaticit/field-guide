// ─────────────────────────────────────────────────────────────
// Profile & Settings Page
// Allows hunters to manage identity and default application settings:
//   1. Default landing page on login / visit
//   2. Hunter identity (display name, username, avatar)
//   3. Locale and active games played
// ─────────────────────────────────────────────────────────────
import { useState, useEffect } from 'react';
import {
  User,
  Shield,
  ShieldAlert,
  ShieldCheck,
  Compass,
  Globe,
  Save,
  RotateCcw,
  CheckCircle2,
  AlertCircle,
  Sparkles,
  BookOpen,
  Sword,
  WalletCards,
  Layers,
  LayoutGrid,
  Target,
  UserCheck,
  Cat,
  Image as ImageIcon,
  LogIn,
  Palette,
  Eye,
  EyeOff,
  Bell,
  BellOff,
  ListChecks,
  ScrollText,
  ScanSearch,
  Footprints,
  UtensilsCrossed,
} from 'lucide-react';
import { useAuthStore, selectIsAdmin, selectCanModerate, type EquipmentGender } from '../store/authStore';
import EquipmentGenderPicker from '../components/auth/EquipmentGenderPicker';
import { useUIStore, type Page } from '../store/uiStore';
import { DEFAULT_SECTION_THEMES, SITE_SECTIONS, THEME_REGISTRY, type RarityTheme } from '../config/themes';
import LoginModal from '../components/auth/LoginModal';
import ProfileImageUploader from '../components/profile/ProfileImageUploader';
import { cn } from '../lib/utils';
import { saveRunNotifications, useRunNotifications } from '../hooks/useRunNotifications';
import { useRefreshAuthorNames } from '../hooks/useChangeUsername';
import { isUsernameTaken, USERNAME_HINT, USERNAME_MAX, USERNAME_TAKEN, usernameProblem } from '../lib/username';
import { useT } from '../i18n/useT';
import { msg } from '../i18n/translate';
import { ENABLED_LOCALES, localeFromPath, withLocale, type Locale } from '../i18n/locales';
import { rememberLanguage } from '../components/i18n/LanguageSwitcher';
import { useLocale } from '../i18n/useT';

/** What each language option covers, written in that language. */
const LANGUAGE_NOTE: Record<string, string> = {
  en: 'Default terminology (EN)',
  'zh-Hans': '界面、怪物名称与技能（简体中文）',
  'zh-Hant': '介面、魔物名稱與技能（繁體中文）',
  ja: '画面表示・モンスター名・スキル名（日本語）',
};

// ── Preset Avatars ───────────────────────────────────────────
const PRESET_AVATARS: { id: string; label: string; url: string }[] = [
  // MHO avatars will be added here
];

// ── Available Landing Pages ──────────────────────────────────
interface LandingPageOption {
  id: Page;
  title: string;
  desc: string;
  icon: React.ComponentType<{ size?: number; className?: string }>;
  adminOnly?: boolean;
}

const LANDING_PAGE_OPTIONS: LandingPageOption[] = [
  { id: 'field-guide', title: 'Home', desc: msg('Overview of the Field Guide'), icon: BookOpen },
  { id: 'updates', title: msg('Game Updates'), desc: msg('Patch notes and game update summaries'), icon: ScrollText },
  { id: 'armory', title: msg('Community Builds'), desc: msg('Browse and upvote builds shared by the community'), icon: LayoutGrid },
  { id: 'armour', title: 'Armour', desc: msg('Every armour set with its skills and set bonuses'), icon: Shield },
  { id: 'build-planner', title: msg('Build Planner'), desc: msg('Plan weapons, armour, visage cards and skills'), icon: Sword },
  { id: 'gallery', title: msg('Visage Sets'), desc: msg('Community Visage sets you can build with your cards'), icon: Sparkles },
  { id: 'visage-check', title: msg('Check my Card'), desc: msg('Rate Visage Card base tiers, resketch rolls and upgrade odds'), icon: ScanSearch },
  { id: 'visage-set', title: msg('Build Set'), desc: msg('Create and configure 5-card Visage sets'), icon: Layers },
  { id: 'visage-my-cards', title: msg('My Cards'), desc: msg('Manage the Visage Cards you own'), icon: WalletCards },
  { id: 'challenges', title: msg('My Challenges'), desc: msg('Your hunting targets and personal goals'), icon: Target },
  { id: 'adventurers', title: 'Adventurers', desc: msg('Browse and track your adventurers'), icon: UserCheck },
  { id: 'buddies', title: 'Buddies', desc: msg('Track which buddies you have collected'), icon: Cat },
  { id: 'monsters', title: 'Monsters', desc: msg('Monster weaknesses, hitzones and study progress'), icon: Footprints },
  { id: 'weapons', title: 'Weapons', desc: msg('Weapons collection and crafting progress'), icon: Sword },
  { id: 'meals', title: 'Meals', desc: msg('Track unlocked canteen meals and buff upgrade ladders'), icon: UtensilsCrossed },
  { id: 'objectives', title: 'Objectives', desc: msg('Seasonal Anonymous Requests: plan hunts and track daily rewards'), icon: ListChecks },
  {
    id: 'admin',
    title: msg('Admin Panel'),
    desc: 'Monster roster, skill mapping, and armour piece management',
    icon: ShieldAlert,
    adminOnly: true,
  },
];

// Pages that were renamed or removed; map them onto the closest current page.
const LEGACY_PAGES: Partial<Record<string, Page>> = {
  'community-hub': 'armory',
  'investigation-notes': 'armour',
  'visage-collection': 'visage-my-cards',
  settings: 'field-guide',
  profile: 'field-guide',
};

function normalizePage(page?: string | null): Page {
  if (!page) return 'field-guide';
  return (LEGACY_PAGES[page] ?? page) as Page;
}

export default function ProfilePage() {
  const t = useT();
  const { user, profile, updateProfile, authLoading, authError, clearAuthError } = useAuthStore();
  const isAdmin = useAuthStore(selectIsAdmin);
  const canModerate = useAuthStore(selectCanModerate);
  const { sectionThemes, setSectionTheme, resetSectionThemes } = useUIStore();

  const [loginOpen, setLoginOpen] = useState(false);
  const [successMessage, setSuccessMessage] = useState<string | null>(null);

  // Form local state
  const [displayName, setDisplayName] = useState('');
  const [username, setUsername] = useState('');
  const [avatarUrl, setAvatarUrl] = useState('');
  const [selectedDefaultPage, setSelectedDefaultPage] = useState<Page>('field-guide');
  // The language being saved starts as the language of the page you are on.
  const pageLocale = useLocale();
  const [locale, setLocale] = useState<string>(pageLocale);
  const [gameIds, setGameIds] = useState<string[]>(['mho']);
  const [equipmentGender, setEquipmentGender] = useState<EquipmentGender>('male');
  const [showSpoilers, setShowSpoilers] = useState(false);
  const [showAvatarPicker, setShowAvatarPicker] = useState(false);
  const savedNotify = useRunNotifications();
  const [notify, setNotify] = useState(savedNotify);
  useEffect(() => setNotify(savedNotify), [savedNotify]);

  // The speed run invite links straight to its setting
  useEffect(() => {
    if (window.location.hash === '#speed-run-notifications') {
      document.getElementById('speed-run-notifications')?.scrollIntoView({ block: 'center' });
    }
  }, []);

  // Refill the form when the saved profile changes. The avatar is synced on its own
  // because saving a profile image changes it, and that must not undo unsaved edits.
  const savedAvatar = profile?.avatar_url ?? '';
  useEffect(() => setAvatarUrl(savedAvatar), [savedAvatar]);

  const savedForm = JSON.stringify(profile && { ...profile, avatar_url: undefined });
  useEffect(() => {
    if (profile) {
      setDisplayName(profile.display_name ?? '');
      setUsername(profile.username ?? '');
      setSelectedDefaultPage(normalizePage(profile.default_page));
      setLocale(pageLocale);
      setGameIds(profile.game_ids || ['mho']);
      setEquipmentGender(profile.equipment_gender ?? 'male');
      setShowSpoilers(profile.show_spoilers ?? false);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps -- savedForm stands for every field but the avatar
  }, [savedForm]);

  const isLoggedIn = !!user;
  const refreshAuthorNames = useRefreshAuthorNames();
  const [usernameError, setUsernameError] = useState<string | null>(null);

  // Handle Save
  const handleSave = async (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    clearAuthError();
    setSuccessMessage(null);
    setUsernameError(null);

    // An empty box keeps the current name
    const newUsername = username.trim();
    const usernameChanged = Boolean(user && newUsername && newUsername !== profile?.username);
    if (usernameChanged) {
      const problem = usernameProblem(newUsername) ?? ((await isUsernameTaken(newUsername, user!.id)) ? USERNAME_TAKEN : null);
      if (problem) {
        setUsernameError(problem);
        document.getElementById('settings-username')?.focus();
        return;
      }
    }

    if (notify !== savedNotify) {
      const problem = await saveRunNotifications(notify);
      if (problem) {
        useAuthStore.setState({ authError: problem });
        window.scrollTo({ top: 0, behavior: 'smooth' });
        return;
      }
    }

    const success = await updateProfile({
      display_name: displayName.trim() || null,
      username: username.trim() || profile?.username || 'hunter',
      avatar_url: avatarUrl.trim() || null,
      default_page: selectedDefaultPage,
      locale,
      game_ids: gameIds,
      equipment_gender: equipmentGender,
      show_spoilers: showSpoilers,
    });

    if (success) {
      if (usernameChanged) refreshAuthorNames();
      // Saving a different language opens this page in that language.
      const pageLocale = localeFromPath(window.location.pathname);
      if (ENABLED_LOCALES.some((l) => l.code === locale) && locale !== pageLocale) {
        rememberLanguage(locale as Locale);
        window.location.assign(withLocale(window.location.pathname, locale as Locale) + window.location.search);
        return;
      }
      setSuccessMessage(t('Hunter profile and default settings saved successfully!'));
      setTimeout(() => setSuccessMessage(null), 4000);
    }
  };

  const handleReset = () => {
    setNotify(savedNotify);
    if (profile) {
      setDisplayName(profile.display_name ?? '');
      setUsername(profile.username ?? '');
      setAvatarUrl(profile.avatar_url ?? '');
      setSelectedDefaultPage(normalizePage(profile.default_page));
      setLocale(pageLocale);
      setGameIds(profile.game_ids || ['mho']);
      setEquipmentGender(profile.equipment_gender ?? 'male');
      setShowSpoilers(profile.show_spoilers ?? false);
    }
    clearAuthError();
    setUsernameError(null);
    setSuccessMessage(null);
  };

  const availablePages = LANDING_PAGE_OPTIONS.filter((p) => !p.adminOnly || isAdmin);

  return (
    <div className="flex flex-col gap-8 p-6 lg:p-8 max-w-5xl mx-auto pb-16">
      {/* ── Page Header & Top Actions ── */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="flex flex-col gap-1">
          <div className="flex items-center gap-2">
            <User size={20} className="text-mh-gold-400" />
            <span className="rarity-badge rarity-2">{t('Hunter Profile')}</span>
          </div>
          <h1 className="font-display text-2xl font-bold text-mh-slate-100 lg:text-3xl">
            {t('Profile & Preferences')}
          </h1>
          <p className="text-sm text-mh-slate-400">
            {t('Customize your hunter identity and startup preferences.')}
          </p>
        </div>

        {/* Top Save & Reset Action Buttons */}
        <div className="flex items-center gap-2.5 sm:self-center shrink-0">
          <button
            type="button"
            onClick={handleReset}
            disabled={authLoading}
            className="flex items-center gap-2 rounded-lg border border-mh-slate-700 bg-mh-slate-800 px-3.5 py-2 text-xs font-semibold text-mh-slate-300 hover:bg-mh-slate-700 transition-colors disabled:opacity-50"
          >
            <RotateCcw size={14} />
            {t('Reset')}
          </button>

          <button
            type="button"
            onClick={() => handleSave()}
            disabled={authLoading}
            className="flex items-center gap-2 rounded-xl bg-mh-gold-500 px-5 py-2.5 text-sm font-bold text-mh-slate-950 hover:bg-mh-gold-400 transition-colors shadow-lg disabled:opacity-50"
          >
            <Save size={16} />
            {authLoading ? t('Saving...') : t('Save Preferences')}
          </button>
        </div>
      </div>

      {/* ── Guest Mode Banner ── */}
      {!isLoggedIn && (
        <div className="rounded-xl border border-mh-gold-500/30 bg-mh-gold-500/10 p-4 sm:p-5 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
          <div className="flex items-start gap-3">
            <div className="rounded-lg bg-mh-gold-500/20 p-2 text-mh-gold-400 shrink-0 mt-0.5">
              <Sparkles size={20} />
            </div>
            <div>
              <p className="text-sm font-semibold text-mh-slate-100">{t('Guest Hunter Mode')}</p>
              <p className="text-xs text-mh-slate-400 mt-0.5">
                {t('Your settings are saved locally on this browser. Sign in to link your preferences, unlock community challenges, and sync across devices.')}
              </p>
            </div>
          </div>
          <button
            onClick={() => setLoginOpen(true)}
            className="flex items-center gap-2 rounded-lg bg-mh-gold-500 px-4 py-2 text-xs font-bold text-mh-slate-950 hover:bg-mh-gold-400 transition-colors shrink-0"
          >
            <LogIn size={15} />
            {t('Sign in / Register')}
          </button>
        </div>
      )}

      {/* ── Feedback Banners ── */}
      {successMessage && (
        <div className="flex items-center gap-3 rounded-xl border border-green-500/40 bg-green-500/10 p-4 text-green-400">
          <CheckCircle2 size={18} className="shrink-0" />
          <p className="text-sm font-medium">{t(successMessage)}</p>
        </div>
      )}

      {authError && (
        <div className="flex items-center gap-3 rounded-xl border border-red-500/40 bg-red-500/10 p-4 text-red-400">
          <AlertCircle size={18} className="shrink-0" />
          <p className="text-sm font-medium">{t(authError)}</p>
        </div>
      )}

      <form onSubmit={handleSave} noValidate className="flex flex-col gap-8">
        {/* ── Section 1: Hunter Identity ── */}
        <div className="mh-card flex flex-col gap-6">
          <div className="flex items-center justify-between border-b border-mh-slate-700/80 pb-4">
            <div className="flex items-center gap-2.5">
              <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-mh-gold-500/10 text-mh-gold-400">
                <User size={18} />
              </div>
              <div>
                <h2 className="text-base font-bold text-mh-slate-100">{t('Hunter Identity')}</h2>
                <p className="text-xs text-mh-slate-500">{t('Your hunter name, avatar, and credentials')}</p>
              </div>
            </div>

            {/* Role Badge */}
            {isLoggedIn && (
              <span
                className={cn(
                  'flex items-center gap-1.5 rounded-full px-3 py-1 text-xs font-bold uppercase tracking-wider',
                  isAdmin
                    ? 'bg-mh-gold-500/20 text-mh-gold-400 ring-1 ring-mh-gold-500/40'
                    : canModerate
                    ? 'bg-blue-500/20 text-blue-400 ring-1 ring-blue-500/40'
                    : 'bg-mh-slate-700 text-mh-slate-300',
                )}
              >
                {isAdmin ? (
                  <ShieldCheck size={13} className="text-mh-gold-400" />
                ) : (
                  <Shield size={13} />
                )}
                {t(profile?.role ?? 'Member')}
              </span>
            )}
          </div>

          <div className="flex flex-col md:flex-row gap-6 items-start">
            {/* Avatar preview and picker */}
            <div className="flex flex-col items-center gap-3 shrink-0 mx-auto md:mx-0">
              <div className="relative group">
                <div
                  className={cn(
                    'h-24 w-24 rounded-2xl overflow-hidden border-2 bg-mh-slate-800 flex items-center justify-center shadow-lg',
                    isAdmin
                      ? 'border-mh-gold-400 ring-4 ring-mh-gold-500/20'
                      : 'border-mh-slate-700',
                  )}
                >
                  {avatarUrl ? (
                    <img
                      src={avatarUrl}
                      alt={t(displayName || t('Hunter avatar'))}
                      className="h-full w-full object-cover"
                      onError={() => setAvatarUrl('')}
                    />
                  ) : (
                    <User size={40} className="text-mh-slate-500" />
                  )}
                </div>
              </div>

              <button
                type="button"
                onClick={() => setShowAvatarPicker(!showAvatarPicker)}
                className="flex items-center gap-1.5 rounded-lg border border-mh-slate-700 bg-mh-slate-800/80 px-3 py-1.5 text-xs font-medium text-mh-slate-300 hover:bg-mh-slate-700 transition-colors"
              >
                <ImageIcon size={13} />
                {showAvatarPicker ? t('Hide Presets') : t('Choose Monster Avatar')}
              </button>
            </div>

            {/* Form Fields */}
            <div className="flex-1 grid grid-cols-1 sm:grid-cols-2 gap-4 w-full">
              <div>
                <label className="block text-xs font-semibold text-mh-slate-300 mb-1.5">
                  {t('Display Name')}
                </label>
                <input
                  type="text"
                  value={displayName}
                  onChange={(e) => setDisplayName(e.target.value)}
                  placeholder={t('e.g. Master Hunter')}
                  className="w-full rounded-lg border border-mh-slate-700 bg-mh-slate-800/80 px-3 py-2 text-sm text-mh-slate-100 placeholder-mh-slate-600 outline-none focus:border-mh-gold-500/60 transition-colors"
                />
                <p className="text-[11px] text-mh-slate-500 mt-1">
                  {t('Shown in the menu and on feedback you send.')}
                </p>
              </div>

              <div>
                <label htmlFor="settings-username" className="block text-xs font-semibold text-mh-slate-300 mb-1.5">
                  {t('Username')}
                </label>
                <input
                  id="settings-username"
                  type="text"
                  maxLength={USERNAME_MAX}
                  aria-invalid={Boolean(usernameError)}
                  aria-describedby="settings-username-help"
                  value={username}
                  onChange={(e) => setUsername(e.target.value)}
                  placeholder={t('e.g. hunter99')}
                  disabled={!isLoggedIn}
                  className="w-full rounded-lg border border-mh-slate-700 bg-mh-slate-800/80 px-3 py-2 text-sm text-mh-slate-100 placeholder-mh-slate-600 outline-none focus:border-mh-gold-500/60 disabled:opacity-50 transition-colors"
                />
                <p
                  id="settings-username-help"
                  role={usernameError ? 'alert' : undefined}
                  className={cn('text-[11px] mt-1', usernameError ? 'text-red-400' : 'text-mh-slate-500')}
                >
                  {t(usernameError ??
                    (isLoggedIn ? t('Shown on builds and sets you share, including ones already shared. {USERNAME_HINT}', { USERNAME_HINT }) : t('Sign in to choose a username.')))}
                </p>
              </div>

              <div className="sm:col-span-2">
                <label className="block text-xs font-semibold text-mh-slate-300 mb-1.5">
                  {t('Avatar Image URL or Path')}
                </label>
                <input
                  type="text"
                  value={avatarUrl}
                  onChange={(e) => setAvatarUrl(e.target.value)}
                  placeholder={t('https://example.com/avatar.png or /images/monsters/...')}
                  className="w-full rounded-lg border border-mh-slate-700 bg-mh-slate-800/80 px-3 py-2 text-sm text-mh-slate-100 placeholder-mh-slate-600 outline-none focus:border-mh-gold-500/60 transition-colors font-mono text-xs"
                />
                <p className="text-[11px] text-mh-slate-500 mt-1">
                  {t('Supports external image URLs or local preset icon paths.')}
                </p>
              </div>

              {isLoggedIn && user?.email && (
                <div className="sm:col-span-2 rounded-lg border border-mh-slate-800 bg-mh-slate-900/60 p-3 flex items-center justify-between text-xs">
                  <span className="text-mh-slate-400">{t('Linked Account Email:')}</span>
                  <span className="font-semibold text-mh-slate-200 font-mono">{user.email}</span>
                </div>
              )}

              {/* Character preferences */}
              <div className="sm:col-span-2 pt-3 border-t border-mh-slate-700/60 grid grid-cols-1 sm:grid-cols-2 gap-4">
                {/* Equipment image preference */}
                <div>
                  <label className="block text-xs font-semibold text-mh-slate-300 mb-1.5">
                    {t('Equipment Images')}
                  </label>
                  <EquipmentGenderPicker value={equipmentGender} onChange={setEquipmentGender} className="max-w-xs" />
                  <p className="text-[11px] text-mh-slate-500 mt-1.5">
                    {t('Choose whether armour pieces are shown with male or female equipment images.')}
                  </p>
                </div>

                {/* Show Spoilers toggle */}
                <div>
                  <label className="block text-xs font-semibold text-mh-slate-300 mb-1.5">
                    {t('Spoiler Content')}
                  </label>
                  <button
                    type="button"
                    onClick={() => setShowSpoilers(!showSpoilers)}
                    className={cn(
                      'flex items-center justify-between w-full max-w-xs rounded-lg border px-3 py-2 text-xs font-semibold transition-colors',
                      showSpoilers
                        ? 'border-mh-gold-500/60 bg-mh-gold-500/10 text-mh-gold-300'
                        : 'border-mh-slate-700 bg-mh-slate-800 text-mh-slate-400 hover:text-mh-slate-200',
                    )}
                  >
                    <span className="flex items-center gap-2">
                      {showSpoilers ? <Eye size={15} className="text-mh-gold-400" /> : <EyeOff size={15} className="text-mh-slate-500" />}
                      <span>{t('Show Spoilers')}</span>
                    </span>
                    <span
                      className={cn(
                        'text-[10px] uppercase font-bold px-2 py-0.5 rounded-full border',
                        showSpoilers
                          ? 'border-mh-gold-500/40 bg-mh-gold-500/20 text-mh-gold-300'
                          : 'border-mh-slate-700 bg-mh-slate-900 text-mh-slate-500',
                      )}
                    >
                      {showSpoilers ? 'On' : t('Off')}
                    </span>
                  </button>
                  <p className="text-[11px] text-mh-slate-500 mt-1.5">
                    {t('Reveal unreleased or spoiler monster data, gear, and story details.')}
                  </p>
                </div>

                {/* Speed run notifications toggle */}
                <div id="speed-run-notifications">
                  <p className="block text-xs font-semibold text-mh-slate-300 mb-1.5">Notifications</p>
                  <button
                    type="button"
                    aria-pressed={notify}
                    aria-describedby="speed-run-notifications-help"
                    onClick={() => setNotify(!notify)}
                    className={cn(
                      'flex items-center justify-between w-full max-w-xs rounded-lg border px-3 py-2 text-xs font-semibold transition-colors',
                      notify
                        ? 'border-mh-gold-500/60 bg-mh-gold-500/10 text-mh-gold-300'
                        : 'border-mh-slate-700 bg-mh-slate-800 text-mh-slate-400 hover:text-mh-slate-200',
                    )}
                  >
                    <span className="flex items-center gap-2">
                      {notify ? <Bell size={15} className="text-mh-gold-400" /> : <BellOff size={15} className="text-mh-slate-500" />}
                      <span>Speed Run Notifications</span>
                    </span>
                    <span
                      className={cn(
                        'text-[10px] uppercase font-bold px-2 py-0.5 rounded-full border',
                        notify
                          ? 'border-mh-gold-500/40 bg-mh-gold-500/20 text-mh-gold-300'
                          : 'border-mh-slate-700 bg-mh-slate-900 text-mh-slate-500',
                      )}
                    >
                      {notify ? 'On' : 'Off'}
                    </span>
                  </button>
                  <p id="speed-run-notifications-help" className="text-[11px] text-mh-slate-500 mt-1.5">
                    Invites to add a speed run, and the orange dot when another hunter overtakes you. Save your preferences to keep the change.
                  </p>
                </div>
              </div>
            </div>
          </div>

          {/* Preset Avatar Selection Grid */}
          {showAvatarPicker && (
            <div className="rounded-xl border border-mh-slate-700/80 bg-mh-slate-900/90 p-4 mt-2">
              <div className="flex items-center justify-between mb-3">
                <p className="text-xs font-bold text-mh-gold-400 uppercase tracking-wider">
                  {t('Select a Monster Hunter Icon')}
                </p>
                <span className="text-[11px] text-mh-slate-500">{t('Click to apply')}</span>
              </div>
              <div className="grid grid-cols-3 sm:grid-cols-4 md:grid-cols-6 gap-3">
                {PRESET_AVATARS.map((avatar) => {
                  const isSelected = avatarUrl === avatar.url;
                  return (
                    <button
                      key={avatar.id}
                      type="button"
                      onClick={() => {
                        setAvatarUrl(avatar.url);
                        setShowAvatarPicker(false);
                      }}
                      className={cn(
                        'flex flex-col items-center gap-1.5 p-2 rounded-xl border text-center transition-all group',
                        isSelected
                          ? 'border-mh-gold-500 bg-mh-gold-500/10 ring-2 ring-mh-gold-500/30'
                          : 'border-mh-slate-800 bg-mh-slate-800/50 hover:border-mh-slate-600 hover:bg-mh-slate-800',
                      )}
                    >
                      <img
                        src={avatar.url}
                        alt={t(avatar.label)}
                        className="h-12 w-12 object-contain group-hover:scale-110 transition-transform"
                      />
                      <span className="text-[11px] font-medium text-mh-slate-300 truncate w-full">
                        {t(avatar.label)}
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>
          )}
        </div>

        {/* ── Profile image from the in-game Profile screen ── */}
        <ProfileImageUploader onSignIn={() => setLoginOpen(true)} />

        {/* ── Section 2: Default Landing Page ── */}
        <div className="mh-card flex flex-col gap-6">
          <div className="flex items-center gap-2.5 border-b border-mh-slate-700/80 pb-4">
            <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-mh-gold-500/10 text-mh-gold-400">
              <Compass size={18} />
            </div>
            <div>
              <h2 className="text-base font-bold text-mh-slate-100">{t('Default Startup Page')}</h2>
              <p className="text-xs text-mh-slate-500">
                {t('Choose which page loads automatically when you log in')}
              </p>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
            {availablePages.map((page) => {
              const Icon = page.icon;
              const isSelected = selectedDefaultPage === page.id;
              return (
                <button
                  key={page.id}
                  type="button"
                  onClick={() => setSelectedDefaultPage(page.id)}
                  className={cn(
                    'flex flex-col text-left p-3.5 rounded-xl border transition-all text-xs',
                    isSelected
                      ? 'border-mh-gold-500/80 bg-mh-gold-500/10 ring-2 ring-mh-gold-500/30'
                      : 'border-mh-slate-700/70 bg-mh-slate-800/40 hover:border-mh-slate-600 hover:bg-mh-slate-800/70',
                  )}
                >
                  <div className="flex items-center gap-2.5 mb-1.5">
                    <div
                      className={cn(
                        'flex h-7 w-7 items-center justify-center rounded-lg shrink-0',
                        isSelected
                          ? 'bg-mh-gold-500 text-mh-slate-950 font-bold'
                          : 'bg-mh-slate-700 text-mh-slate-400',
                      )}
                    >
                      <Icon size={14} />
                    </div>
                    <span className="font-bold text-sm text-mh-slate-100">{t(page.title)}</span>
                  </div>
                  <p className="text-mh-slate-400 leading-relaxed">{t(page.desc)}</p>
                </button>
              );
            })}
          </div>
        </div>

        {/* ── Section: Section Rarity Themes ── */}
        <div className="mh-card flex flex-col gap-6">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-mh-slate-700/80 pb-4">
            <div className="flex items-center gap-2.5">
              <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-[var(--bg-fine)] text-[var(--rarity-fine)] border border-[var(--rarity-fine)]/40">
                <Palette size={18} />
              </div>
              <div>
                <h2 className="text-base font-bold text-white flex items-center gap-2">
                  <span>{t('Section Rarity Themes')}</span>
                  <span className="text-[10px] font-mono text-[var(--accent-gold)] uppercase px-2 py-0.5 rounded bg-white/5 border border-white/10">
                    {t('Live Switcher')}
                  </span>
                </h2>
                <p className="text-xs text-[#A3A3A3]">
                  {t('Customize the color theme and rarity aura for each section of the Field Guide')}
                </p>
              </div>
            </div>

            <button
              type="button"
              onClick={() => resetSectionThemes()}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold text-[#A3A3A3] hover:text-white bg-white/5 hover:bg-white/10 border border-white/10 transition-colors w-fit"
            >
              <RotateCcw size={12} />
              <span>{t('Reset to Defaults')}</span>
            </button>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
            {SITE_SECTIONS.map((sec) => {
              const currentTheme = sectionThemes[sec.path] ?? DEFAULT_SECTION_THEMES[sec.path] ?? 'standard';
              const meta = THEME_REGISTRY[currentTheme];

              return (
                <div
                  key={sec.path}
                  className="p-3.5 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-panel-primary)] flex flex-col justify-between gap-3"
                >
                  <div>
                    <div className="flex items-center justify-between gap-2 mb-1">
                      <span className="font-bold text-sm text-white">
                        {t(sec.label)}
                        {!sec.live && (
                          <span className="ml-2 text-[9px] font-mono font-normal uppercase text-[#A3A3A3]/70">
                            {t('Not applied yet')}
                          </span>
                        )}
                      </span>
                      <span
                        className="px-2 py-0.5 rounded-full text-[10px] font-bold border"
                        style={{
                          borderColor: meta.colorHex,
                          color: meta.colorHex,
                          backgroundColor: meta.bgHex,
                        }}
                      >
                        {t(meta.label)}
                      </span>
                    </div>
                    <p className="text-[11px] text-[#A3A3A3] leading-relaxed mb-1">
                      {t(sec.description)}
                    </p>
                    <span className="text-[10px] font-mono text-[#A3A3A3]/60">{t(sec.path)}</span>
                  </div>

                  {/* Theme selector pills */}
                  <div className="flex flex-wrap gap-1 pt-2 border-t border-white/5">
                    {(Object.keys(THEME_REGISTRY) as RarityTheme[]).map((thKey) => {
                      const thMeta = THEME_REGISTRY[thKey];
                      const isSelected = currentTheme === thKey;

                      return (
                        <button
                          key={thKey}
                          type="button"
                          onClick={() => setSectionTheme(sec.path, thKey)}
                          title={`${thMeta.label} (${thMeta.colorName})`}
                          className={cn(
                            'flex items-center gap-1 px-2 py-1 rounded-md text-[10px] font-semibold border transition-all',
                            isSelected
                              ? 'ring-1 shadow-sm'
                              : 'border-white/10 bg-white/5 text-[#A3A3A3] hover:text-white hover:bg-white/10'
                          )}
                          style={
                            isSelected
                              ? {
                                  borderColor: thMeta.colorHex,
                                  color: thMeta.colorHex,
                                  backgroundColor: thMeta.bgHex,
                                }
                              : undefined
                          }
                        >
                          <span
                            className="w-1.5 h-1.5 rounded-full shrink-0"
                            style={{ backgroundColor: thMeta.colorHex }}
                          />
                          <span>{t(thMeta.label.split(' ')[0])}</span>
                        </button>
                      );
                    })}
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        {/* ── Section 3: Localization & Preferences ── */}
        <div className="mh-card flex flex-col gap-6">
          <div className="flex items-center gap-2.5 border-b border-mh-slate-700/80 pb-4">
            <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-mh-gold-500/10 text-mh-gold-400">
              <Globe size={18} />
            </div>
            <div>
              <h2 className="text-base font-bold text-mh-slate-100">{t('Language & Localization')}</h2>
              <p className="text-xs text-mh-slate-500">
                {t('Choose preferred language for monster names, skills, and UI elements')}
              </p>
            </div>
          </div>

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            {ENABLED_LOCALES.map((l) => (
              <button
                key={l.code}
                type="button"
                lang={l.htmlLang}
                onClick={() => setLocale(l.code)}
                aria-pressed={locale === l.code}
                className={cn(
                  'flex items-center justify-between p-3.5 rounded-xl border transition-all text-left',
                  locale === l.code
                    ? 'border-mh-gold-500/80 bg-mh-gold-500/10 ring-1 ring-mh-gold-500/30'
                    : 'border-mh-slate-700 bg-mh-slate-800/50 hover:bg-mh-slate-800',
                )}
              >
                <div>
                  <p className="font-bold text-sm text-mh-slate-100">{t(l.label)}</p>
                  <p className="text-xs text-mh-slate-400">{t(LANGUAGE_NOTE[l.code])}</p>
                </div>
                {locale === l.code && <CheckCircle2 size={16} className="text-mh-gold-400" />}
              </button>
            ))}
          </div>
          <p className="text-[11px] text-mh-slate-500">
            {t('Saving switches the site to this language. You can also change language at the bottom of any page.')}
          </p>
        </div>

        {/* ── Save Action Bar ── */}
        <div className="sticky bottom-4 z-20 flex items-center justify-between rounded-xl border border-mh-slate-700 bg-mh-slate-900/95 p-4 shadow-2xl backdrop-blur-md">
          <button
            type="button"
            onClick={handleReset}
            disabled={authLoading}
            className="flex items-center gap-2 rounded-lg border border-mh-slate-700 bg-mh-slate-800 px-4 py-2 text-xs font-semibold text-mh-slate-300 hover:bg-mh-slate-700 transition-colors"
          >
            <RotateCcw size={14} />
            {t('Reset Changes')}
          </button>

          <button
            type="submit"
            disabled={authLoading}
            className="flex items-center gap-2 rounded-xl bg-mh-gold-500 px-6 py-2.5 text-sm font-bold text-mh-slate-950 hover:bg-mh-gold-400 transition-colors shadow-lg disabled:opacity-50"
          >
            <Save size={16} />
            {authLoading ? t('Saving...') : t('Save Preferences')}
          </button>
        </div>
      </form>

      <LoginModal open={loginOpen} onClose={() => setLoginOpen(false)} />
    </div>
  );
}
