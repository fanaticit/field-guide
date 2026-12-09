// Route module for the Seasonal › Objectives page (/seasonal/objectives).
// /seasonal redirects here while Seasonal has a single page.
// The interactive tracker needs the visitor's own held quests, so it only
// renders in the browser. At build time the page summary, S0 Epic Chest rules
// and FAQ (SeasonalObjectivesGuide) are pre-rendered so search engines and AI
// assistants can index and quote them. The guide is also shown under the tool.
import SeasonalObjectives from '../pages/seasonal/Objectives';
import ToolFallback from '../components/seo/ToolFallback';
import SeasonalObjectivesGuide from '../components/guides/SeasonalObjectivesGuide';
import { SEASONAL_OBJECTIVES_FAQ } from '../components/guides/seasonalObjectivesFaq';
import { PAGES } from '../seo/pages';
import { breadcrumbJsonLd, buildMeta } from '../seo/meta';
import { absoluteUrl, canonicalPath } from '../seo/site';

const page = PAGES.seasonalObjectives;

export function meta() {
  const url = absoluteUrl(canonicalPath(page.path));
  return buildMeta({
    title: page.title,
    rawTitle: true,
    description: page.description,
    path: page.path,
    jsonLd: [
      {
        '@context': 'https://schema.org',
        '@type': 'FAQPage',
        url,
        mainEntity: SEASONAL_OBJECTIVES_FAQ.map((f) => ({
          '@type': 'Question',
          name: f.q,
          acceptedAnswer: { '@type': 'Answer', text: f.a },
        })),
      },
      {
        '@context': 'https://schema.org',
        '@type': 'WebApplication',
        name: 'Monster Hunter Outlanders Anonymous Requests Tracker',
        url,
        applicationCategory: 'GameApplication',
        operatingSystem: 'Any',
        isAccessibleForFree: true,
        description: page.description,
      },
      breadcrumbJsonLd([
        { name: 'Home', path: '/' },
        { name: 'Seasonal Objectives', path: page.path },
      ]),
    ],
  });
}

export async function clientLoader() {
  return null;
}

export function HydrateFallback() {
  return (
    <div className="px-1 sm:px-6 pb-6 pt-2 sm:pt-3 lg:px-8 lg:pb-8 lg:pt-4">
      <ToolFallback page={page} />
      <SeasonalObjectivesGuide />
    </div>
  );
}

export default function Route() {
  return (
    <div className="px-1 sm:px-6 pb-6 pt-2 sm:pt-3 lg:px-8 lg:pb-8 lg:pt-4 min-h-full">
      <SeasonalObjectives />
      <SeasonalObjectivesGuide />
    </div>
  );
}
