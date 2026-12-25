// A hunter's public profile: browser-only, never pre-rendered, hidden from search engines.
import HunterProfile from '../pages/HunterProfile';
import { buildMeta } from '../seo/meta';

export function meta() {
  return buildMeta({ title: 'Hunter Profile', noindex: true });
}

export default function Route() {
  return <HunterProfile />;
}
