// ─────────────────────────────────────────────────────────────
// Weapon focus — a menu in the armour page's title bar. Picking a
// weapon adds that weapon's skills (Admin → Weapon Focus) to Auto
// Build, after the hunter's own skills. "Any" adds nothing.
// ─────────────────────────────────────────────────────────────
import { useEffect, useMemo, useRef, useState } from 'react';
import { Check, ChevronDown, Crosshair } from 'lucide-react';
import { cn } from '../../lib/utils';
import { useAdminWeaponTypes } from '../../hooks/useAdminWeapons';
import { useWeaponFocus } from '../../hooks/useWeaponFocus';
import { armourCap, type LabData } from './logic';
import { useArmourLabStore } from './store';
import { useT } from '../../i18n/useT';

export interface FocusSkill {
  key: string;
  name: string;
  description: string | null;
  note: string | null;
  /** Most armour can give (0 = on no armour piece yet) */
  cap: number;
}

export interface FocusWeapon {
  id: string;
  name: string;
  icon: string | null;
  skills: FocusSkill[];
}

/** Weapons that can be picked, each with the skills it adds (only skills the page knows). */
export function useFocusWeapons(data: LabData | null): FocusWeapon[] {
  const { data: types = [] } = useAdminWeaponTypes({ game: 'mho', isActive: true });
  const { data: links = [] } = useWeaponFocus();
  return useMemo(() => {
    if (!data) return [];
    return types.map((t) => ({
      id: t.id,
      name: t.name,
      icon: t.icon,
      skills: links
        .filter((l) => l.weapon_type_id === t.id)
        .sort((a, b) => a.sort_order - b.sort_order)
        .flatMap((l) => {
          const s = data.skills.get(l.skill_id);
          if (!s) return [];
          return [{ key: s.key, name: s.name, description: s.skill_description ?? s.descByLevel[1] ?? null, note: l.note, cap: armourCap(data, s.key) }];
        }),
    }));
  }, [data, types, links]);
}

/** The picked weapon, or null for Any (also null when the pick no longer exists). */
export function useSelectedFocus(weapons: FocusWeapon[]): FocusWeapon | null {
  const id = useArmourLabStore((s) => s.weaponFocus);
  return weapons.find((w) => w.id === id) ?? null;
}

export function WeaponFocusMenu({ weapons }: { weapons: FocusWeapon[] }) {
  const tx = useT();
  const { weaponFocus, setWeaponFocus, targets } = useArmourLabStore();
  const selected = weapons.find((w) => w.id === weaponFocus) ?? null;
  const mine = new Set(targets.map((t) => t.key));
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!open) return;
    const onDown = (e: MouseEvent) => !ref.current?.contains(e.target as Node) && setOpen(false);
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && setOpen(false);
    document.addEventListener('mousedown', onDown);
    document.addEventListener('keydown', onKey);
    return () => {
      document.removeEventListener('mousedown', onDown);
      document.removeEventListener('keydown', onKey);
    };
  }, [open]);

  const choose = (id: string | null) => {
    setWeaponFocus(id);
    setOpen(false);
  };

  return (
    <div ref={ref} className="relative">
      <button
        type="button"
        onClick={() => setOpen((o) => !o)}
        aria-expanded={open}
        aria-haspopup="listbox"
        title={tx('Add skills that suit your weapon to Auto Build')}
        className={cn(
          'flex items-center gap-1.5 rounded-lg border px-2 py-1 text-[11px] font-semibold transition-colors',
          selected || open ? 'border-mh-gold-400 text-mh-gold-200' : 'border-mh-slate-600 text-mh-slate-300 hover:border-mh-gold-400 hover:text-white',
        )}
      >
        <Crosshair size={13} />
        {tx('Weapon focus')}
        <span className="rounded bg-mh-slate-800 px-1.5 py-0.5 text-[11px] text-white">{tx(selected?.name ?? 'Any')}</span>
        <ChevronDown size={13} className={cn('transition-transform', open && 'rotate-180')} />
      </button>

      {open && (
        <div
          role="listbox"
          aria-label={tx('Weapon focus')}
          className="absolute right-0 top-full z-50 mt-1.5 max-h-[70vh] w-[min(92vw,26rem)] overflow-y-auto rounded-2xl border border-mh-gold-400/50 bg-mh-slate-900/98 p-2 shadow-2xl backdrop-blur"
        >
          <p className="px-2 pb-2 pt-1 text-[11px] text-mh-slate-400">
            {tx('Auto Build adds your weapon\'s skills')}{' '}<b className="text-mh-slate-200">{tx('after')}</b>{' '}{tx('the skills you chose, so yours always come first.')}
          </p>
          <FocusOption active={!selected} onClick={() => choose(null)} title={tx('Any')} subtitle={tx('No extra skills — Auto Build uses only your skills.')} />
          {weapons.map((w) => (
            <FocusOption key={w.id} active={selected?.id === w.id} onClick={() => choose(w.id)} title={tx(w.name)} icon={w.icon}>
              {w.skills.length === 0 ? (
                <p className="text-[11px] italic text-mh-slate-500">{tx('No skills set for this weapon yet.')}</p>
              ) : (
                <ul className="space-y-1">
                  {w.skills.map((s) => (
                    <li key={s.key} className={cn('text-[11px] leading-snug', s.cap === 0 && 'opacity-50')}>
                      <span className="font-bold text-mh-gold-300">{tx(s.name)}</span>
                      {mine.has(s.key) && <span className="ml-1.5 text-sky-300">{tx('· in your skills (your level is used)')}</span>}
                      {s.cap === 0 && <span className="ml-1.5 text-mh-slate-500">{tx('· not on any armour yet')}</span>}
                      {s.description && <span className="block text-mh-slate-300">{tx(s.description)}</span>}
                      {s.note && <span className="block text-mh-slate-500">{tx(s.note)}</span>}
                    </li>
                  ))}
                </ul>
              )}
            </FocusOption>
          ))}
        </div>
      )}
    </div>
  );
}

function FocusOption({ active, onClick, title, subtitle, icon, children }: {
  active: boolean;
  onClick: () => void;
  title: string;
  subtitle?: string;
  icon?: string | null;
  children?: React.ReactNode;
}) {
  const tx = useT();
  return (
    <div
      role="option"
      tabIndex={0}
      aria-selected={active}
      onClick={onClick}
      onKeyDown={(e) => {
        if (e.key === 'Enter' || e.key === ' ') {
          e.preventDefault();
          onClick();
        }
      }}
      className={cn(
        'cursor-pointer focus:outline-none focus-visible:ring-1 focus-visible:ring-mh-gold-400',
        'mb-1 block w-full rounded-xl border px-2.5 py-2 text-left transition-colors',
        active ? 'border-mh-gold-400 bg-mh-gold-500/10' : 'border-transparent hover:border-mh-slate-700 hover:bg-mh-slate-800/60',
      )}
    >
      <span className="mb-1 flex items-center gap-2">
        {icon ? <img src={icon} alt="" className="h-5 w-5 object-contain" /> : <span className="h-5 w-5" />}
        <span className="text-xs font-bold uppercase tracking-wide text-white">{tx(title)}</span>
        {active && <Check size={14} className="ml-auto text-mh-gold-400" />}
      </span>
      {subtitle && <span className="block pl-7 text-[11px] text-mh-slate-400">{tx(subtitle)}</span>}
      {children && <div className="pl-7">{children}</div>}
    </div>
  );
}
