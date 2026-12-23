// ─────────────────────────────────────────────────────────────
// visageActiveSets — each adventurer's ACTIVE set, and which My Cards copy is in
// which active set. A copy can be in one active set at most (the database keeps
// it that way); plan sets can use any copy, with a note when it's in an active set.
// ─────────────────────────────────────────────────────────────
import type { MyVisageBuild } from '../hooks/useMyVisageCards';

export interface ActiveAssignment {
  buildId: string;
  title: string;
  adventurerId: string | null;
  slot: string;
}

/** My Cards copy id → the active set it's in */
export function activeAssignments(builds: MyVisageBuild[]): Map<string, ActiveAssignment> {
  const out = new Map<string, ActiveAssignment>();
  for (const b of builds) {
    if (!b.is_active) continue;
    for (const [slot, id] of Object.entries(b.matched_card_ids ?? {})) {
      if (typeof id === 'string' && id) out.set(id, { buildId: b.id, title: b.title, adventurerId: b.target_adventurer_id ?? null, slot });
    }
  }
  return out;
}

export interface ActiveClash {
  slot: string;
  cardId: string;
  other: ActiveAssignment;
}

/** The copies this set uses that are in another active set */
export function activeClashes(
  matched: Record<string, string> | null | undefined,
  buildId: string | null,
  assignments: Map<string, ActiveAssignment>,
): ActiveClash[] {
  const out: ActiveClash[] = [];
  for (const [slot, cardId] of Object.entries(matched ?? {})) {
    const other = assignments.get(cardId);
    if (other && other.buildId !== buildId) out.push({ slot, cardId, other });
  }
  return out;
}

/** "Mina's set" (or the set's title when it has no adventurer) */
export function activeSetLabel(a: Pick<ActiveAssignment, 'title' | 'adventurerId'>, adventurerName: (id: string) => string | null): string {
  const name = a.adventurerId ? adventurerName(a.adventurerId) : null;
  return name ? `${name}’s set` : `“${a.title}”`;
}
