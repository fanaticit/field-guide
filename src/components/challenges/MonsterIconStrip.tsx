// ─────────────────────────────────────────────────────────────
// MonsterIconStrip — the compact Hunting Targets: one icon per monster with
// a badge for how many tasks need it, most first. Used when the panel sits
// above the challenge list (narrow screens) instead of beside it.
// ─────────────────────────────────────────────────────────────
import { Package, Shield } from 'lucide-react';
import { cn } from '../../lib/utils';

export interface MonsterIconItem {
  key: string;
  name: string;
  icon: string | null;
  /** Tasks (challenges) that need this monster */
  count: number;
  /** Materials no monster drops */
  general?: boolean;
}

export function MonsterIconStrip({
  items,
  activeKey,
  onPick,
}: {
  items: MonsterIconItem[];
  activeKey: string | null;
  onPick: (key: string | null) => void;
}) {
  // Most tasks first; "other materials" last
  const sorted = [...items].sort(
    (a, b) => Number(Boolean(a.general)) - Number(Boolean(b.general)) || b.count - a.count || a.name.localeCompare(b.name),
  );
  return (
    <div className="grid grid-cols-[repeat(auto-fill,minmax(3.5rem,1fr))] gap-1.5" role="list">
      {sorted.map((m) => {
        const active = activeKey === m.key;
        return (
          <button
            key={m.key}
            type="button"
            role="listitem"
            onClick={() => onPick(active ? null : m.key)}
            title={`${m.name} · ${m.count} task${m.count === 1 ? '' : 's'}`}
            aria-pressed={active}
            className={cn(
              'relative flex aspect-square items-center justify-center rounded-xl border p-1 transition-all',
              active
                ? 'border-[var(--theme-accent)] bg-[color-mix(in_srgb,var(--theme-accent)_18%,transparent)] shadow-[0_0_10px_var(--accent-gold-glow)]'
                : 'border-white/10 bg-black/30 hover:border-white/30 hover:bg-white/5',
            )}
          >
            {m.icon && !m.general ? (
              <img src={m.icon} alt={m.name} loading="lazy" className="h-full w-full object-contain" />
            ) : m.general ? (
              <Package size={20} className="text-sky-400" />
            ) : (
              <Shield size={20} className="text-sky-600" />
            )}
            <span
              className={cn(
                'absolute -right-1 -top-1 flex h-5 min-w-5 items-center justify-center rounded-full border px-1 font-mono text-[10px] font-bold',
                active ? 'border-black/40 bg-yellow-400 text-black' : 'border-black/40 bg-sky-700 text-white',
              )}
            >
              {m.count}
            </span>
          </button>
        );
      })}
    </div>
  );
}
