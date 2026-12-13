// ─────────────────────────────────────────────────────────────
// WeaponFocusManager — Admin "Weapon Focus" tab.
// Which armour skills each weapon type adds when a hunter picks it in
// the armour page's "Weapon focus" menu. Order = priority (top first).
// ─────────────────────────────────────────────────────────────
import { useMemo, useState } from 'react';
import { ArrowDown, ArrowUp, Crosshair, Eye, EyeOff, Loader2, Plus, Search, Trash2 } from 'lucide-react';
import { useAdminWeaponTypes } from '../../../hooks/useAdminWeapons';
import { useAdminSkills, type DBSkill } from '../../../hooks/useAdminSkills';
import {
  useDeleteWeaponFocus,
  useReorderWeaponFocus,
  useSaveWeaponFocus,
  useWeaponFocus,
  type WeaponFocusRow,
} from '../../../hooks/useWeaponFocus';
import { cn } from '../../../lib/utils';

interface SkillOption {
  id: string;
  name: string;
  category: string;
  description: string | null;
}

/** One option per skill: its lowest-level row, as the armour page keys skills. */
function skillOptions(rows: DBSkill[]): SkillOption[] {
  const first = new Map<string, DBSkill>();
  for (const s of rows) {
    if (s.is_set_bonus) continue;
    const key = s.skill_type_id != null ? `t${s.skill_type_id}` : `${s.name}|${s.category}|${s.max_levels}`;
    const cur = first.get(key);
    if (!cur || s.level < cur.level) first.set(key, s);
  }
  return [...first.values()]
    .map((s) => ({ id: s.id, name: s.name, category: s.category, description: s.skill_description ?? s.description }))
    .sort((a, b) => a.name.localeCompare(b.name));
}

const input =
  'w-full rounded-lg border border-mh-slate-700 bg-mh-slate-800 px-2.5 py-1.5 text-xs text-mh-slate-100 placeholder-mh-slate-500 outline-none focus:border-mh-gold-500/50';

export default function WeaponFocusManager() {
  const { data: types = [], isLoading: typesLoading } = useAdminWeaponTypes({ game: 'mho' });
  const { data: skillRows = [], isLoading: skillsLoading } = useAdminSkills({ isActive: true });
  const { data: links = [], isLoading: linksLoading, refetch } = useWeaponFocus({ includeInactive: true });

  const options = useMemo(() => skillOptions(skillRows), [skillRows]);
  const optionById = useMemo(() => new Map(options.map((o) => [o.id, o])), [options]);

  if (typesLoading || skillsLoading || linksLoading) {
    return (
      <div className="flex items-center gap-2 p-6 text-sm text-mh-slate-400">
        <Loader2 size={16} className="animate-spin" /> Loading weapon focus…
      </div>
    );
  }

  return (
    <div className="space-y-4 p-6">
      <div className="flex items-start gap-3">
        <Crosshair size={18} className="mt-0.5 text-mh-gold-400" />
        <div>
          <h2 className="font-display text-base font-bold text-mh-slate-100">Weapon Focus</h2>
          <p className="max-w-3xl text-xs text-mh-slate-400">
            Skills each weapon adds on the armour page when a hunter picks it under <b>Weapon focus</b>. Auto Build tries
            them after the hunter&apos;s own skills, top of the list first. The note shows in the menu next to the
            skill&apos;s own description. Hidden rows stay saved but aren&apos;t used.
          </p>
        </div>
        <button
          type="button"
          onClick={() => refetch()}
          className="ml-auto rounded-lg border border-mh-slate-700 px-2.5 py-1 text-xs text-mh-slate-300 hover:border-mh-slate-500 hover:text-white"
        >
          Refresh
        </button>
      </div>

      <div className="grid gap-4 lg:grid-cols-2">
        {types.map((t) => (
          <WeaponCard
            key={t.id}
            weaponTypeId={t.id}
            name={t.name}
            icon={t.icon}
            rows={links.filter((l) => l.weapon_type_id === t.id)}
            options={options}
            optionById={optionById}
          />
        ))}
      </div>
    </div>
  );
}

