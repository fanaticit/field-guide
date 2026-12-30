// ─────────────────────────────────────────────────────────────
// ActiveSetControl — on Build Set: make this set its adventurer's ACTIVE set
// (or a plan again). A My Cards copy can only be in one active set, so:
//   • copies this set uses that are in another adventurer's active set: a warning,
//     with "Make it active without them" or "Save and go to <that> set" (to free
//     them there first);
//   • the adventurer's current active set becomes a plan.
// ─────────────────────────────────────────────────────────────
import { useState } from 'react';
import { createPortal } from 'react-dom';
import { AlertTriangle, ArrowRight, Loader2, Star, X } from 'lucide-react';
import { useSetActiveVisageBuild, type MyVisageBuild, type SavedVisageCardRow } from '../../hooks/useMyVisageCards';
import { activeClashes, activeSetLabel, type ActiveAssignment, type ActiveClash } from '../../lib/visageActiveSets';
import { slotLabel, type VisageBuildSlot } from '../../lib/visageBuild';
import { cn } from '../../lib/utils';
import { useT } from '../../i18n/useT';

interface Props {
  buildId: string | null;
  /** This is a set of the hunter's own (not a Community set) */
  canBeActive: boolean;
  adventurerId: string | null;
  adventurerName: (id: string) => string | null;
  matchedCardIds: Record<string, string>;
  myBuilds: MyVisageBuild[];
  assignments: Map<string, ActiveAssignment>;
  myCardsById: Map<string, SavedVisageCardRow>;
  cardName: (visageId: string) => string;
  /** Save the set as it is now (null: couldn't, e.g. no title); returns its id */
  saveSet: () => Promise<string | null>;
  /** Take these slots' My Cards copies out of the set */
  dropSlots: (slots: string[]) => void;
  openSet: (buildId: string) => void;
  onDone: (message: string) => void;
}

