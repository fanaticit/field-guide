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
import { Link } from 'react-router';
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

const page = (id: string) => GALLERY_PAGES.find((p) => p.id === id)!;

/** Scan / Video → Analyse → Play → Repeat */
const LOOP = [
  { label: 'Scan / Video', icon: '/img/ui/AggPageIcon_Side_TakePhotos.png', note: 'Read your cards in' },
  { label: 'Analyse', icon: '/img/ui/study.png', note: 'Lock, keep or meld' },
  { label: 'Play', icon: '/img/ui/monster.png', note: 'Hunt, level, resketch' },
  { label: 'Repeat', icon: '/img/ui/TabIcon_Role_Amulet.png', note: 'Record what changed' },
];

function Loop({ compact }: { compact?: boolean }) {
  return (
    <ol className={cn('flex flex-wrap items-center justify-center gap-1.5 sm:gap-2', compact && 'justify-start')} data-gallery-loop="">
      {LOOP.map((s, i) => (
        <li key={s.label} className="flex items-center gap-1.5 sm:gap-2">
          <span className="flex items-center gap-2 rounded-xl border border-[var(--theme-accent)]/40 bg-black/40 px-2.5 py-1.5">
            <img src={s.icon} alt="" draggable={false} className="h-7 w-7 object-contain" />
            <span className="leading-tight">
              <span className="block font-display text-xs font-bold uppercase tracking-wide text-white">{s.label}</span>
              {!compact && <span className="block text-[10px] text-mh-slate-400">{s.note}</span>}
            </span>
          </span>
          {i < LOOP.length - 1 ? (
            <ChevronRight size={16} className="text-[var(--theme-accent)]" aria-hidden="true" />
          ) : (
            <RefreshCw size={14} className="text-[var(--theme-accent)]" aria-label="and back to the start" />
          )}
        </li>
      ))}
    </ol>
  );
}

