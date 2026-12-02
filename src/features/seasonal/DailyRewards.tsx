// Today's guaranteed rewards: 2 Superior (appearance part) and 4 Epic (Radiant Crystal) ticks.
//   RewardsMini  — tiny ticks + dropdown in the title bar (the panel's resting state)
//   DailyRewards — the full panel; in "prompt" mode it asks "Did you get a reward?"
// Never resets by itself — the hunter presses "Reset today" after the game's 05:00 reset.
import { Check, ChevronDown, ChevronUp, RotateCcw } from 'lucide-react';
import { THEME_REGISTRY } from '../../config/themes';
import { cn } from '../../lib/utils';

const SUP = THEME_REGISTRY.superior;
const EP = THEME_REGISTRY.epic;
const RARE = THEME_REGISTRY.rare;

/** Title-bar view: 2 Superior + 4 Epic tiny boxes, ticked as earned. Tap to open the panel. */
export function RewardsMini({ superior, epic, open, onToggle }: {
  superior: boolean[];
  epic: boolean[];
  open: boolean;
  onToggle: () => void;
}) {
  const dot = (on: boolean, c: { colorHex: string; bgHex: string }, i: number) => (
    <span
      key={i}
      className="flex h-3.5 w-3.5 items-center justify-center rounded-[3px] border"
      style={{ borderColor: c.colorHex, background: on ? c.colorHex : c.bgHex }}
    >
      {on && <Check size={10} strokeWidth={4} className="text-black/80" />}
    </span>
  );
  return (
    <button
      type="button"
      onClick={onToggle}
      aria-expanded={open}
      title={`Today’s guaranteed rewards: ${superior.filter(Boolean).length}/${superior.length} Superior, ${epic.filter(Boolean).length}/${epic.length} Epic`}
      className={cn(
        'flex items-center gap-1.5 rounded-lg border px-1.5 py-1 transition-colors',
        open ? 'border-[var(--theme-accent)]' : 'border-mh-slate-600 hover:border-[var(--theme-accent)]',
      )}
    >
      <span className="flex gap-0.5">{superior.map((on, i) => dot(on, SUP, i))}</span>
      <span className="flex gap-0.5">{epic.map((on, i) => dot(on, EP, i))}</span>
      {open ? <ChevronUp size={13} className="text-mh-slate-300" /> : <ChevronDown size={13} className="text-mh-slate-300" />}
    </button>
  );
}

function TickRow({ label, sub, color, bg, values, onToggle }: {
  label: string;
  sub: string;
  color: string;
  bg: string;
  values: boolean[];
  onToggle: (i: number) => void;
}) {
  const got = values.filter(Boolean).length;
  return (
    <div className="flex items-center gap-x-3">
      <div className="w-[118px] shrink-0 sm:w-[150px]">
        <p className="font-display text-sm font-bold leading-tight" style={{ color }}>
          {label} <span className="font-mono text-xs">{got}/{values.length}</span>
        </p>
        <p className="text-[10px] leading-tight text-mh-slate-400">{sub}</p>
      </div>
      <div className="flex gap-1.5">
        {values.map((on, i) => (
          <button
            key={i}
            type="button"
            role="checkbox"
            aria-checked={on}
            aria-label={`${label} reward ${i + 1}`}
            onClick={() => onToggle(i)}
            className={cn('flex h-9 w-9 items-center justify-center rounded-lg border-2 transition-all active:scale-90', on ? 'shadow-lg' : 'opacity-70 hover:opacity-100')}
            style={{ borderColor: color, background: on ? color : bg, boxShadow: on ? `0 0 12px ${bg}` : undefined }}
          >
            {on && <Check size={18} strokeWidth={3} className="text-black/80" />}
          </button>
        ))}
      </div>
    </div>
  );
}

export default function DailyRewards({ superior, epic, prompt, promptText, onUndo, onToggle, onReset, onCommon, onClose }: {
  superior: boolean[];
  epic: boolean[];
  /** Just completed a quest: ask whether it paid a guaranteed reward */
  prompt: boolean;
  /** e.g. "Quest complete" */
  promptText?: string;
  /** Undo the completion that raised the prompt */
  onUndo?: () => void;
  onToggle: (kind: 'superior' | 'epic', i: number) => void;
  onReset: () => void;
  /** "Common Reward": nothing to tick, hide the panel */
  onCommon: () => void;
  onClose: () => void;
}) {
  return (
    <section
      className={cn(
        'mho-panel mho-card-rarity flex flex-col gap-2.5 px-3 py-2.5 lg:flex-row lg:items-center lg:gap-6',
        prompt && 'ring-2 ring-[var(--theme-accent)]',
      )}
    >
      <div className="min-w-0 lg:max-w-[300px]">
        <div className="flex items-start gap-2">
          <h2 className="flex-1 font-display text-sm font-bold uppercase tracking-wide text-white">
            {prompt ? 'Did you get a reward?' : 'Today’s guaranteed rewards'}
          </h2>
          <button type="button" onClick={onClose} aria-label="Hide rewards" className="text-mh-slate-400 hover:text-white lg:hidden">
            <ChevronUp size={16} />
          </button>
        </div>
        {prompt ? (
          <p className="mt-0.5 flex flex-wrap items-center gap-x-2 text-[11px] leading-snug text-mh-slate-400">
            <span>
              <strong className="text-white">{promptText ?? 'Quest complete'}.</strong> Tick it if the chest paid a guarantee.
            </span>
            {onUndo && (
              <button type="button" onClick={onUndo} className="font-bold text-[var(--theme-accent)] underline-offset-2 hover:underline">
                Undo
              </button>
            )}
          </p>
        ) : (
          <p className="mt-0.5 text-[11px] leading-snug text-mh-slate-400">
            Tick each guarantee as it drops. The game resets them at <strong className="text-white">05:00 your local time</strong>. This
            counter does <strong className="text-white">not</strong> reset by itself: press <strong className="text-white">Reset today</strong>{' '}
            after 05:00.
          </p>
        )}
      </div>
      <div className="flex flex-1 flex-col gap-2 sm:flex-row sm:flex-wrap sm:gap-x-8">
        <TickRow label="Superior" sub="Appearance part (max 2 a day)" color={SUP.colorHex} bg={SUP.bgHex} values={superior} onToggle={(i) => onToggle('superior', i)} />
        <TickRow label="Epic" sub="Radiant Crystals (max 4 a day)" color={EP.colorHex} bg={EP.bgHex} values={epic} onToggle={(i) => onToggle('epic', i)} />
      </div>
      <div className="flex shrink-0 items-center gap-2">
        {prompt && (
          <button
            type="button"
            onClick={onCommon}
            className="flex-1 rounded-lg border-2 px-3 py-2 text-xs font-bold transition-all active:scale-95 lg:flex-none"
            style={{ borderColor: RARE.colorHex, background: RARE.bgHex, color: RARE.colorHex }}
          >
            Common Reward
          </button>
        )}
        <button
          type="button"
          onClick={onReset}
          className={cn(
            'flex items-center justify-center gap-1.5 rounded-lg border border-mh-slate-600 px-3 py-2 text-xs font-bold text-mh-slate-200 hover:border-[var(--theme-accent)] hover:text-white',
            prompt && 'hidden',
          )}
        >
          <RotateCcw size={14} /> Reset today
        </button>
        <button
          type="button"
          onClick={onClose}
          aria-label="Hide rewards"
          className="hidden rounded-lg border border-mh-slate-600 p-2 text-mh-slate-300 hover:text-white lg:block"
        >
          <ChevronUp size={14} />
        </button>
      </div>
    </section>
  );
}
