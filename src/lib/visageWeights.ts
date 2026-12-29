// ─────────────────────────────────────────────────────────────
// visageWeights — the stat weights a card's resketch slots are scored with:
// playstyle presets, the element preset used when an adventurer is picked, and
// the conversion of % shares into per-point weights (a perfect card = 100).
// Shared by Check my Card and the Compare page.
// ─────────────────────────────────────────────────────────────
import { toPowerElement, type ElementName } from './visagePower';
import type { ResketchPoolEntry } from './visageCalc';
import { msg } from '../i18n/translate';

/** Weights used when an adventurer is picked: their element's Attack 85%, Damage / Defense / Physical 5% each. */
export const elementPresetId = (el: ElementName) => `element:${el}`;
export const elementFromPresetId = (id: string): ElementName | null =>
  id.startsWith('element:') ? toPowerElement(id.slice('element:'.length)) : null;
export const elementWeights = (el: ElementName): Record<string, number> => ({
  [`${el} Attack`]: 85,
  Damage: 5,
  Defense: 5,
  'Physical Attack': 5,
});


export interface WeightPreset {
  id: string;
  label: string;
  weights: Record<string, number>;
}

/**
 * Presets split 100% across the stats that matter for that playstyle.
 * Each slot is scored against the best possible roll of its stat, so the shares are
 * directly comparable between stats with different units (Attack vs Damage %).
 */
export const WEIGHT_PRESETS: WeightPreset[] = [
  {
    id: 'physical',
    label: msg('Physical Attack'),
    weights: {
      'Physical Attack': 40,
      Damage: 40,
      'Elemental Critical Damage': 20,
    },
  },
  {
    id: 'elemental',
    label: msg('Elemental Attack'),
    weights: {
      'Water Attack': 12,
      'Fire Attack': 12,
      'Ice Attack': 12,
      'Thunder Attack': 12,
      'Dragon Attack': 12,
      Damage: 25,
      'Elemental Critical Damage': 15,
    },
  },
  {
    id: 'all_attack',
    label: msg('All Offensive'),
    weights: {
      'Physical Attack': 10,
      'Water Attack': 10,
      'Fire Attack': 10,
      'Ice Attack': 10,
      'Thunder Attack': 10,
      'Dragon Attack': 10,
      Damage: 25,
      'Elemental Critical Damage': 15,
    },
  },
  {
    id: 'max_damage',
    label: msg('Max Damage'),
    weights: {
      Damage: 60,
      'Physical Attack': 25,
      'Elemental Critical Damage': 15,
    },
  },
  {
    id: 'elem_crit',
    label: msg('Elem. Crit Focus'),
    weights: {
      'Elemental Critical Damage': 50,
      Damage: 30,
      'Physical Attack': 20,
    },
  },
  {
    id: 'balanced',
    label: msg('Balanced (incl. Defense)'),
    weights: {
      'Physical Attack': 35,
      Damage: 30,
      'Elemental Critical Damage': 20,
      Defense: 15,
    },
  },
  {
    id: 'survival',
    label: msg('Defense Focus'),
    weights: {
      Defense: 60,
      Damage: 20,
      'Physical Attack': 20,
    },
  },
];

/** Quick-set presets for permanent Base Card Attributes (separate 100% budget). */
export const BASE_WEIGHT_PRESETS: WeightPreset[] = [
  {
    id: 'base_elem_aff',
    label: msg('Elemental 90 / Affinity 10'),
    weights: {
      'Elemental damage': 90,
      Affinity: 10,
    },
  },
  {
    id: 'base_double_elem',
    label: msg('2× Elemental Damage'),
    weights: {
      'Elemental damage': 100,
    },
  },
  {
    id: 'base_double_aff',
    label: msg('2× Affinity'),
    weights: {
      Affinity: 100,
    },
  },
  {
    id: 'base_aff_elem',
    label: msg('Affinity 70 / Elemental 30'),
    weights: {
      Affinity: 70,
      'Elemental damage': 30,
    },
  },
  {
    id: 'base_aff_ult',
    label: msg('Affinity 80 / Ult 20'),
    weights: {
      Affinity: 80,
      'Ultimate Charge Rate': 20,
    },
  },
  {
    id: 'base_double_ult',
    label: msg('2× Ult. Charge'),
    weights: {
      'Ultimate Charge Rate': 100,
    },
  },
  {
    id: 'base_balanced',
    label: msg('Balanced Base'),
    weights: {
      'Elemental damage': 35,
      Affinity: 35,
      'Ultimate Charge Rate': 30,
    },
  },
];

/** Unlocked resketch slots at a card level (Lv 2 = 1, 4 = 2, 6 = 3, 8 = 4, 10 = 5). */
export const unlockedSlotsAt = (level: number) =>
  level < 2 ? 0 : level < 4 ? 1 : level < 6 ? 2 : level < 8 ? 3 : level < 10 ? 4 : 5;

/** Best possible value of each stat in a quality's resketch pool (a 100% roll). */
export function statMaxFor(pool: ResketchPoolEntry[] | undefined): Record<string, number> {
  const m: Record<string, number> = {};
  pool?.forEach((p) =>
    p.values.forEach((v) => {
      const n = parseFloat(v);
      if (!(m[p.effect] >= n)) m[p.effect] = n;
    }),
  );
  return m;
}

/**
 * Convert % shares into per-point multipliers so the card score runs 0–100:
 * slot points = (value / best value) × (share / largest share) × (100 / unlocked slots).
 */
export function shareToScoreWeights(
  shares: Record<string, number>,
  statMax: Record<string, number>,
  unlocked: number,
): Record<string, number> {
  const n = Math.max(1, unlocked);
  const top = Math.max(0, ...Object.values(shares));
  const w: Record<string, number> = {};
  if (top <= 0) return w;
  for (const [eff, share] of Object.entries(shares)) {
    if (share > 0 && statMax[eff] > 0) w[eff] = (100 * share) / (top * statMax[eff] * n);
  }
  return w;
}
