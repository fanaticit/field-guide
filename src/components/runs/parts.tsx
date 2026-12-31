// Small pieces shared by the speed run board, its form and hunter profiles.
import { Link } from '../../i18n/router';
import { User } from 'lucide-react';
import {
  boardMonsters, boardPeriod, formatTime, gradeOf, isHunt, isLive, levelText, linkedGear, MODES, PERIOD_LABEL, samePeriod, usesPoints,
  type BoardMonster, type Grade, type Result, type Run, type RunBoard, type RunMode,
} from '../../lib/runs';
import ElementIcon from '../ElementIcon';
import { profileIconUrl } from '../../lib/profileImage';
import type { RunAdventurer } from '../../hooks/useRuns';
import { cn } from '../../lib/utils';
import { useT } from '../../i18n/useT';
import { msg } from '../../i18n/translate';

const GRADE_CLASS: Record<Grade, string> = {
  S: 'badge-superior',
  A: 'badge-epic',
  B: 'badge-rare',
  C: 'badge-fine',
};

/** "3:21", "difficulty 10 +2 in 3:21" for Radiant Hunt, or "Challenge Level 45 in 3:21" for an event */
export const resultText = (r: Result, board: Pick<RunBoard, 'mode' | 'max_level'>) =>
  board.mode === 'event' ? `${levelText(board, r)} in ${formatTime(r.time_ms)}` : r.difficulty ? `difficulty ${r.difficulty}${r.modifiers ? ` +${r.modifiers}` : ''} in ${formatTime(r.time_ms)}` : formatTime(r.time_ms);

/** S/A/B/C rank, or the difficulty for Radiant Hunt and the level for events */
export function ResultBadge({ board, run }: { board: RunBoard; run: Result }) {
  const t = useT();
  if (!run.difficulty) return <GradeBadge board={board} ms={run.time_ms} />;
  const title = levelText(board, run) ?? '';
  const event = board.mode === 'event';
  const top = event ? run.difficulty >= (board.max_level ?? Infinity) : run.modifiers > 0;
  const high = event ? run.difficulty >= (board.max_level ?? Infinity) / 2 : run.difficulty === 10;
  return (
    <span title={t(title)} className={cn('inline-flex h-6 shrink-0 items-center rounded px-1.5 font-display text-sm font-bold tabular-nums', top ? 'badge-superior' : high ? 'badge-epic' : 'badge-rare')}>
      <span aria-hidden="true">
        {!usesPoints(board) && <span className="hidden sm:inline">{t(event ? 'Level' : 'Difficulty')}{' '}</span>}
        {run.difficulty}
        {run.modifiers > 0 && ` +${run.modifiers}`}
        {usesPoints(board) && <span className="hidden sm:inline"> points</span>}
      </span>
      <span className="sr-only">{t(title)}</span>
    </span>
  );
}

/** A board's monster with what it is weak to */
export function MonsterName({ monster, big }: { monster: BoardMonster | null; big?: boolean }) {
  const t = useT();
  if (!monster) return null;
  return (
    <span className="flex min-w-0 items-center gap-3">
      {monster.icon && <img src={monster.icon} alt="" loading="lazy" className={cn('shrink-0 object-contain', big ? 'h-16 w-16' : 'h-11 w-11')} />}
      <span className="min-w-0">
        <span className={cn('block font-display font-bold text-white', big ? 'text-xl sm:text-2xl' : 'text-base')}>{t(monster.name)}</span>
        {Boolean(monster.weaknesses?.length) && (
          <span className="flex items-center gap-1.5 text-xs font-normal text-mh-slate-300">
            {t('Weak to')}{' '}{monster.weaknesses!.map((w) => <ElementIcon key={w} element={w} size={16} />)}
          </span>
        )}
      </span>
    </span>
  );
}