function WeaponCard({ weaponTypeId, name, icon, rows, options, optionById }: {
  weaponTypeId: string;
  name: string;
  icon: string | null;
  rows: WeaponFocusRow[];
  options: SkillOption[];
  optionById: Map<string, SkillOption>;
}) {
  const save = useSaveWeaponFocus();
  const reorder = useReorderWeaponFocus();
  const remove = useDeleteWeaponFocus();
  const [adding, setAdding] = useState(false);
  const [search, setSearch] = useState('');
  const busy = save.isPending || reorder.isPending || remove.isPending;
  const error = save.error ?? reorder.error ?? remove.error;

  const sorted = [...rows].sort((a, b) => a.sort_order - b.sort_order);
  const used = new Set(sorted.map((r) => r.skill_id));
  const matches = options
    .filter((o) => !used.has(o.id) && o.name.toLowerCase().includes(search.trim().toLowerCase()))
    .slice(0, 8);

  const move = (i: number, dir: -1 | 1) => {
    const ids = sorted.map((r) => r.skill_id);
    const j = i + dir;
    if (j < 0 || j >= ids.length) return;
    [ids[i], ids[j]] = [ids[j], ids[i]];
    reorder.mutate({ weaponTypeId, skillIds: ids });
  };

  return (
    <section className="rounded-xl border border-mh-slate-700 bg-mh-slate-900/60 p-4">
      <header className="mb-3 flex items-center gap-2">
        {icon && <img src={icon} alt="" className="h-6 w-6 object-contain" />}
        <h3 className="font-display text-sm font-bold uppercase tracking-wide text-white">{name}</h3>
        <span className="text-[11px] text-mh-slate-500">{weaponTypeId}</span>
        {busy && <Loader2 size={13} className="ml-auto animate-spin text-mh-slate-400" />}
      </header>

      {sorted.length === 0 && <p className="mb-2 text-xs text-mh-slate-500">No skills yet — this weapon adds nothing.</p>}

      <ol className="space-y-2">
        {sorted.map((r, i) => {
          const skill = optionById.get(r.skill_id);
          return (
            <li key={r.skill_id} className={cn('rounded-lg border border-mh-slate-800 bg-mh-slate-950/60 p-2.5', !r.is_active && 'opacity-50')}>
              <div className="flex items-center gap-2">
                <span className="w-5 text-center font-mono text-[11px] text-mh-gold-400">{i + 1}</span>
                <span className="text-sm font-semibold text-mh-slate-100">{skill?.name ?? `Unknown skill ${r.skill_id}`}</span>
                {skill && <span className="text-[10px] uppercase tracking-wider text-mh-slate-500">{skill.category}</span>}
                <div className="ml-auto flex items-center gap-0.5">
                  <IconButton label="Move up" disabled={i === 0 || busy} onClick={() => move(i, -1)}><ArrowUp size={13} /></IconButton>
                  <IconButton label="Move down" disabled={i === sorted.length - 1 || busy} onClick={() => move(i, 1)}><ArrowDown size={13} /></IconButton>
                  <IconButton
                    label={r.is_active ? 'Hide (keep saved)' : 'Show again'}
                    disabled={busy}
                    onClick={() => save.mutate({ weapon_type_id: weaponTypeId, skill_id: r.skill_id, is_active: !r.is_active })}
                  >
                    {r.is_active ? <Eye size={13} /> : <EyeOff size={13} />}
                  </IconButton>
                  <IconButton
                    label="Remove"
                    disabled={busy}
                    danger
                    onClick={() => {
                      if (window.confirm(`Remove ${skill?.name ?? r.skill_id} from ${name}?`)) {
                        remove.mutate({ weaponTypeId, skillId: r.skill_id });
                      }
                    }}
                  >
                    <Trash2 size={13} />
                  </IconButton>
                </div>
              </div>
              {skill?.description && <p className="ml-7 mt-1 text-[11px] text-mh-slate-400">{skill.description}</p>}
              <input
                key={`${r.skill_id}-${r.note ?? ''}`}
                defaultValue={r.note ?? ''}
                maxLength={300}
                placeholder="Note shown in the menu (optional), e.g. why it suits this weapon"
                className={cn(input, 'ml-7 mt-1.5 w-[calc(100%-1.75rem)]')}
                onBlur={(e) => {
                  const note = e.target.value.trim() || null;
                  if (note !== (r.note ?? null)) save.mutate({ weapon_type_id: weaponTypeId, skill_id: r.skill_id, note });
                }}
              />
            </li>
          );
        })}
      </ol>

      {adding ? (
        <div className="mt-3 space-y-1.5">
          <div className="relative">
            <Search size={13} className="absolute left-2.5 top-1/2 -translate-y-1/2 text-mh-slate-500" />
            <input autoFocus value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Search a skill…" className={cn(input, 'pl-8')} />
          </div>
          <div className="max-h-56 overflow-y-auto rounded-lg border border-mh-slate-800">
            {matches.map((o) => (
              <button
                key={o.id}
                type="button"
                disabled={busy}
                onClick={() => {
                  const last = sorted.at(-1)?.sort_order ?? 0;
                  save.mutate({ weapon_type_id: weaponTypeId, skill_id: o.id, sort_order: last + 1, is_active: true });
                  setSearch('');
                  setAdding(false);
                }}
                className="block w-full border-b border-mh-slate-800 px-3 py-1.5 text-left last:border-b-0 hover:bg-mh-slate-800"
              >
                <span className="text-xs font-semibold text-mh-slate-100">{o.name}</span>
                <span className="ml-2 text-[10px] uppercase tracking-wider text-mh-slate-500">{o.category}</span>
                {o.description && <span className="block truncate text-[11px] text-mh-slate-400">{o.description}</span>}
              </button>
            ))}
            {matches.length === 0 && <p className="px-3 py-2 text-xs text-mh-slate-500">No matching skills.</p>}
          </div>
          <button type="button" onClick={() => setAdding(false)} className="text-xs text-mh-slate-400 hover:text-white">Cancel</button>
        </div>
      ) : (
        <button
          type="button"
          onClick={() => setAdding(true)}
          className="mt-3 flex items-center gap-1.5 rounded-lg border border-dashed border-mh-slate-700 px-3 py-1.5 text-xs font-semibold text-mh-slate-300 hover:border-mh-gold-500/50 hover:text-mh-gold-300"
        >
          <Plus size={13} /> Add skill
        </button>
      )}

      {error && <p className="mt-2 text-xs text-red-400">{(error as Error).message}</p>}
    </section>
  );
}

function IconButton({ label, onClick, disabled, danger, children }: {
  label: string;
  onClick: () => void;
  disabled?: boolean;
  danger?: boolean;
  children: React.ReactNode;
}) {
  return (
    <button
      type="button"
      title={label}
      aria-label={label}
      disabled={disabled}
      onClick={onClick}
      className={cn(
        'rounded-md p-1 text-mh-slate-400 transition-colors hover:bg-mh-slate-800 disabled:opacity-30',
        danger ? 'hover:text-red-400' : 'hover:text-white',
      )}
    >
      {children}
    </button>
  );
}
