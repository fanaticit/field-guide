// ─────────────────────────────────────────────────────────────
// objectivesState.ts — what the Objectives page saves per hunter.
//
// Saved in public.user_tool_state (tool_key 'seasonal-objectives') when
// signed in, or in this browser for guests (see hooks/useToolState).
// The Free Hunt difficulty is a browser-only preference (localStorage).
// ─────────────────────────────────────────────────────────────
import { MAX_HELD, SEASON, type HeldEntry } from './objectivesLogic';

export const OBJECTIVES_TOOL_KEY = 'seasonal-objectives';
export const DIFFICULTY_STORAGE_KEY = 'fg-seasonal-freehunt-difficulty';

export const SUPERIOR_DAILY = 2;
export const EPIC_DAILY = 4;

export interface ObjectivesState {
  version: 1;
  season: string;
  held: HeldEntry[];
  /** Today's guaranteed appearance-part drops (max 2) */
  superior: boolean[];
  /** Today's guaranteed Radiant Crystal drops (max 4) */
  epic: boolean[];
  /**
   * Season appearance parts already owned (ids from public.seasonal_appearance_rewards).
   * Reserved: the tracker for these is coming once the artwork is in.
   */
  ownedAppearance: string[];
}

const boolList = (raw: unknown, n: number): boolean[] =>
  Array.from({ length: n }, (_, i) => (Array.isArray(raw) ? Boolean(raw[i]) : false));

function validEntry(e: unknown): e is HeldEntry {
  if (!e || typeof e !== 'object') return false;
  const x = e as Record<string, unknown>;
  if (typeof x.uid !== 'string') return false;
  if (x.kind === 'free_hunt') return typeof x.monsterId === 'string' && (x.action === 'hunt' || x.action === 'capture');
  if (x.kind === 'field') return typeof x.questId === 'string';
  return false;
}

export function normalizeObjectivesState(raw: unknown): ObjectivesState {
  const r = (raw && typeof raw === 'object' ? raw : {}) as Record<string, unknown>;
  const sameSeason = r.season === undefined || r.season === SEASON;
  const held = sameSeason && Array.isArray(r.held) ? r.held.filter(validEntry).slice(0, MAX_HELD) : [];
  return {
    version: 1,
    season: SEASON,
    held: held.map((h) => ({ ...h, addedAt: typeof h.addedAt === 'number' ? h.addedAt : Date.now() })),
    superior: boolList(r.superior, SUPERIOR_DAILY),
    epic: boolList(r.epic, EPIC_DAILY),
    ownedAppearance: Array.isArray(r.ownedAppearance) ? r.ownedAppearance.filter((x): x is string => typeof x === 'string') : [],
  };
}

export function newUid(): string {
  return `${Date.now().toString(36)}${Math.random().toString(36).slice(2, 7)}`;
}

export function readDifficulty(): number {
  if (typeof window === 'undefined') return 1;
  const n = Number(localStorage.getItem(DIFFICULTY_STORAGE_KEY));
  return n >= 1 && n <= 6 ? n : 0;
}

export function saveDifficulty(d: number) {
  try {
    localStorage.setItem(DIFFICULTY_STORAGE_KEY, String(d));
  } catch {
    /* storage unavailable */
  }
}
