// ─────────────────────────────────────────────────────────────
// AssignMyCardSlotModal — Opened in Match My Cards mode when the
// hunter clicks a card from My Cards that doesn't unambiguously fit
// an unassigned slot (different Ink, different points, already filled,
// or multiple copies owned). Lets them assign it to any slot as a
// placeholder WITHOUT modifying the original Visage Set blueprint.
// ─────────────────────────────────────────────────────────────
import { useEffect, useState } from 'react';
import { AlertTriangle, Check, Lock, Sparkles, X } from 'lucide-react';
import {
  DEFAULT_VISAGE_RARITY,
  getInkConfig,
  type DBVisage,
} from '../../data/schemas/visage';
import type { SavedVisageCardRow } from '../../hooks/useMyVisageCards';
import { shortEffect } from '../../lib/visageCompare';
import { unlockedSlotsAt } from '../../lib/visageWeights';
import {
  VISAGE_BUILD_SLOTS,
  isSlotFilled,
  normalizeInk,
  slotInk,
  slotLabel,
  slotPoints,
  type VisageBuildSlot,
  type VisageLoadout,
  type VisageMatchedCardIds,
} from '../../lib/visageBuild';
import SupportSlotTile from './SupportSlotTile';
import { InkIconComponent } from '../../pages/investigation-notes/VisageCard';
import VisageIcon from '../visage/VisageIcon';
import VisageStatIcon from './VisageStatIcon';
import { cn } from '../../lib/utils';
import { useT } from '../../i18n/useT';

interface Props {
  open: boolean;
  card: DBVisage | null;
  ink: string | null;
  copies: SavedVisageCardRow[];
  loadout: VisageLoadout;
  assignedCardIds: VisageMatchedCardIds;
  myCardsById: Map<string, SavedVisageCardRow>;
  visagesById: Map<string, DBVisage>;
  onAssign: (slot: VisageBuildSlot, cardRowId: string) => void;
  onClose: () => void;
}

