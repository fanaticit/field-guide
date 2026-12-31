/**
 * Season-limited Visage core effects.
 *
 * Some core effects only work during one season (the game shows "Season 0 only" under them).
 * The card still lists the effect after that season has ended, but it no longer does anything.
 * Columns: visages.core_effect_season / core_effect_season_starts_at / core_effect_season_ends_at.
 *
 * Pass a page's `t` (from useT) to get the text in the page's language; without one it is English.
 */
import { msg, translator, type TFunction } from '../i18n/translate';

const EN = translator('en');

// Every sentence below, listed so the language report and dictionaries know them.
export const CORE_SEASON_TEXTS = [
  msg('Season {season} only'),
  msg('{label} – Season {season} has ended, so this effect no longer works'),
  msg('{label} – works from {date}'),
  msg('{label} – stops working when Season {season} ends ({date})'),
  msg('{label} – no longer active'),
];

export interface CoreEffectSeasonFields {
  core_effect_season?: number | null;
  core_effect_season_starts_at?: string | null;
  core_effect_season_ends_at?: string | null;
}

export interface CoreEffectSeasonState {
  season: number;
  /** "Season 0 only" – the game's own label */
  label: string;
  /** True while the season is running, so the effect works */
  active: boolean;
  /** True once the season has ended */
  ended: boolean;
  /** Text to show under the core effect */
  text: string;
}

/** Parses '2026-12-24T19:59:59+00:00' and also Postgres' '2026-12-24 19:59:59+00' */
function parseTime(v: string | null | undefined): number {
  if (!v) return NaN;
  return Date.parse(v.trim().replace(' ', 'T').replace(/([+-]\d{2})$/, '$1:00'));
}

function fmtDate(iso: string): string {
  const d = new Date(parseTime(iso));
  return Number.isNaN(d.getTime())
    ? ''
    : d.toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric', timeZone: 'UTC' });
}

export function getCoreEffectSeason(v: CoreEffectSeasonFields | null | undefined, now = Date.now(), t: TFunction = EN): CoreEffectSeasonState | null {
  if (!v || v.core_effect_season === null || v.core_effect_season === undefined) return null;
  const season = v.core_effect_season;
  const label = t('Season {season} only', { season });
  const start = parseTime(v.core_effect_season_starts_at);
  const end = parseTime(v.core_effect_season_ends_at);
  const started = Number.isNaN(start) || now >= start;
  const ended = !Number.isNaN(end) && now > end;
  const active = started && !ended;
  let text = label;
  if (ended) text = t('{label} – Season {season} has ended, so this effect no longer works', { label, season });
  else if (!started) text = t('{label} – works from {date}', { label, date: fmtDate(v.core_effect_season_starts_at!) });
  else if (v.core_effect_season_ends_at) text = t('{label} – stops working when Season {season} ends ({date})', { label, season, date: fmtDate(v.core_effect_season_ends_at) });
  return { season, label, active, ended, text };
}

/** One-line text for exports and tooltips: the core effect plus its season note, if any */
export function coreEffectWithSeason(v: (CoreEffectSeasonFields & { core_effect?: string | null }) | null | undefined, t: TFunction = EN): string | null {
  if (!v?.core_effect) return v?.core_effect ?? null;
  const s = getCoreEffectSeason(v, Date.now(), t);
  const effect = t(v.core_effect);
  return s ? `${effect} (${s.ended ? t('{label} – no longer active', { label: s.label }) : s.label})` : effect;
}

/** Classes for the core effect text itself: greyed and struck through once the season is over */
export function coreEffectTextClass(v: CoreEffectSeasonFields | null | undefined): string {
  return getCoreEffectSeason(v)?.ended ? 'line-through decoration-rose-400/60 opacity-60' : '';
}
