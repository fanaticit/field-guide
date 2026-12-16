// ─────────────────────────────────────────────────────────────
// visage-scan-cases.ts — game screenshots for "Scan a card" on the Visage Card Checker,
// and what each one must read as. The screenshots are in tests/fixtures/visage-scan/
// (real phone screenshots, left edge cropped, 1600 px wide JPEG — like a typical upload).
//
// Screens covered: the card details screen (Visage list), the Upgrade screen, the card
// popup (after a hunt / from the shop) and the adventurer loadout screen.
// ─────────────────────────────────────────────────────────────

export interface ScanCase {
  file: string;
  screen: 'details' | 'upgrade' | 'popup' | 'loadout';
  card: string;
  /** Ink id as stored on the card */
  ink: string;
  /** Short ink name the checker shows on the card artwork */
  inkName: string;
  quality: 'Rare' | 'Epic' | 'Superior';
  level: number;
  /** "Effect|tier" for each base effect, in slot order */
  base: string[];
  /** "Effect|value" for each resketch slot read, in slot order */
  slots: string[];
}

export const SCAN_CASES: ScanCase[] = [
  {
    file: 'details-great-girros.jpg',
    screen: 'details',
    card: 'Great Girros', ink: 'grace', inkName: 'Grace', quality: 'Superior', level: 1,
    base: ['Ultimate Charge Rate|2', 'Affinity|2'],
    slots: [],
  },
  {
    file: 'details-radiant-diablos.jpg',
    screen: 'details',
    card: 'Radiant Diablos', ink: 'dragon', inkName: 'Dragon', quality: 'Superior', level: 1,
    base: ['Elemental damage|4', 'Elemental damage|1'],
    slots: [],
  },
  {
    file: 'details-shamos.jpg',
    screen: 'details',
    card: 'Shamos', ink: 'resonance', inkName: 'Resonance', quality: 'Superior', level: 10,
    base: ['Elemental damage|2', 'Elemental damage|3'],
    slots: ['Water Attack|30', 'Elemental Critical Damage|1.52', 'Fire Attack|20', 'Thunder Attack|30', 'Thunder Attack|36'],
  },
  {
    file: 'details-great-jagras.jpg',
    screen: 'details',
    card: 'Great Jagras', ink: 'resonance', inkName: 'Resonance', quality: 'Superior', level: 10,
    base: ['Ultimate Charge Rate|4', 'Ultimate Charge Rate|3'],
    slots: ['Defense|4', 'Dragon Attack|42', 'Dragon Attack|24', 'Thunder Attack|24', 'Ice Attack|24'],
  },
  {
    file: 'details-gastodon.jpg',
    screen: 'details',
    card: 'Gastodon', ink: 'might', inkName: 'Might', quality: 'Superior', level: 10,
    base: ['Elemental damage|3', 'Elemental damage|2'],
    slots: ['Thunder Attack|30', 'Ice Attack|30', 'Fire Attack|20', 'Ice Attack|24', 'Water Attack|20'],
  },
  {
    file: 'upgrade-gastodon.jpg',
    screen: 'upgrade',
    card: 'Gastodon', ink: 'might', inkName: 'Might', quality: 'Superior', level: 10,
    base: ['Elemental damage|3', 'Elemental damage|2'],
    slots: ['Thunder Attack|30', 'Ice Attack|30', 'Fire Attack|20', 'Ice Attack|24', 'Water Attack|20'],
  },
  {
    file: 'upgrade-warrior-atecoli.jpg',
    screen: 'upgrade',
    card: 'Warrior Atecoli', ink: 'might', inkName: 'Might', quality: 'Superior', level: 1,
    base: ['Ultimate Charge Rate|1', 'Affinity|1'],
    slots: [],
  },
  {
    file: 'popup-radiant-radobaan.jpg',
    screen: 'popup',
    card: 'Radiant Radobaan', ink: 'frost', inkName: 'Frost', quality: 'Superior', level: 1,
    base: ['Ultimate Charge Rate|3', 'Elemental damage|3'],
    slots: [],
  },
  {
    file: 'popup-girros.jpg',
    screen: 'popup',
    card: 'Girros', ink: 'thunder', inkName: 'Thunder', quality: 'Superior', level: 1,
    base: ['Elemental damage|1', 'Affinity|3'],
    slots: [],
  },
  {
    file: 'popup-shamos.jpg',
    screen: 'popup',
    card: 'Shamos', ink: 'grace', inkName: 'Grace', quality: 'Superior', level: 1,
    base: ['Affinity|3', 'Affinity|1'],
    slots: [],
  },
  {
    file: 'popup-jagras.jpg',
    screen: 'popup',
    card: 'Jagras', ink: 'combat', inkName: 'Combat', quality: 'Superior', level: 1,
    base: ['Elemental damage|1', 'Elemental damage|1'],
    slots: [],
  },
  {
    // The right panel here is the whole loadout's totals: only the big card is read
    file: 'loadout-radiant-diablos.jpg',
    screen: 'loadout',
    card: 'Radiant Diablos', ink: 'dragon', inkName: 'Dragon', quality: 'Superior', level: 1,
    base: ['Elemental damage|4', 'Elemental damage|1'],
    slots: [],
  },
];
