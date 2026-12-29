# Languages (Simplified Chinese, Traditional Chinese, Japanese)

Branch: `feat/005-chinese`. English is unchanged: the English pages render exactly the same text and head tags as before (checked page by page against the previous build).

## How it works

| Piece | Where |
| --- | --- |
| Addresses | English has no prefix. `/zh-hans/…` Simplified Chinese, `/zh-hant/…` Traditional Chinese, `/ja/…` Japanese. Every page and reference page exists in each language. |
| Languages on/off | `VITE_LOCALES` in `.env` / the build environment. Leave it out for all four; `VITE_LOCALES=en` builds the English site only (no language pages, switcher or sitemap entries). |
| Site text | `t('English text')` from `useT()` (`src/i18n/useT.ts`). The English text is the key. Translations are in `src/i18n/messages/<lang>.json`, loaded only for that language (English loads none). |
| Text outside components | `msg('…')` marks it for the report; translate it where it's shown with `t(text)`. |
| Game names | `public/i18n/game-names.<lang>.json`, built from the game's own text (`scripts/i18n/build_game_names.py`). Monster, weapon, adventurer, buddy and visage names use the official in-game names. |
| Links | Import `Link`, `NavLink`, `useNavigate`, `Navigate` and `useLocation` from `src/i18n/router` (not `react-router`). Links then stay in the reader's language, and `useLocation().pathname` has no language prefix, so existing checks keep working. |
| Language switcher | Footer, and *Home ▸ Language* in the menu. A Chinese or Japanese browser on an English page sees a one-line suggestion (never an automatic redirect). |
| Signed-in users | The language on the Profile page saves to `profiles.locale` (an existing column, so **no migration is needed**). After signing in, a user whose language isn't English is taken to their language. One member already has `ja` saved. |
| SEO | `hreflang` links between languages, `og:locale`, a canonical per language, the sitemap lists every language with alternates, `robots.txt` blocks the language versions of admin/settings/spoilers. |
| Pages kept in English | Privacy Policy and Terms of Service (legal text) show a short note in the reader's language. Admin pages are English only. |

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

- Monster/weapon descriptions that don't come from the game text, and the *What's New* entries (`metadata.json`).
- Patch notes data (`src/data/patches/*`).
- The FAQ structured data on the weapons page.
- Legal pages and admin.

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
