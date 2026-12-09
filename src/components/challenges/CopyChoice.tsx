// "Use the same one / Craft another" for a weapon or armour piece the hunter already tracks,
// shown on its row in the add-set / add-build windows. The same one is the default.
import { cn } from '../../lib/utils';

export function CopyChoice({ another, onChange }: { another: boolean; onChange: (another: boolean) => void }) {
  return (
    <span className="flex shrink-0 overflow-hidden rounded border border-white/15 text-[9px] font-bold" role="radiogroup" aria-label="Already tracked">
      {[
        { v: false, label: 'Same one', title: 'Use the one you already track (shared progress)' },
        { v: true, label: 'Another', title: 'Craft another copy, tracked separately' },
      ].map((o) => (
        <button
          key={o.label}
          type="button"
          role="radio"
          aria-checked={another === o.v}
          title={o.title}
          onClick={() => onChange(o.v)}
          className={cn('px-1.5 py-0.5 transition-colors', another === o.v ? 'bg-sky-600 text-white' : 'bg-black/30 text-sky-400 hover:text-white')}
        >
          {o.label}
        </button>
      ))}
    </span>
  );
}
