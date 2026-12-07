// ─────────────────────────────────────────────────────────────
// Visage Album Collection Lv 25 — at level 25 of the in-game Visage Album the hunter
// can unlock any Superior card from a Visage Box. Once they confirm they've reached
// it, one Superior copy of every card (each ink version) is added to their collection:
// cards not owned or below Superior become Superior ×1, Superior cards get +1 copy.
//
// The claim is remembered (profiles.visage_album_lv25_at, or this browser for guests)
// so the copies are not added twice.
// ─────────────────────────────────────────────────────────────
import { useMemo, useState } from 'react';
import { createPortal } from 'react-dom';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { BookOpenCheck, CheckCircle2, Loader2, X } from 'lucide-react';
import { supabase } from '../../lib/supabase';
import { useAuthStore } from '../../store/authStore';
import type { DBVisage } from '../../data/schemas/visage';
import type { CardCollectionEntry, SuperiorCopiesResult } from '../../hooks/useVisageSets';
import { cn } from '../../lib/utils';

export const VISAGE_ALBUM_REWARD_LEVEL = 25;
const GUEST_KEY = 'visage-album-lv25-at';
const CLAIM_QUERY_KEY = 'visage-album-lv25';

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

function readGuestClaim(): string | null {
  try {
    return localStorage.getItem(GUEST_KEY);
  } catch {
    return null;
  }
}

/** When the hunter claimed the Lv 25 reward (null = not yet). */
function useAlbumRewardClaim() {
  const user = useAuthStore((s) => s.user);
  const qc = useQueryClient();
  const { data: claimedAt = null, isLoading } = useQuery({
    queryKey: [CLAIM_QUERY_KEY, user?.id ?? 'guest'],
    queryFn: async () => {
      if (!user) return readGuestClaim();
      // Read on its own so the profile still loads if this column isn't there yet
      const { data, error } = await supabase
        .from('profiles')
        .select('visage_album_lv25_at')
        .eq('id', user.id)
        .maybeSingle();
      if (error) {
        console.warn('visage_album_lv25_at query error:', error);
        return null;
      }
      return (data?.visage_album_lv25_at as string | null) ?? null;
    },
    staleTime: 1000 * 60 * 5,
  });

  const markClaimed = async () => {
    const now = new Date().toISOString();
    if (!user) {
      try {
        localStorage.setItem(GUEST_KEY, now);
      } catch {
        /* storage full / blocked: the cards are still added */
      }
    } else {
      const { error } = await supabase.from('profiles').update({ visage_album_lv25_at: now }).eq('id', user.id);
      if (error) console.warn('Could not save the Visage Album reward claim:', error);
    }
    qc.setQueryData([CLAIM_QUERY_KEY, user?.id ?? 'guest'], now);
  };

  return { claimedAt, isLoading, markClaimed };
}

