// ─────────────────────────────────────────────────────────────
// routes.ts — Route config for React Router framework mode.
// (Replaces the old src/router.tsx.)
//
// Which paths are pre-rendered at build time is set in
// react-router.config.ts. Everything else is served by the SPA
// fallback and renders in the browser exactly as before.
// ─────────────────────────────────────────────────────────────
import { type RouteConfig, index, layout, route } from '@react-router/dev/routes';
import { loadEnv } from 'vite';
import { parseEnabledLocales } from './i18n/locales';

// Languages with their own URL prefix (/zh-hans/, /zh-hant/, /ja/). Set
// VITE_LOCALES=en in .env.local to build the English site only.
const env = loadEnv(process.env.NODE_ENV === 'development' ? 'development' : 'production', process.cwd(), 'VITE_');
const PREFIXED = parseEnabledLocales(env.VITE_LOCALES ?? process.env.VITE_LOCALES).filter((l) => l.prefix);

/**
 * The site's pages: [path, route file, route id]. English uses them as they
 * are; every other language gets the same pages under its prefix, with ids
 * like "ja:planner" (route ids must be unique).
 */
const PAGES: [path: string, file: string, id?: string][] = [
  ['updates', 'routes/updates.tsx'],
  ['spoilers', 'routes/spoilers.tsx'],

  // ── 1. Hunter's Armory ──
  ['armory', 'routes/armory.tsx'],
  ['armory/planner', 'routes/planner.tsx', 'planner'],
  ['armory/planner/:buildId', 'routes/planner.tsx', 'planner-build'],
  ['armory/armour', 'routes/armour.tsx'],

  // ── 2. Gallery ──
  ['gallery', 'routes/gallery.tsx'],
  ['gallery/sets', 'routes/visage-sets.tsx'],
  ['gallery/set', 'routes/visage-set.tsx', 'visage-set'],
  ['gallery/set/:buildId', 'routes/visage-set.tsx', 'visage-set-build'],
  ['gallery/collection', 'routes/visage-collection.tsx'],
  ['gallery/check', 'routes/visage-check.tsx'],
  ['gallery/compare', 'routes/visage-compare.tsx'],
  ['gallery/my-cards', 'routes/visage-my-cards.tsx'],

  // ── 3. Challenges ──
  ['challenges', 'routes/challenges.tsx'],
  ['challenges/adventurers', 'routes/challenges-adventurers.tsx'],
  ['challenges/buddies', 'routes/challenges-buddies.tsx'],
  ['challenges/monsters', 'routes/challenges-monsters.tsx'],
  ['challenges/weapons', 'routes/challenges-weapons.tsx'],
  ['challenges/meals', 'routes/challenges-meals.tsx'],

  // ── 4. Seasonal (changes each season) ──
  ['seasonal/objectives', 'routes/seasonal-objectives.tsx'],

  // ── 5. Speed runs ──
  ['speed-runs', 'routes/speed-runs.tsx'],

  // ── 6. Reference pages (pre-rendered game data) ──
  ['monsters', 'routes/db/index.tsx', 'ref-monsters'],
  ['monsters/:slug', 'routes/db/detail.tsx', 'ref-monster'],
  ['weapons', 'routes/db/index.tsx', 'ref-weapons'],
  ['weapons/:slug', 'routes/db/detail.tsx', 'ref-weapon'],
  ['adventurers', 'routes/db/index.tsx', 'ref-adventurers'],
  ['adventurers/:slug', 'routes/db/detail.tsx', 'ref-adventurer'],
  ['buddies', 'routes/db/index.tsx', 'ref-buddies'],
  ['buddies/:slug', 'routes/db/detail.tsx', 'ref-buddy'],
  ['visages', 'routes/db/index.tsx', 'ref-visages'],
  ['visages/:slug', 'routes/db/detail.tsx', 'ref-visage'],
  ['investigation-journey', 'routes/investigation-journey.tsx'],
  ['meals', 'routes/meals.tsx'],

  // ── User & Admin (browser only) ──
  ['profile/:userId', 'routes/profile.tsx'],
  ['settings', 'routes/settings.tsx'],
  ['admin/:subPage', 'routes/admin.tsx'],

  // ── Legal / Footer ──
  ['privacy', 'routes/privacy.tsx'],
  ['terms', 'routes/terms.tsx'],
];

/** The id React Router gives a route file by default ("routes/home.tsx" → "routes/home"). */
const defaultId = (file: string) => file.replace(/\.[^.]+$/, '');

const LEGACY_REDIRECTS = [
  'admin',
  'armory/builds',
  'armory/visages',
  'armory/build-planner',
  'armory/build-planner/:buildId',
  'build-planner',
  'build-planner/:buildId',
  'investigation-notes',
  'investigation-notes/:subPage',
  'community-hub',
  'home/spoilers',
  'armour',
  'armory/armour_old',
  'armory/armour_v2',
  'armory/armour_v3',
  'armory/armour_v4',
  'investigation_journey',
  'reset-password',
  'seasonal',
];

export default [
  // Machine-readable files, generated at build time
  route('robots.txt', 'routes/robots.ts'),
  route('sitemap.xml', 'routes/sitemap.ts'),
  route('llms.txt', 'routes/llms.ts'),

  layout('Layout.tsx', [
    // ── English (no prefix) ──
    index('routes/home.tsx'),
    ...PAGES.map(([path, file, id]) => (id ? route(path, file, { id }) : route(path, file))),

    // ── Legacy redirects ──
    ...LEGACY_REDIRECTS.map((path) => route(path, 'routes/redirect.tsx', { id: `legacy:${path}` })),

    // Unknown URLs → proper not-found page
    route('*', 'routes/not-found.tsx'),

    // ── Other languages: the same pages under /zh-hans/, /zh-hant/, /ja/ ──
    ...PREFIXED.flatMap(({ prefix }) => [
      route(prefix, 'routes/home.tsx', { id: `${prefix}:home` }),
      ...PAGES.map(([path, file, id]) => route(`${prefix}/${path}`, file, { id: `${prefix}:${id ?? defaultId(file)}` })),
      route(`${prefix}/*`, 'routes/not-found.tsx', { id: `${prefix}:not-found` }),
    ]),
  ]),
] satisfies RouteConfig;
