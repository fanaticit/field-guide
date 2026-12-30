// ─────────────────────────────────────────────────────────────
// weaponGuideFaq.ts — Dynamic FAQ builder for /weapons/ and
// /challenges/weapons/. Shown on the page and sent to search
// engines and AI assistants as FAQPage JSON-LD.
// ─────────────────────────────────────────────────────────────
import {
  formatWeaponAffinity,
  labelOf,
  type WeaponsGuideData,
  type WeaponStatSummary,
  type WeaponTypeSummary,
} from '../../seo/publicData';
import { msg } from '../../i18n/translate';

export interface WeaponFaqItem {
  q: string;
  a: string;
}

const PLURAL_TYPES = new Set(['dual_blades']);

const fmtNum = (n: number) => n.toLocaleString('en-GB');

function list(items: string[]): string {
  if (items.length <= 1) return items.join('');
  return `${items.slice(0, -1).join(', ')} and ${items[items.length - 1]}`;
}

export function weaponDisplayLabel(w: WeaponStatSummary): string {
  return w.maxName && w.maxName !== w.name ? `${w.name} (${w.maxName} at R${w.maxRarity ?? '?'})` : w.name;
}

function buildTypeDamageAnswer(t: WeaponTypeSummary): string {
  const parts: string[] = [];
  const isPlural = PLURAL_TYPES.has(t.id);

  if (t.topOverall) {
    const r = t.topOverall.maxRarity ? ` at rarity ${t.topOverall.maxRarity}` : '';
    const apexNote = t.topOverall.isApex ? ' (Apex weapon)' : '';
    parts.push(
      `For raw attack, the highest-damage ${t.name} in Monster Hunter Outlanders ${isPlural ? 'are' : 'is'} ${weaponDisplayLabel(t.topOverall)}${apexNote} with ${fmtNum(t.topOverall.attack)} attack${r}.`,
    );
  }

  if (t.topApexElemental && t.topApexElemental.slug !== t.topOverall?.slug) {
    const r = t.topApexElemental.maxRarity ? ` at rarity ${t.topApexElemental.maxRarity}` : '';
    parts.push(
      `Its elemental Apex variants reach ${fmtNum(t.topApexElemental.attack)} attack plus ${fmtNum(t.topApexElemental.elementDamage)} elemental damage (${fmtNum(t.topApexElemental.attack + t.topApexElemental.elementDamage)} combined${r}), which is ideal when matching a monster’s elemental weakness.`,
    );
  }

  if (t.topForged && t.topForged.slug !== t.topOverall?.slug) {
    const r = t.topForged.maxRarity ? ` at rarity ${t.topForged.maxRarity}` : '';
    const aff = t.topForged.affinity ? `, ${formatWeaponAffinity(t.topForged.affinity)} affinity` : '';
    parts.push(
      `Among non-Apex forged ${t.name} options, ${weaponDisplayLabel(t.topForged)} has the highest raw attack at ${fmtNum(t.topForged.attack)}${aff}${r}.`,
    );
  }

  if (t.topForgedElemental) {
    const elemLabel = labelOf(t.topForgedElemental.elementType);
    const aff = t.topForgedElemental.affinity ? `, ${formatWeaponAffinity(t.topForgedElemental.affinity)} affinity` : '';
    parts.push(
      `For non-Apex elemental damage, ${weaponDisplayLabel(t.topForgedElemental)} reaches ${fmtNum(t.topForgedElemental.attack)} attack + ${fmtNum(t.topForgedElemental.elementDamage)} ${elemLabel} (${fmtNum(t.topForgedElemental.attack + t.topForgedElemental.elementDamage)} combined${aff}).`,
    );
  }

  if (t.topAffinity && t.topAffinity.affinity > 0) {
    const aff = formatWeaponAffinity(t.topAffinity.affinity);
    if (aff) {
      parts.push(
        `For critical-hit builds, ${weaponDisplayLabel(t.topAffinity)} offers the highest affinity at ${aff}.`,
      );
    }
  }

  parts.push(
    'Actual hunt damage also depends on monster hitzones, elemental weaknesses, sharpness, and active armour or Visage Card skills — use the Weapons Collection compare tool to inspect every rarity tier side by side.',
  );

  return parts.join(' ');
}

