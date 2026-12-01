// ─────────────────────────────────────────────────────────────
// visage-cases.ts — Test cards for the Visage Card Checker
// (/gallery/check). One card per ink.
//
// Where the expected values come from:
//   • Power: the rules in src/lib/visagePower.ts. Six cards are copies of
//     cards read in game on 2026-11-25 (import/visage_power.test.js), so
//     their Power is the game's own number ("inGame" below).
//   • Ratings, tiers, odds and verdicts: what the checker showed for these
//     exact cards on 2026-12-01, worked out from src/lib/visageCalc.ts with
//     the live roll tables and checked on the live page. They pin the
//     current behaviour — if a code change moves one, the test says so.
//
// If you change a rule ON PURPOSE (or the game rebalances), update the
// numbers here in the same commit.
// ─────────────────────────────────────────────────────────────
import type { CheckerCard } from './visage-checker';

export const INK_CARDS: CheckerCard[] = [
  {
    key: "flames",
    ink: "flames",
    inkName: "Flames",
    monster: "Rathian",
    visageId: "10008200",
    quality: "Superior",
    level: 10,
    baseRolls: [["Elemental damage", 4], ["Ultimate Charge Rate", 3]],
    slots: [["Dragon Attack", 30], ["Elemental Critical Damage", 1.52], ["Water Attack", 42], ["Dragon Attack", 20], ["Thunder Attack", 36]],
    weights: { preset: "physical" },
    adventurerId: "",
    inGame: "Midori (fire) 327, Luxheart (thunder) 399, Hunter non-elemental 318",
    expected: {
      wearer: "No adventurer: base power",
      power: 327,
      powerByElement: { noMatch: 327, Fire: 327, Water: 411, Thunder: 399, Ice: 327, Dragon: 427, hunterNonElemental: 318 },
      pool: 108,
      unlockedSlots: 5,
      rating: { rank: "Rare", score: "3.0 / 100", detail: "Top 86.8%" },
      baseTiers: ["Tier 4/4 (10% chance)", "Tier 3/4 (20% chance)"],
      baseVerdict: "High-Tier Base (Worth Upgrading & Sketching)",
      resketch: { score: "3 / 100", percentile: "13.2%", chanceBetter: "83.53%", cost: "10x Radiant Brush", zenny: "80,000 Zenny", verdict: "⚡ Improvement Likely — But Mind the Cost" },
    },
  },
  {
    key: "combat",
    ink: "combat",
    inkName: "Combat",
    monster: "Radiant Odogaron",
    visageId: "10119200",
    quality: "Superior",
    level: 10,
    baseRolls: [["Affinity", 1], ["Ultimate Charge Rate", 4]],
    slots: [["Damage", 1.01], ["Physical Attack", 30], ["Dragon Attack", 30], ["Dragon Attack", 30], ["Thunder Attack", 48]],
    weights: { preset: "physical" },
    adventurerId: "104001",
    inGame: "Hunter fire weapon 357, Hunter non-elemental 357",
    expected: {
      wearer: "Keres · Dragon",
      power: 477,
      powerByElement: { noMatch: 357, Fire: 357, Water: 357, Thunder: 453, Ice: 357, Dragon: 477, hunterNonElemental: 357 },
      pool: 107,
      unlockedSlots: 5,
      rating: { rank: "Epic", score: "16.0 / 100", detail: "Top 33.0%" },
      baseTiers: ["Tier 1/4 (40% chance)", "Tier 4/4 (10% chance)"],
      baseVerdict: "Weak Base Roll",
      resketch: { score: "16 / 100", percentile: "67.0%", chanceBetter: "31.31%", cost: "10x Radiant Brush", zenny: "80,000 Zenny", verdict: "⚖️ Decent Set — Reroll Only with Surplus Materials" },
    },
  },
  {
    key: "dragon",
    ink: "dragon",
    inkName: "Dragon",
    monster: "Barnos",
    visageId: "10220200",
    quality: "Epic",
    level: 10,
    baseRolls: [["Affinity", 2], ["Elemental damage", 2]],
    slots: [["Elemental Critical Damage", 1.14], ["Physical Attack", 36], ["Defense", 3], ["Ice Attack", 15]],
    weights: { element: "Fire" },
    adventurerId: "102002",
    inGame: "Midori 221",
    expected: {
      wearer: "Midori · Fire",
      power: 221,
      powerByElement: { noMatch: 221, Fire: 221, Water: 221, Thunder: 221, Ice: 251, Dragon: 221, hunterNonElemental: 214 },
      pool: 106,
      unlockedSlots: 5,
      rating: { rank: "Rare", score: "1.3 / 100", detail: "4/5 slots · minimum" },
      baseTiers: ["Tier 2/4 (30% chance)", "Tier 2/4 (30% chance)"],
      baseVerdict: "Decent Base",
      fillPrompt: "Fill all 5 unlocked slots for a reroll verdict (4/5 entered)",
    },
  },
  {
    key: "guidance",
    ink: "guidance",
    inkName: "Guidance",
    monster: "Noios",
    visageId: "10218200",
    quality: "Rare",
    level: 10,
    baseRolls: [["Ultimate Charge Rate", 3], ["Elemental damage", 4]],
    slots: [["Damage", 0.84], ["Water Attack", 10]],
    weights: { element: "Fire" },
    adventurerId: "102002",
    inGame: "Midori 97",
    expected: {
      wearer: "Midori · Fire",
      power: 97,
      powerByElement: { noMatch: 97, Fire: 97, Water: 117, Thunder: 97, Ice: 97, Dragon: 97, hunterNonElemental: 97 },
      pool: 103,
      unlockedSlots: 5,
      rating: { rank: "Rare", score: "0.6 / 100", detail: "2/5 slots · minimum" },
      baseTiers: ["Tier 3/4 (20% chance)", "Tier 4/4 (10% chance)"],
      baseVerdict: "High-Tier Base (Worth Upgrading & Sketching)",
      fillPrompt: "Fill all 5 unlocked slots for a reroll verdict (2/5 entered)",
    },
  },
  {
    key: "resonance",
    ink: "resonance",
    inkName: "Resonance",
    monster: "Great Jagras",
    visageId: "10001200",
    quality: "Rare",
    level: 10,
    baseRolls: [["Ultimate Charge Rate", 1], ["Elemental damage", 1]],
    slots: [["Damage", 0.51], ["Damage", 0.84]],
    weights: { element: "Dragon" },
    adventurerId: "104001",
    inGame: "dragon adventurer 111, Hunter non-elemental 111",
    expected: {
      wearer: "Keres · Dragon",
      power: 111,
      powerByElement: { noMatch: 111, Fire: 111, Water: 111, Thunder: 111, Ice: 111, Dragon: 111, hunterNonElemental: 111 },
      pool: 102,
      unlockedSlots: 5,
      rating: { rank: "Rare", score: "0.9 / 100", detail: "2/5 slots · minimum" },
      baseTiers: ["Tier 1/4 (40% chance)", "Tier 1/4 (40% chance)"],
      baseVerdict: "Weak Base Roll",
      fillPrompt: "Fill all 5 unlocked slots for a reroll verdict (2/5 entered)",
    },
  },
  {
    key: "might",
    ink: "might",
    inkName: "Might",
    monster: "Kulu-Ya-Ku",
    visageId: "10002200",
    quality: "Epic",
    level: 8,
    baseRolls: [["Ultimate Charge Rate", 4], ["Elemental damage", 4]],
    slots: [["Physical Attack", 45], ["Physical Attack", 41], ["Damage", 2.53], ["Elemental Critical Damage", 3.8]],
    weights: { preset: "physical" },
    adventurerId: "",
    expected: {
      wearer: "No adventurer: base power",
      power: 351,
      powerByElement: { noMatch: 351, Fire: 351, Water: 351, Thunder: 351, Ice: 351, Dragon: 351, hunterNonElemental: 328 },
      pool: 105,
      unlockedSlots: 4,
      rating: { rank: "Superior", score: "85.3 / 100", detail: "Top 0.1%" },
      baseTiers: ["Tier 4/4 (10% chance)", "Tier 4/4 (10% chance)"],
      baseVerdict: "High-Tier Base (Worth Upgrading & Sketching)",
      resketch: { score: "85.3 / 100", percentile: "100.0%", chanceBetter: "0.00%", cost: "8x Unusual Brush", zenny: "32,000 Zenny", verdict: "🏆 God Roll — Do Not Resketch!" },
    },
  },
  {
    key: "frost",
    ink: "frost",
    inkName: "Frost",
    monster: "Legiana",
    visageId: "10013200",
    quality: "Superior",
    level: 6,
    baseRolls: [["Affinity", 3], ["Ultimate Charge Rate", 3]],
    slots: [["Ice Attack", 60], ["Ice Attack", 54], ["Defense", 12]],
    weights: { element: "Ice" },
    adventurerId: "114004",
    expected: {
      wearer: "Stylia · Ice",
      power: 507,
      powerByElement: { noMatch: 279, Fire: 279, Water: 279, Thunder: 279, Ice: 507, Dragon: 279, hunterNonElemental: 279 },
      pool: 107,
      unlockedSlots: 3,
      rating: { rank: "Superior", score: "65.3 / 100", detail: "Top 0.1%" },
      baseTiers: ["Tier 3/4 (20% chance)", "Tier 3/4 (20% chance)"],
      baseVerdict: "High-Tier Base (Worth Upgrading & Sketching)",
      resketch: { score: "65.3 / 100", percentile: "100.0%", chanceBetter: "0.00%", cost: "6x Radiant Brush", zenny: "48,000 Zenny", verdict: "🏆 God Roll — Do Not Resketch!" },
    },
  },
  {
    key: "water",
    ink: "water",
    inkName: "Water",
    monster: "Tzitzi-Ya-Ku",
    visageId: "10009200",
    quality: "Epic",
    level: 4,
    baseRolls: [["Ultimate Charge Rate", 1], ["Elemental damage", 2]],
    slots: [["Water Attack", 15], ["Defense", 3]],
    weights: { element: "Water" },
    adventurerId: "113001",
    expected: {
      wearer: "Pepper · Water",
      power: 133,
      powerByElement: { noMatch: 103, Fire: 103, Water: 133, Thunder: 103, Ice: 103, Dragon: 103, hunterNonElemental: 103 },
      pool: 105,
      unlockedSlots: 2,
      rating: { rank: "Epic", score: "17.6 / 100", detail: "Top 17.1%" },
      baseTiers: ["Tier 1/4 (40% chance)", "Tier 2/4 (30% chance)"],
      baseVerdict: "Weak Base Roll",
      resketch: { score: "17.6 / 100", percentile: "82.9%", chanceBetter: "16.45%", cost: "4x Unusual Brush", zenny: "16,000 Zenny", verdict: "🛡️ Strong Set — Recommended to Keep" },
    },
  },
  {
    key: "thunder",
    ink: "thunder",
    inkName: "Thunder",
    monster: "Tobi-Kadachi",
    visageId: "10006200",
    quality: "Superior",
    level: 8,
    baseRolls: [["Affinity", 4], ["Ultimate Charge Rate", 2]],
    slots: [["Thunder Attack", 48], ["Physical Attack", 24], ["Damage", 2.36], ["Fire Attack", 20]],
    weights: { preset: "all_attack" },
    adventurerId: "101002",
    expected: {
      wearer: "Luxheart · Thunder",
      power: 443,
      powerByElement: { noMatch: 347, Fire: 387, Water: 347, Thunder: 443, Ice: 347, Dragon: 347, hunterNonElemental: 347 },
      pool: 107,
      unlockedSlots: 4,
      rating: { rank: "Superior", score: "32.8 / 100", detail: "Top 3.3%" },
      baseTiers: ["Tier 4/4 (10% chance)", "Tier 2/4 (30% chance)"],
      baseVerdict: "Decent Base",
      resketch: { score: "32.8 / 100", percentile: "96.7%", chanceBetter: "3.27%", cost: "8x Radiant Brush", zenny: "64,000 Zenny", verdict: "💎 Excellent Set — Keep It" },
    },
  },
  {
    key: "grace",
    ink: "grace",
    inkName: "Grace",
    monster: "Pukei-Pukei",
    visageId: "10003200",
    quality: "Rare",
    level: 5,
    baseRolls: [["Ultimate Charge Rate", 4], ["Elemental damage", 3]],
    slots: [["Defense", 6], ["Elemental Critical Damage", 2.53]],
    weights: { preset: "balanced" },
    adventurerId: "",
    expected: {
      wearer: "No adventurer: base power",
      power: 129,
      powerByElement: { noMatch: 129, Fire: 129, Water: 129, Thunder: 129, Ice: 129, Dragon: 129, hunterNonElemental: 114 },
      pool: 102,
      unlockedSlots: 2,
      rating: { rank: "Superior", score: "50.0 / 100", detail: "Top 1.0%" },
      baseTiers: ["Tier 4/4 (10% chance)", "Tier 3/4 (20% chance)"],
      baseVerdict: "High-Tier Base (Worth Upgrading & Sketching)",
      resketch: { score: "50 / 100", percentile: "99.0%", chanceBetter: "0.86%", cost: "4x Pure Brush", zenny: "8,000 Zenny", verdict: "🏆 God Roll — Do Not Resketch!" },
    },
  },
  {
    key: "protection",
    ink: "protection",
    inkName: "Protection",
    monster: "Diablos",
    visageId: "10016200",
    quality: "Epic",
    level: 1,
    baseRolls: [["Affinity", 4], ["Ultimate Charge Rate", 1]],
    slots: [],
    weights: { preset: "physical" },
    adventurerId: "",
    expected: {
      wearer: "No adventurer: base power",
      power: 58,
      powerByElement: { noMatch: 58, Fire: 58, Water: 58, Thunder: 58, Ice: 58, Dragon: 58, hunterNonElemental: 58 },
      pool: 104,
      unlockedSlots: 0,
      rating: { rank: "Rare", score: "Base only", detail: "T4/4 + T1/4" },
      baseTiers: ["Tier 4/4 (10% chance)", "Tier 1/4 (40% chance)"],
      baseVerdict: "Weak Base Roll",
      noResketchSlots: true,
    },
  },
  {
    key: "tempest",
    ink: "kushala_daoras_tempest",
    inkName: "Tempest",
    monster: "Kushala Daora",
    visageId: "10127200",
    quality: "Superior",
    level: 10,
    baseRolls: [["Ultimate Charge Rate", 1], ["Elemental damage", 1]],
    slots: [["Physical Attack", 60], ["Damage", 3.38], ["Physical Attack", 20], ["Defense", 4], ["Water Attack", 20]],
    weights: { preset: "physical" },
    adventurerId: "default_adventurer",
    expected: {
      wearer: "Fated Adventurer (your Hunter)",
      power: 488,
      powerByElement: { noMatch: 488, Fire: 488, Water: 528, Thunder: 488, Ice: 488, Dragon: 488, hunterNonElemental: 488 },
      pool: 111,
      unlockedSlots: 5,
      rating: { rank: "Superior", score: "46.7 / 100", detail: "Top 0.1%" },
      baseTiers: ["Fixed roll", "Fixed roll"],
      baseVerdict: "Fixed Elder Base Effects",
      resketch: { score: "46.7 / 100", percentile: "99.9%", chanceBetter: "0.06%", cost: "10x Radiant Brush", zenny: "80,000 Zenny", verdict: "🏆 God Roll — Do Not Resketch!" },
    },
  },
];

