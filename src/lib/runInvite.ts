// ─────────────────────────────────────────────────────────────
// runInvite.ts — when a visitor is invited to add a speed run
// (components/runs/RunInvite.tsx), for the limited-time event that is running or
// for a build they saved. The rules:
//   • from a visitor's third page, and only on pages for reading. The one
//     exception is right after a hunter saves a new build.
//   • "Remind me later", or no answer: again after 3 to 5 more pages
//   • closing it: not again that day
//   • a run in the event, at any level: never again for that event
//   • off for good in Profile & Preferences (hooks/useRunNotifications)
// Kept in this browser only.
// ─────────────────────────────────────────────────────────────
import { create } from 'zustand';

const KEY = 'fg_run_invite';
const FIRST_PAGE = 3;
const WAIT_PAGES = [3, 4, 5];

/** Pages for reading. Home isn't here because it has its own panel for the event (RunSpotlight). */
const PAGES = ['/updates', '/challenges', '/monsters', '/weapons', '/adventurers', '/buddies', '/visages', '/meals', '/investigation-journey', '/seasonal'];
/** Pages that are only for reading themselves: the ones below them are tools */
const ONLY_THESE = ['/armory', '/gallery', '/gallery/sets'];

export interface SavedBuild {
  id: string;
  title: string;
}

interface InviteState {
  /** Pages opened so far */
  pages: number;
  /** Not before this many */
  from: number;
  /** The day it was closed, such as 2026-12-30 */
  closedOn: string | null;
  /** The last build they saved, until they close the invite or add a run with it */
  build: SavedBuild | null;
}

function read(): InviteState {
  const empty: InviteState = { pages: 0, from: FIRST_PAGE, closedOn: null, build: null };
  try {
    return { ...empty, ...(JSON.parse(localStorage.getItem(KEY) ?? '{}') as Partial<InviteState>) };
  } catch {
    return empty; // storage blocked or damaged
  }
}

function write(changes: Partial<InviteState>): boolean {
  try {
    localStorage.setItem(KEY, JSON.stringify({ ...read(), ...changes }));
    return true;
  } catch {
    return false;
  }
}

/** The visitor's own day */
const today = () => new Date().toLocaleDateString('en-CA');

export const countPage = () => void write({ pages: read().pages + 1 });

export function isInvitePage(pathname: string): boolean {
  const path = pathname.replace(/\/+$/, '') || '/';
  return ONLY_THESE.includes(path) || PAGES.some((p) => path === p || path.startsWith(`${p}/`));
}

export const isClosedToday = () => read().closedOn === today();
export const mayInvite = () => read().pages >= read().from && !isClosedToday();

/**
 * Waits 3 to 5 more pages. Called when the invite shows, so leaving it unanswered is
 * the same as "Remind me later". False when it couldn't be kept: the visitor would be
 * asked on every page, so they aren't asked at all.
 */
export const waitForMorePages = () => write({ from: read().pages + WAIT_PAGES[Math.floor(Math.random() * WAIT_PAGES.length)] });

export const closeForToday = () => void write({ closedOn: today(), build: null });

export const savedBuild = () => read().build;
export const forgetBuild = () => void write({ build: null });

/** A build that was saved just now, for asking about it straight away */
export const useJustSaved = create<{ build: SavedBuild | null }>(() => ({ build: null }));

/** Call when a hunter saves a new build */
export function buildWasSaved(build: SavedBuild) {
  write({ build });
  useJustSaved.setState({ build });
}
