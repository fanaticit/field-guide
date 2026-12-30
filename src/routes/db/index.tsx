// ─────────────────────────────────────────────────────────────
// Reference index pages: /monsters/, /weapons/, /adventurers/,
// /buddies/, /visages/. Pre-rendered with public game data at build
// time; client-side navigation loads the same data from Supabase.
// ─────────────────────────────────────────────────────────────
import { Link, data, useLoaderData, useLocation } from '../../i18n/router';
import type { LoaderFunctionArgs, MetaArgs } from '../../i18n/router';
import { useQuery } from '@tanstack/react-query';
import { publicData, type IndexEntry, type WeaponsGuideData } from '../../seo/publicData';
import { REFERENCE, type ReferenceKind } from '../../seo/pages';
import { kindFromPath, loaderPath } from '../../seo/reference';
import { breadcrumbJsonLd, buildMeta } from '../../seo/meta';
import { absoluteUrl } from '../../seo/site';
import ReferenceShell, { Section } from '../../components/reference/ReferenceShell';
import { TopWeaponsTable, WeaponsFaqSection } from '../../components/guides/WeaponsPageGuide';
import { buildWeaponFaqs } from '../../components/guides/weaponGuideFaq';
import NotFoundView from '../../components/seo/NotFoundView';
import { localeFromPath, localeInfo, withLocale } from '../../i18n/locales';
import { GameNamesProvider, gameNamesFor, type GameNames } from '../../i18n/gameNames';
import { textFor, useText, type Text } from '../../i18n/text';
import { getMetaLocale } from '../../seo/meta';
import { msg } from '../../i18n/translate';
import { canonicalPath } from '../../seo/site';

// Group headings and facts that publicData writes in English; shown translated.
msg('Other'); msg('Small monster cards'); msg('Large monster cards'); msg('{tier} buddies');

/** An index entry's group heading in the page's language. */
function groupLabel(group: string, kind: ReferenceKind, x: Text): string {
  if (x.locale === 'en') return group;
  const tierBuddies = group.match(/^(.+) buddies$/);
  if (kind === 'buddies' && tierBuddies) return x.t('{tier} buddies', { tier: tierBuddies[1] });
  return x.name(group) !== group ? x.name(group) : x.t(group);
}

/** An entry's short facts ("Weak to Fire, Poison", "Rarity 1–6") in the page's language. */
function factLabel(fact: string, x: Text): string {
  if (x.locale === 'en') return fact;
  const sep = '、';
  let m = fact.match(/^Weak to (.+)$/);
  if (m) return x.t('Weak to {list}', { list: m[1].split(', ').map(x.label).join(sep) });
  m = fact.match(/^(.+) tier$/);
  if (m) return x.t('{tier} tier', { tier: x.label(m[1]) });
  m = fact.match(/^Rarity (.+)$/);
  if (m) return x.t('Rarity {range}', { range: m[1] });
  if (/^\d+ pt$/.test(fact)) return fact;
  if (fact.includes(', ')) return fact.split(', ').map(x.label).join(sep);
  return x.name(fact) !== fact ? x.name(fact) : x.label(fact);
}
import { useT } from '../../i18n/useT';

interface IndexData {
  kind: ReferenceKind;
  entries: IndexEntry[];
  weaponGuide?: WeaponsGuideData | null;
  fetchedAt: string;
  /** Game names the page uses, in its language (none for English) */
  names?: GameNames;
}

async function loadIndex(args: LoaderFunctionArgs): Promise<IndexData> {
  const path = loaderPath(args);
  const kind = kindFromPath(path);
  if (!kind) throw data('Not found', { status: 404 });
  const locale = localeFromPath(path);
  let out: IndexData;
  if (kind === 'weapons') {
    const [entries, weaponGuide] = await Promise.all([
      publicData().index(kind),
      publicData().weaponsGuide().catch(() => null),
    ]);
    out = { kind, entries, weaponGuide, fetchedAt: new Date().toISOString() };
  } else {
    const entries = await publicData().index(kind);
    out = { kind, entries, fetchedAt: new Date().toISOString() };
  }
  if (locale === 'en') return out;
  const facts = out.entries.flatMap((e) => [e.group, ...e.facts.flatMap((f) => f.replace(/^Weak to /, '').split(', '))]);
  return { ...out, names: await gameNamesFor(locale, [out, facts]) };
}

export async function loader(args: LoaderFunctionArgs) {
  return loadIndex(args);
}

export async function clientLoader(args: LoaderFunctionArgs) {
  return loadIndex(args);
}

export function meta({ loaderData, location }: MetaArgs<typeof loader>) {
  const kind = loaderData?.kind ?? kindFromPath(location.pathname) ?? 'monsters';
  const ref = REFERENCE[kind];
  const path = `/${kind}`;
  const entries = loaderData?.entries ?? [];
  const x = textFor(getMetaLocale(), loaderData?.names);
  const here = (p: string) => absoluteUrl(canonicalPath(withLocale(p, x.locale)));
  const jsonLd: Record<string, unknown>[] = [
    {
      '@context': 'https://schema.org',
      '@type': 'CollectionPage',
      name: x.t(ref.title),
      description: x.t(ref.description),
      url: here(path),
      inLanguage: localeInfo(x.locale).htmlLang,
      about: { '@type': 'VideoGame', name: 'Monster Hunter Outlanders' },
      mainEntity: {
        '@type': 'ItemList',
        numberOfItems: entries.length,
        itemListElement: entries.map((e, i) => ({
          '@type': 'ListItem',
          position: i + 1,
          name: x.name(e.name),
          url: here(`/${kind}/${e.slug}`),
        })),
      },
    },
    breadcrumbJsonLd([
      { name: x.t('Home'), path: '/' },
      { name: x.t(ref.plural), path },
    ]),
  ];

  if (kind === 'weapons') {
    const faqs = buildWeaponFaqs(loaderData?.weaponGuide ?? null);
    jsonLd.push({
      '@context': 'https://schema.org',
      '@type': 'FAQPage',
      url: here(path),
      mainEntity: faqs.map((f) => ({
        '@type': 'Question',
        name: f.q,
        acceptedAnswer: { '@type': 'Answer', text: f.a },
      })),
    });
  }

  return buildMeta({
    title: ref.title,
    rawTitle: true,
    description: ref.description,
    path,
    jsonLd,
  });
}