export default function ActiveSetControl({
  buildId,
  canBeActive,
  adventurerId,
  adventurerName,
  matchedCardIds,
  myBuilds,
  assignments,
  myCardsById,
  cardName,
  saveSet,
  dropSlots,
  openSet,
  onDone,
}: Props) {
  const t = useT();
  const setActive = useSetActiveVisageBuild();
  const [dialog, setDialog] = useState<{ clashes: ActiveClash[]; replacing: MyVisageBuild | null } | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const isActive = Boolean(buildId && myBuilds.find((b) => b.id === buildId)?.is_active);
  const advName = adventurerId ? adventurerName(adventurerId) ?? 'this adventurer' : null;
  const disabledReason = !canBeActive
    ? 'Copy this set into My Sets to make it an active set'
    : !adventurerId
      ? 'Pick the adventurer this set is for first'
      : null;

  const activate = async (drop: string[]) => {
    setBusy(true);
    setError(null);
    try {
      if (drop.length) dropSlots(drop);
      const id = await saveSet();
      if (!id) return;
      await setActive.mutateAsync({ buildId: id, active: true });
      setDialog(null);
      onDone(`This is now ${advName}’s active set.${drop.length ? ` ${drop.length} card${drop.length === 1 ? ' was' : 's were'} left out.` : ''}`);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Couldn’t make it the active set.');
    } finally {
      setBusy(false);
    }
  };

  const onClick = async () => {
    if (disabledReason || busy) return;
    if (isActive && buildId) {
      setBusy(true);
      try {
        await setActive.mutateAsync({ buildId, active: false });
        onDone(`Not ${advName}’s active set any more: it’s a plan, and its cards are free for other active sets.`);
      } catch (err) {
        onDone(err instanceof Error ? err.message : 'Couldn’t change it.');
      } finally {
        setBusy(false);
      }
      return;
    }
    const clashes = activeClashes(matchedCardIds, buildId, assignments);
    const replacing = myBuilds.find((b) => b.is_active && b.target_adventurer_id === adventurerId && b.id !== buildId) ?? null;
    if (clashes.length || replacing) {
      setError(null);
      setDialog({ clashes, replacing });
      return;
    }
    await activate([]);
  };

  // The other active sets the clashing copies are in
  const otherSets = dialog ? [...new Map(dialog.clashes.map((c) => [c.other.buildId, c.other])).values()] : [];

  return (
    <>
      <button
        type="button"
        onClick={() => void onClick()}
        disabled={Boolean(disabledReason) || busy}
        aria-pressed={isActive}
        title={
          t(disabledReason ??
          (isActive
            ? t('{advName}’s active set: its My Cards copies can’t be used in another active set. Tap to make it a plan again.', { advName })
            : t('Make this {advName}’s active set: the cards you assign here are kept for {advName2}', { advName, advName2: advName })))
        }
        className={cn(
          'inline-flex shrink-0 items-center gap-1.5 whitespace-nowrap rounded-lg border px-2 py-1 text-[11px] font-bold transition-all',
          isActive
            ? 'border-emerald-400/70 bg-emerald-500/20 text-emerald-200'
            : 'border-white/15 bg-black/30 text-mh-slate-300 hover:border-emerald-400/50 hover:text-white',
          (disabledReason || busy) && 'cursor-not-allowed opacity-50',
        )}
        data-active-set={isActive ? 'true' : 'false'}
      >
        {busy ? <Loader2 size={12} className="animate-spin" /> : <Star size={12} className={cn(isActive && 'fill-current')} />}
        <span className="sm:hidden">{isActive ? 'Active' : t('Make active')}</span>
        <span className="hidden sm:inline">{isActive ? t('Active for {advName}', { advName }) : advName ? t('Make active for {advName}', { advName }) : t('Make active')}</span>
      </button>

      {dialog &&
        createPortal(
          <div className="fixed inset-0 z-[140] flex items-center justify-center p-4" role="dialog" aria-modal="true" aria-labelledby="active-set-title" data-active-set-dialog="">
            <div className="fixed inset-0 bg-black/75 backdrop-blur-sm" onClick={busy ? undefined : () => setDialog(null)} />
            <div className="mho-panel relative w-full max-w-md space-y-3 rounded-2xl border border-emerald-400/40 p-4 text-white">
              <div className="flex items-start gap-2">
                <h2 id="active-set-title" className="flex-1 font-display text-sm font-bold text-emerald-200">
                  {t('Make this')}{' '}{t(advName)}{t('’s active set?')}
                </h2>
                <button type="button" onClick={() => setDialog(null)} disabled={busy} className="text-mh-slate-400 hover:text-white" aria-label={t('Close')}>
                  <X size={16} />
                </button>
              </div>

              {dialog.replacing && (
                <p className="text-xs leading-relaxed text-mh-slate-300">
                  “{t(dialog.replacing.title)}{t('” is')}{' '}{t(advName)}{t('’s active set now. It becomes a plan, and its cards are free again.')}
                </p>
              )}

              {dialog.clashes.length > 0 && (
                <div className="space-y-2 rounded-xl border border-amber-500/40 bg-amber-500/10 p-3 text-xs text-amber-100" data-active-set-clashes={dialog.clashes.length}>
                  <p className="flex items-start gap-1.5 font-semibold">
                    <AlertTriangle size={14} className="mt-0.5 shrink-0 text-amber-400" />
                    {dialog.clashes.length === 1 ? t('This card is') : t('{count} of these cards are', { count: dialog.clashes.length })}{' '}{t('in another active set. A card can only be in one active set.')}
                  </p>
                  <ul className="space-y-0.5 pl-5 text-[11px]">
                    {dialog.clashes.map((c) => {
                      const row = myCardsById.get(c.cardId);
                      return (
                        <li key={c.slot} className="list-disc">
                          <strong>{row ? t(cardName(row.visage_id)) : t('A card')}</strong>
                          {row ? ` (Lv ${row.level})` : ''}{' '}{t('in')}{' '}{t(slotLabel(slotKey(c.slot)))}{t(': in')}{' '}{t(activeSetLabel(c.other, adventurerName))}
                        </li>
                      );
                    })}
                  </ul>
                  <p className="text-[11px] text-amber-100/80">
                    {t('Make it active without them (those slots stay open), or save this set and go to the other set to take them out there first.')}
                  </p>
                </div>
              )}

              {error && <p className="rounded-md border border-red-500/30 bg-red-500/10 px-2 py-1 text-[11px] text-red-200">{t(error)}</p>}

              <div className="flex flex-col gap-2">
                <button
                  type="button"
                  disabled={busy}
                  onClick={() => void activate(dialog.clashes.map((c) => c.slot))}
                  className="btn-mho-gold flex items-center justify-center gap-1.5 !py-2 !text-xs font-bold disabled:opacity-50"
                  data-active-set-confirm=""
                >
                  {busy ? <Loader2 size={13} className="animate-spin" /> : <Star size={13} />}
                  {dialog.clashes.length ? t('Make it active without them') : t('Make it active')}
                </button>
                {otherSets.map((o) => (
                  <button
                    key={o.buildId}
                    type="button"
                    disabled={busy}
                    onClick={async () => {
                      setBusy(true);
                      setError(null);
                      try {
                        const id = await saveSet();
                        if (!id) return;
                        setDialog(null);
                        openSet(o.buildId);
                      } catch (err) {
                        setError(err instanceof Error ? err.message : 'Couldn’t save this set.');
                      } finally {
                        setBusy(false);
                      }
                    }}
                    className="btn-mho-panel flex items-center justify-center gap-1.5 !py-2 !text-xs font-bold"
                  >
                    {t('Save and go to')}{' '}{t(activeSetLabel(o, adventurerName))} <ArrowRight size={13} />
                  </button>
                ))}
                <button type="button" onClick={() => setDialog(null)} disabled={busy} className="text-[11px] font-semibold text-mh-slate-400 hover:text-white">
                  {t('Cancel')}
                </button>
              </div>
            </div>
          </div>,
          document.body,
        )}
    </>
  );
}

const slotKey = (s: string): VisageBuildSlot => (s === 'core' ? 'core' : (Number(s) as VisageBuildSlot));
