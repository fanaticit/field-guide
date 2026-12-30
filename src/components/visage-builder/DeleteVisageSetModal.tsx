// ─────────────────────────────────────────────────────────────
// DeleteVisageSetModal — Explicit irreversible confirmation when
// deleting a personal or community Visage Set.
// ─────────────────────────────────────────────────────────────
import { AlertTriangle, Loader2, Trash2, X } from 'lucide-react';
import type { VisageBuildRow } from '../../lib/visageBuild';
import { useT } from '../../i18n/useT';

interface Props {
  target: VisageBuildRow | null;
  hasSharedCommunityCopy?: boolean;
  deleting: boolean;
  error: string | null;
  onClose: () => void;
  onConfirm: () => void;
}

export default function DeleteVisageSetModal({
  target,
  hasSharedCommunityCopy = false,
  deleting,
  error,
  onClose,
  onConfirm,
}: Props) {
  const t = useT();
  if (!target) return null;

  const isCommunity = target.is_published;

  return (
    <div
      className="fixed inset-0 z-[120] flex items-center justify-center bg-black/75 backdrop-blur-sm p-4 animate-in fade-in duration-150"
      onClick={onClose}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="delete-visage-set-title"
        className="w-full max-w-md rounded-2xl border border-rose-500/40 bg-[#141824] p-5 shadow-2xl space-y-4"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-start justify-between gap-3">
          <div className="flex items-center gap-2.5">
            <div className="p-2 rounded-xl bg-rose-500/15 text-rose-400 border border-rose-500/35 shrink-0">
              <AlertTriangle size={18} />
            </div>
            <div>
              <h3 id="delete-visage-set-title" className="font-display text-base font-bold text-white">
                {isCommunity ? t('Delete Community Visage Set?') : t('Delete Personal Visage Set?')}
              </h3>
              <p className="text-xs text-rose-300 font-semibold">{t('This action is not reversible.')}</p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="text-mh-slate-500 hover:text-white transition-colors p-1 cursor-pointer"
            aria-label={t('Close')}
          >
            <X size={18} />
          </button>
        </div>

        <div className="rounded-xl border border-white/10 bg-black/35 p-3 space-y-2 text-xs text-mh-slate-200 leading-relaxed">
          <p>
            {t('You are about to permanently delete')}{' '}
            <span className="font-bold text-white">{t('“')}{t(target.title)}{t('”')}</span>.
          </p>

          {!isCommunity ? (
            <div className="rounded-lg border border-amber-500/30 bg-amber-500/10 p-2.5 text-[11px] text-amber-100 space-y-1">
              <p className="font-semibold text-amber-200">
                {t('This will only delete the set from your personal collection.')}
              </p>
              <p className="text-amber-100/90">
                {hasSharedCommunityCopy
                  ? t('You previously shared a copy of this set to the Community Collection — that shared community set will NOT be deleted and will stay available to other hunters.')
                  : t('If you previously shared a copy to the Community Collection, that community copy will NOT be deleted.')}
              </p>
            </div>
          ) : (
            <div className="rounded-lg border border-rose-500/30 bg-rose-500/10 p-2.5 text-[11px] text-rose-100">
              {t('This will permanently remove this shared set from the Community Collection. Any personal sets in your own collection will not be affected.')}
            </div>
          )}
        </div>

        {error && <p className="text-xs text-rose-400">{t(error)}</p>}

        <div className="flex items-center justify-end gap-2 pt-1">
          <button
            type="button"
            onClick={onClose}
            disabled={deleting}
            className="rounded-xl px-3.5 py-2 text-xs font-semibold text-mh-slate-300 hover:text-white transition-colors cursor-pointer"
          >
            {t('Cancel')}
          </button>
          <button
            type="button"
            disabled={deleting}
            onClick={onConfirm}
            className="flex items-center gap-1.5 rounded-xl bg-rose-600 hover:bg-rose-500 px-4 py-2 text-xs font-bold text-white disabled:opacity-50 transition-all cursor-pointer shadow-md"
          >
            {deleting ? <Loader2 size={14} className="animate-spin" /> : <Trash2 size={14} />}
            <span>{isCommunity ? t('Delete Community Set') : t('Delete Personal Set')}</span>
          </button>
        </div>
      </div>
    </div>
  );
}
