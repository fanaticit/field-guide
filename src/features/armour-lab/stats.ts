// ─────────────────────────────────────────────────────────────
// Build stats — turns the build's skill levels into totals the hunter
// cares about (affinity, crit damage, damage, element, health,
// defence, damage taken), using public.skill_effects.
//
// "Always" = effects that are always on. "Up to" = always + every
// conditional effect at once (best case). Each contribution keeps its
// skill, level and condition so the page can explain the total.
// ─────────────────────────────────────────────────────────────
import type { SkillEffectRow } from '../../hooks/useSkillEffects';
import type { BuildResult, LabData } from './logic';

export type StatId =
  | 'affinity'
  | 'critDamage'
  | 'elemCrit'
  | 'damage'
  | 'fire'
  | 'water'
  | 'thunder'
  | 'ice'
  | 'dragon'
  | 'allElement'
  | 'elemAttack'
  | 'fireAttack'
  | 'waterAttack'
  | 'thunderAttack'
  | 'iceAttack'
  | 'dragonAttack'
  | 'health'
  | 'healthPct'
  | 'defence'
  | 'defencePct'
  | 'damageTaken';

export interface StatDef {
  id: StatId;
  label: string;
  unit: '%' | 'flat';
  /** Shown with a minus sign (e.g. damage taken −15%) */
  negative?: boolean;
  /** One-line explanation in the breakdown */
  hint?: string;
}

export const STATS: StatDef[] = [
  { id: 'affinity', label: 'Affinity', unit: '%', hint: 'Chance to land a critical hit.' },
  { id: 'critDamage', label: 'Crit damage', unit: '%', hint: 'Extra non-elemental damage on critical hits.' },
  { id: 'damage', label: 'Damage', unit: '%', hint: 'Added to all damage you deal.' },
  { id: 'fire', label: 'Fire damage', unit: '%', hint: 'Only with a Fire weapon.' },
  { id: 'water', label: 'Water damage', unit: '%', hint: 'Only with a Water weapon.' },
  { id: 'thunder', label: 'Thunder damage', unit: '%', hint: 'Only with a Thunder weapon.' },
  { id: 'ice', label: 'Ice damage', unit: '%', hint: 'Only with an Ice weapon.' },
  { id: 'dragon', label: 'Dragon damage', unit: '%', hint: 'Only with a Dragon weapon.' },
  { id: 'allElement', label: 'Element damage (any)', unit: '%', hint: 'Whatever element your weapon has.' },
  { id: 'elemAttack', label: 'Element attack (any)', unit: 'flat', hint: 'Flat element attack for whatever element your weapon has.' },
  { id: 'fireAttack', label: 'Fire attack', unit: 'flat', hint: 'Only with a Fire weapon.' },
  { id: 'waterAttack', label: 'Water attack', unit: 'flat', hint: 'Only with a Water weapon.' },
  { id: 'thunderAttack', label: 'Thunder attack', unit: 'flat', hint: 'Only with a Thunder weapon.' },
  { id: 'iceAttack', label: 'Ice attack', unit: 'flat', hint: 'Only with an Ice weapon.' },
  { id: 'dragonAttack', label: 'Dragon attack', unit: 'flat', hint: 'Only with a Dragon weapon.' },
  { id: 'elemCrit', label: 'Element crit damage', unit: '%', hint: 'Extra elemental damage on critical hits.' },
  { id: 'health', label: 'Health', unit: 'flat' },
  { id: 'healthPct', label: 'Max health', unit: '%', hint: 'Lower max health keeps you in range of low-health skills such as Desperation.' },
  { id: 'defence', label: 'Defence from skills', unit: 'flat', hint: 'On top of the armour pieces’ defence.' },
  { id: 'defencePct', label: 'Defence', unit: '%' },
  { id: 'damageTaken', label: 'Damage taken', unit: '%', negative: true, hint: 'Less damage when you are hit.' },
];
export const STAT_BY_ID = new Map(STATS.map((s) => [s.id, s]));

