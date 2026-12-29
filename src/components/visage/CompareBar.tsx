// ─────────────────────────────────────────────────────────────
// CompareBar — the slim strip on Check my Card that shows the compare list.
// Only there when the list has cards: their icons, a count and "Compare →".
// ─────────────────────────────────────────────────────────────
import { Link } from '../../i18n/router';
import { ArrowRight, Layers } from 'lucide-react';
import type { DBVisage, VisageRarity } from '../../data/schemas/visage';
import { useCompareStore } from '../../store/visageCompareStore';
import VisageIcon from './VisageIcon';
import { cn } from '../../lib/utils';
import { useT } from '../../i18n/useT';

const SHOWN = 8;

export default function CompareBar({ visages, className }: { visages: DBVisage[]; className?: string }) {
  const t = useT();
  const entries = useCompareStore((s) => s.entries);
  if (entries.length === 0) return null;
  const recent = [...entries].sort((a, b) => b.addedAt - a.addedAt).slice(0, SHOWN);
  return (
    <div
      className={cn('flex items-center gap-2 rounded-2xl border border-white/10 bg-mh-slate-900/80 px-3 py-1.5', className)}
      data-compare-bar=""
    >
      <Layers size={14} className="shrink-0 text-mh-gold-400" />
      <span className="shrink-0 text-[11px] font-bold text-mh-slate-200">
        {t('Compare list')}{' '}<span className="font-normal text-mh-slate-400">· {entries.length}</span>
      </span>
      <div className="hidden min-w-0 flex-1 items-center gap-1 overflow-hidden sm:flex">
        {recent.map((e) => {
          const v = e.stats ? visages.find((x) => x.id === e.stats!.visageId) : null;
          return v ? (
            <VisageIcon key={e.id} visage={v} rarity={e.stats!.quality.toLowerCase() as VisageRarity} className="h-7 w-7 shrink-0" />
          ) : null;
        })}
        {entries.length > SHOWN && <span className="text-[10px] text-mh-slate-500">+{entries.length - SHOWN}</span>}
      </div>
      <Link
        to="/gallery/compare"
        className="ml-auto flex shrink-0 items-center gap-1 rounded-lg border border-mh-gold-400/60 bg-mh-gold-500/15 px-2.5 py-1 text-[11px] font-bold text-mh-gold-200 hover:bg-mh-gold-500/25"
      >
        {t('Compare (')}{entries.length}) <ArrowRight size={12} />
      </Link>
    </div>
  );
}