/** Rathian (Superior Lv 10) from the in-game check, used for the adventurer test. */
export const RATHIAN_SUPERIOR = INK_CARDS.find((c) => c.key === 'flames')!;

/**
 * Same card, different wearer. Picking an adventurer also switches the
 * scoring weights to their element, so the score and verdict change too.
 * Midori 327 and Luxheart 399 are the in-game readings.
 */
export const ADVENTURER_SWITCH = [
  { name: 'Midori', wearer: 'Midori · Fire', power: 327, matching: [] as string[], score: '0 / 100', verdict: '⚡ Improvement Likely — But Mind the Cost' },
  { name: 'Luxheart', wearer: 'Luxheart · Thunder', power: 399, matching: ['Thunder Attack +36 | × 2 matches element | 72'], score: '12 / 100', verdict: '🛡️ Strong Set — Recommended to Keep' },
  { name: 'Pepper', wearer: 'Pepper · Water', power: 411, matching: ['Water Attack +42 | × 2 matches element | 84'], score: '14 / 100', verdict: '🛡️ Strong Set — Recommended to Keep' },
  { name: 'Keres', wearer: 'Keres · Dragon', power: 427, matching: ['Dragon Attack +30 | × 2 matches element | 60', 'Dragon Attack +20 | × 2 matches element | 40'], score: '16.7 / 100', verdict: '🛡️ Strong Set — Recommended to Keep' },
  { name: 'Stylia', wearer: 'Stylia · Ice', power: 327, matching: [] as string[], score: '0 / 100', verdict: '⚡ Improvement Likely — But Mind the Cost' },
];

