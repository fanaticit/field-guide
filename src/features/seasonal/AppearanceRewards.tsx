// ─────────────────────────────────────────────────────────────
// AppearanceRewards — Seasonal Anonymous Request appearance
// rewards tracker (15 active pieces per season half: 5 Superior
// original + 10 Epic recolours).
//   AppearanceRewardsMini — resting title-bar view showing only
//                           the 5 Superior reward ticks + count
//   AppearanceRewards     — expandable panel (top dropdown or
//                           post-quest Superior reward prompt)
// ─────────────────────────────────────────────────────────────
import { useMemo } from 'react';
import { Check, ChevronDown, ChevronUp, Clock, Info, X } from 'lucide-react';
import { THEME_REGISTRY } from '../../config/themes';
import { cn } from '../../lib/utils';
import { useNow } from '../../hooks/useNow';
import { SEASON, SEASON_END, seasonDaysLeft, seasonEndText } from './objectivesLogic';
import {
  groupRewardsByColour,
  type SeasonalAppearanceReward,
} from '../../hooks/useSeasonalAppearanceRewards';
import { useT } from '../../i18n/useT';

const SUP = THEME_REGISTRY.superior;

/** Days until the season (and its limited rewards) ends, refreshed hourly */
function useSeasonDaysLeft(): number | null {
  const now = useNow(Date.now(), 3_600_000);
  return seasonDaysLeft(now);
}

/** Amber in the final week, muted once the season has ended */
const endTone = (days: number) =>
  days < 0 ? 'text-mh-slate-500' : days <= 7 ? 'text-amber-300' : 'text-mh-slate-300';

/** "Season ends 25 Dec 2026 · 15 days left" for the full panel header */
function SeasonEndsChip({ days }: { days: number }) {
  const t = useT();
  return (
    <span
      className={cn(
        'inline-flex items-center gap-1 rounded-full border px-2 py-0.5 text-[11px] font-semibold',
        days < 0 ? 'border-white/10' : days <= 7 ? 'border-amber-400/50 bg-amber-500/10' : 'border-white/15 bg-white/[0.03]',
        endTone(days),
      )}
      title={t('{SEASON} season-limited rewards can only be earned until the season ends on {label} (server time).', { SEASON, label: SEASON_END?.label })}
    >
      <Clock size={11} className="shrink-0" />
      {days < 0 ? t('{SEASON} ended {label}', { SEASON, label: SEASON_END?.label }) : t('{SEASON} ends {label}', { SEASON, label: SEASON_END?.label })}
      {days >= 0 && <strong className="font-mono">· {t(seasonEndText(days))}</strong>}
    </span>
  );
}
const EP = THEME_REGISTRY.epic;

const PART_RANK: Record<string, number> = {
  head: 1,
  chest: 2,
  arms: 3,
  waist: 4,
  legs: 5,
};

function sortSuperior(rewards: SeasonalAppearanceReward[]): SeasonalAppearanceReward[] {
  return rewards
    .filter((r) => r.rarity === 'superior')
    .sort((a, b) => {
      const pa = PART_RANK[(a.part ?? '').toLowerCase()] ?? 50;
      const pb = PART_RANK[(b.part ?? '').toLowerCase()] ?? 50;
      return pa - pb || a.sort_order - b.sort_order;
    });
}

/**
 * Title-bar resting view: shows ONLY the 5 Superior reward boxes + collected count + chevron.
 * Clicking opens the full 15-reward panel.
 */
