// Plain-language one-paragraph summaries of reference pages. Used as the
// page's opening paragraph and its meta description — the sentence AI
// answers and search snippets are most likely to quote.
//
// Each sentence is a template in the site's dictionaries (src/i18n/messages),
// so the summary reads naturally in every language. In English the result
// is exactly the text it always was.
import type { AdventurerPage, BuddyPage, MonsterPage, VisagePage, WeaponPage } from './publicData';
import { formatWeaponAffinity, weaponTypeName } from './publicData';
import { textFor, type Text } from '../i18n/text';
import { msg } from '../i18n/translate';
import { coreEffectWithSeason } from '../lib/visageCoreSeason';

const GAME = msg('Monster Hunter Outlanders');
const EN = textFor('en');

/** Sentences joined with a space after Latin punctuation, none after 。！？ */
function joinSentences(parts: string[]): string {
  return parts.reduce((all, part) => (all ? `${all}${/[。！？」）]$/.test(all) ? '' : ' '}${part}` : part), '');
}

// The buddy sentence is put together from its parts below; these are all the
// ways it can come out, listed so they are translated.
export const BUDDY_SENTENCES = [
  msg('{name} is an {tier} {species} buddy in {game} with the {role} role.'),
  msg('{name} is an {tier} {species} buddy in {game}.'),
  msg('{name} is an {tier} buddy in {game} with the {role} role.'),
  msg('{name} is an {tier} buddy in {game}.'),
  msg('{name} is a {species} buddy in {game} with the {role} role.'),
  msg('{name} is a {species} buddy in {game}.'),
  msg('{name} is a buddy in {game} with the {role} role.'),
  msg('{name} is a buddy in {game}.'),
];

export function monsterSummary(p: MonsterPage, x: Text = EN): string {
  const { t, name, label, list } = x;
  const m = p.monster;
  const parts: string[] = [];
  const vars = { name: name(m.name), species: m.species ? label(m.species) : '', game: t(GAME), parent: p.parent ? name(p.parent.name) : '' };
  if (m.species) parts.push(p.parent ? t('{name} is a {species} in {game}, a variant of {parent}.', vars) : t('{name} is a {species} in {game}.', vars));
  else parts.push(p.parent ? t('{name} is a monster in {game}, a variant of {parent}.', vars) : t('{name} is a monster in {game}.', vars));
  // "It uses None." stays as it always read in English; other languages skip it.
  const elements = x.locale === 'en' ? m.elements : m.elements.filter((e) => e !== 'none');
  if (elements.length) parts.push(t('It uses {elements}.', { elements: list(elements.map(label)) }));
  if (m.weaknesses.length) parts.push(t('It is weak to {weaknesses}.', { weaknesses: list(m.weaknesses.map(label)) }));
  const best = (key: 'cut' | 'impact' | 'shot') =>
    p.hitzones.reduce<{ part: string; value: number } | null>(
      (acc, h) => (h[key] > (acc?.value ?? -1) ? { part: h.state ? `${x.part(h.part)} (${label(h.state)})` : x.part(h.part), value: h[key] } : acc),
      null,
    );
  const cut = best('cut');
  const impact = best('impact');
  if (cut && impact) {
    parts.push(
      cut.part === impact.part
        ? t('Its weakest hitzone is the {part} (cut {cut}, impact {impact}).', { part: cut.part, cut: cut.value, impact: impact.value })
        : t('Cutting attacks do the most damage to its {cutPart} ({cut}); blunt attacks to its {impactPart} ({impact}).', {
            cutPart: cut.part,
            cut: cut.value,
            impactPart: impact.part,
            impact: impact.value,
          }),
    );
  }
  return joinSentences(parts);
}

export function weaponSummary(p: WeaponPage, x: Text = EN): string {
  const { t, name, label, list } = x;
  const w = p.weapon;
  const type = name(weaponTypeName(w.weapon_type_id));
  const parts = [
    p.monster
      ? t('{name} is a {type} in {game} made from {monster}.', { name: name(w.name), type, game: t(GAME), monster: name(p.monster.name) })
      : t('{name} is a {type} in {game}.', { name: name(w.name), type, game: t(GAME) }),
  ];
  const stats: string[] = [];
  if (w.attack != null) stats.push(t('{value} attack', { value: w.attack }));
  if (w.element_type && w.element_type !== 'raw' && w.element_type !== 'none')
    stats.push(t('{value} {element} element', { value: w.element_damage ?? '', element: label(w.element_type) }).trim());
  if (w.affinity) {
    const aff = formatWeaponAffinity(w.affinity);
    if (aff) stats.push(t('{value} affinity', { value: aff }));
  }
  if (stats.length) parts.push(t('At rarity {rarity} it has {stats}.', { rarity: w.rarity ?? '?', stats: list(stats) }));
  if (w.max_rarity && w.max_rarity !== w.rarity) {
    parts.push(
      w.max_name && w.max_name !== w.name
        ? t('It can be upgraded up to rarity {rarity}, becoming {maxName}.', { rarity: w.max_rarity, maxName: name(w.max_name) })
        : t('It can be upgraded up to rarity {rarity}.', { rarity: w.max_rarity }),
    );
  }
  return joinSentences(parts);
}

