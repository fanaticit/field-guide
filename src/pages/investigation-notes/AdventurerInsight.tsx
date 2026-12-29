// ─────────────────────────────────────────────────────────────
// Adventurer insight controls: level pill + picker, modal level row and the
// ─────────────────────────────────────────────────────────────
import { useCallback, useEffect, useLayoutEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { Check, ChevronDown, Star } from 'lucide-react';
import {
  ADVENTURER_INSIGHT_LEVELS,
  ADVENTURER_MAX_INSIGHT,
} from '../../data/schemas/adventurer';
import { cn } from '../../lib/utils';
import { useT } from '../../i18n/useT';

const MAX_CLASSES =
  'bg-mh-gold-500 text-slate-950 border-mh-gold-300 shadow-sm shadow-mh-gold-500/30';
const LEVEL_CLASSES = 'bg-mh-slate-900/90 text-mh-slate-200 border-mh-slate-600';

/** Small "Lv 3" / "Max" pill. */
export function InsightPill({ level, className }: { level: number; className?: string }) {
  const t = useT();
  const isMax = level >= ADVENTURER_MAX_INSIGHT;
  return (
    <span
      className={cn(
        'inline-flex items-center gap-1 rounded-full border px-2 py-0.5 text-[10px] font-black leading-none whitespace-nowrap',
        isMax ? MAX_CLASSES : LEVEL_CLASSES,
        className,
      )}
    >
      <Star size={10} className={isMax ? 'fill-slate-950' : 'text-mh-gold-400'} />
      <span>{isMax ? t('Insight Max') : t('Insight Lv {level}', { level })}</span>
    </span>
  );
}

interface PickerProps {
  level: number;
  onChange: (level: number) => void;
  onOpenChange?: (open: boolean) => void;
}

/** Card / table control: pill that opens a 1-7 menu (7 = Max), portaled so overflow containers never clip it. */
export function InsightPicker({ level, onChange, onOpenChange }: PickerProps) {
  const t = useT();
  const [open, setOpen] = useState(false);
  const [pos, setPos] = useState<{ top: number; left: number; openDown: boolean } | null>(null);
  const triggerRef = useRef<HTMLButtonElement>(null);
  const menuRef = useRef<HTMLDivElement>(null);
  const isMax = level >= ADVENTURER_MAX_INSIGHT;

  const close = useCallback(() => {
    setOpen(false);
    onOpenChange?.(false);
  }, [onOpenChange]);

  const updatePos = useCallback(() => {
    const btn = triggerRef.current;
    if (!btn) return;
    const rect = btn.getBoundingClientRect();
    const menuWidth = 144; // w-36
    const menuHeight = 230;
    const openDown = rect.top < menuHeight + 12;
    const left = Math.max(8, Math.min(window.innerWidth - menuWidth - 8, rect.right - menuWidth));
    const top = openDown ? rect.bottom + 6 : rect.top - 6;
    setPos({ top, left, openDown });
  }, []);

  useLayoutEffect(() => {
    if (!open) return;
    updatePos();
  }, [open, updatePos]);

  useEffect(() => {
    if (!open) return;
    const onPointerDown = (e: MouseEvent) => {
      const target = e.target as Node;
      if (triggerRef.current?.contains(target) || menuRef.current?.contains(target)) return;
      close();
    };
    const onScrollOrResize = () => updatePos();
    document.addEventListener('mousedown', onPointerDown);
    window.addEventListener('scroll', onScrollOrResize, true);
    window.addEventListener('resize', onScrollOrResize);
    return () => {
      document.removeEventListener('mousedown', onPointerDown);
      window.removeEventListener('scroll', onScrollOrResize, true);
      window.removeEventListener('resize', onScrollOrResize);
    };
  }, [open, close, updatePos]);

  const handleToggle = () => {
    setOpen((v) => {
      const next = !v;
      onOpenChange?.(next);
      return next;
    });
  };

  return (
    <div className="relative inline-block" onClick={(e) => e.stopPropagation()}>
      <button
        ref={triggerRef}
        type="button"
        onClick={handleToggle}
        title={t('Set insight level')}
        className={cn(
          'flex h-6 items-center gap-1 rounded-full border px-2 text-[10px] font-black leading-none whitespace-nowrap transition-transform hover:scale-105 active:scale-95',
          isMax ? MAX_CLASSES : LEVEL_CLASSES,
        )}
      >
        <Star size={10} className={isMax ? 'fill-slate-950' : 'text-mh-gold-400'} />
        <span>{isMax ? 'Max' : t('Insight Lv {level}', { level })}</span>
        <ChevronDown size={10} />
      </button>

      {open && pos && createPortal(
        <div
          ref={menuRef}
          onClick={(e) => e.stopPropagation()}
          style={{
            position: 'fixed',
            top: pos.top,
            left: pos.left,
            transform: pos.openDown ? undefined : 'translateY(-100%)',
          }}
          className="z-[70] w-36 overflow-hidden rounded-xl border border-mh-slate-700 bg-mh-slate-950 p-1 shadow-2xl animate-in fade-in zoom-in-95 duration-100"
        >
          <p className="px-2 pb-1 pt-1 text-[10px] font-bold uppercase tracking-wider text-mh-slate-400 border-b border-mh-slate-800">
            {t('Insight Level')}
          </p>
          {[...ADVENTURER_INSIGHT_LEVELS].reverse().map((lvl) => (
            <button
              key={lvl}
              type="button"
              onClick={() => {
                onChange(lvl);
                close();
              }}
              className={cn(
                'flex w-full items-center justify-between rounded-lg px-2 py-1 text-xs font-semibold transition-colors mt-0.5',
                lvl === level
                  ? 'bg-mh-gold-500/20 text-mh-gold-300 font-bold'
                  : 'text-mh-slate-300 hover:bg-mh-slate-800 hover:text-white',
              )}
            >
              <span>{lvl === ADVENTURER_MAX_INSIGHT ? t('Max (7)') : t('Insight Lv {lvl}', { lvl })}</span>
              {lvl === level && <Check size={12} className="text-mh-gold-400" />}
            </button>
          ))}
        </div>,
        document.body,
      )}
    </div>
  );
}

/** Modal control: all seven levels laid out as toggle buttons. */
export function InsightRow({ level, onChange }: PickerProps) {
  const t = useT();
  return (
    <div className="grid grid-cols-7 gap-1">
      {ADVENTURER_INSIGHT_LEVELS.map((lvl) => {
        const isMaxBtn = lvl === ADVENTURER_MAX_INSIGHT;
        const reached = lvl <= level;
        return (
          <button
            key={lvl}
            type="button"
            onClick={() => onChange(lvl)}
            title={isMaxBtn ? t('Max insight') : t('Insight Lv {lvl}', { lvl })}
            className={cn(
              'rounded-lg border py-1.5 text-xs font-bold transition-all hover:scale-105 active:scale-95',
              reached
                ? isMaxBtn
                  ? MAX_CLASSES
                  : 'bg-mh-gold-500/25 border-mh-gold-500/60 text-mh-gold-200'
                : 'bg-mh-slate-800 border-mh-slate-700 text-mh-slate-400 hover:border-mh-gold-500/40 hover:text-white',
            )}
          >
            {isMaxBtn ? 'Max' : lvl}
          </button>
        );
      })}
    </div>
  );
}
