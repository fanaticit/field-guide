# Field Guide tests

Smoke tests to run on your machine before deploying. They open the site in a real browser (Chromium, through Playwright), check that every page loads, and show the results as a report grouped by area.

## One-time setup

```bash
npm install -D @playwright/test
npx playwright install chromium
```

## Running

| Command | What it does |
| --- | --- |
| `npm test` | Builds the site exactly as `npm run deploy` does, serves `dist/client` the way Cloudflare Pages does (using wrangler, with `_redirects` and `404.html`), runs every test and opens the report. **Use this before you deploy.** |
| `npm run test:quick` | Runs the same tests against the dev server (`npm run dev`), with no build. Reuses the dev server if it's already running. Good while you're working. |
| `npm run test:report` | Re-opens the last report. |
| `npm test -- tests/1-site-pages.spec.ts` | Runs just one group. |
| `npm run test:collections` | Runs only the **Collections** tests (signed in as the test user) against the dev server. |
| `npm run test:user` | Creates / checks the test user (see *The test user* below). `npm run test:user -- --reset` removes all its collection data. |
| `ALL_PAGES=1 npm test` | Opens **every** reference page in the browser, not just a sample. This is slower (several minutes). |
| `npm run test:langs` | Builds, then runs the **language** tests (`11-languages.spec.ts`) and the sitemap check for Simplified Chinese, Traditional Chinese and Japanese. Run it when you add a page or change wording. |
| `TEST_LANGS=ja npm test -- tests/11-languages.spec.ts` | Language tests for one or more languages only: `ja`, `zh-hans`, `zh-hant` (comma-separated) or `all`. Add `ALL_PAGES=1` to open every reference page in that language. |

The report opens in your browser when the run finishes. Press Ctrl+C in the terminal to close it. Failed tests include a screenshot and a trace you can step through.

## What is checked

