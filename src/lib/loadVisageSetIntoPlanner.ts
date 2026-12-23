import { useBuildPlannerStore, type SupportSlotEntry, type Visage } from '../store/buildPlannerStore';
import {
  HUNTING_MASTER_EXCEPTION,
  isSlotFilled,
  normalizeInk,
  slotInk,
  slotPoints,
  toPlannedLoadout,
  VISAGE_BUILD_SLOTS,
  type VisageLoadout,
} from './visageBuild';

/**
 * Replaces the Build Planner's visage selection with a Visage Set's loadout
 * (the Core card, and the ink + points of slots 2–5),
 * leaving every other part of the current build untouched.
 * Returns the planner path the hunter should be sent back to.
 */
export function loadVisageLoadoutIntoPlanner(
  loadout: VisageLoadout,
  options?: { buildExceptions?: string[] },
): string {
  const { buildId, selectedInkTypes, buildExceptions } = useBuildPlannerStore.getState();

  // Only the Core is a card; slots 2–5 go across as ink + points
  const planned = toPlannedLoadout(loadout);
  const inks: Record<string, string> = { ...selectedInkTypes };
  const { visage, ink } = planned.core;
  const isAvailable = Boolean(visage && !visage.is_spoiler && visage.status !== 'not_in_game');
  const coreVisage = isAvailable ? ((visage as unknown) as Visage) : null;
  if (isAvailable && visage) {
    // The planner stores the card's own ink name, the set stores a normalised one
    const wanted = normalizeInk(ink);
    const match = visage.ink_types.find((t) => normalizeInk(t) === wanted) ?? visage.ink_types[0];
    if (match) inks.core = match;
    else delete inks.core;
  } else {
    delete inks.core;
  }

  const supportSlots: Partial<Record<'2' | '3' | '4' | '5', SupportSlotEntry>> = {};
  for (const slot of VISAGE_BUILD_SLOTS) {
    if (slot === 'core') continue;
    const key = String(slot) as '2';
    const e = planned[slot];
    const sInk = isSlotFilled(e) ? normalizeInk(slotInk(e)) : null;
    const pts = slotPoints(e);
    if (sInk && pts) {
      supportSlots[key] = { ink: sInk, points: pts };
      inks[key] = sInk;
    } else {
      delete inks[key];
    }
  }

  let nextExceptions = buildExceptions;
  if (options?.buildExceptions !== undefined) {
    const hasMastery = options.buildExceptions.includes(HUNTING_MASTER_EXCEPTION);
    nextExceptions = hasMastery
      ? Array.from(new Set([...buildExceptions, HUNTING_MASTER_EXCEPTION]))
      : buildExceptions.filter((e) => e !== HUNTING_MASTER_EXCEPTION);
  }

  useBuildPlannerStore.setState({
    coreVisage,
    visage2: null,
    visage3: null,
    visage4: null,
    visage5: null,
    supportSlots,
    selectedInkTypes: inks,
    buildExceptions: nextExceptions,
  });
  return buildId ? `/armory/planner/${buildId}` : '/armory/planner';
}