export default function VisageAlbumReward({
  cards,
  collectionMap,
  addSuperiorCopies,
  className,
}: {
  /** The cards shown in the collection */
  cards: DBVisage[];
  collectionMap: Record<string, CardCollectionEntry>;
  addSuperiorCopies: (slots: Array<{ visageId: string; inkType: string }>) => Promise<SuperiorCopiesResult>;
  className?: string;
}) {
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
      <button
        type="button"
        onClick={() => setOpen(true)}
        disabled={isLoading}
        className={cn(
          'btn-mho-panel shrink-0 !px-2.5 sm:!px-3 !py-1.5 !text-xs flex items-center gap-1.5 font-bold',
          claimed && 'text-emerald-300',
          className,
        )}
        title={claimed ? `Visage Album Lv ${VISAGE_ALBUM_REWARD_LEVEL} reward added on ${claimedDate}` : `Reached Visage Album Collection level ${VISAGE_ALBUM_REWARD_LEVEL}? Add a Superior copy of every card`}
        aria-label={`Visage Album Lv ${VISAGE_ALBUM_REWARD_LEVEL} reward`}
      >
        {claimed ? <CheckCircle2 size={14} className="text-emerald-400" /> : <BookOpenCheck size={14} className="text-[#FFD700]" />}
        <span className="hidden sm:inline">Album Lv {VISAGE_ALBUM_REWARD_LEVEL}</span>
      </button>

      {open && createPortal(
        <div className="fixed inset-0 z-[120] flex items-center justify-center p-4">
          <div className="fixed inset-0 bg-black/80 backdrop-blur-sm" onClick={close} />
          <div
            role="dialog"
            aria-modal="true"
            aria-label={`Visage Album Collection level ${VISAGE_ALBUM_REWARD_LEVEL}`}
            className="mho-panel-deep relative w-full max-w-md space-y-4 p-5 text-white shadow-2xl"
          >
            <div className="flex items-start gap-3">
              <BookOpenCheck size={22} className="mt-0.5 shrink-0 text-[#FFD700]" />
              <div className="min-w-0 flex-1">
                <h2 className="font-display text-base font-bold">Visage Album Collection · Lv {VISAGE_ALBUM_REWARD_LEVEL}</h2>
                <p className="mt-1 text-xs text-[var(--text-secondary)]">
                  At level {VISAGE_ALBUM_REWARD_LEVEL} of the in-game Visage Album you can unlock any Superior card from a Visage Box.
                </p>
              </div>
              <button type="button" onClick={close} disabled={busy} className="text-[var(--text-secondary)] hover:text-white" title="Close">
                <X size={16} />
              </button>
            </div>

            {done ? (
              <div className="space-y-3">
                <div className="flex items-start gap-2 rounded-lg border border-emerald-500/30 bg-emerald-500/10 p-3 text-xs text-emerald-200">
                  <CheckCircle2 size={16} className="mt-0.5 shrink-0 text-emerald-400" />
                  <p>
                    Added to your collection: <strong>{done.newSuperior}</strong> card{done.newSuperior === 1 ? '' : 's'} now Superior
                    {done.extraCopies > 0 && <>, and <strong>{done.extraCopies}</strong> Superior card{done.extraCopies === 1 ? '' : 's'} got an extra copy</>}.
                  </p>
                </div>
                <button type="button" onClick={close} className="btn-mho-gold w-full !py-2 !text-xs font-bold">Done</button>
              </div>
            ) : claimed ? (
              <div className="space-y-3">
                <p className="rounded-lg border border-emerald-500/30 bg-emerald-500/10 p-3 text-xs text-emerald-200">
                  You confirmed level {VISAGE_ALBUM_REWARD_LEVEL} on <strong>{claimedDate}</strong> and a Superior copy of every card was added then.
                  Change any single card from its rarity menu.
                </p>
                <button type="button" onClick={close} className="btn-mho-panel w-full !py-2 !text-xs font-bold">Close</button>
              </div>
            ) : (
              <div className="space-y-3">
                <div className="rounded-lg border border-[var(--border-subtle)] bg-black/30 p-3 text-xs space-y-1">
                  <p className="text-mh-slate-200">This adds one Superior copy of every card ({slots.length} card and ink versions):</p>
                  <ul className="list-disc space-y-0.5 pl-4 text-[var(--text-secondary)]">
                    <li><strong className="text-amber-300">{preview.newSuperior}</strong> not owned or below Superior → Superior ×1</li>
                    <li><strong className="text-amber-300">{preview.extraCopies}</strong> already Superior → +1 copy (up to 5+)</li>
                  </ul>
                </div>
                <label className="flex cursor-pointer items-start gap-2 text-xs text-mh-slate-200">
                  <input
                    type="checkbox"
                    checked={confirmed}
                    onChange={(e) => setConfirmed(e.target.checked)}
                    className="mt-0.5 accent-[#FFD700]"
                  />
                  <span>I have reached level {VISAGE_ALBUM_REWARD_LEVEL} in the Visage Album Collection.</span>
                </label>
                {error && <p className="rounded-md border border-red-500/30 bg-red-500/10 px-2 py-1 text-[11px] text-red-200">{error}</p>}
                <div className="flex gap-2">
                  <button type="button" onClick={close} disabled={busy} className="btn-mho-panel flex-1 !py-2 !text-xs font-bold">Cancel</button>
                  <button
                    type="button"
                    onClick={claim}
                    disabled={!confirmed || busy || slots.length === 0}
                    className="btn-mho-gold flex flex-1 items-center justify-center gap-1.5 !py-2 !text-xs font-bold disabled:opacity-50"
                  >
                    {busy && <Loader2 size={13} className="animate-spin" />}
                    Add Superior cards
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