/** A screenshot of a page (public/img/gallery-guide/<name>.jpg), or a placeholder until it's there */
function GuideShot({ name, alt, to, icon, fallback }: { name: string; alt: string; to: string; icon: string; fallback?: string }) {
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
          alt={alt}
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
          <p className="max-w-xs text-xs text-mh-slate-300">{alt}</p>
          <span className="inline-flex items-center gap-1 text-[11px] font-bold text-[var(--theme-accent)]">
            Open the page <ArrowRight size={12} />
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
          <p className="max-w-xs text-xs text-mh-slate-300">{alt}</p>
          <span className="text-[10px] font-semibold text-mh-slate-400">
            {shouldAttachSrc ? 'Loading example video…' : 'Example video loads when in view'}
          </span>
        </div>
      )}

      {shouldAttachSrc && (
        <video
          ref={videoRef}
          src={src}
          aria-label={alt}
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
          aria-label={pausedByUser ? 'Play example video' : 'Pause example video'}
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
  return (
    <Link
      to={linkPath(p.to)}
      className="inline-flex items-center gap-1.5 rounded-lg border border-[var(--theme-accent)]/60 bg-[var(--theme-accent)]/15 px-2.5 py-1.5 text-xs font-bold text-[var(--theme-accent)] transition-colors hover:bg-[var(--theme-accent)]/25"
    >
      <img src={p.icon} alt="" draggable={false} className="h-4 w-4 object-contain" />
      {children ?? p.label}
      <ArrowRight size={12} />
    </Link>
  );
}

function Step({ n, title, lead, children, id }: { n: number; title: string; lead: ReactNode; children: ReactNode; id: string }) {
  return (
    <section id={id} className="mho-panel mho-card-rarity scroll-mt-4 space-y-4 rounded-2xl p-4 sm:p-5" data-guide-step={n}>
      <header className="flex items-start gap-3">
        <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full border-2 border-[var(--theme-accent)] font-display text-base font-black text-[var(--theme-accent)]">
          {n}
        </span>
        <div className="min-w-0 space-y-1">
          <h2 className="font-display text-base font-bold uppercase tracking-wide text-white sm:text-lg">{title}</h2>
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
  const profile = useAuthStore((s) => s.profile);
  const { dbVisages, collectionMap, addSuperiorCopies } = useVisageSetsData({ showSpoilers: Boolean(profile?.show_spoilers) });
  const road = page(ALBUM_PAGE_ID);

  return (
    <Step
      n={1}
      id="album"
      title="Are you Visage Album Lv 25?"
      lead={
        <>
          At Visage Album Lv 25 you can unlock any Superior card from a Visage Box, so that comes first. Get there by owning every monster’s card
          at Superior, then everything else on this page is about making those cards better.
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
                    <CheckCircle2 size={16} className="text-emerald-400" /> Album Lv 25 since {claimedDate}
                  </p>
                  <p className="text-emerald-100/80">
                    The Road to Album Lv25 page is now hidden from the Gallery bar. Start at step 2.
                  </p>
                  <Link to={linkPath(road.to)} className="inline-flex items-center gap-1 text-[11px] font-semibold text-emerald-300 hover:underline">
                    Open the Road page anyway <ArrowRight size={11} />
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
                      <BookOpenCheck size={14} /> Yes, I’m Lv 25
                    </button>
                    <Link to={linkPath(road.to)} className="btn-mho-panel flex items-center gap-1.5 !px-3 !py-2 !text-xs font-bold">
                      Not yet: show me the Road <ArrowRight size={13} />
                    </Link>
                  </div>
                  <p className="text-[11px] leading-relaxed text-mh-slate-400">
                    <B>Yes</B> adds a Superior copy of every card to your collection and hides the Road page from the Gallery bar.{' '}
                    <B>Not yet</B>: the Road page lists every monster still missing a Superior card (or any rarity you pick), so you know what to hunt.
                  </p>
                </div>
              )
            }
          />
        </div>
        <GuideShot
          name="road-to-album"
          alt="Road to Visage Album Lv25: progress bars and the monsters still missing Superior"
          to={road.to}
          icon={road.icon}
          fallback="/img/home/visage-collection.jpg"
        />
      </div>
    </Step>
  );
}

export default function GalleryGuidePage() {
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
              <span className="text-[var(--theme-accent)]">❖</span> Gallery: get better Visage cards
            </h1>
            <p className="max-w-3xl text-xs leading-relaxed text-mh-slate-300 sm:text-sm">
              Visage cards take a lot of brushes, Zenny and EXP, and the game doesn’t tell you which copies are worth it. These tools read
              your cards in from a screenshot or a screen recording, tell you which to <B>lock</B>, which to <B>assign</B> to an adventurer
              and which to leave for <B>Visage Meld’s Quick Add</B>, and help you build the best set for each adventurer with the cards you
              really own.
            </p>
          </div>
        </div>
        <Loop />
        {video && (
          <div className="mx-auto aspect-video w-full max-w-3xl overflow-hidden rounded-xl border border-[var(--theme-accent)]/40">
            <iframe
              src={video}
              title="How to use the Gallery"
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
            The Gallery’s pages
          </h2>
          <p className="text-[11px] text-mh-slate-400">
            They’re also on the floating bar at the bottom of every Gallery page. <Pin size={10} className="inline rotate-45" /> Pin the ones
            you use most to the main bar.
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
                          title="Step 1 complete"
                        >
                          1
                        </span>
                      )}
                      <span className={cn('truncate', isAlbumDone && 'text-emerald-100')}>{p.label}</span>
                      {isAlbumDone && <CheckCircle2 size={14} className="shrink-0 text-emerald-400" aria-hidden="true" />}
                    </span>
                    {isAlbumDone ? (
                      <span className="block text-[11px] font-medium leading-snug text-emerald-200/85">
                        Album Lv 25{claimedDate ? ` since ${claimedDate}` : ' complete'} · Open Road anyway
                      </span>
                    ) : (
                      <span className="block text-[11px] leading-snug text-mh-slate-400">{p.blurb}</span>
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
                  aria-label={pinned ? `Unpin ${p.label} from the main bar` : `Pin ${p.label} to the main bar`}
                  title={pinned ? 'Unpin from the main bar' : 'Pin to the main bar'}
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
        title="Read your cards in"
        lead={<>No typing stats card by card. Check one card from a screenshot, or record your screen and read a whole ink at once into My Cards.</>}
      >
        <div className="space-y-5">
          <div className="space-y-2">
            <h3 className="font-display text-sm font-bold text-white">One card: Check my Card</h3>
            <HowTo
              items={[
                <>In the game, open the card’s details and take a <B>screenshot</B>.</>,
                <>On Check my Card press <B>Scan</B> and pick the screenshot (you can pick several). The card, ink, level, base effects and resketch slots are filled in for you.</>,
                <><B>Before you invest</B> at the top tells you if the card is worth levelling, what it costs to Lv 10 and how likely a resketch is to beat your slots.</>,
                <>Press <B>Save</B> to keep it in My Cards, or <B>Compare</B> to put it next to your other copies.</>,
              ]}
              shot={<GuideShot name="check-my-card" alt="Check my Card with a scanned card and the Before you invest advice" to={check.to} icon={check.icon} />}
            />
            <div className="flex flex-wrap gap-2">
              <PageButton p={check}>Open Check my Card</PageButton>
            </div>
          </div>

          <div className="space-y-2 border-t border-white/10 pt-4">
            <h3 className="font-display text-sm font-bold text-white">A whole ink: a screen recording</h3>
            <HowTo
              items={[
                <>In the game open <B>Visage</B>, use <B>Set Filter</B> to show <B>one ink</B>, and start a <B>screen recording</B>.</>,
                <>Tap each card in turn and stay on it for about a second, scrolling down for the rest. Then stop the recording.</>,
                <>On My Cards (or Check my Card) press <B>Video</B> and choose the recording. It’s read on your device, never uploaded. Every card is read, with its in-game <B>lock</B>.</>,
                <>Check the list and press save. <B>Replace all</B> makes My Cards match the video exactly, so cards you melded since last time are removed.</>,
              ]}
              shot={
                <GuideVideo
                  src="/img/gallery-guide/video-import.mp4"
                  alt="Example screen recording of one ink to import into My Cards"
                  icon="/img/ui/BtnIcon_Player02.png"
                />
              }
            />
            <div className="flex flex-wrap gap-2">
              <PageButton p={myCards}>Open My Cards</PageButton>
            </div>
          </div>
        </div>
      </Step>

      {/* ── 3. Lock, keep or meld ── */}
      <Step
        n={3}
        id="lock-keep-meld"
        title="Lock, keep or meld"
        lead={
          <>
            Visage Meld’s <B>Quick Add</B> takes every card that isn’t locked or assigned to an adventurer. So lock the cards worth levelling,
            assign the ones your sets use (leave them at Lv 1), and let Quick Add roll the rest into new visages.
          </>
        }
      >
        <HowTo
          items={[
            <>On My Cards pick an ink and press <B>Lock, keep or meld</B>. Your copies open side by side on Compare, best first.</>,
            <>Under each card’s stats the <B>Suggested action</B> row says what to do: <span className="text-amber-200">Lock it</span> (worth levelling, or already levelled), <span className="text-sky-200">Assign it</span> (in one of your sets) or <span className="text-mh-slate-200">Meld it</span>. <B>Locked in game</B> by the card’s name shows it’s already locked.</>,
            <>In the game, lock the “Lock it” cards and assign the “Assign it” cards to their adventurer. Tap <B>I’ve locked it in game</B> so the site knows too.</>,
            <>Go to <B>Visage Meld → Quick Add</B> and roll everything else.</>,
          ]}
          shot={<GuideShot name="compare" alt="Compare: copies of a card side by side with the suggested action under each one" to={compare.to} icon={compare.icon} />}
        />
        <div className="flex flex-wrap gap-2">
          <PageButton p={myCards}>Pick an ink in My Cards</PageButton>
          <PageButton p={compare}>Open Compare</PageButton>
        </div>
      </Step>

      {/* ── 4. A set for each adventurer ── */}
      <Step
        n={4}
        id="sets"
        title="Build a set for each adventurer"
        lead={<>Know what you’re building towards. Make one Visage set for each adventurer you play, then see how close your own cards get you.</>}
      >
        <HowTo
          items={[
            <>On <B>Visage Sets</B> load a set the community has shared, or start your own in <B>Build Set</B>. Pick the adventurer it’s for.</>,
            <><B>Plan the set</B> with any cards to see the ink set bonuses and core effect you’re aiming for.</>,
            <>Switch to <B>Use My Cards</B>: auto-assign picks your best copy for each slot, or tap a copy to assign it yourself. You see where you are now and which bonuses are already active.</>,
            <>Press <B>Make active</B> to make it that adventurer’s <B>active set</B>. A copy can only be in one active set, so each adventurer keeps their own cards; other sets stay as plans. The top of Visage Sets shows every adventurer’s active set and what it still needs.</>,
            <>For a missing card or a weak copy, set a <B>challenge</B>: the roll you want to hunt for next.</>,
            <>Share your finished set with the community and link it to your Build Planner build.</>,
          ]}
          shot={
            <GuideShot
              name="visage-sets"
              alt="Visage Sets showing each adventurer’s active set, ink bonuses, and point slots"
              to={sets.to}
              icon={sets.icon}
              fallback="/img/home/visage-sets.jpg"
            />
          }
        />
        <div className="flex flex-wrap gap-2">
          <PageButton p={sets}>Browse Visage Sets</PageButton>
          <PageButton p={builder}>Build a set</PageButton>
        </div>
      </Step>

      {/* ── 5. Hunt and update ── */}
      <Step
        n={5}
        id="hunt-and-update"
        title="Hunt, then update"
        lead={<>Go and play. New drops, levels and resketches change your cards, so come back and record the inks that changed.</>}
      >
        <div className="space-y-4">
          <ol className="grid gap-2 text-xs leading-relaxed text-mh-slate-300 sm:grid-cols-2 lg:grid-cols-4 sm:text-[13px]">
            <li className="rounded-xl border border-white/10 bg-black/30 p-3">
              <p className="mb-1 flex items-center gap-1.5 font-display text-sm font-bold text-white">
                <img src="/img/ui/AggPageIcon_Side_TakePhotos.png" alt="" className="h-5 w-5" /> Scan / Video
              </p>
              Record each ink you played with: new, upgraded or melded cards. <B>Replace all</B> keeps My Cards in step with the game.
            </li>
            <li className="rounded-xl border border-white/10 bg-black/30 p-3">
              <p className="mb-1 flex items-center gap-1.5 font-display text-sm font-bold text-white">
                <img src="/img/ui/study.png" alt="" className="h-5 w-5" /> Analyse
              </p>
              <B>Lock, keep or meld</B> on Compare. Better copy? Swap it into your set in Build Set and send the old one to Quick Add.
            </li>
            <li className="rounded-xl border border-white/10 bg-black/30 p-3">
              <p className="mb-1 flex items-center gap-1.5 font-display text-sm font-bold text-white">
                <img src="/img/ui/monster.png" alt="" className="h-5 w-5" /> Play
              </p>
              Level and resketch only the locked cards. <B>Before you invest</B> on Check my Card tells you if it’s worth the brushes.
            </li>
            <li className="rounded-xl border border-white/10 bg-black/30 p-3">
              <p className="mb-1 flex items-center gap-1.5 font-display text-sm font-bold text-white">
                <RefreshCw size={16} className="text-[var(--theme-accent)]" /> Repeat
              </p>
              Each time round your sets get closer to the one you’re building towards, and your challenges get ticked off.
            </li>
          </ol>
          <Loop compact />
        </div>
      </Step>
    </div>
  );
}
