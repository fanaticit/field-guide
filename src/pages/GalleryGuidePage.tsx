// ─────────────────────────────────────────────────────────────
// GalleryGuidePage (/gallery) — the Gallery's front page: what the Visage
// tools are for, which page to use when, and the loop to keep coming back to:
//
//   Scan / Video → Analyse → Play → Repeat
//
//   1. Visage Album Lv 25? Yes: confirm it (adds a Superior copy of every card
//      and hides the Road page). No: the Road to Album Lv25 comes first.
//   2. Read your cards in: Check my Card (screenshot) or a video of an ink.
//   3. Lock, keep or meld: My Cards → Compare.
//   4. A set for each adventurer: Visage Sets → Build Set, assign your copies.
//   5. Hunt and update: play, record the inks that changed, repeat.
//
// Screenshots live in public/img/gallery-guide/<name>.jpg (1348×860). Until one
// is there, a placeholder with the page's icon is shown instead.
// ─────────────────────────────────────────────────────────────
import { useEffect, useRef, useState, type ReactNode } from 'react';
import { Link } from '../i18n/router';
import { ArrowRight, BookOpenCheck, CheckCircle2, ChevronRight, Pause, Pin, Play, RefreshCw } from 'lucide-react';
import { ALBUM_PAGE_ID, GALLERY_PAGES, type GalleryPage } from '../lib/galleryPages';
import { useAlbumRewardClaim } from '../hooks/useAlbumRewardClaim';
import { useVisageSetsData } from '../hooks/useVisageSets';
import VisageAlbumReward from '../components/visage/VisageAlbumReward';
import { ensureUIStoreHydrated, useUIStore } from '../store/uiStore';
import { useAuthStore } from '../store/authStore';
import { DEFAULT_SECTION_THEMES } from '../config/themes';
import { GALLERY_GUIDE_VIDEO_URL } from '../seo/pages';
import { getYouTubeEmbedUrl } from '../lib/youtube';
import { linkPath } from '../seo/site';
import { cn } from '../lib/utils';
import { useT } from '../i18n/useT';
import { msg } from '../i18n/translate';

const page = (id: string) => GALLERY_PAGES.find((p) => p.id === id)!;

/** Scan / Video → Analyse → Play → Repeat */
const LOOP = [
  { label: msg('Scan / Video'), icon: '/img/ui/AggPageIcon_Side_TakePhotos.png', note: msg('Read your cards in') },
  { label: 'Analyse', icon: '/img/ui/study.png', note: msg('Lock, keep or meld') },
  { label: 'Play', icon: '/img/ui/monster.png', note: msg('Hunt, level, resketch') },
  { label: 'Repeat', icon: '/img/ui/TabIcon_Role_Amulet.png', note: msg('Record what changed') },
];

function Loop({ compact }: { compact?: boolean }) {
  const t = useT();
  return (
    <ol className={cn('flex flex-wrap items-center justify-center gap-1.5 sm:gap-2', compact && 'justify-start')} data-gallery-loop="">
      {LOOP.map((s, i) => (
        <li key={s.label} className="flex items-center gap-1.5 sm:gap-2">
          <span className="flex items-center gap-2 rounded-xl border border-[var(--theme-accent)]/40 bg-black/40 px-2.5 py-1.5">
            <img src={s.icon} alt="" draggable={false} className="h-7 w-7 object-contain" />
            <span className="leading-tight">
              <span className="block font-display text-xs font-bold uppercase tracking-wide text-white">{t(s.label)}</span>
              {!compact && <span className="block text-[10px] text-mh-slate-400">{t(s.note)}</span>}
            </span>
          </span>
          {i < LOOP.length - 1 ? (
            <ChevronRight size={16} className="text-[var(--theme-accent)]" aria-hidden="true" />
          ) : (
            <RefreshCw size={14} className="text-[var(--theme-accent)]" aria-label={t('and back to the start')} />
          )}
        </li>
      ))}
    </ol>
  );
}

