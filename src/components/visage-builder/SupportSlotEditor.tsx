// ─────────────────────────────────────────────────────────────
// SupportSlotEditor — a support slot (2–5): just an ink and a point cost, no card.
// Two small balls on the tile, like the rarity / count balls on the Album cards:
// tap the ink ball to choose the ink, tap the points ball to choose 1, 3 or 4.
// An empty slot opens the ink list straight away, and takes the highest points that fit.
// Used by Build Set and the Build Planner.
// ─────────────────────────────────────────────────────────────
import { useEffect, useRef, useState } from 'react';
import { Plus, X } from 'lucide-react';
import { getInkConfig } from '../../data/schemas/visage';
import { InkIconComponent } from '../../pages/investigation-notes/VisageCard';
import { VISAGE_POINT_CAP, VISAGE_POINT_VALUES } from '../../lib/visageBuild';
import SupportSlotTile from './SupportSlotTile';
import { cn } from '../../lib/utils';
import { useT } from '../../i18n/useT';

export default function SupportSlotEditor({
  slot,
  ink,
  points,
  inks,
  pointsFor,
  fits,
  onChange,
  onClear,
  onNoRoom,
  menuAlign = 'center',
}: {
  slot: 2 | 3 | 4 | 5;
  ink: string | null;
  points: number | null;
  /** The inks to choose from (normalised ids) */
  inks: string[];
  /** The point costs an ink has cards for (all three when unknown) */
  pointsFor?: (ink: string) => readonly number[];
  /** Would this point cost fit in the slot? */
  fits: (points: number) => boolean;
  onChange: (ink: string, points: number) => void;
  /** Shows "Clear slot" in the menus */
  onClear?: () => void;
  /** No point cost of that ink fits */
  onNoRoom?: (ink: string) => void;
  menuAlign?: 'left' | 'center' | 'right';
}) {
  const t = useT();
  const [menu, setMenu] = useState<'ink' | 'points' | null>(null);
  const ref = useRef<HTMLDivElement>(null);
  const filled = Boolean(ink && points);
  const cfg = ink ? getInkConfig(ink) : null;
  const optionsFor = (i: string) => pointsFor?.(i) ?? VISAGE_POINT_VALUES;

  useEffect(() => {
    if (!menu) return;
    const close = (e: MouseEvent | TouchEvent) => {
      if (ref.current && !ref.current.contains(e.target as Node)) setMenu(null);
    };
    const esc = (e: KeyboardEvent) => e.key === 'Escape' && setMenu(null);
    document.addEventListener('mousedown', close);
    document.addEventListener('touchstart', close);
    document.addEventListener('keydown', esc);
    return () => {
      document.removeEventListener('mousedown', close);
      document.removeEventListener('touchstart', close);
      document.removeEventListener('keydown', esc);
    };
  }, [menu]);

  const pickInk = (next: string) => {
    const options = optionsFor(next);
    // Keep the points if that ink has them and they fit; otherwise the highest that fits
    const keep = points && options.includes(points) && fits(points) ? points : null;
    const best = keep ?? [...options].sort((a, b) => b - a).find((p) => fits(p)) ?? null;
    if (!best) {
      onNoRoom?.(next);
      return;
    }
    onChange(next, best);
    setMenu(null);
  };

  const menuPos =
    menuAlign === 'left' ? 'left-0' : menuAlign === 'right' ? 'right-0' : 'left-1/2 -translate-x-1/2';

  return (
    <div ref={ref} className="relative w-full" data-support-editor={String(slot)} data-dropdown-open={menu ? 'true' : undefined}>
      {/* The tile: tap it to change the ink */}
      <button
        type="button"
        onClick={() => setMenu(menu === 'ink' ? null : 'ink')}
        title={filled && cfg ? t('Any {points}-point {name} card: tap to change the ink', { points, name: cfg.name }) : t('Choose the ink for this slot')}
        className={cn(
          'relative block w-full aspect-[4/5] overflow-hidden rounded-lg transition-all',
          menu && 'ring-2 ring-mh-gold-400',
          !filled && 'border-2 border-dashed border-mh-slate-600 bg-mh-slate-800/60 hover:border-mh-gold-400',
        )}
      >
        {filled && ink && points ? (
          <SupportSlotTile ink={ink} points={points} size="md" className="rounded-lg border-2" />
        ) : (
          <span className="flex h-full w-full flex-col items-center justify-center gap-0.5 text-mh-slate-400">
            <Plus size={16} />
            <span className="text-[8px] font-bold uppercase tracking-wide">{t('Ink')}</span>
          </span>
        )}
      </button>

      {/* The two balls: ink and points */}
      {filled && cfg && (
        <div className="mt-1 flex items-center justify-center gap-1">
          <button
            type="button"
            onClick={() => setMenu(menu === 'ink' ? null : 'ink')}
            title={t('Ink: {name} (tap to change)', { name: cfg.name })}
            aria-label={t('Slot {slot} ink: {name}', { slot, name: cfg.name })}
            data-support-ink-ball=""
            className={cn(
              'flex h-6 w-6 items-center justify-center rounded-full ring-1 ring-black/50 shadow-sm transition-transform hover:scale-110',
              cfg.dotColor,
            )}
          >
            <InkIconComponent iconName={cfg.iconName} size={13} />
          </button>
          <button
            type="button"
            onClick={() => setMenu(menu === 'points' ? null : 'points')}
            title={t('{points} point{value} (tap to change)', { points, value: points === 1 ? '' : 's' })}
            aria-label={t('Slot {slot} points: {points}', { slot, points })}
            data-support-points-ball=""
            className="flex h-6 w-6 items-center justify-center rounded-full border border-amber-500/50 bg-black/85 font-display text-[11px] font-black text-amber-300 shadow-sm transition-transform hover:scale-110"
          >
            {points}
          </button>
        </div>
      )}

      {/* Ink menu */}
      {menu === 'ink' && (
        <div
          className={cn('absolute top-full z-50 mt-1 w-48 rounded-xl border border-mh-gold-500/40 bg-mh-slate-950 p-1.5 shadow-2xl', menuPos)}
          data-support-menu="ink"
        >
          <div className="flex items-center justify-between border-b border-mh-slate-800 px-1.5 pb-1 text-[9px] font-bold uppercase tracking-wider text-mh-slate-400">
            <span>{t('Slot')}{' '}{slot}{t(': ink')}</span>
            {filled && <span className="normal-case text-mh-gold-400">{points}{' '}{t('pts')}</span>}
          </div>
          <div className="grid grid-cols-2 gap-0.5 pt-1">
            {inks.map((i) => {
              const c = getInkConfig(i);
              const on = i === ink;
              const anyFits = optionsFor(i).some((p) => fits(p));
              return (
                <button
                  key={i}
                  type="button"
                  disabled={!anyFits}
                  onClick={() => pickInk(i)}
                  data-support-ink={i}
                  title={anyFits ? t(c.name) : t('No {shortName} card fits: point limit ({VISAGE_POINT_CAP}) exceeded', { shortName: c.shortName, VISAGE_POINT_CAP })}
                  className={cn(
                    'flex items-center gap-1.5 rounded-lg px-1.5 py-1 text-left text-[11px] font-bold transition-colors disabled:opacity-35',
                    on ? 'bg-mh-slate-800 text-white ring-1 ring-mh-gold-400' : 'text-mh-slate-300 hover:bg-mh-slate-800/80 hover:text-white',
                  )}
                >
                  <span className={cn('flex h-4 w-4 shrink-0 items-center justify-center rounded-full', c.dotColor)}>
                    <InkIconComponent iconName={c.iconName} size={10} />
                  </span>
                  <span className="truncate">{t(c.shortName)}</span>
                </button>
              );
            })}
          </div>
          {filled && onClear && (
            <button
              type="button"
              onClick={() => {
                onClear();
                setMenu(null);
              }}
              className="mt-1 flex w-full items-center justify-center gap-1 rounded-lg border-t border-mh-slate-800 pt-1.5 text-[10px] font-bold text-red-300 hover:text-red-200"
            >
              <X size={11} />{' '}{t('Clear slot')}
            </button>
          )}
        </div>
      )}

      {/* Points menu */}
      {menu === 'points' && ink && (
        <div
          className={cn('absolute top-full z-50 mt-1 rounded-xl border border-mh-gold-500/40 bg-mh-slate-950 p-1.5 shadow-2xl', menuPos)}
          data-support-menu="points"
        >
          <div className="px-1 pb-1 text-[9px] font-bold uppercase tracking-wider text-mh-slate-400 whitespace-nowrap">
            {t('Slot')}{' '}{slot}{t(': points')}
          </div>
          <div className="flex gap-1">
            {optionsFor(ink).map((p) => {
              const ok = fits(p);
              return (
                <button
                  key={p}
                  type="button"
                  disabled={!ok}
                  onClick={() => {
                    onChange(ink, p);
                    setMenu(null);
                  }}
                  data-support-points={p}
                  title={ok ? t('Any {p}-point {value} card', { p, value: cfg?.name ?? '' }) : t('Exceeds {VISAGE_POINT_CAP} points', { VISAGE_POINT_CAP })}
                  className={cn(
                    'h-8 w-8 rounded-lg border font-display text-sm font-black tabular-nums transition-colors disabled:opacity-35',
                    p === points ? 'border-mh-gold-400 bg-mh-gold-500/20 text-mh-gold-200' : 'border-mh-slate-600 bg-mh-slate-800 text-white hover:border-mh-gold-400',
                  )}
                >
                  {p}
                </button>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
}
