// Route module for the Speed Runs page (/speed-runs).
// Boards and runs load in the browser; the page's summary is pre-rendered.
import SpeedRuns from '../pages/SpeedRuns';
import ToolFallback from '../components/seo/ToolFallback';
import { PAGES } from '../seo/pages';
import { buildMeta } from '../seo/meta';

const page = PAGES.speedRuns;

export function meta() {
  return buildMeta({ title: page.title, rawTitle: true, description: page.description, path: page.path });
}

export async function clientLoader() {
  return null;
}

export function HydrateFallback() {
  return <ToolFallback page={page} />;
}

export default function Route() {
  return <SpeedRuns />;
}