export function HydrateFallback() {
  const t = useT();
  return <div className="p-8 text-center text-sm text-mh-slate-500">{t('Loading…')}</div>;
}

export function ErrorBoundary() {
  return <NotFoundView />;
}

export default function ReferenceIndex() {
  const initial = useLoaderData<typeof loader>();
  return (
    <GameNamesProvider names={initial.names}>
      <ReferenceIndexView initial={initial} />
    </GameNamesProvider>
  );
}

function ReferenceIndexView({ initial }: { initial: IndexData }) {
  const t = useT();
  const x = useText();
  const { pathname } = useLocation();
  const kind = initial.kind ?? kindFromPath(pathname);
  const ref = REFERENCE[kind];

  // Show the build-time list immediately, then refresh it from Supabase in the background.
  const { data: entries } = useQuery({
    queryKey: ['public-index', kind],
    queryFn: () => publicData().index(kind),
    initialData: initial.entries,
    initialDataUpdatedAt: Date.parse(initial.fetchedAt),
    staleTime: 5 * 60 * 1000,
  });

  const { data: weaponGuide } = useQuery({
    queryKey: ['public-weapons-guide'],
    queryFn: () => publicData().weaponsGuide(),
    enabled: kind === 'weapons',
    initialData: initial.weaponGuide ?? undefined,
    initialDataUpdatedAt: initial.weaponGuide ? Date.parse(initial.weaponGuide.fetchedAt) : undefined,
    staleTime: 5 * 60 * 1000,
  });

  const groups = new Map<string, IndexEntry[]>();
  for (const e of entries) {
    const list = groups.get(e.group) ?? [];
    list.push(e);
    groups.set(e.group, list);
  }

  return (
    <ReferenceShell
      crumbs={[
        { label: t('Home'), path: '/' },
        { label: t(ref.plural), path: `/${kind}` },
      ]}
      title={t('{plural} in Monster Hunter Outlanders', { plural: t(ref.plural) })}
      subtitle={
        x.locale === 'en'
          ? `${entries.length} ${entries.length === 1 ? ref.singular : ref.plural.toLowerCase()} · ${ref.description}`
          : `${t('{count} entries', { count: entries.length })} · ${t(ref.description)}`
      }
      tool={{ label: t(ref.toolLabel), path: ref.toolPath }}
      updatedAt={initial.fetchedAt}
    >
      {kind === 'monsters' && (
        <p className="px-1 text-xs text-mh-slate-400">
          {t('Some monsters are hidden until you progress the')}{' '}
          <Link to="/investigation-journey/" className="text-sky-300 underline hover:text-white">{t('Investigation Journey')}</Link>{' '}{t('— see how to unlock each one.')}
        </p>
      )}
      {kind === 'weapons' && (
        <>
          <p className="px-1 text-xs text-mh-slate-400">
            {t('Want to compare two weapons and see their damage at every rarity level? Open the interactive')}{' '}
            <Link to="/challenges/weapons/" className="text-sky-300 underline hover:text-white">
              {t('Weapons Collection & Compare tool')}
            </Link>
            {t(', or jump to')}{' '}
            <a href="#top-weapons-by-type" className="text-sky-300 underline hover:text-white">
              {t('highest-damage weapons by type')}
            </a>{' '}
            {t('and the')}{' '}
            <a href="#faq" className="text-sky-300 underline hover:text-white">
              {t('weapons FAQ')}
            </a>
            .
          </p>
          <TopWeaponsTable data={weaponGuide ?? initial.weaponGuide ?? null} />
        </>
      )}
      {[...groups.entries()].map(([group, items]) => (
        <Section key={group} title={`${groupLabel(group, kind, x)} (${items.length})`}>
          <ul className="grid grid-cols-1 gap-2 sm:grid-cols-2 lg:grid-cols-3">
            {items.map((e) => (
              <li key={e.id}>
                <Link
                  to={`/${kind}/${e.slug}/`}
                  className="flex items-center gap-3 rounded-lg border border-white/10 bg-black/20 px-3 py-2 hover:border-mh-gold-400"
                >
                  {e.image ? (
                    <img src={e.image} alt="" width={40} height={40} loading="lazy" className="h-10 w-10 shrink-0 object-contain" />
                  ) : (
                    <span className="h-10 w-10 shrink-0 rounded bg-white/5" aria-hidden="true" />
                  )}
                  <span className="min-w-0">
                    <span className="block truncate text-sm font-semibold text-white">{x.name(e.name)}</span>
                    {e.facts.length > 0 && (
                      <span className="block truncate text-[11px] text-mh-slate-400">{t(e.facts.map((f) => factLabel(f, x)).join(' · '))}</span>
                    )}
                  </span>
                </Link>
              </li>
            ))}
          </ul>
        </Section>
      ))}
      {kind === 'weapons' && <WeaponsFaqSection data={weaponGuide ?? initial.weaponGuide ?? null} />}
    </ReferenceShell>
  );
}