export function adventurerSummary(p: AdventurerPage, x: Text = EN): string {
  const { t, name, label, list } = x;
  const a = p.adventurer;
  const vars = { name: name(a.name), title: a.title ? name(a.title) : '', game: t(GAME), role: a.role ? t(a.role) : '' };
  const parts = [
    a.title
      ? a.role
        ? t('{name}, "{title}", is a playable adventurer in {game} with the {role} role.', vars)
        : t('{name}, "{title}", is a playable adventurer in {game}.', vars)
      : a.role
        ? t('{name} is a playable adventurer in {game} with the {role} role.', vars)
        : t('{name} is a playable adventurer in {game}.', vars),
  ];
  if (a.weapon_type) {
    const weapon = name(weaponTypeName(a.weapon_type));
    parts.push(
      a.element_specialization
        ? t('{name} uses the {weapon} and specialises in {element}.', { name: name(a.name), weapon, element: label(a.element_specialization) })
        : t('{name} uses the {weapon}.', { name: name(a.name), weapon }),
    );
  }
  if (p.skills.length) parts.push(t('Skills: {skills}.', { skills: list(p.skills.map((s) => name(s.name))) }));
  const favourites = p.gifts.filter((g) => g.preference === 'favourite').map((g) => name(g.name));
  if (favourites.length) parts.push(t('Favourite gifts: {gifts}.', { gifts: list(favourites) }));
  if (a.status === 'not_in_game' && a.status_reason) parts.push(a.status_reason);
  return joinSentences(parts);
}

export function buddySummary(p: BuddyPage, x: Text = EN): string {
  const { t, name, list } = x;
  const b = p.buddy;
  // English keeps its original wording: "an SSR Felyne buddy", "a buddy"…
  const vars = {
    name: name(b.name),
    tier: b.tier ?? '',
    species: b.species ? name(b.species) : '',
    game: t(GAME),
    role: b.role ? t(b.role) : '',
  };
  const key = `${b.tier ? '{name} is an {tier}' : '{name} is a'} ${b.species ? '{species} ' : ''}buddy in {game}${b.role ? ' with the {role} role' : ''}.`;
  const parts = [t(key, vars)];
  if (b.core_passive) parts.push(t('Core passive: {passive}', { passive: name(b.core_passive) }));
  if (p.defaultOf) parts.push(t('{adventurer} starts with {name}.', { adventurer: name(p.defaultOf.name), name: name(b.name) }));
  const best = p.pairings.filter((y) => y.rating === 'best' && y.kind === 'adventurer').map((y) => name(y.name));
  if (best.length) parts.push(t('Best adventurers for {name}: {list}.', { name: name(b.name), list: list(best) }));
  return joinSentences(parts);
}

export function visageSummary(p: VisagePage, x: Text = EN): string {
  const { t, name, label, list } = x;
  const v = p.visage;
  const size = v.monster_type === 'small' ? 'small' : 'large';
  const vars = { name: name(v.name), game: t(GAME), monster: p.monster ? name(p.monster.name) : '' };
  const parts = [
    size === 'small'
      ? p.monster
        ? t('{name} is a small monster Visage Card in {game} from {monster}.', vars)
        : t('{name} is a small monster Visage Card in {game}.', vars)
      : p.monster
        ? t('{name} is a large monster Visage Card in {game} from {monster}.', vars)
        : t('{name} is a large monster Visage Card in {game}.', vars),
  ];
  if (v.core_effect) parts.push(t('Core effect: {effect}', { effect: coreEffectWithSeason({ ...v, core_effect: name(v.core_effect) }, t) }));
  if (v.ink_types.length) parts.push(t('Ink: {inks}.', { inks: list(v.ink_types.map(label)) }));
  return joinSentences(parts);
}
