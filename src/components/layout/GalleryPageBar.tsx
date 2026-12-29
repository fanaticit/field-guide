// ─────────────────────────────────────────────────────────────
// GalleryPageBar — a floating bar on every Gallery page with the Gallery's
// pages, in the order a hunter uses them (the main menu's Gallery icon goes
// straight to the Gallery guide instead of opening a list).
//
// The pin button switches to pin mode: tap pages to pin them to the main bar,
// the same pins as before (uiStore.pinnedNav). Once Visage Album Lv 25 is
// confirmed, the Road to Album Lv25 page leaves the bar.
// ─────────────────────────────────────────────────────────────
import { useState } from 'react';
import { Link, useLocation } from '../../i18n/router';
import { Check, Pin } from 'lucide-react';
import { ALBUM_PAGE_ID, GALLERY_GUIDE_PATH, GALLERY_PAGES } from '../../lib/galleryPages';
import { useAlbumRewardClaim } from '../../hooks/useAlbumRewardClaim';
import { useUIStore } from '../../store/uiStore';
import { useVisageBuilderStore } from '../../store/visageBuilderStore';
import { linkPath } from '../../seo/site';
import { cn } from '../../lib/utils';
import { useT } from '../../i18n/useT';

export default function GalleryPageBar() {
  const t = useT();
  const { pathname } = useLocation();
  const path = pathname.length > 1 ? pathname.replace(/\/+$/, '') : pathname;
  const { claimedAt } = useAlbumRewardClaim();
  const pinnedNav = useUIStore((s) => s.pinnedNav);
  const togglePinnedNav = useUIStore((s) => s.togglePinnedNav);
  const buildId = useVisageBuilderStore((s) => s.buildId);
  const [pinMode, setPinMode] = useState(false);

  const pages = GALLERY_PAGES.filter((p) => p.id !== ALBUM_PAGE_ID || !claimedAt || pinnedNav.includes(p.id) || p.isActive(path));
  const onGuide = path === GALLERY_GUIDE_PATH;

  const item = 'relative flex items-center gap-2 rounded-xl px-2 py-1.5 text-[11px] font-bold transition-colors';

  return (
    <div className="gallery-bar" data-gallery-bar="">
      {pinMode && (
        <p className="pointer-events-auto mx-auto mb-1 w-fit rounded-lg bg-black/80 px-2 py-0.5 text-center text-[10px] text-mh-slate-300">
          {t('Tap a page to pin it to the main bar, so it’s one tap away from anywhere on the site.')}
        </p>
      )}
      <nav
        aria-label={t('Gallery pages')}
        className="pointer-events-auto flex max-w-full items-center gap-0.5 overflow-x-auto rounded-2xl border border-[var(--border-active)]/40 bg-mh-slate-900/95 p-1 shadow-[0_8px_30px_rgba(0,0,0,0.6)] backdrop-blur-md"
      >
        <Link
          to={linkPath(GALLERY_GUIDE_PATH)}
          aria-current={onGuide ? 'page' : undefined}
          title={t('Gallery Guide')}
          className={cn(item, onGuide ? 'bg-[var(--accent-gold)]/15 text-[var(--accent-gold)]' : 'text-mh-slate-300 hover:bg-white/5 hover:text-white')}
          data-gallery-bar-item="guide"
        >
          <img
            src="/img/ui/TabIcon_Role_Amulet.png"
            alt=""
            draggable={false}
            className="h-6 w-6 object-contain"
            style={{ transform: 'scale(1.25)' }}
          />
          <span className={cn(!onGuide && 'hidden xl:inline')}>{t('Guide')}</span>
        </Link>
        <span className="mx-0.5 h-6 w-px shrink-0 bg-white/10" aria-hidden="true" />

        {pages.map((p) => {
          const active = p.isActive(path);
          const pinned = pinnedNav.includes(p.id);
          const to = p.id === 'gallery-builder' && buildId ? `/gallery/set?build=${buildId}` : p.to;
          const inner = (
            <>
              <img
                src={p.icon}
                alt=""
                draggable={false}
                className="h-6 w-6 object-contain"
                style={{ transform: `scale(${(p.iconZoom ?? 1) * 1.25})` }}
              />
              <span className={cn(!active && !pinMode && 'hidden xl:inline', pinMode && 'hidden sm:inline')}>{t(p.short)}</span>
              {(pinMode || pinned) && (
                <Pin
                  size={pinMode ? 11 : 8}
                  strokeWidth={2.5}
                  className={cn(
                    pinMode ? 'ml-0.5' : 'absolute right-0.5 top-0.5',
                    pinned ? 'fill-current text-[var(--accent-gold)]' : 'rotate-45 text-mh-slate-500',
                  )}
                  aria-hidden="true"
                />
              )}
            </>
          );
          return pinMode ? (
            <button
              key={p.id}
              type="button"
              onClick={() => togglePinnedNav(p.id)}
              aria-pressed={pinned}
              aria-label={pinned ? t('Unpin {label} from the main bar', { label: p.label }) : t('Pin {label} to the main bar', { label: p.label })}
              title={pinned ? t('Unpin from the main bar') : t('Pin to the main bar')}
              className={cn(item, pinned ? 'bg-[var(--accent-gold)]/15 text-[var(--accent-gold)]' : 'text-mh-slate-300 hover:bg-white/5 hover:text-white')}
              data-gallery-bar-item={p.id}
            >
              {inner}
            </button>
          ) : (
            <Link
              key={p.id}
              to={linkPath(to)}
              aria-current={active ? 'page' : undefined}
              title={t(p.label)}
              className={cn(item, active ? 'bg-[var(--accent-gold)]/15 text-[var(--accent-gold)]' : 'text-mh-slate-300 hover:bg-white/5 hover:text-white')}
              data-gallery-bar-item={p.id}
            >
              {inner}
            </Link>
          );
        })}

        <span className="mx-0.5 h-6 w-px shrink-0 bg-white/10" aria-hidden="true" />
        <button
          type="button"
          onClick={() => setPinMode((v) => !v)}
          aria-pressed={pinMode}
          title={pinMode ? 'Done' : 'Pin'}
          aria-label={pinMode ? t('Done pinning') : t('Pin pages to the main bar')}
          className={cn(
            item,
            pinMode ? 'bg-[var(--accent-gold)] text-slate-950' : 'text-mh-slate-400 hover:bg-white/5 hover:text-white',
          )}
          data-gallery-bar-pin=""
        >
          {pinMode ? <Check size={17} strokeWidth={3} /> : <Pin size={17} className="rotate-45" />}
          <span className={cn(!pinMode && 'hidden xl:inline')}>{pinMode ? 'Done' : 'Pin'}</span>
        </button>
      </nav>
    </div>
  );
}
