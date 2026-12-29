import { msg } from '../i18n/translate';
// ─────────────────────────────────────────────────────────────
// banners.ts — Recruitment banner types and helpers shared by the
// Spoilers page (banners are never shown publicly).
//
// A banner's status is never stored: it is worked out from its start
// and end times, so it switches from Coming soon → Live → Ended on the
// day without a re-import or redeploy.
// ─────────────────────────────────────────────────────────────

export type BannerCategory = 'featured' | 'festival' | 'rotating' | 'buddy' | 'standard' | 'beginner' | 'other';

export interface BannerImage {
  src: string;
  caption: string;
}

export interface DBBanner {
  id: string;
  name: string;
  banner_type: string | null;
  category: BannerCategory;
  series: number | null;
  featured_type: string | null;
  featured_item_id: string | null;
  featured_name: string | null;
  featured_adventurer_id: string | null;
  featured_buddy_id: string | null;
  featured_monster: string | null;
  featured_weapon: string | null;
  start_at: string | null;
  end_at: string | null;
  is_permanent: boolean;
  rate_up_text: string | null;
  featured_pity: string | null;
  ssr_pool: string[];
  icon: string | null;
  hero_image: string | null;
  gallery: BannerImage[];
  is_spoiler: boolean;
  /** Optional note written by an admin, shown on the banner card */
  notes: string | null;
  sort_order: number;
}

export type BannerState = 'live' | 'upcoming' | 'ended' | 'permanent' | 'unscheduled';

/** Banners stay on the Spoilers page for 1 week after their start date, then drop off. */
export const SPOILER_BANNER_GRACE_MS = 7 * 24 * 60 * 60 * 1000;

export function showBannerOnSpoilers(b: Pick<DBBanner, 'start_at'>, now: number): boolean {
  if (!b.start_at) return true;
  const start = Date.parse(b.start_at);
  return Number.isNaN(start) || now - start <= SPOILER_BANNER_GRACE_MS;
}

/**
 * Signature (SSR) buddies and the adventurer each was designed for. The buddies
 * table only links default buddies (default_of_adventurer_id), so add new pairs here.
 */
const SIGNATURE_BUDDY_OWNER: Record<string, string> = {
  '320045': '110001', // Thornwind → Yumia
  '320046': '107004', // Aesko → Vitrana
};

export type BuddyLinkKind = 'signature' | 'default';

export const BUDDY_LINK_LABEL: Record<BuddyLinkKind, string> = {
  signature: 'Signature buddy',
  default: 'Default buddy',
};

/** The adventurer a buddy belongs to, and whether it is their signature or default buddy. */
export function buddyOwner(b: {
  id: string;
  default_of_adventurer_id?: string | null;
}): { adventurerId: string; kind: BuddyLinkKind } | null {
  if (b.default_of_adventurer_id) return { adventurerId: b.default_of_adventurer_id, kind: 'default' };
  const owner = SIGNATURE_BUDDY_OWNER[b.id];
  return owner ? { adventurerId: owner, kind: 'signature' } : null;
}

/**
 * Debut banner of each new adventurer that is still on the Spoilers page
 * (upcoming, or started less than a week ago). Reruns are left out.
 */
export function debutBanners(banners: DBBanner[], now: number): Map<string, DBBanner> {
  const first = new Map<string, DBBanner>();
  for (const b of banners) {
    if (!b.featured_adventurer_id || !b.start_at) continue;
    if (b.category !== 'featured' && b.category !== 'festival') continue;
    const seen = first.get(b.featured_adventurer_id);
    if (!seen?.start_at || Date.parse(b.start_at) < Date.parse(seen.start_at)) first.set(b.featured_adventurer_id, b);
  }
  return new Map([...first].filter(([, b]) => showBannerOnSpoilers(b, now)));
}

