import { useLoaderData } from '../i18n/router';
import LandingPage from '../pages/LandingPage';
import { publicData } from '../seo/publicData';
import { isRatingPublic, type SiteRatingSummary } from '../lib/siteRating';
import { PAGES } from '../seo/pages';
import { buildMeta } from '../seo/meta';
import { absoluteUrl, GAME_NAME, SITE_NAME, YOUTUBE_CHANNEL_URL } from '../seo/site';
import { msg } from '../i18n/translate';

const page = PAGES.home;

/**
 * Build time: the site's real star rating (from site_ratings), so the home
 * page can show it and list it as aggregateRating. Never fails the build:
 * with no ratings table yet, the page is built without a rating.
 */
export async function loader(): Promise<SiteRatingSummary | null> {
  try {
    return await publicData().siteRating();
  } catch (err) {
    console.warn(`[home] site rating unavailable, building without it: ${(err as Error).message}`);
    return null;
  }
}

/** Browser navigation back to the home page: same data, straight from Supabase. */
export async function clientLoader(): Promise<SiteRatingSummary | null> {
  try {
    return await publicData().siteRating();
  } catch {
    return null;
  }
}

export function meta({ loaderData }: { loaderData?: SiteRatingSummary | null }) {
  // Google only accepts genuine ratings that are also visible on the page;
  // LandingPage shows the same numbers. Hidden until MIN_PUBLIC_RATINGS.
  const rating = isRatingPublic(loaderData)
    ? {
        aggregateRating: {
          '@type': 'AggregateRating',
          ratingValue: loaderData.value.toFixed(1),
          ratingCount: loaderData.count,
          bestRating: 5,
          worstRating: 1,
        },
      }
    : {};
  return buildMeta({
    title: page.title,
    rawTitle: true,
    description: page.description,
    path: page.path,
    jsonLd: [
      {
        '@context': 'https://schema.org',
        '@type': 'WebSite',
        name: SITE_NAME,
        alternateName: ['MHO Field Guide', msg('Field Guide')],
        url: absoluteUrl('/'),
        description: page.description,
        inLanguage: 'en',
        about: { '@type': 'VideoGame', name: GAME_NAME },
      },
      {
        '@context': 'https://schema.org',
        '@type': 'WebApplication',
        name: SITE_NAME,
        url: absoluteUrl('/'),
        applicationCategory: 'GameApplication',
        operatingSystem: 'Any',
        isAccessibleForFree: true,
        offers: { '@type': 'Offer', price: '0', priceCurrency: 'USD' },
        description: page.description,
        ...(YOUTUBE_CHANNEL_URL ? { sameAs: [YOUTUBE_CHANNEL_URL] } : {}),
        ...rating,
      },
    ],
  });
}

export default function Route() {
  const rating = useLoaderData<typeof clientLoader>();
  return <LandingPage rating={isRatingPublic(rating) ? rating : null} />;
}
