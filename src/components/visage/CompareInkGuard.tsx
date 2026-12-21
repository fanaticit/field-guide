// ─────────────────────────────────────────────────────────────
// CompareInkGuard — adding a set of cards to the compare list when the list
// already holds cards of a different ink: ask first whether to clear it.
// The hunter can still say no and compare the two inks together.
//
//   const inkGuard = useCompareInkGuard();
//   inkGuard.add(items, (res) => …);   // asks only when another ink is in the list
//   …
//   {inkGuard.dialog}
// ─────────────────────────────────────────────────────────────
import { useState, type ReactNode } from 'react';
import { createPortal } from 'react-dom';
import { Layers, Trash2 } from 'lucide-react';
import { getInkConfig } from '../../data/schemas/visage';
import { InkIconComponent } from '../../pages/investigation-notes/VisageCard';
import { useCompareStore, type AddResult, type NewCompareEntry } from '../../store/visageCompareStore';
import { normInk } from '../../lib/visageCompare';

interface Pending {
  items: NewCompareEntry[];
  then: (res: AddResult) => void;
  newInks: string[];
  otherInks: Array<{ ink: string; count: number }>;
}

/** An ink's icon and short name, as a chip */
const inkChip = (ink: string) => {
  const cfg = getInkConfig(ink);
  return (
    <span className={`inline-flex items-center gap-1 rounded border px-1.5 py-px align-middle text-[11px] font-bold ${cfg.bg} ${cfg.border} ${cfg.text}`}>
      <InkIconComponent iconName={cfg.iconName} size={11} />
      {cfg.shortName}
    </span>
  );
};

export function useCompareInkGuard(): { add: (items: NewCompareEntry[], then: (res: AddResult) => void) => void; dialog: ReactNode } {
  const [pending, setPending] = useState<Pending | null>(null);

  const add = (items: NewCompareEntry[], then: (res: AddResult) => void) => {
    const { entries, add: addToList } = useCompareStore.getState();
    const newInks = [...new Set(items.map((i) => (i.stats ? normInk(i.stats.ink) : null)).filter((x): x is string => Boolean(x)))];
    const counts = new Map<string, number>();
    for (const e of entries) {
      if (!e.stats) continue;
      const ink = normInk(e.stats.ink);
      if (newInks.includes(ink)) continue;
      counts.set(ink, (counts.get(ink) ?? 0) + 1);
    }
    if (newInks.length === 0 || counts.size === 0) {
      then(addToList(items));
      return;
    }
    setPending({ items, then, newInks, otherInks: [...counts].map(([ink, count]) => ({ ink, count })) });
  };

  const finish = (clearFirst: boolean) => {
    if (!pending) return;
    const store = useCompareStore.getState();
    if (clearFirst) store.clear();
    const res = useCompareStore.getState().add(pending.items);
    const then = pending.then;
    setPending(null);
    then(res);
  };

  const otherCount = pending?.otherInks.reduce((n, o) => n + o.count, 0) ?? 0;

  const dialog =
    pending &&
    createPortal(
      <div className="fixed inset-0 z-[140] flex items-center justify-center p-4" role="dialog" aria-modal="true" aria-labelledby="compare-ink-guard-title" data-compare-ink-guard="">
        <div className="fixed inset-0 bg-black/70 backdrop-blur-sm" onClick={() => setPending(null)} />
        <div className="mho-panel relative w-full max-w-sm space-y-3 rounded-2xl border border-amber-400/40 p-4">
          <h2 id="compare-ink-guard-title" className="font-display text-sm font-bold text-[#FFD700]">
            Clear the compare list first?
          </h2>
          <p className="text-xs leading-relaxed text-mh-slate-300">
            It already has {otherCount} card{otherCount === 1 ? '' : 's'} of{' '}
            {pending.otherInks.map((o, i) => (
              <span key={o.ink}>
                {i > 0 && ' '}
                {inkChip(o.ink)}
              </span>
            ))}
            . You’re adding {pending.items.length} card{pending.items.length === 1 ? '' : 's'} of{' '}
            {pending.newInks.map((ink, i) => (
              <span key={ink}>
                {i > 0 && ' '}
                {inkChip(ink)}
              </span>
            ))}
            .
          </p>
          <div className="flex flex-col gap-2">
            <button type="button" onClick={() => finish(true)} className="btn-mho-gold flex items-center justify-center gap-1.5 !py-2 !text-xs font-bold" data-compare-ink-guard-clear="">
              <Trash2 size={13} /> Clear it, then add
            </button>
            <button type="button" onClick={() => finish(false)} className="btn-mho-panel flex items-center justify-center gap-1.5 !py-2 !text-xs font-bold" data-compare-ink-guard-keep="">
              <Layers size={13} /> No, compare both inks
            </button>
            <button type="button" onClick={() => setPending(null)} className="text-[11px] font-semibold text-mh-slate-400 hover:text-white">
              Cancel
            </button>
          </div>
        </div>
      </div>,
      document.body,
    );

  return { add, dialog };
}
