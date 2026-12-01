// Route module for the Seasonal › Objectives page (/seasonal/objectives).
// /seasonal redirects here while Seasonal has a single page.
// The tool loads quests in the browser; at build time the page summary
// (ToolFallback) is pre-rendered so search engines can read what the page is.
import SeasonalObjectives from '../pages/seasonal/Objectives';
import ToolFallback from '../components/seo/ToolFallback';
import { PAGES } from '../seo/pages';
import { buildMeta } from '../seo/meta';

const page = PAGES.seasonalObjectives;

export function meta() {
  return buildMeta({ title: page.title, description: page.description, path: page.path });
}

export async function clientLoader() {
  return null;
}

export function HydrateFallback() {
  return <ToolFallback page={page} />;
}

export default function Route() {
  return (
    <div className="px-1 sm:px-6 pb-6 pt-2 sm:pt-3 lg:px-8 lg:pb-8 lg:pt-4 min-h-full">
      <SeasonalObjectives />
    </div>
  );
}