/** A screenshot of a page (public/img/gallery-guide/<name>.jpg), or a placeholder until it's there */
function GuideShot({ name, alt, to, icon, fallback }: { name: string; alt: string; to: string; icon: string; fallback?: string }) {
  const t = useT();
  const sources = [`/img/gallery-guide/${name}.jpg`, ...(fallback ? [fallback] : [])];
  const [at, setAt] = useState(0);
  const src = sources[at];
  return (
    <Link
      to={linkPath(to)}
      className="group block overflow-hidden rounded-xl border border-[var(--theme-accent)]/30 bg-black/40 shadow-xl transition-shadow hover:shadow-[0_0_28px_rgba(222,194,103,0.25)]"
      data-guide-shot={name}
    >
      {src ? (
        <img
          src={src}
          alt={t(alt)}
          width={1348}
          height={860}
          loading="lazy"
          draggable={false}
          onError={() => setAt((n) => n + 1)}
          className="block h-auto w-full"
        />
      ) : (
        <div className="flex aspect-[1348/860] w-full flex-col items-center justify-center gap-2 bg-[radial-gradient(circle_at_50%_40%,rgba(222,194,103,0.12),transparent_65%)] p-4 text-center">
          <img src={icon} alt="" draggable={false} className="h-16 w-16 object-contain opacity-90 transition-transform group-hover:scale-105" />
          <p className="max-w-xs text-xs text-mh-slate-300">{t(alt)}</p>
          <span className="inline-flex items-center gap-1 text-[11px] font-bold text-[var(--theme-accent)]">
            {t('Open the page')}{' '}<ArrowRight size={12} />
          </span>
        </div>
      )}
    </Link>
  );
}

/**
 * Looping example screen recording that strictly lazy-loads LAST:
 * attaches `src` only after `window` load + idle AND once scrolled near the viewport.
 */