| Group | Checks |
| --- | --- |
| **Site pages** | Every page in `src/seo/pages.ts` (home, armory, planner, gallery, challenges, privacy…) plus browser-only pages (settings, spoilers). |
| **Reference lists / detail pages** | `/monsters/`, `/weapons/`, `/adventurers/`, `/buddies/`, `/visages/`. For each section, the first, middle and last detail page in the sitemap is opened. |
| **Sitemap** | Every site page is listed, and every URL in `sitemap.xml` (about 480) answers with HTTP 200. These are plain requests without a browser, so the check is fast. |
| **Legacy redirects** | Each plain redirect in `public/_redirects` lands on the right page. |
| **Unknown URLs** | An unknown address shows "Page not found" (with a real 404 in the build). |
| **Machine-readable files** | `robots.txt`, `sitemap.xml`, `llms.txt`. |
| **Armory** (`7-armory.spec.ts`) | Armour page (`/armory/armour`). Opens 16 example builds through the page's share link and checks the build panel: pieces, rarity, defence, every skill and level (including wasted levels), set bonuses, the next skill change and pieces above your rarity. Nine builds together show all 88 skills armour can give. Seven more each test a rule: lowest rarity, 3-piece bonus, skill over its cap, locked pieces, fixed rarity, an unfinished bonus. Two of them also check the skills-at-every-rarity table. Two more tests use the page itself: changing rarity, and adding pieces one by one. Builds and expected results are in `support/armour-builds.ts`. |
| **Season end** (`10-season-end.spec.ts`) | Skipped while a season is running. Once a season has ended (Season 1: 18 Feb 2027, 19:59 UTC) it fails until that season's script in `supabase/season-end/` has been run in the Supabase SQL editor (it takes everyone's armour back to Rarity 14 and records the run in `season_end_runs`). Add a line to `SEASONS` in the file for each new season. |
| **Hunter profile** (`8-profile.spec.ts`) | An author's name on a community build opens `/profile/<user id>`, which shows the Hunter ID and that build. An unknown ID shows "Page not found". The registration form asks for a username and explains a bad one (nothing is submitted). |
| **Speed runs** (`9-speed-runs.spec.ts`) | `/speed-runs` opens on the board with the newest run. The Extreme Free Hunt tab lists every hunt and each one opens its board. Arena shows this week's adventurers and rank times, and the page switches to Squad, Radiant Hunt, Monster Challenge tiers, Apex Challenge and Co-op, and the address follows. Limited-time events have their own tab, and past events open from it. The home page points to the current event (or this week's Arena), the event invite can be put off or closed for the day, and speed run notifications can be turned off in the settings. Adding a run asks a visitor to sign in. A board from an old season opens the latest one instead. |
| **Collections › Monster Page** (`collections/monster-page.spec.ts`) | Signed in as the test user on `/challenges/monsters`: unlocks a monster and ticks studies (and checks they load back from the database); sends study tasks to Hunter's Challenges with no project, into a new project and into an existing one, and checks `/challenges` shows them under *All challenges* and under each project; ticking a tracked task completes its challenge; takes a task out of a project, removes every task from Challenges and checks a cancelled send adds nothing; walks the whole Investigation Journey twice, with spoilers off (spoiler journeys hidden) and on (every journey) — unlocking by hand where a journey starts, studies unlocking the rest — and checks the end: every journey monster unlocked, none still in progress, saved, and still there after a reload. All its data is removed again. |
| **Collections › Gallery — Road to Visage Album Lv25** (`collections/road-to-album.spec.ts`) | Signed in as the test user on `/gallery/collection`: marks a card Fine → Rare → Epic, another Superior ×3, one Rare then removes it, and after each change checks Collected / SSR / SR / Rare and their percentages, the Road panel (*n of N monsters at Superior*, Any card / Rare+ / Epic+ / Superior) and the *Not yet at* counts; the Superior filter lists only monsters still to go and is remembered after a reload. Then gets close to the end (every card saved Superior but two monsters) and checks *Show the 2 still to go*. On `/gallery` clicks **Yes, I’m Lv 25**, checks the pop-up’s numbers, confirms, and checks one Superior copy of every card + ink was added (+1 copy for cards already Superior), the claim is saved, step 1 is hidden, the Road page leaves the Gallery bar, and the Road page says every monster is Superior. Finally resets the claim and checks the button is back. |
| **Collections › Gallery — Visage Sets: share and Build Planner** (`collections/visage-sets.spec.ts`) | Signed in as the test user, with a set built from live cards (Core card + slots 2–5 as ink and points, 12 points at most). **Share:** makes the set active for an adventurer, shares it to the Community, and checks the copy (same Core, inks and points, no slot 2–5 cards, linked back by `source_build_id`, never active), that the personal set stays active and private, that a visitor who isn't signed in sees the copy but not the set, the *Active for …* badge and the set first in My Sets, the copy under Community Only, and that the copy can be copied but not shared or made active. **Planner:** *Send to Planner* from Build Set; then from a saved planner build *Load a Visage Set* → the set list → *Use in Planner* → back to the same build with the set in it → Save, and checks the saved build (Core card + ink and points, title and adventurer kept) and that it reloads. The shared copy and the saved build are public for the few seconds the test runs, named `[e2e-test] …`. |
| **Languages** (`11-languages.spec.ts`) | Only runs with `TEST_LANGS` set (otherwise it shows as one skipped test, so `npm test` stays English). For each language: every text on the site has a translation (`npm run i18n:report` lists any gaps); the sitemap lists every page in the language; every site page and browser-only page at `/ja/…`, `/zh-hans/…`, `/zh-hant/…` loads with a translated title, `<html lang>`, the language switcher, `hreflang` links and text in the language (Privacy and Terms are kept in English and show a note instead); the reference lists and a sample of reference pages (`ALL_PAGES=1` for all); a translated "Page not found"; and links on a page stay in the language. With `TEST_LANGS` set, the sitemap's "every URL responds" check covers those languages' URLs too. |
| **Gallery** (`6-gallery.spec.ts`) | Visage Card Checker (`/gallery/check`) — one card per ink (12 cards), adventurer switching, in-game Power readings, and manual entry (`support/visage-cases.ts`), **Scan a card** from 12 real game screenshots — details, Upgrade, card popup and loadout screens (`support/visage-scan-cases.ts`, images in `fixtures/visage-scan/`), **scan & compare** (several screenshots → compare bar → Compare page with one Best copy per card, kept after a reload; the empty Compare page and signed-out My Cards), **update from a video** (an 11-card Ink of Frost screen recording, `fixtures/visage-video/frost-sample.webm`: every card read with its in-game lock) — plus Ink set bonus verification (including Ink of Might and Kushala Daora's Tempest) across the Build Planner, Visage Set Builder, and Armory ink filter. |

For each page opened in the browser, the test **fails** if any of these happen:

- the HTTP status is 400 or above;
- the error page or "Page not found" is shown;
- the main content area is missing or empty;
- the tab title is wrong;
- a JavaScript error is thrown;
- a Supabase request fails;
- one of the site's scripts or data files fails to load.

Console errors, broken images and failures on other sites appear as **warnings** on the test in the report. They don't fail it.

New pages added to `src/seo/pages.ts`, `routes.ts` reference sections or `_redirects` are picked up automatically.

## When a Gallery test fails

The Visage Card Checker tests compare the page with fixed numbers. A failure means the checker now shows something different for the same card. The report lists every value that changed, for example `Power: expected 399, received 327`.

- **If you didn't mean to change it**, something in `src/lib/visagePower.ts`, `src/lib/visageCalc.ts` or `VisageCardChecker.tsx` changed the result. Find out what before you deploy.
- **If you changed a rule on purpose**, or the game rebalanced, update the numbers in `support/visage-cases.ts` in the same commit. The Power values marked `inGame` are the game's own numbers, so only change those after a new in-game check.
- **If the roll tables change** (`visage_resketch_pool`, `visage_base_effects`), the odds and ratings will move. Update the expected values.

Cards are loaded through the page's saved-state cookie (format v3). If the cookie format changes, update `checkerState()` in `support/visage-checker.ts`.

**Scan a card tests** read real game screenshots in the browser (Tesseract in `public/tesseract/`, matching in `src/lib/visageScan.ts`). A failure lists what was read, e.g. `Base effects and tiers: expected ["Affinity|3", …]`. If you change the scan rules, run all of them: a fix for one screen can break another. To add a screen, put the screenshot in `fixtures/visage-scan/` and its expected reading in `support/visage-scan-cases.ts`.

## When an Armory test fails

The armour tests compare the build panel with fixed results, so **they will fail when armour, upgrades or skills are updated**. That is the point of them. After an armour or skills update:

1. Run `npm run test:quick -- tests/7-armory.spec.ts`.
2. In the report, check each difference, for example `Skills … expected ["Wrecker", 3, 0], received ["Wrecker", 4, 0]`. Each one should be a change you expect from the update.
3. Update the numbers in `support/armour-builds.ts` in the same commit as the update.

If a difference isn't explained by the update, something in `src/features/armour-lab/logic.ts`, or in how the data was imported, has changed what the page shows. Find out before you deploy.

If a piece is removed or its id changes, the build it's in loads with fewer pieces. The test then fails on "Build panel". Swap in another piece and update that build's numbers.

## The live database

The local site and production use the same Supabase database. So:

1. **Page tests are read-only, and a guard enforces it.** Every browser test blocks any insert, update, delete, upsert, storage upload, edge-function call or write RPC before it leaves the browser. The test then fails and names the request. Read-only RPCs are allowed in `READ_ONLY_RPCS` in `support/db-guard.ts`.

2. **Tests that need to create data must use the `testData` fixture.** Every row it creates is recorded in a ledger file (`tests/.test-data/`) as soon as the row exists. The rows are deleted when the test ends, whether it passed, failed or timed out. If a run is killed (Ctrl+C, crash), leftovers are swept at the start and end of the next run. If a row can't be deleted, the test fails and the report says which row is still there.

3. **Data is created as a dedicated test user, not as you.** See *The test user (Collections tests)* below.

## The test user (Collections tests)

The **Collections** tests (`tests/collections/`) use the site the way a hunter does: they sign in, add items, studies, challenges and projects, and check the pages. They do it as a dedicated **test user**, never as you, and remove everything again.

**One-time setup**

1. Choose an email you can receive (a `+` alias of your own works, e.g. `you+fieldguide-tests@gmail.com`) and a password used for nothing else.
2. Put them in `.env.test.local` in the project root (git-ignored by `*.local`):
   ```
   TEST_USER_EMAIL=you+fieldguide-tests@gmail.com
   TEST_USER_PASSWORD=...
   ```
3. Run `npm run test:user`. It signs the account up. If Supabase sends a confirmation email, click the link and run `npm run test:user` again: it should print `role: member` and `✔ Ready`.

You can sign in to the site with the same login to look around as the test user. Anything you add by hand is wiped the next time the tests run.

**Did a failed run leave data behind?**

In the report, Collections runs as three groups:

| Group | What it means |
| --- | --- |
| `collections-setup` · *Before: the test user can sign in* | Fails if the login is wrong, still the example address, or an admin account. Nothing runs and nothing is written. |
| `collections` | The tests. A failure here is a problem with the **site** (or the test), not with cleanup: each test removes its own data whether it passes or fails. |
| `collections-cleanup` · *After: cleanup check* | Runs after the tests, **even when they fail**. It removes anything left over, then checks the test user owns nothing in the collection tables. |

So **only the cleanup check tells you whether you need to clean up**:

- **Passed:** nothing is left in the live database, even if Collections tests failed.
- **Failed:** its message lists what is still there. Run `npm run test:user -- --reset`, which removes it and shows the counts.

**How the data stays private and gets removed**

- Row-level security limits the test user to its own rows, and it must be a normal **member** (the tests refuse to run as an admin or moderator).
- Before each test, the test user's rows in the tables that test uses are deleted (and the Album Lv 25 claim is cleared), so every test starts empty. After the test (passed, failed or timed out) they are deleted again. The tables are listed in `COLLECTION_TABLES` in `support/test-user.ts`.
- The cleanup is recorded in the ledger (`tests/.test-data/`), so a run that is killed is cleaned up at the start of the next one.
- Collections tests run one at a time (the `collections` project in `playwright.config.ts`, with `collections-setup` before it and `collections-cleanup` after it) because they share one account. Page tests still run in parallel beside them.
- Without `TEST_USER_EMAIL` / `TEST_USER_PASSWORD`, the Collections tests are skipped.

**Known site issue the tests work around:** on the Monster page, ticking a second study task before the first has finished saving can lose the first tick (the page briefly shows the older saved copy and builds on it). The tests wait for each tick to show and save, as a hunter would, before the next click (`setTask` in `support/monster-page.ts`).

**Adding a Collections page**

Add a file in `tests/collections/` (e.g. `weapon-page.spec.ts`) with `test.describe('Collections')` › `test.describe('Weapon Page')`, add its tables to `COLLECTION_TABLES`, and in `beforeEach` call `ownUserTables(testData, COLLECTION_TABLES.<page>)` and `signInBrowser(page)`. Bigger items other people can see (community builds, Visage sets) should also be named with `testData.label()` so they are easy to spot if cleanup ever fails.

### Example: a test that writes

```ts
import { test, expect } from './support/fixtures';

test.describe('Visage sets (writes)', () => {
  test.use({ allowDatabaseWrites: true });

  test('a saved set appears in the gallery', async ({ page, testData }) => {
    const title = testData.label('Gallery smoke test'); // "[e2e-test] Gallery smoke test"
    // …sign in as the test user in the browser, create a set called `title`, save it…

    // Register what the browser created so it is always deleted:
    await testData.trackByMarker('mho_visage_builds', 'title');
    // …or, for rows you insert directly:
    // await testData.insert('mho_visage_builds', { title, … });

    await page.goto('/gallery/sets');
    await expect(page.getByText(title)).toBeVisible();
  }); // ← rows are deleted here, even if the expect above failed
});
```

Rows are deleted newest first. To clean up child rows, register them after their parent so they are deleted before it.

## Files

```
playwright.config.ts          which server to start, report settings
tests/
  1-site-pages.spec.ts        test groups (one file per group in the report)
  2-reference-pages.spec.ts
  3-sitemap.spec.ts
  4-redirects-and-errors.spec.ts
  5-machine-files.spec.ts
  6-gallery.spec.ts           Visage Card Checker
  7-armory.spec.ts            Armour page builds
  8-profile.spec.ts           Hunter profiles
  9-speed-runs.spec.ts        Speed run boards
  10-season-end.spec.ts       Reminder to run the end-of-season script
  collections/
    test-user.setup.ts        Before: the test user can sign in
    monster-page.spec.ts      Collections › Monster Page (signed in as the test user)
    road-to-album.spec.ts     Collections › Gallery — Road to Visage Album Lv25 and “Yes, I’m Lv 25”
    visage-sets.spec.ts       Collections › Gallery — share an active set, and link sets to planner builds
    cleanup.teardown.ts       After: cleanup check (runs even when tests fail)
  support/
    armour-builds.ts          armour test builds and their expected results
    armour-page.ts            opens a build on the armour page and reads the build panel
    visage-cases.ts           checker test cards and their expected results
    visage-checker.ts         loads a card into the checker and reads the page
    page-check.ts             what "the page loaded" means
    db-guard.ts               blocks database writes from the browser
    test-data.ts              create-and-always-clean-up test rows
    test-user.ts              the test user: sign in, wipe its rows before/after each test
    monster-page.ts           drives the Monster page (studies, Send to Challenges, journey)
    gallery-page.ts           drives the Road page and the Gallery guide; works out the expected numbers
    visage-sets.ts            builds a valid set from live cards; Build Set, the set list and the planner
    fixtures.ts               the `test` every spec imports
    site.ts                   page lists read from the site's own config
    global-setup.ts / global-teardown.ts   sweep leftover test rows
```

## When a language test fails

- **"missing translations"** — a text was added or changed in English. Run `npm run i18n:report -- --missing` to list them, add them to `src/i18n/messages/<lang>.json` (or export them with `--csv`, have them translated, and bring them back with `--import <lang> <file.csv>`). Then run `npm run i18n:report -- --prune` to drop texts that are no longer used.
- **"page text should be in …"** — the page shows mostly English. Usually a new component with text that isn't wrapped in `t('…')` (from `useT()`), or data from the database that has no translation yet.
- **A link leaves the language** — the component imports `Link`/`useNavigate` from `react-router` instead of `../i18n/router`.

The scanner tests (`6-gallery.spec.ts`) are English only: scanning Chinese or Japanese game screenshots needs real screenshots and videos from those game languages first.
