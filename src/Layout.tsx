// ─────────────────────────────────────────────────────────────
// Layout.tsx — Root layout shell.
// Renders the persistent chrome (MainNav, Footer) and
// an <Outlet /> where the active route's page component renders.
// ─────────────────────────────────────────────────────────────
import { Outlet, Link, useLocation } from './i18n/router';
import { useUIStore } from './store/uiStore';
import MainNav from './components/layout/MainNav';
import GalleryPageBar from './components/layout/GalleryPageBar';
import GuestCollectionSync from './components/auth/GuestCollectionSync';
import ChooseUsername from './components/auth/ChooseUsername';
import RunInvite from './components/runs/RunInvite';
import SiteRating from './components/rating/SiteRating';
import { cn } from './lib/utils';
import { msg } from './i18n/translate';
import { useT } from './i18n/useT';
import { useLoadGameNames } from './i18n/gameNames';
import LanguageSwitcher, { LanguageSuggestion } from './components/i18n/LanguageSwitcher';

// Plain links to every tool page. The side navigation opens sub-menus on
// click, so this row makes sure every page is one link away for visitors
// and for search engines.
const SITE_LINKS = [
  { to: '/armory/', label: msg('Community Builds') },
  { to: '/armory/planner/', label: msg('Build Planner') },
  { to: '/armory/armour/', label: msg('Armour') },
  { to: '/gallery/', label: msg('Gallery guide') },
  { to: '/gallery/sets/', label: msg('Visage Sets') },
  { to: '/gallery/set/', label: msg('Build Set') },
  { to: '/gallery/collection/', label: msg('Road to Visage Album Lv25') },
  { to: '/gallery/my-cards/', label: msg('My Cards') },
  { to: '/gallery/check/', label: msg('Card Checker') },
  { to: '/challenges/', label: msg('Challenges') },
  { to: '/challenges/monsters/', label: msg('Monster Field Guide') },
  { to: '/speed-runs/', label: msg('Speed Runs') },
  { to: '/updates/', label: msg('Game Updates') },
];

export default function Layout() {
  const { getThemeForPath } = useUIStore();
  const { pathname } = useLocation();
  const activeTheme = getThemeForPath(pathname);
  const t = useT();
  useLoadGameNames();

  return (
    <div id="app-root" className="relative min-h-screen bg-texture overflow-x-clip" style={{ overflowX: 'clip' }}>
      {/* Cinematic Outlanders Ambient Lighting & Vignette */}
      <div
        aria-hidden="true"
        className="pointer-events-none fixed inset-0 z-0"
        style={{
          background: [
            // Top ambient sunlight / lantern ray
            'radial-gradient(ellipse 75% 40% at 50% -5%, rgba(255, 215, 0, 0.12) 0%, rgba(201, 160, 66, 0.04) 50%, transparent 80%)',
            // Campfire / ambient warm light in upper-left
            'radial-gradient(circle 600px at 15% 15%, rgba(245, 158, 11, 0.07) 0%, transparent 70%)',
            // Deep cinematic edge vignette
            'radial-gradient(ellipse at center, transparent 35%, rgba(6, 7, 9, 0.85) 100%)',
          ].join(', '),
        }}
      />

      {/* Offers the Chinese / Japanese site to visitors whose browser uses that language */}
      <LanguageSuggestion />

      {/* Main navigation — left rail on desktop/landscape, bottom bar on mobile portrait */}
      <MainNav />

      {/* Tells visitors about the limited-time event, a few times at most */}
      <RunInvite />

      {/* Copies collections saved in this browser into the account after login */}
      <GuestCollectionSync />

      {/* New Google accounts choose their username once */}
      <ChooseUsername />

      {/* Main area — offset by the nav rail & themed by active section */}
      <div
        id="main-content"
        className={cn(
          'app-content relative flex min-h-screen flex-col',
          `rarity-theme-${activeTheme}`,
        )}
      >
        {/* Page content — active route renders here */}
        <main id="page-main" className="flex-1">
          <Outlet />
          {/* Gallery pages: room for the floating Gallery bar */}
          {pathname.startsWith('/gallery') && <div aria-hidden="true" className="h-20" />}
        </main>

        {/* The Gallery's pages, floating over every Gallery page */}
        {pathname.startsWith('/gallery') && <GalleryPageBar />}

        {/* Footer */}
        <footer className="border-t border-mh-slate-800 px-6 py-5 flex flex-col items-center justify-center gap-3">
          <SiteRating />
          <LanguageSwitcher />
          <p className="rounded-full border border-[var(--border-active)]/20 bg-[var(--bg-superior)] px-4 py-1.5 text-center text-xs font-medium uppercase tracking-wider text-[var(--accent-gold)]/70 sm:text-sm">
            {t('Unofficial Fan Project – Not affiliated with Capcom or TiMi Studio Group')}
          </p>
          <p className="text-center text-xs text-mh-slate-600">
            {t('Field Guide © {year} — Monster Hunter Outlanders Community Tracker', { year: new Date().getFullYear() })}
          </p>
          <nav aria-label={t('Site pages')} className="flex max-w-4xl flex-wrap justify-center gap-x-4 gap-y-1 text-[11px] font-medium text-mh-slate-500">
            {SITE_LINKS.map((l) => (
              <Link key={l.to} to={l.to} className="hover:text-mh-slate-300 transition-colors">{t(l.label)}</Link>
            ))}
          </nav>
          <nav aria-label={t('Game data')} className="flex flex-wrap justify-center gap-x-4 gap-y-1 text-[11px] font-medium text-mh-slate-500">
            <span className="text-mh-slate-600">{t('Game data:')}</span>
            <Link to="/monsters/" className="hover:text-mh-slate-300 transition-colors">{t('Monsters')}</Link>
            <Link to="/weapons/" className="hover:text-mh-slate-300 transition-colors">{t('Weapons')}</Link>
            <Link to="/adventurers/" className="hover:text-mh-slate-300 transition-colors">{t('Adventurers')}</Link>
            <Link to="/buddies/" className="hover:text-mh-slate-300 transition-colors">{t('Buddies')}</Link>
            <Link to="/visages/" className="hover:text-mh-slate-300 transition-colors">{t('Visage Cards')}</Link>
          </nav>
          <div className="flex gap-4 text-[11px] font-medium text-mh-slate-500">
            <Link to="/privacy/" className="hover:text-mh-slate-300 transition-colors">{t('Privacy Policy')}</Link>
            <Link to="/terms/" className="hover:text-mh-slate-300 transition-colors">{t('Terms of Service')}</Link>
          </div>
        </footer>
      </div>
    </div>
  );
}