function GuideVideo({ src, alt, icon }: { src: string; alt: string; icon: string }) {
  const t = useT();
  const wrapRef = useRef<HTMLDivElement>(null);
  const videoRef = useRef<HTMLVideoElement>(null);
  const [pageSettled, setPageSettled] = useState(false);
  const [inView, setInView] = useState(false);
  const [everNearView, setEverNearView] = useState(false);
  const [loaded, setLoaded] = useState(false);
  const [pausedByUser, setPausedByUser] = useState(false);

  // 1. Wait until the rest of the page has finished loading + browser is idle
  useEffect(() => {
    if (typeof window === 'undefined') return;
    let idleId: number | null = null;
    let timerId: ReturnType<typeof setTimeout> | null = null;

    const scheduleIdle = () => {
      const ric = (window as unknown as { requestIdleCallback?: (cb: () => void, opts?: { timeout: number }) => number })
        .requestIdleCallback;
      if (ric) {
        idleId = ric(() => setPageSettled(true), { timeout: 2000 });
      } else {
        timerId = setTimeout(() => setPageSettled(true), 400);
      }
    };

    if (document.readyState === 'complete') {
      scheduleIdle();
    } else {
      window.addEventListener('load', scheduleIdle, { once: true });
    }

    return () => {
      window.removeEventListener('load', scheduleIdle);
      const cic = (window as unknown as { cancelIdleCallback?: (id: number) => void }).cancelIdleCallback;
      if (idleId !== null && cic) cic(idleId);
      if (timerId !== null) clearTimeout(timerId);
    };
  }, []);

  // 2. Observe proximity to viewport (only fetch once scrolled near; auto-pause when offscreen)
  useEffect(() => {
    const el = wrapRef.current;
    if (!el || typeof IntersectionObserver === 'undefined') {
      setEverNearView(true);
      setInView(true);
      return;
    }
    const observer = new IntersectionObserver(
      (entries) => {
        const entry = entries[0];
        if (!entry) return;
        setInView(entry.isIntersecting);
        if (entry.isIntersecting) setEverNearView(true);
      },
      { rootMargin: '200px 0px' },
    );
    observer.observe(el);
    return () => observer.disconnect();
  }, []);

  const shouldAttachSrc = pageSettled && everNearView;

  // 3. Play/pause cleanly based on visibility and user toggle
  useEffect(() => {
    const v = videoRef.current;
    if (!v || !shouldAttachSrc) return;
    if (inView && !pausedByUser) {
      v.play().catch(() => {
        /* autoplay policy fallback */
      });
    } else {
      v.pause();
    }
  }, [inView, pausedByUser, shouldAttachSrc, loaded]);

  const togglePlay = () => {
    const v = videoRef.current;
    if (!v) return;
    if (v.paused) {
      setPausedByUser(false);
      v.play().catch(() => {});
    } else {
      setPausedByUser(true);
      v.pause();
    }
  };

  return (
    <div
      ref={wrapRef}
      className="group relative aspect-[960/444] w-full overflow-hidden rounded-xl border border-[var(--theme-accent)]/30 bg-black/50 shadow-xl"
      data-guide-video="video-import"
    >
      {!loaded && (
        <div className="absolute inset-0 flex flex-col items-center justify-center gap-2 bg-[radial-gradient(circle_at_50%_40%,rgba(222,194,103,0.12),transparent_65%)] p-4 text-center">
          <img src={icon} alt="" draggable={false} className="h-12 w-12 object-contain opacity-90" />
          <p className="max-w-xs text-xs text-mh-slate-300">{t(alt)}</p>
          <span className="text-[10px] font-semibold text-mh-slate-400">
            {shouldAttachSrc ? t('Loading example video…') : t('Example video loads when in view')}
          </span>
        </div>
      )}

      {shouldAttachSrc && (
        <video
          ref={videoRef}
          src={src}
          aria-label={t(alt)}
          autoPlay
          loop
          muted
          playsInline
          preload="none"
          onLoadedData={() => setLoaded(true)}
          onClick={togglePlay}
          className={cn(
            'block h-full w-full cursor-pointer object-contain transition-opacity duration-300',
            loaded ? 'opacity-100' : 'opacity-0',
          )}
        />
      )}

      {loaded && (
        <button
          type="button"
          onClick={togglePlay}
          aria-label={pausedByUser ? t('Play example video') : t('Pause example video')}
          title={pausedByUser ? 'Play' : 'Pause'}
          className="absolute bottom-2 right-2 flex items-center gap-1 rounded-lg border border-white/20 bg-black/75 px-2 py-1 text-[10px] font-bold text-white backdrop-blur-sm transition-colors hover:border-[var(--theme-accent)]/70 hover:text-[var(--theme-accent)] cursor-pointer"
        >
          {pausedByUser ? <Play size={11} className="fill-current" /> : <Pause size={11} className="fill-current" />}
          <span>{pausedByUser ? 'Play' : 'Looping'}</span>
        </button>
      )}
    </div>
  );
}

function PageButton({ p, children }: { p: GalleryPage; children?: ReactNode }) {
  const t = useT();
  return (
    <Link
      to={linkPath(p.to)}
      className="inline-flex items-center gap-1.5 rounded-lg border border-[var(--theme-accent)]/60 bg-[var(--theme-accent)]/15 px-2.5 py-1.5 text-xs font-bold text-[var(--theme-accent)] transition-colors hover:bg-[var(--theme-accent)]/25"
    >
      <img src={p.icon} alt="" draggable={false} className="h-4 w-4 object-contain" />
      {children ?? t(p.label)}
      <ArrowRight size={12} />
    </Link>
  );
}

function Step({ n, title, lead, children, id }: { n: number; title: string; lead: ReactNode; children: ReactNode; id: string }) {
  const t = useT();
  return (
    <section id={id} className="mho-panel mho-card-rarity scroll-mt-4 space-y-4 rounded-2xl p-4 sm:p-5" data-guide-step={n}>
      <header className="flex items-start gap-3">
        <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full border-2 border-[var(--theme-accent)] font-display text-base font-black text-[var(--theme-accent)]">
          {n}
        </span>
        <div className="min-w-0 space-y-1">
          <h2 className="font-display text-base font-bold uppercase tracking-wide text-white sm:text-lg">{t(title)}</h2>
          <p className="text-xs leading-relaxed text-mh-slate-300 sm:text-sm">{lead}</p>
        </div>
      </header>
      {children}
    </section>
  );
}

