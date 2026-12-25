// ─────────────────────────────────────────────────────────────
// hunterId.ts — Public IDs for hunters. A profile page is addressed by the
// account's random ID and shows a short form of it, never the username or
// Google name.
// ─────────────────────────────────────────────────────────────

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export const isUserId = (id: string | undefined): id is string => Boolean(id && UUID.test(id));

export const profilePath = (userId: string) => `/profile/${userId}`;

/** "Hunter 4F7A2C91" — the first 8 characters. Only a label: links always use the full ID. */
export const hunterLabel = (userId: string) => `Hunter ${userId.slice(0, 8).toUpperCase()}`;
