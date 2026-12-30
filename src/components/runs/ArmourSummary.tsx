// ─────────────────────────────────────────────────────────────
// ArmourSummary — the five armour pieces linked to a run, grouped by set.
// ─────────────────────────────────────────────────────────────
import { Link } from '../../i18n/router';
import { useQuery } from '@tanstack/react-query';
import { Shield } from 'lucide-react';
import { supabase } from '../../lib/supabase';
import { useAuthStore } from '../../store/authStore';
import { decodeBuild, LAB_SLOTS } from '../../features/armour-lab/logic';
import { armourPath } from '../../lib/runs';
import { useT } from '../../i18n/useT';

interface Piece {
  id: string;
  set_name: string | null;
  set_variant: string | null;
  icon_m: string | null;
  icon_f: string | null;
}

export default function ArmourSummary({ armour, link }: { armour: string; link?: boolean }) {
  const t = useT();
  const gender = useAuthStore((s) => s.profile?.equipment_gender ?? 'male');
  const decoded = decodeBuild(new URLSearchParams(armour));
  const worn = LAB_SLOTS.flatMap((slot) => {
    const entry = decoded?.build[slot.id];
    return entry ? [{ slot, id: entry.pieceId, rarity: entry.rarity ?? decoded?.rarity ?? null }] : [];
  });
  const ids = [...new Set(worn.map((w) => w.id))].sort();
  const { data } = useQuery({
    queryKey: ['run_armour', ids],
    queryFn: async () => {
      const { data, error } = await supabase.from('armour_pieces').select('id, set_name, set_variant, icon_m, icon_f').in('id', ids);
      if (error) throw error;
      return new Map((data as Piece[]).map((p) => [p.id, p]));
    },
    staleTime: 1000 * 60 * 30,
  });
  const nameOf = (id: string) => {
    const p = data?.get(id);
    return p ? [p.set_name?.replace(/ Set$/, ''), p.set_variant].filter(Boolean).join(' ') : null;
  };
  const sets = new Map<string, number>();
  for (const w of worn) {
    const name = nameOf(w.id);
    if (name) sets.set(name, (sets.get(name) ?? 0) + 1);
  }

  return (
    <div className="flex flex-col gap-2 rounded-lg bg-black/25 p-2.5">
      <ul className="flex gap-1.5">
        {worn.map(({ slot, id, rarity }) => {
          const p = data?.get(id);
          const icon = (gender === 'female' ? p?.icon_f : p?.icon_m) ?? p?.icon_m ?? p?.icon_f ?? slot.icon;
          return (
            <li key={slot.id} title={t([slot.label, nameOf(id)].filter(Boolean).join(': '))} className="flex w-12 flex-col items-center gap-0.5">
              <img src={icon} alt={t([slot.label, nameOf(id)].filter(Boolean).join(': '))} loading="lazy" className="h-10 w-10 rounded-md bg-mh-slate-800 object-contain" />
              {rarity && <span className="text-xs tabular-nums text-mh-slate-300">R{rarity}</span>}
            </li>
          );
        })}
      </ul>
      {sets.size > 0 && (
        <p className="text-sm text-mh-slate-100">{t([...sets].map(([name, n]) => (n > 1 ? `${name} ×${n}` : name)).join(', '))}</p>
      )}
      {link && (
        <Link to={armourPath(armour)} className="inline-flex items-center gap-1 self-start text-xs font-semibold text-[var(--theme-accent)] hover:underline">
          <Shield size={11} />{' '}{t('Open on the Armour page')}
        </Link>
      )}
    </div>
  );
}
