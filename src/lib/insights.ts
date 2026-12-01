// ─────────────────────────────────────────────────────────────
// Adventurer Insights — point maths for the insight planner.
//
// Insight Points come from converting the adventurer's Insight item, and the
// total reached sets the Insight level (level_points = points needed for Lv 1-7).
// Equipping insights spends points: Unique 30, Power Charge / Hunting Spirit 10,
// Protection / Harmony 5. From Insight Lv 7, Common insights cost nothing.
// ─────────────────────────────────────────────────────────────

export const INSIGHT_MAX_LEVEL = 7;
export const DEFAULT_LEVEL_POINTS = [0, 30, 60, 90, 120, 150, 185];

export interface InsightCostItem {
  kind: 'Unique' | 'Common';
  cost: number;
}

/** Points an insight costs at a given Insight level (Common insights are free from Lv 7). */
export function insightCost(item: InsightCostItem, level: number): number {
  return item.kind === 'Common' && level >= INSIGHT_MAX_LEVEL ? 0 : item.cost;
}

/** Points the selection costs at a given level. */
export function selectionCost(items: InsightCostItem[], level: number): number {
  return items.reduce((sum, i) => sum + insightCost(i, level), 0);
}

/** Points available at an Insight level (1-7). */
export function pointsAtLevel(levelPoints: number[], level: number): number {
  if (level < 1) return 0;
  return levelPoints[Math.min(level, levelPoints.length) - 1] ?? 0;
}

/** Lowest Insight level whose points cover the selection, or null if even Lv 7 can't. */
export function levelNeeded(items: InsightCostItem[], levelPoints: number[]): number | null {
  for (let lvl = 1; lvl <= levelPoints.length; lvl++) {
    if (selectionCost(items, lvl) <= pointsAtLevel(levelPoints, lvl)) return lvl;
  }
  return null;
}

/** Split game markup like `Increases <Orange>Ultimate</> damage` into styled parts. */
export function parseInsightMarkup(markup: string): Array<{ text: string; tag: string | null; term?: string }> {
  const parts: Array<{ text: string; tag: string | null; term?: string }> = [];
  const re = /<([A-Za-z]+)([^>]*)>([\s\S]*?)<\/>/g;
  let last = 0;
  let m: RegExpExecArray | null;
  while ((m = re.exec(markup))) {
    if (m.index > last) parts.push({ text: markup.slice(last, m.index), tag: null });
    const term = /id="([^"]*)"/.exec(m[2])?.[1];
    parts.push({ text: m[3], tag: m[1].toLowerCase(), term });
    last = m.index + m[0].length;
  }
  if (last < markup.length) parts.push({ text: markup.slice(last), tag: null });
  return parts;
}