/** Two columns: what to do (left) and the screenshot (right) */
function HowTo({ items, shot }: { items: ReactNode[]; shot: ReactNode }) {
  return (
    <div className="grid items-start gap-4 lg:grid-cols-2">
      <ol className="space-y-2 text-xs leading-relaxed text-mh-slate-300 sm:text-[13px]">
        {items.map((it, i) => (
          <li key={i} className="flex gap-2">
            <span className="mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-white/10 text-[10px] font-bold text-white">{i + 1}</span>
            <span className="min-w-0">{it}</span>
          </li>
        ))}
      </ol>
      {shot}
    </div>
  );
}

const B = ({ children }: { children: ReactNode }) => <strong className="font-semibold text-white">{children}</strong>;

/** Step 1: Visage Album Lv 25 — confirm it, or take the Road there first */
function AlbumStep() {
  const t = useT();
  const profile = useAuthStore((s) => s.profile);
  const { dbVisages, collectionMap, addSuperiorCopies } = useVisageSetsData({ showSpoilers: Boolean(profile?.show_spoilers) });
  const road = page(ALBUM_PAGE_ID);

  return (
    <Step
      n={1}
      id="album"
      title={t('Are you Visage Album Lv 25?')}
      lead={
        <>
          {t('At Visage Album Lv 25 you can unlock any Superior card from a Visage Box, so that comes first. Get there by owning every monster’s card at Superior, then everything else on this page is about making those cards better.')}
        </>
      }
    >
      <div className="grid items-start gap-4 lg:grid-cols-2">
        <div className="space-y-3">
          <VisageAlbumReward
            cards={dbVisages}
            collectionMap={collectionMap}
            addSuperiorCopies={addSuperiorCopies}
            trigger={({ open, claimed, claimedDate, isLoading }) =>
              claimed ? (
                <div className="space-y-2 rounded-xl border border-emerald-500/40 bg-emerald-500/10 p-3 text-xs text-emerald-100" data-album-lv25="done">
                  <p className="flex items-center gap-2 font-display text-sm font-bold">
                    <CheckCircle2 size={16} className="text-emerald-400" />{' '}{t('Album Lv 25 since')}{' '}{t(claimedDate)}
                  </p>
                  <p className="text-emerald-100/80">
                    {t('The Road to Album Lv25 page is now hidden from the Gallery bar. Start at step 2.')}
                  </p>
                  <Link to={linkPath(road.to)} className="inline-flex items-center gap-1 text-[11px] font-semibold text-emerald-300 hover:underline">
                    {t('Open the Road page anyway')}{' '}<ArrowRight size={11} />
                  </Link>
                </div>
              ) : (
                <div className="space-y-3 rounded-xl border border-white/10 bg-black/30 p-3" data-album-lv25="not-yet">
                  <div className="flex flex-wrap gap-2">
                    <button
                      type="button"
                      onClick={open}
                      disabled={isLoading}
                      className="btn-mho-gold flex items-center gap-1.5 !px-3 !py-2 !text-xs font-bold disabled:opacity-50"
                      data-album-lv25-yes=""
                    >
                      <BookOpenCheck size={14} />{' '}{t('Yes, I’m Lv 25')}
                    </button>
                    <Link to={linkPath(road.to)} className="btn-mho-panel flex items-center gap-1.5 !px-3 !py-2 !text-xs font-bold">
                      {t('Not yet: show me the Road')}{' '}<ArrowRight size={13} />
                    </Link>
                  </div>
                  <p className="text-[11px] leading-relaxed text-mh-slate-400">
                    <B>{t('Yes')}</B>{' '}{t('adds a Superior copy of every card to your collection and hides the Road page from the Gallery bar.')}{' '}
                    <B>{t('Not yet')}</B>{t(': the Road page lists every monster still missing a Superior card (or any rarity you pick), so you know what to hunt.')}
                  </p>
                </div>
              )
            }
          />
        </div>
        <GuideShot
          name="road-to-album"
          alt={t('Road to Visage Album Lv25: progress bars and the monsters still missing Superior')}
          to={road.to}
          icon={road.icon}
          fallback="/img/home/visage-collection.jpg"
        />
      </div>
    </Step>
  );
}