export function GradeBadge({ board, ms }: { board: RunBoard; ms: number }) {
  const t = useT();
  const grade = gradeOf(board, ms);
  return (
    <span
      title={t('{grade} rank time', { grade })}
      className={cn('inline-flex h-6 w-6 shrink-0 items-center justify-center rounded font-display text-sm font-bold', GRADE_CLASS[grade])}
    >
      {t(grade)}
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

/** The game's orange reminder dot */
export function ReminderDot({ className }: { className?: string }) {
  return <img src="/img/ui/Common_Reddot.png" alt="" draggable={false} className={cn('h-4 w-4 object-contain', className)} />;
}

/** The menu's own icons for the two kinds of gear a run can link to */
const GEAR = {
  // This picture has more empty space around it
  build: { icon: '/img/ui/build_planner.png', label: msg('Build Planner build'), zoom: 'scale-[1.35]' },
  armour: { icon: '/img/ui/Equipment%20Icon.png', label: 'Armour', zoom: '' },
};
export const GearIcon = ({ kind, className }: { kind: keyof typeof GEAR; className?: string }) => (
  <img src={GEAR[kind].icon} alt="" draggable={false} className={cn('h-5 w-5 object-contain', GEAR[kind].zoom, className)} />
);

/** Links on a run's row to the gear it was done with */
export function GearLinks({ run, name }: { run: Run; name: string }) {
  const t = useT();
  return linkedGear(run).map(({ kind, path }, i) => (
    <Link
      key={i}
      to={path}
      title={t('See the {value}', { value: kind === 'build' ? 'build' : 'armour' })}
      aria-label={`${name}’s ${GEAR[kind].label}`}
      onClick={(e) => e.stopPropagation()}
      className="shrink-0 rounded-md border border-[var(--theme-accent)] bg-black/30 p-0.5 transition-colors hover:bg-white/15"
    >
      <GearIcon kind={kind} />
    </Link>
  ));
}

/** A row of buttons where one is chosen. `news` puts a reminder dot on an option and says why to screen readers. */
export function Choice<T extends string>({
  label,
  options,
  value,
  onChange,
}: {
  label: string;
  options: { id: T; label: string; news?: string }[];
  value: T | null;
  onChange: (id: T) => void;
}) {
  const t = useT();
  return (
    <div role="group" aria-label={t(label)} className="inline-flex max-w-full flex-wrap gap-1 rounded-lg border border-white/10 bg-black/30 p-1">
      {options.map((o) => (
        <button
          key={o.id}
          type="button"
          aria-pressed={o.id === value}
          onClick={() => onChange(o.id)}
          className={cn(
            'relative rounded-md px-3 py-1.5 text-sm font-semibold transition-colors',
            o.id === value ? 'bg-[var(--theme-accent)] text-[var(--theme-on-accent)]' : 'text-mh-slate-300 hover:bg-white/10'
          )}
        >
          {t(o.label)}
          {o.news && (
            <>
              <ReminderDot className="absolute -right-1 -top-1" />
              <span className="sr-only">, {t(o.news)}</span>
            </>
          )}
        </button>
      ))}
    </div>
  );
}

/** Picks a week, cycle, season, hunt or event. `emptyLabel` adds an option for none, which is chosen while there is no board. */
export function PeriodSelect({
  id,
  mode,
  periods,
  board,
  emptyLabel,
  onChange,
  className,
  invalid,
}: {
  id?: string;
  mode: RunMode;
  periods: RunBoard[];
  board: RunBoard | null;
  emptyLabel?: string;
  onChange: (period: RunBoard | null) => void;
  className: string;
  invalid?: boolean;
}) {
  const t = useT();
  const option = (b: RunBoard) => (
    <option key={b.id} value={b.id}>
      {isHunt(mode) ? t(boardMonsters(b)) : `${boardPeriod(b)}${isLive(b) ? ' (now)' : ''}`}
    </option>
  );
  return (
    <select
      id={id}
      aria-label={id ? undefined : t(PERIOD_LABEL[MODES[mode].period])}
      aria-invalid={invalid}
      value={(board && periods.find((b) => samePeriod(b, board))?.id) ?? ''}
      onChange={(e) => onChange(periods.find((b) => b.id === e.target.value) ?? null)}
      className={className}
    >
      {emptyLabel && <option value="">{t(emptyLabel)}</option>}
      {isHunt(mode)
        ? MODES[mode].variants.map((v) => (
            <optgroup key={v.id} label={t(v.label)}>{periods.filter((b) => b.variant === v.id).map(option)}</optgroup>
          ))
        : periods.map(option)}
    </select>
  );
}
