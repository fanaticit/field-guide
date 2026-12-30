// ─────────────────────────────────────────────────────────────
// RunInvite — a small card beside the Speed Runs icon that invites visitors to add
// a run: to the limited-time event, or with the build they just saved. It never
// takes the focus or covers the page, and goes away on the next page.
// lib/runInvite.ts decides when it may show.
// ─────────────────────────────────────────────────────────────
import { useEffect, useState, type CSSProperties } from 'react';
import { Link, useLocation } from 'react-router';
import { X } from 'lucide-react';
import { recordKey, useBoardRecords, useFeaturedBoards, useHasRun } from '../../hooks/useRuns';
import { useRunNotifications } from '../../hooks/useRunNotifications';
import { addRunPath, boardMonsters, boardPath, boardPeriod, hasCoOp, isLive, timeLeft, type RunBoard } from '../../lib/runs';
import {
  closeForToday, countPage, isClosedToday, isInvitePage, mayInvite, savedBuild, useJustSaved, waitForMorePages, type SavedBuild,
} from '../../lib/runInvite';
import { useAuthStore } from '../../store/authStore';
import { useUIStore } from '../../store/uiStore';
import EventArt from './EventArt';
import { resultText } from './parts';

/** Long enough to have started reading, or to have seen that the build was saved */
const DELAY_MS = 5000;
const SAVED_DELAY_MS = 2500;
const LINK = 'py-1.5 text-xs font-semibold text-[var(--theme-accent)] hover:underline';
const QUIET = 'py-1 text-xs font-semibold text-mh-slate-300 hover:text-white hover:underline';

interface Shown {
  path: string;
  /** Level with the Speed Runs icon */
  top: number | null;
  event: RunBoard | null;
  build: SavedBuild | null;
}

export default function RunInvite() {
  const { pathname } = useLocation();
  const theme = useUIStore((s) => s.getThemeForPath('/speed-runs'));
  const userId = useAuthStore((s) => s.user?.id);
  const authLoading = useAuthStore((s) => s.loading);
  const allowed = useRunNotifications() && !authLoading;
  // The page it could be shown on, once this visitor may be asked at all
  const [ask, setAsk] = useState<{ path: string; build: SavedBuild | null } | null>(null);
  const justSaved = useJustSaved((s) => s.build);
  const [shown, setShown] = useState<Shown | null>(null);

  useEffect(() => {
    countPage();
    setShown(null); // or it would still be there on coming back to this page
    setAsk(isInvitePage(pathname) && mayInvite() ? { path: pathname, build: savedBuild() } : null);
  }, [pathname]);

  // Asked on the planner itself only while the build has just been saved
  const now = justSaved && pathname.startsWith('/armory/planner') ? justSaved : null;
  const build = now ?? (ask?.path === pathname ? ask.build : null);
  const wanted = allowed && Boolean(now || ask?.path === pathname);
  const isShown = shown?.path === pathname;

  // Nothing is loaded for visitors who won't be asked
  const { data: boards, isError } = useFeaturedBoards(wanted);
  const event = boards?.event ?? null;
  const { data: hasRun } = useHasRun(wanted ? event?.id : undefined, userId);
  const { data: records } = useBoardRecords((wanted || isShown) && event ? [event.id] : []);
  // The event, unless this hunter has a run in it
  const known = isError || Boolean(boards && (!event || !userId || hasRun !== undefined));
  const eventId = event && !hasRun ? event.id : null;
  const ready = wanted && known && (build ? true : Boolean(eventId && records));

  useEffect(() => {
    if (!ready) return;
    const timer = window.setTimeout(() => {
      if (now) useJustSaved.setState({ build: null });
      if (document.querySelector('[aria-modal="true"]') || (now ? isClosedToday() : !mayInvite()) || !waitForMorePages()) return;
      const icon = document.getElementById('nav-runs')?.getBoundingClientRect();
      setShown({ path: pathname, top: icon ? icon.top + icon.height / 2 : null, event: eventId ? event : null, build });
    }, now ? SAVED_DELAY_MS : DELAY_MS);
    return () => window.clearTimeout(timer);
    // eslint-disable-next-line react-hooks/exhaustive-deps -- the IDs stand for the event and the build
  }, [ready, eventId, build?.id, Boolean(now), pathname]);

  if (!allowed || !shown || !isShown) return null;
  const live = shown.event && isLive(shown.event) ? shown.event : null;
  if (!live && !shown.build) return null;
  const best = live && (records?.get(recordKey(live.id, false)) ?? records?.get(recordKey(live.id, true)));
  const close = () => {
    closeForToday();
    setShown(null);
  };
  // Without an event, hunters pick from the Extreme Free Hunts, or any other challenge
  const addPath = addRunPath(live ?? { id: 'extreme' }) + (shown.build ? `&build=${shown.build.id}` : '');

  return (
    <aside
      data-rarity-theme={theme}
      aria-label="Speed run invite"
      className="section-theme run-invite"
      style={shown.top === null ? undefined : ({ '--anchor-y': `${shown.top}px` } as CSSProperties)}
    >
      <div className="relative isolate overflow-hidden rounded-2xl border border-[var(--theme-accent)] bg-mh-slate-900 p-3.5 shadow-2xl">
        {live && <EventArt board={live} faint />}
        <button
          type="button"
          onClick={close}
          aria-label="Close for today"
          title="Close for today"
          className="absolute right-1.5 top-1.5 rounded-lg bg-black/40 p-1.5 text-mh-slate-300 hover:text-white"
        >
          <X size={16} />
        </button>
        {shown.build ? (
          <>
            <p className="break-words pr-8 font-display text-base font-bold leading-tight text-white">Used “{shown.build.title}” in a hunt?</p>
            <p className="mt-2 text-sm text-mh-slate-100">Add a speed run with it, so other hunters can see how it plays.</p>
            {live && <p className="mt-1 text-xs text-mh-slate-200">{boardPeriod(live)} is on now. {timeLeft(live)}.</p>}
          </>
        ) : (
          live && (
            <>
              <p className="pr-8 font-display text-base font-bold leading-tight text-white">{boardPeriod(live)}</p>
              <p className="mt-0.5 text-xs text-mh-slate-200">
                {boardMonsters(live)}, {hasCoOp(live) ? 'solo or co-op' : 'solo only'}. {timeLeft(live)}.
              </p>
              <p className="mt-2 text-sm text-mh-slate-100">
                {best ? `${best.author?.username ?? 'A hunter'} is 1st with ${resultText(best, live)}. Can you beat it?` : 'Nobody has added a speed run yet, so 1st place is open.'}
              </p>
            </>
          )
        )}
        <div className="mt-3 flex flex-wrap items-center gap-x-4 gap-y-1">
          <Link to={addPath} className="btn-mho-gold !px-3 !py-1.5 !text-xs">Add your run</Link>
          {live && !shown.build && (
            <Link to={boardPath(live)} className={LINK}>{best ? 'Watch the runs' : 'See the board'}</Link>
          )}
          <button type="button" onClick={() => setShown(null)} className={QUIET}>Remind me later</button>
        </div>
        <Link to="/settings#speed-run-notifications" className="mt-1.5 inline-block text-[11px] text-mh-slate-300 underline-offset-2 hover:text-white hover:underline">
          Turn these off in your profile
        </Link>
      </div>
    </aside>
  );
}
