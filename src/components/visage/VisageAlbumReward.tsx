// ─────────────────────────────────────────────────────────────
// Visage Album Collection Lv 25 — at level 25 of the in-game Visage Album the hunter
// can unlock any Superior card from a Visage Box. Once they confirm they've reached
// it, one Superior copy of every card (each ink version) is added to their collection:
// cards not owned or below Superior become Superior ×1, Superior cards get +1 copy.
//
// The claim is remembered (useAlbumRewardClaim: profiles.visage_album_lv25_at, or this
// browser for guests) so the copies are not added twice, and the Road to Album Lv25
// page then leaves the Gallery bar and menus.
// ─────────────────────────────────────────────────────────────
import { useMemo, useState, type ReactNode } from 'react';
import { createPortal } from 'react-dom';
import { BookOpenCheck, CheckCircle2, Loader2, X } from 'lucide-react';
import { useAlbumRewardClaim } from '../../hooks/useAlbumRewardClaim';
import type { DBVisage } from '../../data/schemas/visage';
import type { CardCollectionEntry, SuperiorCopiesResult } from '../../hooks/useVisageSets';
import { cn } from '../../lib/utils';
import { useT } from '../../i18n/useT';

export const VISAGE_ALBUM_REWARD_LEVEL = 25;
const normInk = (ink: string) => (ink === 'fire' ? 'flames' : ink).toLowerCase();

/** Every card + ink version the reward covers: active, in-game cards. */
export function albumRewardSlots(cards: DBVisage[]) {
  const slots: Array<{ visageId: string; inkType: string }> = [];
  for (const card of cards) {
    if (!card.is_active || card.status === 'not_in_game') continue;
    const inks = card.ink_types.length ? [...new Set(card.ink_types.map(normInk))] : ['flames'];
    for (const ink of inks) slots.push({ visageId: card.id, inkType: ink });
  }
  return slots;
}

