// ─────────────────────────────────────────────────────────────
// useCompareLens — "Rate for" on the Compare page: who wears the card and which
// stats are wanted (as on Check my Card). Kept in this browser.
// ─────────────────────────────────────────────────────────────
import { useEffect, useMemo, useState } from 'react';
import { usePublicAdventurers } from './useAdminAdventurers';
import { useAuthStore } from '../store/authStore';
import { toPowerElement, type ElementName, type WearerElement } from '../lib/visagePower';
import { WEIGHT_PRESETS, elementFromPresetId, elementWeights } from '../lib/visageWeights';

export interface CompareLensState {
  presetId: string;
  wearerId: string;
  hunterElement: ElementName | 'None';
}

const LENS_KEY = 'visage-compare-lens-v1';
const DEFAULT_LENS: CompareLensState = { presetId: 'physical', wearerId: '', hunterElement: 'None' };

function readLens(): CompareLensState {
  try {
    const raw = localStorage.getItem(LENS_KEY);
    return raw ? { ...DEFAULT_LENS, ...(JSON.parse(raw) as Partial<CompareLensState>) } : DEFAULT_LENS;
  } catch {
    return DEFAULT_LENS;
  }
}

/** The lens plus what it means: stat shares, the wearer's element and labels */
export function useCompareLens() {
  const [lens, setLens] = useState<CompareLensState>(() => (typeof window === 'undefined' ? DEFAULT_LENS : readLens()));
  useEffect(() => {
    try {
      localStorage.setItem(LENS_KEY, JSON.stringify(lens));
    } catch {
      /* private mode: keep it for this visit */
    }
  }, [lens]);

  const showSpoilers = useAuthStore((st) => Boolean(st.profile?.show_spoilers));
  const { data: adventurers = [] } = usePublicAdventurers({ showSpoilers });
  const wearer = adventurers.find((a) => a.id === lens.wearerId) ?? null;

  // Stats are picked by element icon: Physical, or one element's Attack
  const presetElement = elementFromPresetId(lens.presetId);
  const shares = useMemo(
    () => (presetElement ? elementWeights(presetElement) : WEIGHT_PRESETS[0].weights),
    [presetElement],
  );
  const wearerElement: WearerElement = !wearer ? null : wearer.is_default ? lens.hunterElement : toPowerElement(wearer.element_specialization);
  const statsLabel = presetElement ? `${presetElement} Attack` : 'Physical Attack';
  const wearerLabel = !wearer ? 'No adventurer' : wearer.is_default ? `Your Hunter · ${lens.hunterElement === 'None' ? 'non-elemental' : lens.hunterElement}` : wearer.name;

  return { lens, setLens, adventurers, wearer, shares, wearerElement, statsLabel, wearerLabel };
}

export type CompareLensApi = ReturnType<typeof useCompareLens>;

