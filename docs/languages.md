# Languages (Simplified Chinese, Traditional Chinese, Japanese)

Branch: `feat/005-chinese`. English is unchanged: the English pages render exactly the same text and head tags as before (checked page by page against the previous build).

## How it works

| Piece | Where |
| --- | --- |
| Addresses | English has no prefix. `/zh-hans/…` Simplified Chinese, `/zh-hant/…` Traditional Chinese, `/ja/…` Japanese. Every page and reference page exists in each language. |
| Languages on/off | `VITE_LOCALES` in `.env` / the build environment. Leave it out for all four; `VITE_LOCALES=en` builds the English site only (no language pages, switcher or sitemap entries). |
| Site text | `t('English text')` from `useT()` (`src/i18n/useT.ts`). The English text is the key. Translations are in `src/i18n/messages/<lang>.json`, loaded only for that language (English loads none). |
| Text outside components | `msg('…')` marks it for the report; translate it where it's shown with `t(text)`. |
| Game and database text | `public/i18n/game-names.<lang>.json`: every text the site shows from the reference tables (names, descriptions, skills, insights, meals, requests, buddy pairings, board notes…) in each language, built by `tools\build_languages.bat` (see below). Downloaded only on pages in that language (about 230 KB compressed). Pre-rendered pages carry the texts they use, so search engines see them translated. |
| Showing it | Components show database text with `t(value)` (e.g. `t(monster.name)`): English and empty values come back unchanged. Values in `t('{name} Lv {n}', { name })` are translated too. |
| Links | Import `Link`, `NavLink`, `useNavigate`, `Navigate` and `useLocation` from `src/i18n/router` (not `react-router`). Links then stay in the reader's language, and `useLocation().pathname` has no language prefix, so existing checks keep working. |
| Language switcher | Footer, and *Home ▸ Language* in the menu. A Chinese or Japanese browser on an English page sees a one-line suggestion (never an automatic redirect). |
| Signed-in users | The language on the Profile page saves to `profiles.locale` (an existing column, so **no migration is needed**). After signing in, a user whose language isn't English is taken to their language. One member already has `ja` saved. |
| SEO | `hreflang` links between languages, `og:locale`, a canonical per language, the sitemap lists every language with alternates, `robots.txt` blocks the language versions of admin/settings/spoilers. |
| Pages kept in English | Privacy Policy and Terms of Service (legal text) show a short note in the reader's language. Admin pages are English only. |

## Game and database text (no database changes)

Nothing is added to or changed in the database. The English stays where it is, and the translations are static files that ship with the build, so the English site and every user's data are untouched.

`tools\build_languages.bat` (in `C:\Unpack\tools`) does two things:

1. `tools\data\extract_languages.py` reads the game's own Simplified Chinese, Traditional Chinese and Japanese text from the paks into `C:\Unpack\work\pak\ex\<lang>.pkl` (next to `en.pkl`; base text plus every patch text, like `en.pkl`).
2. `scripts\i18n\build_game_text.py` (in the Field Guide) **reads** the reference tables from Supabase with the site's public key (the same reads any visitor's browser makes; user tables are never read) and finds each English text in the game's text:
   - the same English text in the game (the column's own namespace first, so a skill called "Close Call" isn't translated as a title);
   - game text with values (`+{0}% for {1}s` → `+6% for 50s`);
   - texts the site joins from several game texts (one per line, "Name: effect", "a; b, c");
   - the sentences the site's own scripts write (buddy pairing reasons, speed-run notes, meal unlocks, journey requirements): `scripts/i18n/data_patterns.py`;
   - anything else from `src/i18n/content/<lang>.json` (site-written text, drafted for review; these win over the game, so a reviewer's fix always sticks).

   It writes `public/i18n/game-names.<lang>.json`, `import/reports/i18n/data_review.csv` (every text, its translations and where each came from) and `import/reports/i18n/data_missing.csv` (what still shows in English).

Current coverage of the 7,140 different texts in the reference tables: 6,276 from the game (exact, with values, or joined), 203 from patterns, 594 site-written drafts; 67 are left in English (42 weapon series that have no text in any language, plus internal trigger codes). Traditional Chinese gaps in the game's text are converted from Simplified (marked "converted").

**After a game update:** run `tools\build_data.bat` → `copy_to_field_guide.bat` → the update skills and SQL as usual → then `tools\build_languages.bat`, and commit the changed `public/i18n/*.json`. New site-written texts (a new buddy note, a new board note) appear in `data_missing.csv`; add them to `src/i18n/content/<lang>.json` (Traditional Chinese can be left out: it's converted from Simplified) and run the script again.

## Translation workflow

```bash
npm run i18n:report                    # coverage per language
npm run i18n:report -- --missing       # list texts with no translation
npm run i18n:report -- --csv           # import/reports/i18n/<lang>.csv for reviewers
npm run i18n:report -- --import ja import/reports/i18n/ja.csv   # bring reviewed text back
npm run i18n:report -- --prune         # drop texts the site no longer uses
```

All of the site's texts (about 4,200) have a draft translation in all three languages (machine-drafted, using the game's own terms: 绘影/絵装, 随从/オトモ, 冒险家/冒険者, 超凡/レジェンド …). Traditional Chinese is generated from Simplified with OpenCC (Taiwan phrasing) plus a game glossary (怪物→魔物, 冒險家→冒險者 …), so the reviewer group should check those first.

`import/reports/game_names_review.csv` lists the game names where a language had no in-game text and one was filled in.

## Still in English

- 42 weapon series names that have no text in any language in the game files (they show the raw text key in English too), and internal trigger codes in the skill details.
- Text drawn into images: the build image export and Visage card export (canvas).
- The FAQ structured data on the weapons page (search engines only).
- Legal pages (with a translated note) and admin.
- User content: build titles and descriptions, usernames, comments.

The game patch notes (`src/data/patches/*`) and the site's own update posts (`metadata.json`) are translated through the site dictionaries (`npm run i18n:report` lists any new ones).

## Card scanner and video import

The scanner (`/gallery/check` → *Scan a card*), loadout scan and video import read **English** game screens (Tesseract English model and English skill/ink names). On Chinese/Japanese pages they still work for English game screens. Reading Chinese/Japanese game screens needs:

1. Screenshots of each scanned screen (card details, upgrade, card popup, loadout) and a short screen recording, from a Chinese and a Japanese game client.
2. The `chi_sim`, `chi_tra` and `jpn` Tesseract models in `public/tesseract/`.
3. Matching rules for those names (the game-name files already have them) and new cases in `tests/support/visage-scan-cases.ts`.

## Tests

`npm test` is English only (the language test shows as one skipped test). `npm run test:langs` builds and runs the language tests; `TEST_LANGS=ja npm test -- tests/11-languages.spec.ts` for one language. See `tests/README.md`.

## Staging on Cloudflare

1. Build with the staging address: `VITE_SITE_URL=https://staging.<your domain> npm run build` (so canonicals and the sitemap point at staging).
2. Deploy as a preview branch of the same Pages project: `npx wrangler pages deploy dist/client --project-name mhfg-field-guide --branch staging`. It's served at `https://staging.mhfg-field-guide.pages.dev`; production is untouched.
3. Optional subdomain: Pages ▸ mhfg-field-guide ▸ Custom domains ▸ add `staging.<your domain>` and point it at the `staging` branch (a CNAME to `staging.mhfg-field-guide.pages.dev`).
4. Supabase ▸ Authentication ▸ URL Configuration ▸ Redirect URLs: add `https://staging.<your domain>/**` and `https://staging.mhfg-field-guide.pages.dev/**` so sign-in returns to staging. Also make sure the production entry ends in `/**`, so a sign-in from `/ja/` returns to `/ja/`.
5. To keep staging private while it's reviewed, put Cloudflare Access (Zero Trust ▸ Access ▸ Applications) in front of the staging hostname. Note staging uses the **production** database.
6. `public/robots.txt` rules apply on staging too; the `*.pages.dev` address isn't indexed by Google as long as the canonical points elsewhere, but Access is the safer option.

The build has every page four times (once per language), so expect roughly four times as many HTML files as now — still well under Cloudflare Pages' 20,000-file limit. Check the count after the first real build (`dist/client`).
