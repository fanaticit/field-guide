// Route module for the Weapons Collection & Compare tool (/challenges/weapons).
// The interactive tool needs the visitor's own data, so it renders in the
// browser after hydration. At build time the page summary, highest-damage
// weapons table and dynamic FAQ (from public game data) are pre-rendered so
// search engines and AI assistants can read them. The guide is also shown
// under the tool.
import { useLoaderData } from 'react-router';
import { useHydrated } from '../hooks/useHydrated';
import WeaponGuide from '../pages/investigation-notes/WeaponGuide';
import ToolFallback from '../components/seo/ToolFallback';
import WeaponsPageGuide from '../components/guides/WeaponsPageGuide';
import { buildWeaponFaqs } from '../components/guides/weaponGuideFaq';
import { publicData, type WeaponsGuideData } from '../seo/publicData';
import { PAGES } from '../seo/pages';
import { breadcrumbJsonLd, buildMeta } from '../seo/meta';
import { absoluteUrl, canonicalPath } from '../seo/site';

const page = PAGES.challengeWeapons;

/** Build time: public weapon stats & damage leaders by type for the guide/FAQ. */
export async function loader(): Promise<WeaponsGuideData> {
  return publicData().weaponsGuide();
}

/** Browser navigation: load public guide data without blocking the interactive tool. */
export async function clientLoader(): Promise<WeaponsGuideData | null> {
  try {
    return await publicData().weaponsGuide();
  } catch {
    return null;
  }
}

export function meta({ loaderData }: { loaderData?: WeaponsGuideData | null }) {
  const faq = buildWeaponFaqs(loaderData ?? null);
  const url = absoluteUrl(canonicalPath(page.path));
  return buildMeta({
    title: page.title,
    description: page.description,
    path: page.path,
    jsonLd: [
      {
        '@context': 'https://schema.org',
        '@type': 'FAQPage',
        url,
        mainEntity: faq.map((f) => ({
          '@type': 'Question',
          name: f.q,
          acceptedAnswer: { '@type': 'Answer', text: f.a },
        })),
      },
      {
        '@context': 'https://schema.org',
        '@type': 'WebApplication',
        name: 'Monster Hunter Outlanders Weapons Collection & Comparison Tool',
        url,
        applicationCategory: 'GameApplication',
        operatingSystem: 'Any',
        isAccessibleForFree: true,
        description: page.description,
      },
      breadcrumbJsonLd([
        { name: 'Home', path: '/' },
        { name: 'Hunter’s Challenges', path: '/challenges' },
        { name: 'Weapons', path: page.path },
      ]),
    ],
  });
}

export default function Route() {
  const data = useLoaderData<typeof clientLoader>();
  const hydrated = useHydrated();
  return (
    <>
      {hydrated ? (
        <div className="px-1 sm:px-6 pb-2 pt-2 sm:pt-3 lg:px-8 lg:pt-4">
          <WeaponGuide />
        </div>
      ) : (
        <div className="px-1 sm:px-6 pt-2 sm:pt-3 lg:px-8 lg:pt-4">
          <ToolFallback page={page} />
        </div>
      )}
      <WeaponsPageGuide data={data ?? null} />
    </>
  );
}
