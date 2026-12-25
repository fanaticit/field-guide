// Small pieces shared by the speed run board, its form and hunter profiles.
import { User } from 'lucide-react';
import { gradeOf, type Grade, type RunBoard } from '../../lib/runs';
import { profileIconUrl } from '../../lib/profileImage';
import type { RunAdventurer } from '../../hooks/useRuns';
import { cn } from '../../lib/utils';

const GRADE_CLASS: Record<Grade, string> = {
  S: 'badge-superior',
  A: 'badge-epic',
  B: 'badge-rare',
  C: 'badge-fine',
};

export function GradeBadge({ board, ms }: { board: RunBoard; ms: number }) {
  const grade = gradeOf(board, ms);
  return (
    <span
      title={`${grade} rank time`}
      className={cn('inline-flex h-6 w-6 shrink-0 items-center justify-center rounded font-display text-sm font-bold', GRADE_CLASS[grade])}
    >
      {grade}
    </span>
  );
}

const MEDALS = ['#DEC267', '#C8CAD3', '#C98A5B'];

/** 1st, 2nd and 3rd get a gold, silver or bronze medal */
export function Place({ place, size = 32 }: { place: number; size?: number }) {
  const medal = MEDALS[place - 1];
  return (
    <span
      className={cn('flex shrink-0 items-center justify-center rounded-full font-display font-bold tabular-nums', !medal && 'text-mh-slate-400')}
      style={{ width: size, height: size, fontSize: size * 0.45, ...(medal ? { background: medal, color: '#14110A' } : {}) }}
    >
      {place}
    </span>
  );
}

export function HunterIcon({ userId, savedAt, className }: { userId: string; savedAt: string | null | undefined; className?: string }) {
  return (
    <span className={cn('flex h-9 w-9 shrink-0 items-center justify-center overflow-hidden rounded-full border border-mh-slate-600 bg-mh-slate-800', className)}>
      {savedAt ? (
        <img src={profileIconUrl(userId, savedAt)} alt="" loading="lazy" className="h-full w-full object-cover" />
      ) : (
        <User size={16} className="text-mh-slate-500" />
      )}
    </span>
  );
}

export function AdventurerIcon({ adventurer, size = 28 }: { adventurer: RunAdventurer | undefined; size?: number }) {
  return (
    <span className="block shrink-0 overflow-hidden rounded-md bg-mh-slate-800" style={{ width: size, height: size }}>
      {adventurer?.image && <img src={adventurer.image} alt="" loading="lazy" className="h-full w-full object-cover object-top" />}
    </span>
  );
}

/** A row of buttons where one is chosen */
export function Choice<T extends string>({
  label,
  options,
  value,
  onChange,
}: {
  label: string;
  options: { id: T; label: string }[];
  value: T | null;
  onChange: (id: T) => void;
}) {
  return (
    <div role="group" aria-label={label} className="inline-flex max-w-full flex-wrap gap-1 rounded-lg border border-white/10 bg-black/30 p-1">
      {options.map((o) => (
        <button
          key={o.id}
          type="button"
          aria-pressed={o.id === value}
          onClick={() => onChange(o.id)}
          className={cn(
            'rounded-md px-3 py-1.5 text-sm font-semibold transition-colors',
            o.id === value ? 'bg-[var(--theme-accent)] text-[var(--theme-on-accent)]' : 'text-mh-slate-300 hover:bg-white/10'
          )}
        >
          {o.label}
        </button>
      ))}
    </div>
  );
}