export function buildWeaponFaqs(data: WeaponsGuideData | null): WeaponFaqItem[] {
  const countText = data ? `${data.weaponCount} weapons across ${data.types.length} weapon types` : 'every weapon in Monster Hunter Outlanders';
  const maxRarityText = data ? `rarity ${data.maxRarity}` : 'max rarity';
  const typeSummary = data && data.types.length > 0
    ? list(data.types.map((t) => `${t.name} (${t.count})`))
    : 'Great Sword, Long Sword, Dual Blades, Hammer, Lance, Charge Blade, Heavy Bowgun and Bow';

  const coreFaqs: WeaponFaqItem[] = [
    {
      q: msg('What weapon is better in Monster Hunter Outlanders?'),
      a: `The best weapon depends on the monster you are hunting and your build. Compare five stats: raw Attack for consistent physical hits, Element damage (Fire, Water, Thunder, Ice, or Dragon) when hitting a monster’s weak element, Status buildup (Poison, Paralysis, Sleep, or Blast) for crowd control and extra procs, Affinity for critical-hit chance, and Sharpness or decoration slots. At ${maxRarityText}, Apex weapons hold the highest raw and elemental stat ceiling, while monster-forged weapons are easier to craft early and often add affinity or status effects. Use the Field Guide’s side-by-side Weapon Comparison tool to check which weapon wins at your current rarity.`,
    },
    {
      q: msg('Can I compare weapons and see their damage for each level?'),
      a: `Yes. On the Field Guide Weapons Collection page (/challenges/weapons/), pick any two weapons to open the side-by-side Weapon Comparison view and see their exact Attack, Attack difference, Affinity, Element or Status damage, Sharpness, and upgrade materials across every rarity tier up to ${maxRarityText}. You can also open any individual weapon page under /weapons/ to view its full upgrade table with Attack, Affinity, Element, and required Hunter level for every rarity.`,
    },
    {
      q: msg('What weapon types are in Monster Hunter Outlanders?'),
      a: `The Field Guide currently tracks ${countText}: ${typeSummary}. Each weapon type pairs with specific adventurers and playstyles, and you can filter the Weapons Collection by weapon type, element, or max rarity.`,
    },
    {
      q: msg('How do weapon upgrades, rarities, and Apex weapons work in Monster Hunter Outlanders?'),
      a: `Weapons start at a base rarity and can be upgraded step by step up to their max rarity (up to ${maxRarityText}). Each rarity tier increases Attack, Element, and Affinity, raises the required Hunter level, and evolves the weapon’s name at milestone tiers. Apex weapons${data && data.apexCount > 0 ? ` (${data.apexCount} variants tracked)` : ''} are endgame weapons forged from Apex Challenge materials that reach the highest attack values and let you switch between raw and elemental variants.`,
    },
    {
      q: msg('Where can I see which monster to hunt to craft or upgrade a weapon?'),
      a: 'Every weapon page under /weapons/ links straight to the monster it is crafted from (with that monster’s weaknesses, hitzones, and hunt levels), and the Weapons Collection tool lets you inspect full forge and per-rarity upgrade materials and send weapons to your Hunter’s Challenges checklist.',
    },
  ];

  // Add a live, data-backed "Which <Weapon Type> does the most damage?" question for every active weapon type.
  const perTypeFaqs: WeaponFaqItem[] = (data?.types ?? [])
    .filter((t) => t.topOverall || t.topForged)
    .map((t) => ({
      q: `Which ${t.name} ${PLURAL_TYPES.has(t.id) ? 'do' : 'does'} the most damage in Monster Hunter Outlanders?`,
      a: buildTypeDamageAnswer(t),
    }));

  // Place the Great Sword / per-type damage questions right after the first two core comparison questions
  // so high-intent weapon damage questions are front and centre.
  return [...coreFaqs.slice(0, 2), ...perTypeFaqs, ...coreFaqs.slice(2)];
}