/** Game stat name → our stat (others aren't shown) */
const STAT_OF: Record<string, StatId> = {
  AffinityRate: 'affinity',
  AffinityDamage: 'critDamage',
  ElementCriticalDamage: 'elemCrit',
  DamagePercentage: 'damage',
  FireDamageResultPercentage: 'fire',
  WaterDamageResultPercentage: 'water',
  ThunderDamageResultPercentage: 'thunder',
  IceDamageResultPercentage: 'ice',
  DragonDamageResultPercentage: 'dragon',
  AllElementDamageResultPercentage: 'allElement',
  AllElementDamage: 'elemAttack',
  FireDamage: 'fireAttack',
  WaterDamage: 'waterAttack',
  ThunderDamage: 'thunderAttack',
  IceDamage: 'iceAttack',
  DragonDamage: 'dragonAttack',
  MaxHealthCharacterBasis: 'health',
  MaxHealthPercentage: 'healthPct',
  DefenceBonus: 'defence',
  DefencePercentage: 'defencePct',
  DamageResistancePercentage: 'damageTaken',
};

export interface StatPart {
  skillKey: string;
  skillName: string;
  level: number;
  value: number;
  alwaysOn: boolean;
  /** When a conditional effect works */
  condition: string | null;
  durationS: number | null;
}

export interface StatTotal {
  def: StatDef;
  always: number;
  upTo: number;
  parts: StatPart[];
}

/** Effect rows by skills-table row id */
export function indexEffects(rows: SkillEffectRow[]): Map<string, SkillEffectRow[]> {
  const m = new Map<string, SkillEffectRow[]>();
  for (const r of rows) {
    if (r.target === 'monster') continue;
    let list = m.get(r.skill_id);
    if (!list) m.set(r.skill_id, (list = []));
    list.push(r);
  }
  return m;
}

const round = (n: number) => Math.round(n * 100) / 100;

export function buildStats(data: LabData, result: BuildResult, effects: Map<string, SkillEffectRow[]>): StatTotal[] {
  const totals = new Map<StatId, StatTotal>();
  for (const line of result.skills) {
    const skill = data.skills.get(line.key);
    const byLevel = skill?.rowIdByLevel ?? {};
    // The row for this level, or the nearest level below that has one
    let rowId: string | undefined;
    for (let lv = line.level; lv >= 1 && !rowId; lv--) rowId = byLevel[lv];
    const rows = rowId ? effects.get(rowId) : undefined;
    if (!rows) continue;
    for (const r of rows) {
      const id = STAT_OF[r.stat];
      if (!id) continue;
      const def = STAT_BY_ID.get(id)!;
      let t = totals.get(id);
      if (!t) totals.set(id, (t = { def, always: 0, upTo: 0, parts: [] }));
      if (r.always_on) t.always += r.value;
      t.upTo += r.value;
      t.parts.push({
        skillKey: line.key,
        skillName: line.name,
        level: line.level,
        value: r.value,
        alwaysOn: r.always_on,
        condition: r.condition_label,
        durationS: r.duration_s,
      });
    }
  }
  return STATS.flatMap((def) => {
    const t = totals.get(def.id);
    if (!t || (t.always === 0 && t.upTo === 0)) return [];
    t.always = round(t.always);
    t.upTo = round(t.upTo);
    t.parts.sort((a, b) => Number(b.alwaysOn) - Number(a.alwaysOn) || b.value - a.value);
    return [t];
  });
}

/** "+16%", "+30", "−15%" */
export function formatStat(def: StatDef, value: number): string {
  const sign = def.negative ? (value > 0 ? '−' : '+') : value < 0 ? '−' : '+';
  return `${sign}${Math.abs(value)}${def.unit === '%' ? '%' : ''}`;
}

export interface StatDelta {
  def: StatDef;
  /** Change in the always-on total */
  always: number;
  /** Change in the "up to" total */
  upTo: number;
}

/** What changes from build A to build B (B − A), only stats that change */
export function diffStats(a: StatTotal[], b: StatTotal[]): StatDelta[] {
  const byId = (list: StatTotal[]) => new Map(list.map((t) => [t.def.id, t]));
  const ma = byId(a);
  const mb = byId(b);
  return STATS.flatMap((def) => {
    const ta = ma.get(def.id);
    const tb = mb.get(def.id);
    const always = round((tb?.always ?? 0) - (ta?.always ?? 0));
    const upTo = round((tb?.upTo ?? 0) - (ta?.upTo ?? 0));
    return always === 0 && upTo === 0 ? [] : [{ def, always, upTo }];
  });
}
