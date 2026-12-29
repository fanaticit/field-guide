// ─────────────────────────────────────────────────────────────
// Reference detail pages: /monsters/:slug/, /weapons/:slug/, …
//
// • Build time: `loader` reads public game data and the page is
//   written to static HTML (what search engines and AI crawlers see).
// • In the browser: `clientLoader` loads the same data from Supabase
//   for client-side navigation, and the component refreshes in the
//   background so visitors always end up with current data.
// No user data is ever read here.
// ─────────────────────────────────────────────────────────────
import { data, useLoaderData, useRouteError, isRouteErrorResponse } from '../../i18n/router';
import type { LoaderFunctionArgs, MetaArgs } from '../../i18n/router';
import { useQuery } from '@tanstack/react-query';
import { publicData, type DetailPage } from '../../seo/publicData';
import { REFERENCE } from '../../seo/pages';
import { kindFromPath, loaderPath } from '../../seo/reference';
import { breadcrumbJsonLd, buildMeta } from '../../seo/meta';
import { absoluteUrl, canonicalPath, GAME_NAME } from '../../seo/site';
import { localeInfo, withLocale } from '../../i18n/locales';
import {
  AdventurerDetail,
  BuddyDetail,
  MonsterDetail,
  VisageDetail,
  WeaponDetail,
} from '../../components/reference/details';
import {
  adventurerSummary,
  buddySummary,
  monsterSummary,
  visageSummary,
  weaponSummary,
} from '../../seo/summaries';
import NotFoundView from '../../components/seo/NotFoundView';
import { localeFromPath } from '../../i18n/locales';
import { GameNamesProvider, gameNamesFor, type GameNames } from '../../i18n/gameNames';
import { textFor, type Text } from '../../i18n/text';
import { getMetaLocale } from '../../seo/meta';
import { useT } from '../../i18n/useT';

const KIND_SEGMENT = {
  monster: 'monsters',
  weapon: 'weapons',
  adventurer: 'adventurers',
  buddy: 'buddies',
  visage: 'visages',
} as const satisfies Record<DetailPage['kind'], string>;

/** The page's data, plus the game names it uses in the page's language (none for English). */
type LoadedPage = DetailPage & { names?: GameNames };

async function loadPage(args: LoaderFunctionArgs): Promise<LoadedPage> {
  const path = loaderPath(args);
  const kind = kindFromPath(path);
  const slug = args.params.slug;
  if (!kind || !slug) throw data('Not found', { status: 404 });
  const page = await publicData().page(kind, slug);
  if (!page) throw data('Not found', { status: 404 });
  const locale = localeFromPath(path);
  if (locale === 'en') return page;
  return { ...page, names: await gameNamesFor(locale, page) };
}

export async function loader(args: LoaderFunctionArgs) {
  return loadPage(args);
}

export async function clientLoader(args: LoaderFunctionArgs) {
  return loadPage(args);
}

function describe(page: DetailPage, x: Text): { name: string; title: string; summary: string; image: string | null } {
  const { t } = x;
  switch (page.kind) {
    case 'monster': {
      const name = x.name(page.monster.name);
      return {
        name,
        title: t('{name} – Weaknesses, Hitzones & Stats | {game}', { name, game: t(GAME_NAME) }),
        summary: monsterSummary(page, x),
        image: page.monster.icon,
      };
    }
    case 'weapon': {
      const name = x.name(page.weapon.name);
      return {
        name,
        title: t('{name} – Stats & Upgrades | {game}', { name, game: t(GAME_NAME) }),
        summary: weaponSummary(page, x),
        image: page.weapon.image,
      };
    }
    case 'adventurer': {
      const name = x.name(page.adventurer.name);
      return {
        name,
        title: t('{name} – Skills, Gifts, Role & Weapon | {game}', { name, game: t(GAME_NAME) }),
        summary: adventurerSummary(page, x),
        image: page.adventurer.image,
      };
    }
    case 'buddy': {
      const name = x.name(page.buddy.name);
      return {
        name,
        title: t('{name} – Buddy Skills & Passive | {game}', { name, game: t(GAME_NAME) }),
        summary: buddySummary(page, x),
        image: page.buddy.image,
      };
    }
    case 'visage': {
      const name = x.name(page.visage.name);
      return {
        name,
        title: t('{name} Visage Card – Core Effect & Inks | {game}', { name, game: t(GAME_NAME) }),
        summary: visageSummary(page, x),
        image: page.monster?.icon ?? null,
      };
    }
  }
}

export function meta({ loaderData, location }: MetaArgs<typeof loader>) {
  const kind = kindFromPath(location.pathname) ?? 'monsters';
  if (!loaderData) return buildMeta({ title: 'Not found', noindex: true });
  const x = textFor(getMetaLocale(), loaderData.names);
  const info = describe(loaderData, x);
  const path = `/${kind}/${loaderData.slug}`;
  return buildMeta({
    title: info.title,
    rawTitle: true,
    translated: true,
    description: info.summary,
    path,
    image: info.image,
    type: 'article',
    jsonLd: [
      {
        '@context': 'https://schema.org',
        '@type': 'WebPage',
        name: info.title,
        description: info.summary,
        url: absoluteUrl(canonicalPath(withLocale(path, x.locale))),
        inLanguage: localeInfo(x.locale).htmlLang,
        dateModified: loaderData.fetchedAt,
        isPartOf: { '@type': 'WebSite', name: 'Monster Hunter Outlanders Field Guide', url: absoluteUrl(withLocale('/', x.locale)) },
        about: { '@type': 'VideoGame', name: GAME_NAME },
        mainEntity: {
          '@type': 'Thing',
          name: info.name,
          description: info.summary,
          ...(info.image ? { image: absoluteUrl(info.image) } : {}),
        },
      },
      breadcrumbJsonLd([
        { name: x.t('Home'), path: '/' },
        { name: x.t(REFERENCE[kind].plural), path: `/${kind}` },
        { name: info.name, path },
      ]),
    ],
  });
}

export function HydrateFallback() {
  const t = useT();
  return <div className="p-8 text-center text-sm text-mh-slate-500">{t('Loading…')}</div>;
}

export function ErrorBoundary() {
  const error = useRouteError();
  const t = useT();
  if (isRouteErrorResponse(error) && error.status === 404) {
    return <NotFoundView message={t("We couldn't find that entry. It may have been renamed or removed from the game.")} />;
  }
  return <NotFoundView message={t('Something went wrong loading this page. Please try again in a moment.')} />;
}

export default function ReferenceDetail() {
  const initial = useLoaderData<typeof loader>();
  const kind = KIND_SEGMENT[initial.kind];

  // Show the build-time data immediately, then refresh it from Supabase in the background.
  const { data: page } = useQuery({
    queryKey: ['public-page', kind, initial.slug],
    queryFn: async () => (await publicData().page(kind, initial.slug)) ?? initial,
    initialData: initial,
    initialDataUpdatedAt: Date.parse(initial.fetchedAt),
    staleTime: 5 * 60 * 1000,
  });

  return (
    <GameNamesProvider names={initial.names}>
      {(() => {
        switch (page.kind) {
          case 'monster':
            return <MonsterDetail page={page} />;
          case 'weapon':
            return <WeaponDetail page={page} />;
          case 'adventurer':
            return <AdventurerDetail page={page} />;
          case 'buddy':
            return <BuddyDetail page={page} />;
          case 'visage':
            return <VisageDetail page={page} />;
        }
      })()}
    </GameNamesProvider>
  );
}