export function AppearanceRewardsMini({
  rewards,
  ownedIds,
  open,
  onToggle,
}: {
  rewards: SeasonalAppearanceReward[];
  ownedIds: Set<string>;
  open: boolean;
  onToggle: () => void;
}) {
  const t = useT();
  const superiorRewards = useMemo(() => sortSuperior(rewards), [rewards]);
  const totalCount = rewards.length;
  const ownedTotal = useMemo(
    () => rewards.reduce((n, r) => n + (ownedIds.has(r.id) ? 1 : 0), 0),
    [rewards, ownedIds],
  );
  const ownedSuperior = useMemo(
    () => superiorRewards.reduce((n, r) => n + (ownedIds.has(r.id) ? 1 : 0), 0),
    [superiorRewards, ownedIds],
  );
  const epicCount = totalCount - superiorRewards.length;
  const ownedEpic = ownedTotal - ownedSuperior;
  const chestLabel = rewards[0]?.chest || rewards[0]?.set_name || 'Season appearance rewards';
  const allOwned = totalCount > 0 && ownedTotal === totalCount;
  const daysLeft = useSeasonDaysLeft();
  const endNote = daysLeft === null ? '' : ` · ${SEASON} ${daysLeft < 0 ? 'ended' : 'ends'} ${SEASON_END?.label} (${seasonEndText(daysLeft)})`;

  return (
    <button
      type="button"
      onClick={onToggle}
      aria-expanded={open}
      title={t('{chestLabel}: {ownedSuperior}/{count} Superior, {ownedEpic}/{epicCount} Epic ({ownedTotal}/{totalCount} collected){endNote}', { chestLabel, ownedSuperior, count: superiorRewards.length, ownedEpic, epicCount, ownedTotal, totalCount, endNote })}
      className={cn(
        'flex items-center gap-1.5 rounded-lg border px-1.5 py-1 transition-colors',
        open
          ? 'border-[var(--theme-accent)]'
          : 'border-mh-slate-600 hover:border-[var(--theme-accent)]',
      )}
    >
      <img
        src="/img/ui/Appearance.png"
        alt=""
        draggable={false}
        className="h-3.5 w-3.5 shrink-0 object-contain opacity-90"
      />
      <span className="flex gap-0.5" aria-hidden="true">
        {superiorRewards.map((r) => {
          const on = ownedIds.has(r.id);
          return (
            <span
              key={r.id}
              className="flex h-3.5 w-3.5 items-center justify-center rounded-[3px] border"
              style={{
                borderColor: SUP.colorHex,
                background: on ? SUP.colorHex : SUP.bgHex,
              }}
            >
              {on && <Check size={10} strokeWidth={4} className="text-black/80" />}
            </span>
          );
        })}
      </span>
      <span
        className={cn(
          'font-mono text-[10px] font-bold leading-none',
          allOwned ? 'text-emerald-300' : 'text-mh-slate-300',
        )}
      >
        {ownedTotal}/{totalCount}
      </span>
      {daysLeft !== null && daysLeft >= 0 && (
        <span className={cn('flex items-center gap-0.5 font-mono text-[10px] font-bold leading-none', endTone(daysLeft))}>
          <Clock size={10} />
          {daysLeft === 0 ? t('last day') : `${daysLeft}d`}
        </span>
      )}
      {open ? (
        <ChevronUp size={13} className="text-mh-slate-300" />
      ) : (
        <ChevronDown size={13} className="text-mh-slate-300" />
      )}
    </button>
  );
}

