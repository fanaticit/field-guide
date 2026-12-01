// Today's guaranteed rewards: 2 Superior (appearance part) and 4 Epic (Radiant Crystal) ticks.
// Never resets by itself — the hunter presses "Reset today" after the game's 05:00 reset.
import { Check, RotateCcw } from 'lucide-react';
import { THEME_REGISTRY } from '../../config/themes';
import { cn } from '../../lib/utils';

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
    <div className="flex flex-wrap items-center gap-x-3 gap-y-1.5">
      <div className="w-[150px] shrink-0">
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

export default function DailyRewards({ superior, epic, onToggle, onReset }: {
  superior: boolean[];
  epic: boolean[];
  onToggle: (kind: 'superior' | 'epic', i: number) => void;
  onReset: () => void;
}) {
  const sup = THEME_REGISTRY.superior;
  const ep = THEME_REGISTRY.epic;
  return (
    <section className="mho-panel mho-card-rarity flex flex-col gap-3 px-3 py-3 lg:flex-row lg:items-center lg:gap-6">
      <div className="min-w-0 lg:max-w-[300px]">
        <h2 className="font-display text-sm font-bold uppercase tracking-wide text-white">Today’s guaranteed rewards</h2>
        <p className="mt-0.5 text-[11px] leading-snug text-mh-slate-400">
          Tick each guarantee as it drops. The game resets them at{' '}
          <strong className="text-white">05:00 your local time</strong>. This counter does{' '}
          <strong className="text-white">not</strong> reset by itself: press <strong className="text-white">Reset today</strong>{' '}
          after 05:00.
        </p>
      </div>
      <div className="flex flex-1 flex-col gap-2 sm:flex-row sm:flex-wrap sm:gap-x-8">
        <TickRow label="Superior" sub="Appearance part (max 2 a day)" color={sup.colorHex} bg={sup.bgHex} values={superior} onToggle={(i) => onToggle('superior', i)} />
        <TickRow label="Epic" sub="Radiant Crystals (max 4 a day)" color={ep.colorHex} bg={ep.bgHex} values={epic} onToggle={(i) => onToggle('epic', i)} />
      </div>
      <button
        type="button"
        onClick={onReset}
        className="flex shrink-0 items-center justify-center gap-1.5 self-start rounded-lg border border-mh-slate-600 px-3 py-2 text-xs font-bold text-mh-slate-200 hover:border-[var(--theme-accent)] hover:text-white lg:self-center"
      >
        <RotateCcw size={14} /> Reset today
      </button>
    </section>
  );
}