export default function AssignMyCardSlotModal({
  open,
  card,
  ink,
  copies,
  loadout,
  assignedCardIds,
  myCardsById,
  visagesById,
  onAssign,
  onClose,
}: Props) {
  const t = useT();
  const [selectedCopyId, setSelectedCopyId] = useState<string>('');

  useEffect(() => {
    if (open && copies.length > 0) {
      // Prefer a copy not currently assigned, otherwise highest level
      const assignedSet = new Set(Object.values(assignedCardIds).filter(Boolean));
      const preferred =
        copies.find((c) => !assignedSet.has(c.id)) ??
        [...copies].sort((a, b) => b.level - a.level)[0];
      setSelectedCopyId(preferred.id);
    }
  }, [open, copies, assignedCardIds]);

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open, onClose]);

  if (!open || !card || !ink || copies.length === 0) return null;

  const normInk = normalizeInk(ink) ?? ink;
  const cardInkCfg = getInkConfig(normInk);
  const chosenCopyId = copies.some((c) => c.id === selectedCopyId) ? selectedCopyId : copies[0].id;

  const matchesAnySlotCleanly = VISAGE_BUILD_SLOTS.some((slot) => {
    const bp = loadout[slot];
    if (!isSlotFilled(bp)) return false;
    const bpInk = slotInk(bp);
    if (slot === 'core') return bp.visage?.id === card.id && bpInk === normInk;
    return bpInk === normInk && slotPoints(bp) === card.points;
  });

  return (
    <div
      className="fixed inset-0 z-[125] flex items-center justify-center bg-black/75 backdrop-blur-sm p-3 sm:p-4 animate-in fade-in duration-150"
      onMouseDown={onClose}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-label={t('Assign card from My Cards to slot')}
        onMouseDown={(e) => e.stopPropagation()}
        className="w-full max-w-lg max-h-[90vh] overflow-y-auto rounded-2xl border border-mh-gold-500/40 bg-[#141824] p-4 sm:p-5 shadow-2xl space-y-4 text-white"
      >
        {/* Header */}
        <div className="flex items-start justify-between gap-3 border-b border-white/10 pb-3">
          <div className="flex items-center gap-2.5 min-w-0">
            <div className="relative w-11 h-11 shrink-0">
              <VisageIcon
                visage={card}
                rarity="superior"
                className="rounded-lg border border-amber-400/50"
              />
              <span className="absolute -top-1 -right-1 rounded bg-black/90 border border-amber-400/40 px-1 text-[9px] font-black text-amber-300">
                {card.points}
              </span>
            </div>
            <div className="min-w-0">
              <h3 className="font-display text-sm sm:text-base font-bold text-white truncate">
                {t('Assign')}{' '}{t(card.name)}{' '}{t('to Slot')}
              </h3>
              <div className="flex items-center gap-1.5 flex-wrap mt-0.5">
                <span
                  className={cn(
                    'inline-flex items-center gap-1 rounded px-1.5 py-0.2 text-[10px] font-bold border',
                    cardInkCfg.bg,
                    cardInkCfg.border,
                    cardInkCfg.text,
                  )}
                >
                  <InkIconComponent iconName={cardInkCfg.iconName} size={10} />
                  {t(cardInkCfg.shortName)}
                </span>
                <span className="text-[11px] font-mono text-amber-300 font-bold">
                  {card.points}{' '}{t('pt')}{card.points === 1 ? '' : 's'}
                </span>
                <span className="text-[11px] text-mh-slate-400">
                  · {copies.length} {copies.length === 1 ? 'copy' : 'copies'}{' '}{t('in My Cards')}
                </span>
              </div>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label={t('Close')}
            className="p-1 rounded-lg text-mh-slate-400 hover:text-white hover:bg-white/10 cursor-pointer shrink-0"
          >
            <X size={18} />
          </button>
        </div>

        {/* Mismatch / Placeholder Notice */}
        <div
          className={cn(
            'flex items-start gap-2 rounded-xl border p-2.5 text-xs leading-snug',
            matchesAnySlotCleanly
              ? 'border-sky-500/30 bg-sky-500/10 text-sky-100'
              : 'border-amber-500/40 bg-amber-500/10 text-amber-100',
          )}
        >
          {matchesAnySlotCleanly ? (
            <Sparkles size={14} className="text-sky-300 shrink-0 mt-0.5" />
          ) : (
            <AlertTriangle size={14} className="text-amber-300 shrink-0 mt-0.5" />
          )}
          <p>
            {matchesAnySlotCleanly ? (
              <>
                {t('Pick which slot to assign this card from')}{' '}<strong>{t('My Cards')}</strong>{t('. Your original set blueprint stays unchanged — close')}{' '}<strong>{t('Match My Cards')}</strong>{' '}{t('to edit the base set.')}
              </>
            ) : (
              <>
                {t('This card does not match the Ink or points cost of an open slot. Choose which slot you want to place it in as a')}{' '}<strong>{t('placeholder from My Cards')}</strong>{' '}{t('— it will be saved with your linked cards without changing the original set\'s placing. It stands in for the planned card: you can set a challenge to get the planned one from the Match My Cards panel.')}
              </>
            )}
          </p>
        </div>

        {/* Copy Selector (when the hunter owns multiple copies of this monster + ink in My Cards) */}
        {copies.length > 1 && (
          <div className="space-y-1.5">
            <span className="text-[10px] font-bold uppercase tracking-wider text-mh-slate-400 block">
              {t('1. Choose which copy from My Cards')}
            </span>
            <div className="space-y-1.5 max-h-40 overflow-y-auto pr-0.5">
              {copies.map((copy, idx) => {
                const selected = copy.id === chosenCopyId;
                const unlocked = unlockedSlotsAt(copy.level);
                const rolls = Array.isArray(copy.slots) ? copy.slots.slice(0, unlocked) : [];
                const base = Array.isArray(copy.base) ? copy.base : [];
                const assignedSlot = VISAGE_BUILD_SLOTS.find((s) => assignedCardIds[s] === copy.id);

                return (
                  <button
                    key={copy.id}
                    type="button"
                    onClick={() => setSelectedCopyId(copy.id)}
                    className={cn(
                      'w-full text-left rounded-xl border p-2 transition-all cursor-pointer space-y-1',
                      selected
                        ? 'border-mh-gold-400 bg-amber-500/15'
                        : 'border-white/10 bg-black/30 hover:border-white/25',
                    )}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <div className="flex items-center gap-1.5">
                        <span
                          className={cn(
                            'w-4 h-4 rounded-full border flex items-center justify-center shrink-0',
                            selected ? 'border-amber-400 bg-amber-400 text-black' : 'border-white/25',
                          )}
                        >
                          {selected && <Check size={10} strokeWidth={3} />}
                        </span>
                        <span className="text-xs font-bold text-white">{t('Copy #')}{idx + 1}</span>
                        <span className="rounded bg-black/50 border border-white/10 px-1.5 py-0.2 font-mono text-[10px] font-bold text-amber-200">
                          {t('Lv.')}{copy.level}
                        </span>
                        {copy.is_locked && <Lock size={11} className="text-amber-400" />}
                      </div>
                      {assignedSlot && (
                        <span className="rounded bg-emerald-500/15 border border-emerald-500/30 px-1.5 py-0.2 text-[9px] font-bold text-emerald-300">
                          {t('In')}{' '}{t(slotLabel(assignedSlot))}
                        </span>
                      )}
                    </div>
                    {(base.length > 0 || rolls.length > 0) && (
                      <div className="flex flex-wrap gap-1 pl-5">
                        {base.map((b, bi) => (
                          <span
                            key={`b-${bi}`}
                            className="inline-flex items-center gap-1 rounded border border-sky-400/30 bg-sky-500/10 px-1.5 py-0.2 text-[9px] text-sky-200"
                          >
                            <VisageStatIcon effect={b.effect} size={13} box={10} />
                            <span>
                              {t(shortEffect(b.effect))}
                              {b.tier ? ` T${b.tier}` : ''}
                            </span>
                          </span>
                        ))}
                        {rolls.map((r, ri) => (
                          <span
                            key={`r-${ri}`}
                            className="inline-flex items-center gap-1 rounded border border-white/10 bg-white/5 px-1.5 py-0.2 text-[9px] text-mh-slate-200"
                          >
                            <VisageStatIcon effect={r.effect} size={13} box={10} />
                            <span>
                              {t(shortEffect(r.effect))} +{r.value}
                              {/Damage$/i.test(r.effect) ? '%' : ''}
                            </span>
                          </span>
                        ))}
                      </div>
                    )}
                  </button>
                );
              })}
            </div>
          </div>
        )}

        {/* Slot Picker */}
        <div className="space-y-1.5">
          <span className="text-[10px] font-bold uppercase tracking-wider text-mh-slate-400 block">
            {copies.length > 1 ? t('2. Pick which slot to assign it to') : t('Pick which slot to assign it to')}
          </span>
          <div className="space-y-1.5">
            {VISAGE_BUILD_SLOTS.map((slot) => {
              const bp = loadout[slot];
              const bpVisage = bp.visage;
              const bpFilled = isSlotFilled(bp);
              const bpPts = slotPoints(bp);
              const bpInk = bpFilled ? slotInk(bp) : null;
              const bpInkCfg = bpInk ? getInkConfig(bpInk) : null;
              const isCore = slot === 'core';

              const curAssignedId = assignedCardIds[slot];
              const curAssignedRow = curAssignedId ? myCardsById.get(curAssignedId) : undefined;
              const curAssignedVisage = curAssignedRow ? visagesById.get(curAssignedRow.visage_id) : undefined;

              const sameInk = Boolean(bpInk && bpInk === normInk);
              const samePts = Boolean(bpFilled && bpPts === card.points);
              const isExactMatch = isCore
                ? Boolean(bpVisage && bpVisage.id === card.id && sameInk)
                : Boolean(bpFilled && sameInk && samePts);

              let statusText = 'Empty slot · Placeholder';
              let statusClass = 'border-white/15 bg-white/5 text-mh-slate-300';
              if (bpFilled) {
                if (isExactMatch) {
                  statusText = isCore ? 'Exact Core match' : 'Matches Ink & pts';
                  statusClass = 'border-emerald-400/40 bg-emerald-500/15 text-emerald-300';
                } else if (isCore) {
                  statusText = 'Core placeholder (different card)';
                  statusClass = 'border-amber-400/40 bg-amber-500/15 text-amber-200';
                } else if (sameInk && !samePts) {
                  statusText = `Same Ink · ${card.points}pt vs ${bpPts}pt`;
                  statusClass = 'border-sky-400/40 bg-sky-500/15 text-sky-200';
                } else if (!sameInk && samePts) {
                  statusText = `Placeholder · Different Ink`;
                  statusClass = 'border-amber-400/40 bg-amber-500/15 text-amber-200';
                } else {
                  statusText = `Placeholder · Different Ink & pts`;
                  statusClass = 'border-amber-400/40 bg-amber-500/15 text-amber-200';
                }
              }

              return (
                <button
                  key={slot}
                  type="button"
                  onClick={() => onAssign(slot, chosenCopyId)}
                  className={cn(
                    'w-full flex items-center gap-2.5 rounded-xl border p-2 text-left transition-all cursor-pointer',
                    isExactMatch
                      ? 'border-emerald-500/40 bg-emerald-500/10 hover:border-emerald-400'
                      : 'border-white/10 bg-black/35 hover:border-mh-gold-400/60 hover:bg-white/5',
                  )}
                >
                  {/* Blueprint icon */}
                  <div className="relative w-9 h-9 rounded-lg border border-white/15 bg-mh-slate-900 flex items-center justify-center shrink-0 overflow-hidden">
                    {bpVisage ? (
                      <>
                        <VisageIcon visage={bpVisage} rarity={DEFAULT_VISAGE_RARITY} />
                        <span className="absolute top-0 right-0 bg-black/85 px-1 text-[8px] font-black text-amber-300 leading-tight">
                          {bpVisage.points}
                        </span>
                      </>
                    ) : bpFilled && bpInk ? (
                      <SupportSlotTile ink={bpInk} points={bpPts} size="sm" className="rounded-lg" />
                    ) : (
                      <span className="text-[10px] text-mh-slate-600">—</span>
                    )}
                  </div>

                  {/* Slot info */}
                  <div className="min-w-0 flex-1 space-y-0.5">
                    <div className="flex items-center gap-1.5 flex-wrap">
                      <span
                        className={cn(
                          'text-[9px] font-black uppercase px-1.5 py-0.2 rounded',
                          isCore ? 'bg-amber-400 text-black' : 'bg-white/10 text-mh-slate-300',
                        )}
                      >
                        {t(slotLabel(slot))}
                      </span>
                      <span className="text-xs font-bold text-white truncate">
                        {bpVisage ? t(bpVisage.name) : bpFilled && bpInkCfg ? t('Any {bpPts}pt {shortName} card', { bpPts, shortName: bpInkCfg.shortName }) : t('Empty blueprint slot')}
                      </span>
                      {bpInkCfg && (
                        <span className={cn('inline-flex items-center gap-0.5 text-[10px] font-semibold', bpInkCfg.text)}>
                          <InkIconComponent iconName={bpInkCfg.iconName} size={10} />
                          <span>{t(bpInkCfg.shortName)}</span>
                        </span>
                      )}
                    </div>

                    <div className="flex items-center gap-1.5 flex-wrap">
                      <span className={cn('rounded border px-1.5 py-0.2 text-[9px] font-bold', statusClass)}>
                        {t(statusText)}
                      </span>
                      {curAssignedVisage && curAssignedRow && (
                        <span className="text-[10px] text-mh-slate-400 truncate">
                          {t('Currently:')}{' '}<strong className="text-mh-slate-200">{t(curAssignedVisage.name)}</strong>{' '}{t('(Lv.')}
                          {curAssignedRow.level})
                        </span>
                      )}
                    </div>
                  </div>

                  <span className="shrink-0 rounded-lg border border-mh-gold-400/50 bg-mh-gold-500/15 px-2 py-1 text-[10px] font-bold text-mh-gold-300">
                    {t('Place')}
                  </span>
                </button>
              );
            })}
          </div>
        </div>

        {/* Footer */}
        <div className="flex items-center justify-end pt-1 border-t border-white/10">
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg px-3 py-1.5 text-xs font-semibold text-mh-slate-400 hover:text-white cursor-pointer"
          >
            {t('Cancel')}
          </button>
        </div>
      </div>
    </div>
  );
}