/** Human-friendly label for an unreleased buddy whose English name is still "TBA". */
export function buddySpoilerLabel(
  b: { name: string; tier: string; default_of_adventurer_id?: string | null; status_reason?: string | null },
  advNameById: Map<string, string>,
): string {
  if (b.name && b.name.toUpperCase() !== 'TBA') return b.name;
  const owner =
    (b.default_of_adventurer_id && advNameById.get(b.default_of_adventurer_id)) ||
    b.status_reason?.match(/–\s*([A-Za-z]+)'s buddy/i)?.[1];
  const kind = b.default_of_adventurer_id ? 'Default Buddy' : 'Signature Buddy';
  return owner ? `${owner}’s ${kind}` : `Unnamed Buddy (${b.tier})`;
}

export function bannerState(b: Pick<DBBanner, 'start_at' | 'end_at' | 'is_permanent'>, now: number): BannerState {
  if (b.is_permanent) return 'permanent';
  if (!b.start_at) return 'unscheduled';
  const start = Date.parse(b.start_at);
  const end = b.end_at ? Date.parse(b.end_at) : Infinity;
  if (now < start) return 'upcoming';
  if (now > end) return 'ended';
  return 'live';
}

export const STATE_LABEL: Record<BannerState, string> = {
  live: 'Live now',
  upcoming: 'Coming soon',
  ended: 'Ended',
  permanent: 'Always available',
  unscheduled: 'Not scheduled yet',
};

export const CATEGORY_INFO: Record<BannerCategory, { label: string; currency: string; accent: 'gold' | 'blue' | 'green' | 'slate' }> = {
  featured: { label: msg('Featured Recruitment'), currency: 'Featured Contracts', accent: 'gold' },
  festival: { label: msg('Festival Recruitment'), currency: 'Featured Contracts', accent: 'gold' },
  rotating: { label: msg('Rotating Recruitment'), currency: 'Standard Contracts', accent: 'blue' },
  buddy: { label: msg('Buddy Recruitment'), currency: 'Buddy recruitment', accent: 'green' },
  standard: { label: msg('Standard Recruitment'), currency: 'Standard Contracts', accent: 'slate' },
  beginner: { label: msg('Beginner\'s Recruitment'), currency: 'Standard Contracts', accent: 'slate' },
  other: { label: 'Recruitment', currency: '', accent: 'slate' },
};

const DATE_FMT = new Intl.DateTimeFormat('en-GB', {
  day: 'numeric',
  month: 'short',
  year: 'numeric',
  hour: '2-digit',
  minute: '2-digit',
  timeZone: 'UTC',
});

/** "27 Nov 2026, 03:00 UTC" — always UTC so the build and the browser agree. */
export function formatBannerDate(iso: string | null): string {
  if (!iso) return 'TBC';
  return `${DATE_FMT.format(new Date(iso))} UTC`;
}

/** "3d 4h", "5h 12m", "8m" */
export function formatDuration(ms: number): string {
  const mins = Math.max(0, Math.round(ms / 60000));
  const d = Math.floor(mins / 1440);
  const h = Math.floor((mins % 1440) / 60);
  const m = mins % 60;
  if (d > 0) return `${d}d ${h}h`;
  if (h > 0) return `${h}h ${m}m`;
  return `${m}m`;
}

/** "Ends in 3d 4h" / "Starts in 5d 1h" / null */
export function countdownText(b: DBBanner, state: BannerState, now: number): string | null {
  if (state === 'live' && b.end_at) return `Ends in ${formatDuration(Date.parse(b.end_at) - now)}`;
  if (state === 'upcoming' && b.start_at) return `Starts in ${formatDuration(Date.parse(b.start_at) - now)}`;
  return null;
}

/** Monster notes in the export are sometimes untranslated; only show readable ones. */
export function readable(text: string | null): string | null {
  return text && /[A-Za-z]/.test(text) ? text : null;
}

export function normalizeBanner(row: Record<string, unknown>): DBBanner {
  return {
    ...(row as unknown as DBBanner),
    ssr_pool: Array.isArray(row.ssr_pool) ? (row.ssr_pool as string[]) : [],
    gallery: Array.isArray(row.gallery) ? (row.gallery as BannerImage[]) : [],
    is_permanent: Boolean(row.is_permanent),
    is_spoiler: Boolean(row.is_spoiler),
  };
}

/** Order inside a group: live/upcoming by start date, ended newest first. */
export function sortBanners(list: DBBanner[], state: BannerState): DBBanner[] {
  const start = (b: DBBanner) => (b.start_at ? Date.parse(b.start_at) : 0);
  return list.slice().sort((a, b) =>
    state === 'ended' ? start(b) - start(a) : start(a) - start(b) || a.sort_order - b.sort_order,
  );
}
