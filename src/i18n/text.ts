// ─────────────────────────────────────────────────────────────
// text.ts — One object with everything a page needs to write text in
// its language:
//   t(…)      the site's own wording (./messages)
//   name(…)   a game name (monster, weapon, skill…) as the game shows it
//   label(…)  a data value such as "fanged_wyvern" or "fire", made
//             readable and translated
//   list([…]) "a, b and c" in the language's own style
//   part(…)   a monster hitzone part such as "LeftWing_Enraged"
//
// useText() in components; makeText(locale, names) where hooks can't be
// used (meta tags, summaries built in loaders).
// ─────────────────────────────────────────────────────────────
import { useContext, useMemo } from 'react';
import { type Locale } from './locales';
import { joinList, translate, translator, type TFunction } from './translate';
import { useLocale, useT } from './useT';
import { useGameName, type GameNames } from './gameNames';
import { PageGameNames } from './gameNameStore';

export interface Text {
  locale: Locale;
  t: TFunction;
  name: (name: string | null | undefined) => string;
  label: (value: string | null | undefined) => string;
  list: (items: string[]) => string;
  part: (part: string) => string;
}

function titleCase(v: string | null | undefined): string {
  if (!v) return '';
  // Same as labelOf() in seo/publicData.ts, so English is unchanged.
  return v.replace(/[_-]+/g, ' ').replace(/\b\w/g, (c) => c.toUpperCase());
}

const lowerCache = new WeakMap<GameNames, Map<string, string>>();
function lookupLower(map: GameNames, key: string): string | undefined {
  let idx = lowerCache.get(map);
  if (!idx) {
    idx = new Map(Object.entries(map).map(([k, v]) => [k.toLowerCase(), v]));
    lowerCache.set(map, idx);
  }
  return idx.get(key.toLowerCase());
}

// Words used in the game's internal hitzone part ids ("LeftWing_Enraged").
const PART_WORDS = /(Left|Right|Fore|Hind|Lower|Upper|Head|Neck|Back|Body|Chest|Torso|Tail|Tip|Top|Bottom|Wing|Wings|Wingclaw|Leg|Legs|Foreleg|Forelegs|Hindleg|Hindlegs|Claw|Claws|Foreclaw|Foreclaws|Horn|Horns|Jaw|Nose|Tongue|Fin|Fins|Spine|Stomach|Pouch|Shield|Bone|Rock|Pot|Egg|Up|Down|\d+)/g;

export function makeText(locale: Locale, nameFn: (n: string) => string | undefined, page?: GameNames | null): Text {
  const t = translator(locale, page ?? undefined);
  const name = (n: string | null | undefined) => {
    if (!n) return n ?? '';
    if (locale === 'en') return n;
    return nameFn(n) ?? n;
  };
  const label = (v: string | null | undefined) => {
    const l = titleCase(v);
    if (!l || locale === 'en') return l;
    return nameFn(l) ?? translate(locale, l);
  };
  const list = (items: string[]) => joinList(locale, items);
  const part = (raw: string) => {
    if (locale === 'en') return raw;
    const direct = nameFn(raw);
    if (direct) return direct;
    const [base, ...states] = raw.split('_');
    const words = base.replace(/([a-z])([A-Z])/g, '$1 $2').trim();
    const baseText = translate(locale, words) !== words ? translate(locale, words) : words.replace(PART_WORDS, (w) => translate(locale, w));
    const stateText = states.map((s) => translate(locale, s.replace(/([a-z])([A-Z])/g, '$1 $2'))).join('・');
    return stateText ? `${baseText}（${stateText}）` : baseText;
  };
  return { locale, t, name, label, list, part };
}

/** For meta tags and loaders: game names come from a page's pre-rendered subset. */
export function textFor(locale: Locale, names?: GameNames | null): Text {
  return makeText(locale, (n) => (names ? names[n] ?? names[n.trim()] ?? lookupLower(names, n) : undefined), names);
}

export function useText(): Text {
  const locale = useLocale();
  const t = useT(); // changes when the language's dictionary or the game texts arrive
  const page = useContext(PageGameNames);
  const tg = useGameName();
  return useMemo(
    () =>
      makeText(
        locale,
        (n) => {
          const hit = tg(n);
          return hit !== n ? hit : undefined;
        },
        page,
      ),
    // tg changes when the names file arrives
    [locale, tg, page, t], // eslint-disable-line react-hooks/exhaustive-deps
  );
}
