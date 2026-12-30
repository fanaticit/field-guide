// ─────────────────────────────────────────────────────────────
// VisageBuildEffects — core effect, duplicate warning and ink set
// bonus progress for a loadout, using DB set thresholds.
// ─────────────────────────────────────────────────────────────
import { getInkConfig } from '../../data/schemas/visage';
import type { VisageSet } from '../../hooks/useVisageSets';
import { InkIconComponent } from '../../pages/investigation-notes/VisageCard';
import {
  getActiveSetBonuses,
  getDuplicateIds,
  type VisageLoadout,
} from '../../lib/visageBuild';
import { cn } from '../../lib/utils';
import { useT } from '../../i18n/useT';

interface Props {
  loadout: VisageLoadout;
  sets: VisageSet[];
  hasHuntingMaster?: boolean;
  onAddForInk?: (ink: string) => void;
  onAutoFillInk?: (ink: string) => void;
  mineOnly?: boolean;
}

export default function VisageBuildEffects({
  loadout,
  sets,
  hasHuntingMaster = false,
  onAddForInk,
  onAutoFillInk,
  mineOnly = false,
}: Props) {
  const tx = useT();
  const bonuses = getActiveSetBonuses(loadout, sets, { hasHuntingMaster });
  const hasDuplicates = getDuplicateIds(loadout).length > 0;

  if (bonuses.length === 0 && !hasDuplicates) {
    return (
      <p className="text-[11px] text-mh-slate-500 italic text-center py-3">
        {tx('Add cards to see active ink set bonuses.')}
      </p>
    );
  }

  return (
    <div className="flex flex-col gap-3">
      {hasDuplicates && (
        <div className="flex items-start gap-2 p-2 rounded-lg border border-amber-500/40 bg-amber-500/10">
          <span className="text-amber-400 text-sm shrink-0">⚠</span>
          <p className="text-[11px] text-amber-300 leading-snug">{tx('Set effects from Visage with the same name do not stack.')}</p>
        </div>
      )}

      {bonuses.length > 0 && (
        <div className="flex flex-col gap-3">
          <span className="text-[10px] font-bold text-mh-slate-500 uppercase tracking-wider">{tx('Set Bonuses')}</span>
          {bonuses.map((b) => {
            const c = getInkConfig(b.ink);
            const maxPips = b.thresholds.length > 0 ? Math.max(...b.thresholds.map((t) => t.pieces)) : 4;
            const milestones = new Set(b.thresholds.map((t) => t.pieces));
            return (
              <div key={b.ink} data-ink-set={b.ink} className="flex flex-col gap-2">
                <div className="flex items-center gap-2">
                  <div className="w-5 h-5 flex items-center justify-center shrink-0">
                    <InkIconComponent iconName={c.iconName} size={10} />
                  </div>
                  <span className={cn('text-xs font-bold truncate', c.text)}>{tx(b.name)}</span>
                  {b.isCoreInk && hasHuntingMaster && (
                    <span
                      title={tx('Proof of Mastery — Hunting Master I: Core card counts as 2')}
                      className="text-[9px] font-bold px-1 py-0.2 rounded bg-rarity-5/20 text-rarity-5 border border-rarity-5/40 shrink-0"
                    >
                      {tx('+1 Core')}
                    </span>
                  )}
                  {onAddForInk && (
                    <button
                      type="button"
                      onClick={() => onAddForInk(b.ink)}
                      title={tx('Add a {shortName} card', { shortName: c.shortName })}
                      className="w-4 h-4 flex items-center justify-center rounded-full bg-mh-slate-700/50 hover:bg-mh-slate-600 text-mh-slate-400 hover:text-white text-[11px] leading-none"
                    >
                      +
                    </button>
                  )}
                  {onAutoFillInk && loadout.core.visage && (
                    <button
                      type="button"
                      onClick={() => onAutoFillInk(b.ink)}
                      title={
                        mineOnly
                          ? tx('Fill the empty slots 2–5 with {shortName} (highest points you own)', { shortName: c.shortName })
                          : tx('Fill the empty slots 2–5 with {shortName} (highest points that fit)', { shortName: c.shortName })
                      }
                      className="h-4 px-1.5 flex items-center justify-center rounded-full bg-mh-slate-700/50 hover:bg-mh-slate-600 text-[9px] font-bold uppercase tracking-wide text-mh-slate-400 hover:text-white transition-colors cursor-pointer"
                    >
                      {tx('auto')}
                    </button>
                  )}
                  <div className="flex gap-1 ml-auto">
                    {Array.from({ length: maxPips }).map((_, i) => {
                      const pip = i + 1;
                      const filled = pip <= b.count;
                      const isMilestone = milestones.has(pip);
                      return (
                        <div
                          key={i}
                          data-ink-pip={pip}
                          data-filled={filled ? 'true' : 'false'}
                          data-milestone={isMilestone ? 'true' : 'false'}
                          className={cn(
                            'rounded-sm',
                            isMilestone ? 'w-2.5 h-4' : 'w-2 h-3',
                            filled ? c.dotColor : 'bg-mh-slate-700',
                            filled && isMilestone && 'ring-1 ring-white/30',
                          )}
                        />
                      );
                    })}
                  </div>
                </div>

                {b.thresholds.length > 0 ? (
                  <div className="flex flex-col gap-1 pl-4 border-l border-mh-slate-700/50 ml-2">
                    {b.thresholds.map((t) => {
                      const achieved = b.count >= t.pieces;
                      return (
                        <div
                          key={t.pieces}
                          data-threshold-pieces={t.pieces}
                          data-achieved={achieved ? 'true' : 'false'}
                          className={cn('flex gap-2 items-start text-[11px] leading-snug pl-2', achieved ? 'text-mh-slate-100' : 'text-mh-slate-600')}
                        >
                          <span className={cn('shrink-0 font-black text-[10px] mt-0.5', achieved ? cn(c.text, c.bg, 'px-1 rounded') : 'text-mh-slate-700')}>
                            {t.pieces}{tx('pc')}
                          </span>
                          <span className={achieved ? 'font-semibold' : 'opacity-50'}>{tx(t.description)}</span>
                          {achieved && <span className="ml-auto shrink-0 text-[9px] font-bold text-green-400">✓</span>}
                        </div>
                      );
                    })}
                    {b.next && (
                      <p className="text-[10px] text-mh-slate-600 italic mt-0.5 pl-2">
                        {b.next.pieces - b.count}{' '}{tx('more card')}{b.next.pieces - b.count > 1 ? 's' : ''}{' '}{tx('for')}{' '}{b.next.pieces}{tx('-piece bonus')}
                      </p>
                    )}
                  </div>
                ) : (
                  <p className="text-[10px] text-mh-slate-600 pl-4 italic ml-2 border-l border-mh-slate-700/50">{tx('Bonus data not yet available.')}</p>
                )}
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