/**
 * The 12 Power readings taken in game (import/visage_power.test.js), checked
 * against the "same card worn by each element" row on the page.
 * 'Hunter, non-elemental' is the Hunter with a non-elemental weapon.
 */
export const IN_GAME_POWER: {
  name: string;
  card: Pick<CheckerCard, 'visageId' | 'ink' | 'quality' | 'level' | 'slots'>;
  readings: { label: string; power: number; source: string }[];
}[] = [
  {
    name: 'Rathian Superior Lv 1',
    card: { visageId: '10008200', ink: 'flames', quality: 'Superior', level: 1, slots: [] },
    readings: [{ label: 'Fire', power: 118, source: 'Midori' }],
  },
  {
    name: 'Rathian Superior Lv 10',
    card: RATHIAN_SUPERIOR,
    readings: [
      { label: 'Fire', power: 327, source: 'Midori (fire)' },
      { label: 'Thunder', power: 399, source: 'Luxheart (thunder)' },
      { label: 'Hunter, non-elemental', power: 318, source: 'Hunter, non-elemental weapon' },
    ],
  },
  {
    name: 'Rathian Epic Lv 10',
    card: {
      visageId: '10008200', ink: 'flames', quality: 'Epic', level: 10,
      slots: [['Physical Attack', 23], ['Defense', 4], ['Physical Attack', 27], ['Physical Attack', 18], ['Fire Attack', 23]],
    },
    readings: [
      { label: 'Fire', power: 287, source: 'Hunter, fire weapon' },
      { label: 'Hunter, non-elemental', power: 241, source: 'Hunter, non-elemental weapon' },
    ],
  },
  {
    name: 'Radiant Odogaron Superior Lv 10',
    card: INK_CARDS.find((c) => c.key === 'combat')!,
    readings: [
      { label: 'Fire', power: 357, source: 'Hunter, fire weapon' },
      { label: 'Hunter, non-elemental', power: 357, source: 'Hunter, non-elemental weapon' },
    ],
  },
  {
    name: 'Barnos Epic Lv 10',
    card: INK_CARDS.find((c) => c.key === 'dragon')!,
    readings: [{ label: 'Fire', power: 221, source: 'Midori' }],
  },
  {
    name: 'Great Jagras Rare Lv 10',
    card: INK_CARDS.find((c) => c.key === 'resonance')!,
    readings: [
      { label: 'Dragon', power: 111, source: 'dragon adventurer' },
      { label: 'Hunter, non-elemental', power: 111, source: 'Hunter, non-elemental weapon' },
    ],
  },
  {
    name: 'Noios Rare Lv 10',
    card: INK_CARDS.find((c) => c.key === 'guidance')!,
    readings: [{ label: 'Fire', power: 97, source: 'Midori' }],
  },
];
