// ─────────────────────────────────────────────────────────────
// labels.ts — Data values the reference pages show through label()
// or t(): monster species, tiers, elements, hitzone part words, roles,
// armour slots… Listed here (as msg) so they are in the dictionaries.
// Not imported anywhere: scripts/i18n/report.mjs reads it.
// ─────────────────────────────────────────────────────────────
import { msg } from './translate';

export const DATA_LABELS = [
  // Species
  msg('Bird Wyvern'), msg('Brute Wyvern'), msg('Elder Dragon'), msg('Fanged Wyvern'), msg('Flying Wyvern'),
  msg('Herbivore'), msg('Lynian'), msg('Neopteron'), msg('Piscine Wyvern'), msg('Wingdrake'), msg('Fanged Beast'),
  // Tiers
  msg('Elder'), msg('High'), msg('Low'), msg('Small'), msg('Large'),
  // Elements and statuses
  msg('Blast'), msg('Dragon'), msg('Fire'), msg('Ice'), msg('None'), msg('Paralysis'), msg('Poison'), msg('Sleep'),
  msg('Stun'), msg('Thunder'), msg('Water'), msg('Raw'),
  // Inks
  msg('Combat'), msg('Flames'), msg('Frost'), msg('Grace'), msg('Guidance'), msg('Kushala Daoras Tempest'),
  msg('Lord Of The Storm'), msg('Might'), msg('Protection'), msg('Resonance'), msg('Unyielding Destroyer'),
  // Roles and rarities
  msg('Assault'), msg('Disrupter'), msg('Disruptor'), msg('Support'), msg('Epic'), msg('Superior'), msg('Felyne'),
  // Weapon sources
  msg('Apex Forge'), msg('Apex Variant'), msg('Forge'), msg('Starter'), msg('Unknown'),
  // Armour slots
  msg('Arms'), msg('Chest'), msg('Head'), msg('Legs'), msg('Waist'),
  // Buddy skill kinds and adventurer skill types
  msg('Other'), msg('Passive'), msg('Skill'), msg('Attack'), msg('Basic Attack'), msg('Burst'), msg('Charge'),
  msg('Control'), msg('Damage'), msg('Dash'), msg('Enhance'), msg('Guard'), msg('Heal'), msg('Parry'), msg('React'),
  msg('Recharge'), msg('Shield'),
  // Hunt content
  msg('Extreme Hunt'), msg('Field (open world)'), msg('Hunt'),
  // Hitzone states and part words
  msg('Black'), msg('Magma Armor'), msg('Mud'), msg('White'), msg('Wounded'), msg('Enraged'), msg('Crazy'),
  msg('Heated'), msg('Charged'), msg('Broken'), msg('Week Play'), msg('PJ'),
  msg('Left'), msg('Right'), msg('Fore'), msg('Hind'), msg('Lower'), msg('Upper'), msg('Neck'), msg('Back'),
  msg('Body'), msg('Torso'), msg('Tail'), msg('Tip'), msg('Top'), msg('Bottom'), msg('Wing'), msg('Wings'),
  msg('Wingclaw'), msg('Leg'), msg('Foreleg'), msg('Forelegs'), msg('Hindleg'), msg('Hindlegs'), msg('Hind Legs'),
  msg('Claw'), msg('Foreclaw'), msg('Foreclaws'), msg('Horn'), msg('Horns'), msg('Jaw'), msg('Nose'), msg('Tongue'),
  msg('Fin'), msg('Spine'), msg('Stomach'), msg('Pouch'), msg('Neck Pouch'), msg('Bone'), msg('Rock'), msg('Pot'),
  msg('Egg'), msg('Up'), msg('Down'), msg('Flash Fins'),
  // Equipment slots and other short labels shown from constants in the tools
  msg('Helm'), msg('Gloves'), msg('Coil'), msg('Greaves'), msg('Weapon'), msg('Any'),
  // Sharpness colours
  msg('Red'), msg('Orange'), msg('Yellow'), msg('Green'), msg('Blue'), msg('Purple'),
  msg('Search a skill, e.g. Insight, Health Boost…'),
];