export default function GalleryGuidePage() {
  const t = useT();
  const theme = useUIStore((s) => s.sectionThemes['/gallery'] ?? DEFAULT_SECTION_THEMES['/gallery']);
  const pinnedNav = useUIStore((s) => s.pinnedNav);
  const togglePinnedNav = useUIStore((s) => s.togglePinnedNav);
  const { claimedAt } = useAlbumRewardClaim();

  useEffect(() => {
    ensureUIStoreHydrated();
  }, []);
  const claimedDate = claimedAt
    ? new Date(claimedAt).toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' })
    : null;
  const video = getYouTubeEmbedUrl(GALLERY_GUIDE_VIDEO_URL);
  const pages = GALLERY_PAGES;

  const check = page('gallery-check');
  const myCards = page('gallery-my-cards');
  const compare = page('gallery-compare');
  const sets = page('gallery-sets');
  const builder = page('gallery-builder');

  return (
    <div data-rarity-theme={theme} className="section-theme mx-auto max-w-6xl space-y-5 p-2 pb-6 text-white sm:p-4" data-gallery-guide="">
      {/* ── Hero: what the Gallery is for ── */}
      <header className="mho-panel mho-card-rarity space-y-4 rounded-2xl p-4 sm:p-6">
        <div className="flex items-start gap-3 sm:gap-4">
          <img src="/img/ui/TabIcon_Role_Amulet.png" alt="" draggable={false} className="h-12 w-12 shrink-0 object-contain sm:h-16 sm:w-16" />
          <div className="min-w-0 space-y-2">
            <h1 className="font-display text-xl font-bold uppercase tracking-wide sm:text-2xl">
              <span className="text-[var(--theme-accent)]">❖</span>{' '}{t('Gallery: get better Visage cards')}
            </h1>
            <p className="max-w-3xl text-xs leading-relaxed text-mh-slate-300 sm:text-sm">
              {t('Visage cards take a lot of brushes, Zenny and EXP, and the game doesn’t tell you which copies are worth it. These tools read your cards in from a screenshot or a screen recording, tell you which to')}{' '}<B>{t('lock')}</B>{t(', which to')}{' '}<B>{t('assign')}</B>{' '}{t('to an adventurer and which to leave for')}{' '}<B>{t('Visage Meld’s Quick Add')}</B>{t(', and help you build the best set for each adventurer with the cards you really own.')}
            </p>
          </div>
        </div>
        <Loop />
        {video && (
          <div className="mx-auto aspect-video w-full max-w-3xl overflow-hidden rounded-xl border border-[var(--theme-accent)]/40">
            <iframe
              src={video}
              title={t('How to use the Gallery')}
              allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share"
              allowFullScreen
              className="h-full w-full border-0"
            />
          </div>
        )}
      </header>

      {/* ── The pages, in the order you use them ── */}
      <section aria-labelledby="gallery-pages-title" className="space-y-2">
        <div className="flex flex-wrap items-baseline justify-between gap-2 px-1">
          <h2 id="gallery-pages-title" className="font-display text-sm font-bold uppercase tracking-wide text-[var(--theme-accent)]">
            {t('The Gallery’s pages')}
          </h2>
          <p className="text-[11px] text-mh-slate-400">
            {t('They’re also on the floating bar at the bottom of every Gallery page.')}{' '}<Pin size={10} className="inline rotate-45" />{' '}{t('Pin the ones you use most to the main bar.')}
          </p>
        </div>
        <ul className="grid gap-2 sm:grid-cols-2 lg:grid-cols-3">
          {pages.map((p) => {
            const pinned = pinnedNav.includes(p.id);
            const isAlbumDone = p.id === ALBUM_PAGE_ID && Boolean(claimedAt);
            return (
              <li
                key={p.id}
                className={cn(
                  'flex items-stretch gap-1 rounded-xl border transition-colors',
                  isAlbumDone
                    ? 'border-emerald-500/40 bg-emerald-500/10 hover:border-emerald-400/70'
                    : 'border-white/10 bg-black/30 hover:border-[var(--theme-accent)]/50',
                )}
                data-guide-page={p.id}
                data-album-lv25={isAlbumDone ? 'done' : undefined}
              >
                <Link to={linkPath(p.to)} className="flex min-w-0 flex-1 items-center gap-3 p-2.5">
                  <img
                    src={p.icon}
                    alt=""
                    draggable={false}
                    className="h-10 w-10 shrink-0 object-contain"
                    style={p.iconZoom ? { transform: `scale(${p.iconZoom})` } : undefined}
                  />
                  <span className="min-w-0">
                    <span className="flex items-center gap-1.5 font-display text-sm font-bold text-white">
                      {isAlbumDone && (
                        <span
                          className="inline-flex h-5 w-5 shrink-0 items-center justify-center rounded-full border border-emerald-400/80 bg-emerald-500/20 text-[11px] font-black text-emerald-300"
                          title={t('Step 1 complete')}
                        >
                          1
                        </span>
                      )}
                      <span className={cn('truncate', isAlbumDone && 'text-emerald-100')}>{t(p.label)}</span>
                      {isAlbumDone && <CheckCircle2 size={14} className="shrink-0 text-emerald-400" aria-hidden="true" />}
                    </span>
                    {isAlbumDone ? (
                      <span className="block text-[11px] font-medium leading-snug text-emerald-200/85">
                        {t('Album Lv 25')}{claimedDate ? t(' since {claimedDate}', { claimedDate }) : t(' complete')}{' '}{t('· Open Road anyway')}
                      </span>
                    ) : (
                      <span className="block text-[11px] leading-snug text-mh-slate-400">{t(p.blurb)}</span>
                    )}
                  </span>
                </Link>
                <button
                  type="button"
                  onClick={(e) => {
                    e.preventDefault();
                    e.stopPropagation();
                    togglePinnedNav(p.id);
                  }}
                  aria-pressed={pinned}
                  aria-label={pinned ? t('Unpin {label} from the main bar', { label: p.label }) : t('Pin {label} to the main bar', { label: p.label })}
                  title={pinned ? t('Unpin from the main bar') : t('Pin to the main bar')}
                  className={cn(
                    'shrink-0 rounded-r-xl px-2.5 transition-colors cursor-pointer',
                    pinned
                      ? 'text-[var(--theme-accent)]'
                      : isAlbumDone
                        ? 'text-emerald-300/70 hover:text-emerald-100'
                        : 'text-mh-slate-500 hover:text-white',
                  )}
                >
                  <Pin size={14} className={cn(pinned ? 'fill-current' : 'rotate-45')} />
                </button>
              </li>
            );
          })}
        </ul>
      </section>

      {/* ── 1. Album Lv 25 (hidden once confirmed so Step 2 moves straight up) ── */}
      {!claimedAt && <AlbumStep />}

      {/* ── 2. Read your cards in ── */}
      <Step
        n={2}
        id="read-in"
        title={t('Read your cards in')}
        lead={<>{t('No typing stats card by card. Check one card from a screenshot, or record your screen and read a whole ink at once into My Cards.')}</>}
      >
        <div className="space-y-5">
          <div className="space-y-2">
            <h3 className="font-display text-sm font-bold text-white">{t('One card: Check my Card')}</h3>
            <HowTo
              items={[
                <>{t('In the game, open the card’s details and take a')}{' '}<B>{t('screenshot')}</B>.</>,
                <>{t('On Check my Card press')}{' '}<B>{t('Scan')}</B>{' '}{t('and pick the screenshot (you can pick several). The card, ink, level, base effects and resketch slots are filled in for you.')}</>,
                <><B>{t('Before you invest')}</B>{' '}{t('at the top tells you if the card is worth levelling, what it costs to Lv 10 and how likely a resketch is to beat your slots.')}</>,
                <>{t('Press')}{' '}<B>{t('Save')}</B>{' '}{t('to keep it in My Cards, or')}{' '}<B>{t('Compare')}</B>{' '}{t('to put it next to your other copies.')}</>,
              ]}
              shot={<GuideShot name="check-my-card" alt={t('Check my Card with a scanned card and the Before you invest advice')} to={check.to} icon={check.icon} />}
            />
            <div className="flex flex-wrap gap-2">
              <PageButton p={check}>{t('Open Check my Card')}</PageButton>
            </div>
          </div>

          <div className="space-y-2 border-t border-white/10 pt-4">
            <h3 className="font-display text-sm font-bold text-white">{t('A whole ink: a screen recording')}</h3>
            <HowTo
              items={[
                <>{t('In the game open')}{' '}<B>{t('Visage')}</B>{t(', use')}{' '}<B>{t('Set Filter')}</B>{' '}{t('to show')}{' '}<B>{t('one ink')}</B>{t(', and start a')}{' '}<B>{t('screen recording')}</B>.</>,
                <>{t('Tap each card in turn and stay on it for about a second, scrolling down for the rest. Then stop the recording.')}</>,
                <>{t('On My Cards (or Check my Card) press')}{' '}<B>{t('Video')}</B>{' '}{t('and choose the recording. It’s read on your device, never uploaded. Every card is read, with its in-game')}{' '}<B>{t('lock')}</B>.</>,
                <>{t('Check the list and press save.')}{' '}<B>{t('Replace all')}</B>{' '}{t('makes My Cards match the video exactly, so cards you melded since last time are removed.')}</>,
              ]}
              shot={
                <GuideVideo
                  src="/img/gallery-guide/video-import.mp4"
                  alt={t('Example screen recording of one ink to import into My Cards')}
                  icon="/img/ui/BtnIcon_Player02.png"
                />
              }
            />
            <div className="flex flex-wrap gap-2">
              <PageButton p={myCards}>{t('Open My Cards')}</PageButton>
            </div>
          </div>
        </div>
      </Step>

      {/* ── 3. Lock, keep or meld ── */}
      <Step
        n={3}
        id="lock-keep-meld"
        title={t('Lock, keep or meld')}
        lead={
          <>
            {t('Visage Meld’s')}{' '}<B>{t('Quick Add')}</B>{' '}{t('takes every card that isn’t locked or assigned to an adventurer. So lock the cards worth levelling, assign the ones your sets use (leave them at Lv 1), and let Quick Add roll the rest into new visages.')}
          </>
        }
      >
        <HowTo
          items={[
            <>{t('On My Cards pick an ink and press')}{' '}<B>{t('Lock, keep or meld')}</B>{t('. Your copies open side by side on Compare, best first.')}</>,
            <>{t('Under each card’s stats the')}{' '}<B>{t('Suggested action')}</B>{' '}{t('row says what to do:')}{' '}<span className="text-amber-200">{t('Lock it')}</span>{' '}{t('(worth levelling, or already levelled),')}{' '}<span className="text-sky-200">{t('Assign it')}</span>{' '}{t('(in one of your sets) or')}{' '}<span className="text-mh-slate-200">{t('Meld it')}</span>. <B>{t('Locked in game')}</B>{' '}{t('by the card’s name shows it’s already locked.')}</>,
            <>{t('In the game, lock the “Lock it” cards and assign the “Assign it” cards to their adventurer. Tap')}{' '}<B>{t('I’ve locked it in game')}</B>{' '}{t('so the site knows too.')}</>,
            <>{t('Go to')}{' '}<B>{t('Visage Meld → Quick Add')}</B>{' '}{t('and roll everything else.')}</>,
          ]}
          shot={<GuideShot name="compare" alt={t('Compare: copies of a card side by side with the suggested action under each one')} to={compare.to} icon={compare.icon} />}
        />
        <div className="flex flex-wrap gap-2">
          <PageButton p={myCards}>{t('Pick an ink in My Cards')}</PageButton>
          <PageButton p={compare}>{t('Open Compare')}</PageButton>
        </div>
      </Step>

      {/* ── 4. A set for each adventurer ── */}
      <Step
        n={4}
        id="sets"
        title={t('Build a set for each adventurer')}
        lead={<>{t('Know what you’re building towards. Make one Visage set for each adventurer you play, then see how close your own cards get you.')}</>}
      >
        <HowTo
          items={[
            <>{t('On')}{' '}<B>{t('Visage Sets')}</B>{' '}{t('load a set the community has shared, or start your own in')}{' '}<B>{t('Build Set')}</B>{t('. Pick the adventurer it’s for.')}</>,
            <><B>{t('Plan the set')}</B>{' '}{t('with any cards to see the ink set bonuses and core effect you’re aiming for.')}</>,
            <>{t('Switch to')}{' '}<B>{t('Use My Cards')}</B>{t(': auto-assign picks your best copy for each slot, or tap a copy to assign it yourself. You see where you are now and which bonuses are already active.')}</>,
            <>{t('Press')}{' '}<B>{t('Make active')}</B>{' '}{t('to make it that adventurer’s')}{' '}<B>{t('active set')}</B>{t('. A copy can only be in one active set, so each adventurer keeps their own cards; other sets stay as plans. The top of Visage Sets shows every adventurer’s active set and what it still needs.')}</>,
            <>{t('For a missing card or a weak copy, set a')}{' '}<B>{t('challenge')}</B>{t(': the roll you want to hunt for next.')}</>,
            <>{t('Share your finished set with the community and link it to your Build Planner build.')}</>,
          ]}
          shot={
            <GuideShot
              name="visage-sets"
              alt={t('Visage Sets showing each adventurer’s active set, ink bonuses, and point slots')}
              to={sets.to}
              icon={sets.icon}
              fallback="/img/home/visage-sets.jpg"
            />
          }
        />
        <div className="flex flex-wrap gap-2">
          <PageButton p={sets}>{t('Browse Visage Sets')}</PageButton>
          <PageButton p={builder}>{t('Build a set')}</PageButton>
        </div>
      </Step>

      {/* ── 5. Hunt and update ── */}
      <Step
        n={5}
        id="hunt-and-update"
        title={t('Hunt, then update')}
        lead={<>{t('Go and play. New drops, levels and resketches change your cards, so come back and record the inks that changed.')}</>}
      >
        <div className="space-y-4">
          <ol className="grid gap-2 text-xs leading-relaxed text-mh-slate-300 sm:grid-cols-2 lg:grid-cols-4 sm:text-[13px]">
            <li className="rounded-xl border border-white/10 bg-black/30 p-3">
              <p className="mb-1 flex items-center gap-1.5 font-display text-sm font-bold text-white">
                <img src="/img/ui/AggPageIcon_Side_TakePhotos.png" alt="" className="h-5 w-5" />{' '}{t('Scan / Video')}
              </p>
              {t('Record each ink you played with: new, upgraded or melded cards.')}{' '}<B>{t('Replace all')}</B>{' '}{t('keeps My Cards in step with the game.')}
            </li>
            <li className="rounded-xl border border-white/10 bg-black/30 p-3">
              <p className="mb-1 flex items-center gap-1.5 font-display text-sm font-bold text-white">
                <img src="/img/ui/study.png" alt="" className="h-5 w-5" />{' '}{t('Analyse')}
              </p>
              <B>{t('Lock, keep or meld')}</B>{' '}{t('on Compare. Better copy? Swap it into your set in Build Set and send the old one to Quick Add.')}
            </li>
            <li className="rounded-xl border border-white/10 bg-black/30 p-3">
              <p className="mb-1 flex items-center gap-1.5 font-display text-sm font-bold text-white">
                <img src="/img/ui/monster.png" alt="" className="h-5 w-5" />{' '}{t('Play')}
              </p>
              {t('Level and resketch only the locked cards.')}{' '}<B>{t('Before you invest')}</B>{' '}{t('on Check my Card tells you if it’s worth the brushes.')}
            </li>
            <li className="rounded-xl border border-white/10 bg-black/30 p-3">
              <p className="mb-1 flex items-center gap-1.5 font-display text-sm font-bold text-white">
                <RefreshCw size={16} className="text-[var(--theme-accent)]" />{' '}{t('Repeat')}
              </p>
              {t('Each time round your sets get closer to the one you’re building towards, and your challenges get ticked off.')}
            </li>
          </ol>
          <Loop compact />
        </div>
      </Step>
    </div>
  );
}
