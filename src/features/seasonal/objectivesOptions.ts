// ─────────────────────────────────────────────────────────────
// objectivesOptions — the Objectives page's Options.
//
// Signed in: saved on the hunter's account (public.user_tool_state,
// tool_key 'seasonal-objectives-options'). Guests: this browser.
// Browser settings are NOT carried into an account on login.
//
// Each option starts unset (undefined). The first time the page has the
// hunter's data, any unset option is worked out from what they already use
// (see detectOptions) and saved; after that it's the hunter's choice.
// ─────────────────────────────────────────────────────────────
export const OBJECTIVES_OPTIONS_KEY = 'seasonal-objectives-options';

export interface ObjectivesOptions {
  version: 1;
  /** Show which Visage Cards you own, to pick a monster for your guaranteed visage drop */
  trackVisage?: boolean;
  /** Show the Challenges icon on monsters you have challenges for */
  trackChallenges?: boolean;
  /** Highlight the monster to study next for the Investigation Journey */
  trackJourney?: boolean;
}

export type OptionKey = 'trackVisage' | 'trackChallenges' | 'trackJourney';
export const OPTION_KEYS: OptionKey[] = ['trackVisage', 'trackChallenges', 'trackJourney'];

const flag = (v: unknown) => (typeof v === 'boolean' ? v : undefined);

export function normalizeOptions(raw: unknown): ObjectivesOptions {
  const r = (raw && typeof raw === 'object' ? raw : {}) as Record<string, unknown>;
  return { version: 1, trackVisage: flag(r.trackVisage), trackChallenges: flag(r.trackChallenges), trackJourney: flag(r.trackJourney) };
}

export const hasUnsetOption = (o: ObjectivesOptions) => OPTION_KEYS.some((k) => o[k] === undefined);

/** Fill in only the unset options from what the hunter already tracks elsewhere on the site. */
export function detectOptions(
  o: ObjectivesOptions,
  has: { challenges: boolean; studyProgress: boolean; visageCards: boolean },
): ObjectivesOptions {
  return {
    ...o,
    trackChallenges: o.trackChallenges ?? has.challenges,
    trackJourney: o.trackJourney ?? has.studyProgress,
    trackVisage: o.trackVisage ?? has.visageCards,
  };
}
