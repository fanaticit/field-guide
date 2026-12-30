import { msg, type TFunction } from '../../i18n/translate';

// English wording when no translator is passed (exactly as before).
const plain: TFunction = ((text: string, vars?: Record<string, unknown>) =>
  vars ? text.replace(/\{(\w+)\}/g, (w, k: string) => (k in vars ? String(vars[k]) : w)) : text) as TFunction;
// ─────────────────────────────────────────────────────────────
// Meal (canteen) schema — public.meals, imported from import/MHO_meals.csv
// by scripts/import_mho_meals.py
// ─────────────────────────────────────────────────────────────

export type MealSkillLine = 'damage' | 'damage_taken' | 'healing' | 'part_break' | 'special' | 'none';
export type MealUnlockType = 'start' | 'scroll' | 'consume';
export type MealCostType = 'research_points' | 'ingredients';

export interface MealCostItem {
  name: string;
  count: number;
  icon: string | null;
}

export interface DBMeal {
  id: string;
  name: string;
  category: string | null;
  skill_line: MealSkillLine;
  /** % of the meal skill; damage_taken is stored as a positive reduction (9 = -9%) */
  skill_value: number | null;
  skill_name: string | null;
  skill_description: string | null;
  skill_icon: string | null;
  health: number | null;
  stamina: number | null;
  satiety: number | null;
  duration_min: number | null;
  unlock_type: MealUnlockType;
  unlock_text: string | null;
  unlock_item: string | null;
  unlock_item_icon: string | null;
  unlock_count: number | null;
  unlock_sources: string[];
  cost_type: MealCostType;
  research_points: number | null;
  cost_items: MealCostItem[];
  description: string | null;
  icon: string | null;
  image: string | null;
  youtube_url: string | null;
  notes: string | null;
  is_active: boolean;
  sort_order: number;
}

/** The four upgrade ladders, in display order */
export const MEAL_LADDERS = ['damage', 'damage_taken', 'healing', 'part_break'] as const;
export type MealLadder = (typeof MEAL_LADDERS)[number];

export const SKILL_LINE_CONFIG: Record<
  MealSkillLine,
  { label: string; short: string; sign: '+' | '-' | ''; text: string; bg: string; border: string }
> = {
  damage: { label: msg('Damage'), short: msg('Damage'), sign: '+', text: 'text-red-300', bg: 'bg-red-500/15', border: 'border-red-500/40' },
  damage_taken: { label: msg('Damage taken'), short: 'Defence', sign: '-', text: 'text-cyan-300', bg: 'bg-cyan-500/15', border: 'border-cyan-500/40' },
  healing: { label: msg('Healing'), short: msg('Healing'), sign: '+', text: 'text-emerald-300', bg: 'bg-emerald-500/15', border: 'border-emerald-500/40' },
  part_break: { label: msg('Part break'), short: msg('Part break'), sign: '+', text: 'text-amber-300', bg: 'bg-amber-500/15', border: 'border-amber-500/40' },
  special: { label: msg('Special'), short: msg('Special'), sign: '', text: 'text-purple-300', bg: 'bg-purple-500/15', border: 'border-purple-500/40' },
  none: { label: msg('No meal skill'), short: 'Basic', sign: '', text: 'text-mh-slate-300', bg: 'bg-mh-slate-700/30', border: 'border-mh-slate-600/50' },
};

export const UNLOCK_TYPE_CONFIG: Record<MealUnlockType, { label: string; verb: string }> = {
  start: { label: msg('Known from the start'), verb: 'Known' },
  scroll: { label: msg('Recipe scroll'), verb: msg('Scroll') },
  consume: { label: msg('Eat ingredient'), verb: 'Eat' },
};

/** "Damage +20%", "Damage Taken -12%", or the special skill's name */
export function mealSkillLabel(m: Pick<DBMeal, 'skill_line' | 'skill_value' | 'skill_name'>, t: TFunction = plain): string | null {
  if (m.skill_line === 'none') return null;
  if (m.skill_line === 'special' || m.skill_value == null) return t(m.skill_name);
  const cfg = SKILL_LINE_CONFIG[m.skill_line];
  return t('{label} {sign}{value}%', { label: t(cfg.label), sign: cfg.sign, value: m.skill_value });
}

/** Short one-line "how to unlock" for cards and tables */
export function mealUnlockShort(m: DBMeal, t: TFunction = plain): string {
  if (m.unlock_type === 'start') return t('Known from the start');
  if (m.unlock_type === 'consume') return t('Eat {count} {item}', { count: m.unlock_count ?? '', item: m.unlock_item ?? t('ingredient') }).replace(/\s+/g, ' ');
  return m.unlock_sources[0] ? t('Scroll: {source}', { source: m.unlock_sources[0].replace(/\s*\([A-Z0-9_]+\)$/, '') }) : t('Recipe scroll');
}

/** Ladder tier (1-based) of a meal within its line, and how many tiers the line has */
export function mealTier(meal: DBMeal, all: DBMeal[]): { tier: number; of: number } | null {
  if (!MEAL_LADDERS.includes(meal.skill_line as MealLadder) || meal.skill_value == null) return null;
  const values = [...new Set(all.filter((m) => m.skill_line === meal.skill_line && m.skill_value != null).map((m) => m.skill_value!))]
    .sort((a, b) => a - b);
  return { tier: values.indexOf(meal.skill_value) + 1, of: values.length };
}
