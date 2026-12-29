// ─────────────────────────────────────────────────────────────
// CardLockToggle — lock or unlock a saved copy in My Cards (user_visage_cards.is_locked),
// from Compare and from Check my Card. A locked card is one to keep: "Remove unlocked"
// in My Cards and a video update's "Replace unlocked" leave it alone.
// A short note fades in after each click ("We've locked this card for you").
// ─────────────────────────────────────────────────────────────
import { useEffect, useRef, useState } from 'react';
import { cn } from '../../lib/utils';

const NOTE_SHOWN_MS = 2200;
const NOTE_FADE_MS = 600;

export default function CardLockToggle({
  locked,
  onChange,
  disabled = false,
  compact = false,
  className,
  title,
}: {
  locked: boolean;
  /** Save the new lock; a thrown error is shown in the note */
  onChange: (next: boolean) => Promise<unknown> | void;
  disabled?: boolean;
  /** Small, for a table cell */
  compact?: boolean;
  className?: string;
  title?: string;
}) {
  const [busy, setBusy] = useState(false);
  const [note, setNote] = useState<{ text: string; ok: boolean; fading: boolean } | null>(null);
  const timers = useRef<number[]>([]);
  const clearTimers = () => {
    timers.current.forEach((t) => window.clearTimeout(t));
    timers.current = [];
  };
  useEffect(() => clearTimers, []);

  const showNote = (text: string, ok: boolean) => {
    clearTimers();
    setNote({ text, ok, fading: false });
    timers.current.push(
      window.setTimeout(() => setNote((n) => (n ? { ...n, fading: true } : n)), NOTE_SHOWN_MS),
      window.setTimeout(() => setNote(null), NOTE_SHOWN_MS + NOTE_FADE_MS),
    );
  };

  const toggle = async () => {
    if (busy || disabled) return;
    const next = !locked;
    setBusy(true);
    try {
      await onChange(next);
      showNote(
        next ? 'We’ve locked this card for you. It stays when you clear out unlocked cards.' : 'Unlocked: it goes with the other unlocked cards when you clear them out.',
        true,
      );
    } catch (err) {
      showNote(err instanceof Error ? err.message : 'Couldn’t change the lock.', false);
    } finally {
      setBusy(false);
    }
  };

  return (
    <span className={cn('relative inline-flex', className)}>
      <label
        className={cn(
          'flex cursor-pointer select-none items-center gap-1 rounded-lg border font-bold transition-colors',
          compact ? 'px-1.5 py-1 text-[10px]' : 'px-2 py-1 text-[11px]',
          locked ? 'border-amber-400/70 bg-amber-500/15 text-amber-100' : 'border-white/10 bg-white/5 text-mh-slate-300 hover:text-white',
          (disabled || busy) && 'cursor-not-allowed opacity-60',
        )}
        title={title ?? (locked ? 'Locked in My Cards: kept when you clear out unlocked cards. Click to unlock.' : 'Lock it in My Cards to keep it when you clear out unlocked cards')}
        data-card-lock={locked ? 'locked' : 'unlocked'}
      >
        <input
          type="checkbox"
          checked={locked}
          onChange={() => void toggle()}
          disabled={disabled || busy}
          className="accent-amber-400"
          aria-label={locked ? 'Locked in My Cards (click to unlock)' : 'Lock in My Cards'}
        />
        <img src="/img/ui/lock.png" alt="" className={cn('h-3 w-3', !locked && 'opacity-40 grayscale')} />
        {locked ? 'Locked' : 'Lock'}
      </label>
      {note && (
        <span
          role="status"
          className={cn(
            'pointer-events-none absolute left-1/2 top-full z-30 mt-1 w-52 -translate-x-1/2 rounded-lg border px-2 py-1 text-center text-[10px] font-semibold leading-snug shadow-xl transition-opacity',
            note.ok ? 'border-amber-400/50 bg-mh-slate-900/95 text-amber-100' : 'border-red-500/50 bg-mh-slate-900/95 text-red-200',
            note.fading ? 'opacity-0' : 'opacity-100',
          )}
          style={{ transitionDuration: `${NOTE_FADE_MS}ms` }}
          data-card-lock-note=""
        >
          {note.text}
        </span>
      )}
    </span>
  );
}