/** Full expandable panel showing the active 15 appearance rewards (5 Superior + 10 Epic). */
export default function AppearanceRewards({
  rewards,
  ownedIds,
  prompt = false,
  promptText,
  hintText,
  onUndo,
  onToggle,
  onClose,
}: {
  rewards: SeasonalAppearanceReward[];
  ownedIds: Set<string>;
  /** Opened after ticking a Superior reward in the post-quest prompt */
  prompt?: boolean;
  /** e.g. "Quest complete" */
  promptText?: string;
  /** Optional contextual banner when opened from top DailyRewards */
  hintText?: string | null;
  onUndo?: () => void;
  onToggle: (reward: SeasonalAppearanceReward) => void;
  onClose: () => void;
}) {
  const t = useT();
  const colourGroups = useMemo(() => groupRewardsByColour(rewards), [rewards]);

  const stats = useMemo(() => {
    let supOwned = 0;
    let supTotal = 0;
    let epOwned = 0;
    let epTotal = 0;
    for (const r of rewards) {
      const owned = ownedIds.has(r.id);
      if (r.rarity === 'superior') {
        supTotal += 1;
        if (owned) supOwned += 1;
      } else {
        epTotal += 1;
        if (owned) epOwned += 1;
      }
    }
    return {
      supOwned,
      supTotal,
      epOwned,
      epTotal,
      owned: supOwned + epOwned,
      total: rewards.length,
    };
  }, [rewards, ownedIds]);

  const first = rewards[0];
  const chestLabel = first?.chest || 'Season Appearance Rewards';
  const setLabel = first?.set_name;
  const periodLabel = first?.season_half;
  // One footnote per note: pieces of the same set colour that share a note are listed once
  // ("Frostfeather Heaven Veil – Azure Fir: …") instead of once per piece.
  const notedItems = useMemo(() => {
    const groups = new Map<string, { key: string; label: string; notes: string; items: SeasonalAppearanceReward[] }>();
    for (const r of rewards) {
      if (!r.notes) continue;
      const key = `${r.set_name ?? ''}::${r.colour ?? ''}::${r.notes}`;
      const g = groups.get(key);
      if (g) g.items.push(r);
      else groups.set(key, { key, label: r.name, notes: r.notes, items: [r] });
    }
    return [...groups.values()].map((g) => {
      if (g.items.length > 1 && g.items[0].set_name) {
        const colour = g.items[0].colour;
        g.label = colour && colour !== 'Original' ? `${g.items[0].set_name} – ${colour}` : g.items[0].set_name;
      }
      return g;
    });
  }, [rewards]);
  const allCollected = stats.total > 0 && stats.owned === stats.total;
  const daysLeft = useSeasonDaysLeft();

  return (
    <section
      className={cn(
        'mho-panel mho-card-rarity flex flex-col gap-2.5 px-3 py-2.5',
        prompt && 'max-h-[78vh] overflow-y-auto ring-2 ring-[var(--theme-accent)]',
      )}
    >
      {/* ── Header ── */}
      <div className="flex flex-wrap items-start justify-between gap-2">
        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-center gap-2">
            <img
              src="/img/ui/Appearance.png"
              alt=""
              draggable={false}
              className="h-4 w-4 shrink-0 object-contain"
            />
            <h2 className="font-display text-sm font-bold uppercase tracking-wide text-white">
              {prompt
                ? t('Which appearance part did you get?')
                : setLabel
                  ? `${chestLabel} · ${setLabel}`
                  : t(chestLabel)}
            </h2>
            <span
              className={cn(
                'rounded-full border px-2 py-0.5 font-mono text-[11px] font-bold',
                allCollected
                  ? 'border-emerald-400/50 bg-emerald-500/15 text-emerald-300'
                  : 'border-[var(--theme-accent)]/50 bg-[var(--bg-superior)] text-[var(--theme-accent)]',
              )}
            >
              {stats.owned}/{stats.total}{' '}{t('collected')}
            </span>
            <span className="flex items-center gap-2 text-[11px]">
              <span className="font-mono font-bold" style={{ color: SUP.colorHex }}>
                {t('Superior')}{' '}{stats.supOwned}/{stats.supTotal}
              </span>
              <span className="text-mh-slate-600">·</span>
              <span className="font-mono font-bold" style={{ color: EP.colorHex }}>
                {t('Epic')}{' '}{stats.epOwned}/{stats.epTotal}
              </span>
            </span>
            {daysLeft !== null && <SeasonEndsChip days={daysLeft} />}
          </div>

          {prompt ? (
            <p className="mt-0.5 flex flex-wrap items-center gap-x-2 text-[11px] leading-snug text-mh-slate-400">
              <span>
                {promptText && <strong className="text-white">{t(promptText)}. </strong>}
                {allCollected
                  ? t('You have already collected all obtainable pieces for this period.')
                  : t('Tap the piece that dropped to mark it collected.')}
              </span>
              {onUndo && (
                <button
                  type="button"
                  onClick={onUndo}
                  className="font-bold text-[var(--theme-accent)] underline-offset-2 hover:underline"
                >
                  {t('Undo')}
                </button>
              )}
            </p>
          ) : (
            <p className="mt-0.5 text-[11px] leading-snug text-mh-slate-400">
              {hintText ? (
                <strong className="text-[var(--theme-accent)]">{t(hintText)}</strong>
              ) : (
                <>
                  {periodLabel && <strong className="text-white">{t(periodLabel)}. </strong>}
                  {t('Tap any piece to track your collection. Unowned parts drop first from the Superior chest reward.')}
                </>
              )}
            </p>
          )}
        </div>

        <div className="flex shrink-0 items-center gap-1.5">
          {prompt && (
            <button
              type="button"
              onClick={onClose}
              className="rounded-lg border border-mh-slate-600 px-2.5 py-1.5 text-xs font-bold text-mh-slate-200 hover:border-[var(--theme-accent)] hover:text-white"
            >
              {allCollected ? 'Done' : 'Skip'}
            </button>
          )}
          <button
            type="button"
            onClick={onClose}
            aria-label={prompt ? t('Close appearance rewards') : t('Hide appearance rewards')}
            className="rounded-lg border border-mh-slate-600 p-1.5 text-mh-slate-300 hover:text-white"
          >
            {prompt ? <X size={14} /> : <ChevronUp size={14} />}
          </button>
        </div>
      </div>

      {/* ── Colourway rows (Superior Original + 2 Epic recolours) ── */}
      <div
        className={cn(
          'grid gap-2',
          prompt ? 'grid-cols-1' : 'grid-cols-1 xl:grid-cols-3',
        )}
      >
        {colourGroups.map((group) => {
          const tone = group.rarity === 'superior' ? SUP : EP;
          const groupOwned = group.items.filter((i) => ownedIds.has(i.id)).length;
          const groupDone = group.items.length > 0 && groupOwned === group.items.length;

          return (
            <div
              key={group.key}
              className="flex flex-col gap-2 rounded-xl border bg-black/25 p-2.5"
              style={{
                borderColor: groupDone ? tone.colorHex : `${tone.colorHex}40`,
              }}
            >
              {/* Colourway header with set preview */}
              <div className="flex items-center gap-2.5">
                {group.setPreview && (
                  <img
                    src={group.setPreview}
                    alt={`${group.setName} — ${group.colour}`}
                    draggable={false}
                    className="h-12 w-12 shrink-0 rounded-lg border border-white/10 bg-black/30 object-contain p-0.5"
                  />
                )}
                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-center gap-1.5">
                    <span className="truncate font-display text-xs font-bold text-white">
                      {t(group.colour)}
                    </span>
                    <span
                      className="rounded border px-1.5 py-0.2 text-[9px] font-bold uppercase tracking-wider"
                      style={{
                        borderColor: tone.colorHex,
                        background: tone.bgHex,
                        color: tone.colorHex,
                      }}
                    >
                      {t(group.rarity)}
                    </span>
                  </div>
                  <p className="mt-0.5 font-mono text-[11px]" style={{ color: tone.colorHex }}>
                    {groupOwned}/{group.items.length}{' '}{t('pieces')}
                  </p>
                </div>
              </div>

              {/* 5 armour pieces (Head, Chest, Arms, Waist, Legs) */}
              <div className="grid grid-cols-5 gap-1.5">
                {group.items.map((item) => {
                  const owned = ownedIds.has(item.id);
                  return (
                    <button
                      key={item.id}
                      type="button"
                      role="checkbox"
                      aria-checked={owned}
                      aria-label={`${item.name} (${owned ? 'collected' : 'not collected'})`}
                      title={item.notes ? t('{name}\nNote: {notes}', { name: item.name, notes: item.notes }) : t(item.name)}
                      onClick={() => onToggle(item)}
                      className={cn(
                        'group relative flex flex-col items-center justify-between gap-1 rounded-lg border-2 px-1 py-1.5 transition-all active:scale-95',
                        owned
                          ? 'shadow-md'
                          : 'opacity-70 hover:opacity-100',
                      )}
                      style={{
                        borderColor: owned ? tone.colorHex : `${tone.colorHex}45`,
                        background: owned ? tone.bgHex : 'rgba(15, 23, 42, 0.55)',
                        boxShadow: owned ? `0 0 10px ${tone.bgHex}` : undefined,
                      }}
                    >
                      {item.notes && (
                        <span
                          className="absolute left-1 top-1 flex h-3.5 w-3.5 items-center justify-center rounded-full bg-amber-500/20 text-amber-300"
                          title={t(item.notes)}
                        >
                          <Info size={9} />
                        </span>
                      )}
                      <span
                        className={cn(
                          'absolute right-1 top-1 flex h-4 w-4 items-center justify-center rounded-[4px] border transition-colors',
                          owned ? 'border-transparent' : 'border-white/25 bg-black/40',
                        )}
                        style={owned ? { background: tone.colorHex } : undefined}
                      >
                        {owned && <Check size={11} strokeWidth={3.5} className="text-black/85" />}
                      </span>
                      <div className="flex h-11 w-11 items-center justify-center pt-1">
                        {item.image && (
                          <img
                            src={item.image}
                            alt=""
                            draggable={false}
                            className={cn(
                              'h-full w-full object-contain transition-all',
                              !owned && 'grayscale-[35%] group-hover:grayscale-0',
                            )}
                          />
                        )}
                      </div>
                      <span
                        className={cn(
                          'w-full truncate text-center text-[10px] font-semibold leading-tight',
                          owned ? 'text-white' : 'text-mh-slate-400 group-hover:text-mh-slate-200',
                        )}
                      >
                        {t(item.part || item.name)}
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>
          );
        })}
      </div>

      {/* Optional footnote if any active reward carries an admin note */}
      {!prompt && notedItems.length > 0 && (
        <div className="flex flex-wrap items-start gap-x-4 gap-y-1 border-t border-white/10 pt-2 text-[11px] text-amber-200/85">
          {notedItems.map((note) => (
            <span key={note.key} className="inline-flex items-center gap-1">
              <Info size={11} className="shrink-0 text-amber-300" />
              <span>
                <strong className="text-amber-200">{t(note.label)}:</strong> {t(note.notes)}
              </span>
            </span>
          ))}
        </div>
      )}
    </section>
  );
}
