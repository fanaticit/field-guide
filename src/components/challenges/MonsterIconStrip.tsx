// ─────────────────────────────────────────────────────────────
// MonsterIconStrip — the compact Hunting Targets: one icon per monster with
// a badge for how many tasks need it, most first. Used when the panel sits
// above the challenge list (narrow screens) instead of beside it.
// ─────────────────────────────────────────────────────────────
import { LayoutGrid, List, Package, Shield } from 'lucide-react';
import { cn } from '../../lib/utils';
import { useT } from '../../i18n/useT';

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
  const t = useT();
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
            title={t('{name} · {count} task{value}', { name: m.name, count: m.count, value: m.count === 1 ? '' : 's' })}
            aria-pressed={active}
            className={cn(
              'relative flex aspect-square items-center justify-center rounded-xl border p-1 transition-all',
              active
                ? 'border-[var(--theme-accent)] bg-[color-mix(in_srgb,var(--theme-accent)_18%,transparent)] shadow-[0_0_10px_var(--accent-gold-glow)]'
                : 'border-white/10 bg-black/30 hover:border-white/30 hover:bg-white/5',
            )}
          >
            {m.icon && !m.general ? (
              <img src={m.icon} alt={t(m.name)} loading="lazy" className="h-full w-full object-contain" />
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

/** Icons / List switch for wide screens (narrow screens always show icons). */
export function HuntViewToggle({ icons, onChange, className }: { icons: boolean; onChange: (icons: boolean) => void; className?: string }) {
  const t = useT();
  return (
    <div className={cn('hidden items-center rounded-md border border-white/10 bg-black/30 p-0.5 lg:flex', className)} role="group" aria-label={t('Hunting targets view')}>
      {[
        { on: true, label: 'Icons', Icon: LayoutGrid },
        { on: false, label: 'List', Icon: List },
      ].map(({ on, label, Icon }) => (
        <button
          key={label}
          type="button"
          onClick={() => onChange(on)}
          aria-pressed={icons === on}
          title={t('Show monsters as {value}', { value: label.toLowerCase() })}
          className={cn(
            'flex h-5 w-6 items-center justify-center rounded transition-colors',
            icons === on ? 'bg-sky-700 text-white' : 'text-sky-500 hover:text-white',
          )}
        >
          <Icon size={12} />
        </button>
      ))}
    </div>
  );
}
