// Shared bits for the site star rating (no browser or Supabase imports, so
// the build-time code can use them too).

export interface SiteRatingSummary {
  /** Average rating, 1 decimal place, or null when nobody has rated yet. */
  value: number | null;
  count: number;
}

/**
 * The average is only shown, and only added to the home page's structured
 * data (aggregateRating), once this many people have rated. A handful of
 * ratings looks odd to visitors and to Google.
 */
export const MIN_PUBLIC_RATINGS = 10;

export function isRatingPublic(s: SiteRatingSummary | null | undefined): s is SiteRatingSummary & { value: number } {
  return Boolean(s && s.value !== null && s.count >= MIN_PUBLIC_RATINGS);
}

export function toSummary(row: { rating_value: number | string | null; rating_count: number | string } | null | undefined): SiteRatingSummary {
  return {
    value: row?.rating_value === null || row?.rating_value === undefined ? null : Number(row.rating_value),
    count: Number(row?.rating_count ?? 0),
  };
}