export default function VisageAlbumReward({
  cards,
  collectionMap,
  addSuperiorCopies,
  className,
  trigger,
}: {
  /** Draw your own button in place of the "Album Lv 25" one */
  trigger?: (args: { open: () => void; claimed: boolean; claimedDate: string | null; isLoading: boolean }) => ReactNode;
  /** The cards shown in the collection */
  cards: DBVisage[];
  collectionMap: Record<string, CardCollectionEntry>;
  addSuperiorCopies: (slots: Array<{ visageId: string; inkType: string }>) => Promise<SuperiorCopiesResult>;
  className?: string;
}) {
  const t = useT();
  const { claimedAt, isLoading, markClaimed } = useAlbumRewardClaim();
  const [open, setOpen] = useState(false);
  const [confirmed, setConfirmed] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [done, setDone] = useState<SuperiorCopiesResult | null>(null);

  const slots = useMemo(() => albumRewardSlots(cards), [cards]);
  const preview = useMemo(() => {
    let newSuperior = 0;
    let extraCopies = 0;
    for (const s of slots) {
      if (collectionMap[`${s.visageId}:${s.inkType}`]?.rarity === 'superior') extraCopies += 1;
      else newSuperior += 1;
    }
    return { newSuperior, extraCopies };
  }, [slots, collectionMap]);

  const claimed = Boolean(claimedAt);
  const claimedDate = claimedAt ? new Date(claimedAt).toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' }) : null;

  const close = () => {
    if (busy) return;
    setOpen(false);
    setConfirmed(false);
    setError(null);
    setDone(null);
  };

  const claim = async () => {
    if (!confirmed || busy || claimed) return;
    setBusy(true);
    setError(null);
    try {
      const res = await addSuperiorCopies(slots);
      await markClaimed();
      setDone(res);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not add the cards. Please try again.');
    } finally {
      setBusy(false);
    }
  };

  return (
    <>
      {trigger ? trigger({ open: () => setOpen(true), claimed, claimedDate, isLoading }) : (
      <button
        type="button"
        onClick={() => setOpen(true)}
        disabled={isLoading}
        className={cn(
          'btn-mho-panel shrink-0 !px-2.5 sm:!px-3 !py-1.5 !text-xs flex items-center gap-1.5 font-bold',
          claimed && 'text-emerald-300',
          className,
        )}
        title={claimed ? t('Visage Album Lv {VISAGE_ALBUM_REWARD_LEVEL} reward added on {claimedDate}', { VISAGE_ALBUM_REWARD_LEVEL, claimedDate }) : t('Reached Visage Album Collection level {VISAGE_ALBUM_REWARD_LEVEL}? Add a Superior copy of every card', { VISAGE_ALBUM_REWARD_LEVEL })}
        aria-label={t('Visage Album Lv {VISAGE_ALBUM_REWARD_LEVEL} reward', { VISAGE_ALBUM_REWARD_LEVEL })}
      >
        {claimed ? <CheckCircle2 size={14} className="text-emerald-400" /> : <BookOpenCheck size={14} className="text-[#FFD700]" />}
        <span className="hidden sm:inline">{t('Album Lv')}{' '}{VISAGE_ALBUM_REWARD_LEVEL}</span>
      </button>
      )}

      {open && createPortal(
        <div className="fixed inset-0 z-[120] flex items-center justify-center p-4">
          <div className="fixed inset-0 bg-black/80 backdrop-blur-sm" onClick={close} />
          <div
            role="dialog"
            aria-modal="true"
            aria-label={t('Visage Album Collection level {VISAGE_ALBUM_REWARD_LEVEL}', { VISAGE_ALBUM_REWARD_LEVEL })}
            className="mho-panel-deep relative w-full max-w-md space-y-4 p-5 text-white shadow-2xl"
          >
            <div className="flex items-start gap-3">
              <BookOpenCheck size={22} className="mt-0.5 shrink-0 text-[#FFD700]" />
              <div className="min-w-0 flex-1">
                <h2 className="font-display text-base font-bold">{t('Visage Album Collection · Lv')}{' '}{VISAGE_ALBUM_REWARD_LEVEL}</h2>
                <p className="mt-1 text-xs text-[var(--text-secondary)]">
                  {t('At level')}{' '}{VISAGE_ALBUM_REWARD_LEVEL}{' '}{t('of the in-game Visage Album you can unlock any Superior card from a Visage Box.')}
                </p>
              </div>
              <button type="button" onClick={close} disabled={busy} className="text-[var(--text-secondary)] hover:text-white" title={t('Close')}>
                <X size={16} />
              </button>
            </div>

            {done ? (
              <div className="space-y-3">
                <div className="flex items-start gap-2 rounded-lg border border-emerald-500/30 bg-emerald-500/10 p-3 text-xs text-emerald-200">
                  <CheckCircle2 size={16} className="mt-0.5 shrink-0 text-emerald-400" />
                  <p>
                    {t('Added to your collection:')}{' '}<strong>{done.newSuperior}</strong>{' '}{t('card')}{done.newSuperior === 1 ? '' : 's'}{' '}{t('now Superior')}
                    {done.extraCopies > 0 && <>{t(', and')}{' '}<strong>{done.extraCopies}</strong>{' '}{t('Superior card')}{done.extraCopies === 1 ? '' : 's'}{' '}{t('got an extra copy')}</>}.
                  </p>
                </div>
                <button type="button" onClick={close} className="btn-mho-gold w-full !py-2 !text-xs font-bold">{t('Done')}</button>
              </div>
            ) : claimed ? (
              <div className="space-y-3">
                <p className="rounded-lg border border-emerald-500/30 bg-emerald-500/10 p-3 text-xs text-emerald-200">
                  {t('You confirmed level')}{' '}{VISAGE_ALBUM_REWARD_LEVEL}{' '}{t('on')}{' '}<strong>{t(claimedDate)}</strong>{' '}{t('and a Superior copy of every card was added then. Change any single card from its rarity menu.')}
                </p>
                <button type="button" onClick={close} className="btn-mho-panel w-full !py-2 !text-xs font-bold">{t('Close')}</button>
              </div>
            ) : (
              <div className="space-y-3">
                <div className="rounded-lg border border-[var(--border-subtle)] bg-black/30 p-3 text-xs space-y-1">
                  <p className="text-mh-slate-200">{t('This adds one Superior copy of every card (')}{slots.length}{' '}{t('card and ink versions):')}</p>
                  <ul className="list-disc space-y-0.5 pl-4 text-[var(--text-secondary)]">
                    <li><strong className="text-amber-300">{preview.newSuperior}</strong>{' '}{t('not owned or below Superior → Superior ×1')}</li>
                    <li><strong className="text-amber-300">{preview.extraCopies}</strong>{' '}{t('already Superior → +1 copy (up to 5+)')}</li>
                  </ul>
                </div>
                <label className="flex cursor-pointer items-start gap-2 text-xs text-mh-slate-200">
                  <input
                    type="checkbox"
                    checked={confirmed}
                    onChange={(e) => setConfirmed(e.target.checked)}
                    className="mt-0.5 accent-[#FFD700]"
                  />
                  <span>{t('I have reached level')}{' '}{VISAGE_ALBUM_REWARD_LEVEL}{' '}{t('in the Visage Album Collection.')}</span>
                </label>
                {error && <p className="rounded-md border border-red-500/30 bg-red-500/10 px-2 py-1 text-[11px] text-red-200">{t(error)}</p>}
                <div className="flex gap-2">
                  <button type="button" onClick={close} disabled={busy} className="btn-mho-panel flex-1 !py-2 !text-xs font-bold">{t('Cancel')}</button>
                  <button
                    type="button"
                    onClick={claim}
                    disabled={!confirmed || busy || slots.length === 0}
                    className="btn-mho-gold flex flex-1 items-center justify-center gap-1.5 !py-2 !text-xs font-bold disabled:opacity-50"
                  >
                    {busy && <Loader2 size={13} className="animate-spin" />}
                    {t('Add Superior cards')}
                  </button>
                </div>
              </div>
            )}
          </div>
        </div>,
        document.body,
      )}
    </>
  );
}
