// ─────────────────────────────────────────────────────────────
// ShareVisageSetModal — Confirm title, notes, target adventurer,
// element & target attributes, run live Community duplicate checks
// (warn on same 5-card Ink+points combo, block exact duplicates,
// offer updating an existing same-title Community set owned by the
// user), and optionally remove the personal copy after sharing.
// ─────────────────────────────────────────────────────────────
import { useEffect, useMemo, useState } from 'react';
import {
  AlertTriangle,
  Ban,
  Globe,
  Info,
  Loader2,
  RefreshCw,
  Sparkles,
  Trash2,
  X,
} from 'lucide-react';
import type { DBVisage } from '../../data/schemas/visage';
import {
  checkCommunityShareDuplicate,
  stripVisageDescriptionMeta,
  type VisageBuildRow,
  type VisageLoadout,
  type VisageTargetWeights,
} from '../../lib/visageBuild';
import VisageLoadoutStrip from './VisageLoadoutStrip';
import VisageTargetPicker from './VisageTargetPicker';
import VisageTargetAttributesButton from './VisageTargetAttributesButton';
import { cn } from '../../lib/utils';
import { useT } from '../../i18n/useT';

export interface ShareVisageSetPayload {
  title: string;
  description: string;
  targetAdventurerId: string | null;
  targetElement: string | null;
  targetWeights: VisageTargetWeights | null;
  /** When set, update this existing Community build owned by the user instead of inserting a new copy. */
  updateCommunityId: string | null;
  /** When true, delete the user's personal set after the Community share/update succeeds. */
  removeFromPersonal: boolean;
}

interface Props {
  open: boolean;
  initialTitle: string;
  initialDescription: string;
  initialTargetAdventurerId?: string | null;
  initialTargetElement?: string | null;
  initialTargetWeights?: VisageTargetWeights | null;
  loadout: VisageLoadout;
  buildExceptions?: string[];
  /** All published Community builds (used for live duplicate / update / combination checks) */
  communityBuilds: VisageBuildRow[];
  visagesById: Map<string, DBVisage>;
  currentUserId?: string | null;
  alreadySharedCount?: number;
  /** True when sharing a saved personal set (enables the "Remove from My Sets after sharing" option) */
  canRemovePersonal?: boolean;
  sharing: boolean;
  error: string | null;
  onClose: () => void;
  onConfirm: (v: ShareVisageSetPayload) => void;
}

export default function ShareVisageSetModal({
  open,
  initialTitle,
  initialDescription,
  initialTargetAdventurerId = null,
  initialTargetElement = null,
  initialTargetWeights = null,
  loadout,
  buildExceptions = [],
  communityBuilds,
  visagesById,
  currentUserId = null,
  alreadySharedCount = 0,
  canRemovePersonal = true,
  sharing,
  error,
  onClose,
  onConfirm,
}: Props) {
  const t = useT();
  const [title, setTitle] = useState(initialTitle);
  const [description, setDescription] = useState(stripVisageDescriptionMeta(initialDescription));
  const [targetAdventurerId, setTargetAdventurerId] = useState<string | null>(initialTargetAdventurerId);
  const [targetElement, setTargetElement] = useState<string | null>(initialTargetElement);
  const [targetWeights, setTargetWeights] = useState<VisageTargetWeights | null>(initialTargetWeights);
  const [confirmUpdateExisting, setConfirmUpdateExisting] = useState(false);
  const [removeFromPersonal, setRemoveFromPersonal] = useState(false);

  useEffect(() => {
    if (open) {
      setTitle(initialTitle);
      setDescription(stripVisageDescriptionMeta(initialDescription));
      setTargetAdventurerId(initialTargetAdventurerId);
      setTargetElement(initialTargetElement);
      setTargetWeights(initialTargetWeights);
      setConfirmUpdateExisting(false);
      setRemoveFromPersonal(false);
    }
  }, [open, initialTitle, initialDescription, initialTargetAdventurerId, initialTargetElement, initialTargetWeights]);

  const dupCheck = useMemo(
    () =>
      checkCommunityShareDuplicate({
        title,
        description,
        targetAdventurerId,
        targetElement,
        targetWeights,
        loadout,
        buildExceptions,
        communityBuilds,
        visagesById,
        currentUserId,
      }),
    [
      title,
      description,
      targetAdventurerId,
      targetElement,
      targetWeights,
      loadout,
      buildExceptions,
      communityBuilds,
      visagesById,
      currentUserId,
    ],
  );

  // Reset update confirmation if the matched community set changes
  const updateTargetId = dupCheck.status === 'can_update_own' ? dupCheck.match?.id ?? null : null;
  useEffect(() => {
    setConfirmUpdateExisting(false);
  }, [updateTargetId]);

  if (!open) return null;

  const isBlockedDuplicate = dupCheck.status === 'exact_duplicate' || dupCheck.status === 'title_taken_other';
  const isUpdateCandidate = dupCheck.status === 'can_update_own' && Boolean(dupCheck.match);
  const canSubmit =
    Boolean(title.trim()) &&
    !sharing &&
    !isBlockedDuplicate &&
    (!isUpdateCandidate || confirmUpdateExisting);

  return (
    <div
      className="fixed inset-0 z-[110] flex items-center justify-center bg-black/75 backdrop-blur-sm p-4 animate-in fade-in duration-150"
      onClick={onClose}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="share-visage-set-title"
        className="w-full max-w-lg rounded-2xl border border-mh-gold-500/40 bg-[#141824] p-5 shadow-2xl space-y-4 max-h-[92vh] overflow-y-auto"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="flex items-start justify-between gap-3">
          <div className="flex items-center gap-2.5">
            <div className="p-2 rounded-xl bg-amber-500/15 text-amber-300 border border-amber-400/40 shrink-0">
              <Globe size={18} />
            </div>
            <div>
              <h3 id="share-visage-set-title" className="font-display text-lg font-bold text-white">
                {isUpdateCandidate && confirmUpdateExisting
                  ? t('Update Community Visage Set')
                  : t('Share Copy to Community')}
              </h3>
              <p className="text-xs text-mh-slate-400">
                {t('Publish a standalone copy for other hunters to browse, upvote, and copy.')}
              </p>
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

        {/* How separation works */}
        <div className="flex items-start gap-2.5 rounded-xl border border-sky-500/30 bg-sky-500/10 p-3 text-xs text-sky-100 leading-relaxed">
          <Info size={15} className="text-sky-300 shrink-0 mt-0.5" />
          <p>
            {t('Sharing creates a')}{' '}<span className="font-bold text-white">{t('separate copy')}</span>{' '}{t('in the Community Collection. Your personal set stays private unless you choose to remove it below.')}
          </p>
        </div>

        {alreadySharedCount > 0 && dupCheck.status === 'none' && (
          <div className="flex items-start gap-2 rounded-xl border border-emerald-500/30 bg-emerald-500/10 px-3 py-2 text-[11px] text-emerald-200">
            <Sparkles size={13} className="text-emerald-300 shrink-0 mt-0.5" />
            <span>
              {t('You already shared')}{' '}{alreadySharedCount === 1 ? t('a copy') : t('{alreadySharedCount} copies', { alreadySharedCount })}{' '}{t('of this set to the community. Sharing with a new title publishes a separate snapshot.')}
            </span>
          </div>
        )}

        {/* ── Duplicate Check Banners ── */}
        {dupCheck.status === 'exact_duplicate' && dupCheck.match && (
          <div className="flex items-start gap-2.5 rounded-xl border border-rose-500/50 bg-rose-500/15 px-3 py-2.5 text-xs text-rose-100 leading-relaxed">
            <Ban size={15} className="text-rose-400 shrink-0 mt-0.5" />
            <div>
              <p className="font-bold text-rose-200">{t('Duplicate Community Set — Cannot Share')}</p>
              <p className="mt-0.5 text-[11px] text-rose-100/90">
                {t('A Community Set with the exact same title (')}
                <span className="font-bold text-white">{t(dupCheck.match.title)}</span>{' '}{t('by')}{' '}
                {t(dupCheck.match.author?.username || 'Hunter')}{t('), notes, and target attributes already exists. Edit the title, notes, or target attributes to share an update or distinct version.')}
              </p>
            </div>
          </div>
        )}

        {dupCheck.status === 'title_taken_other' && dupCheck.match && (
          <div className="flex items-start gap-2.5 rounded-xl border border-rose-500/45 bg-rose-500/10 px-3 py-2.5 text-xs text-rose-100 leading-relaxed">
            <AlertTriangle size={15} className="text-rose-400 shrink-0 mt-0.5" />
            <div>
              <p className="font-bold text-rose-200">{t('Title Already Used in Community')}</p>
              <p className="mt-0.5 text-[11px] text-rose-100/90">
                {t('Another hunter (')}{t(dupCheck.match.author?.username || 'Hunter')}{t(') already published a Community Set named')}{' '}
                <span className="font-bold text-white">{t(dupCheck.match.title)}</span>{t('. Please give your set a different title so hunters can tell them apart.')}
              </p>
            </div>
          </div>
        )}

        {isUpdateCandidate && dupCheck.match && (
          <div className="rounded-xl border border-amber-400/50 bg-amber-500/10 p-3 space-y-2 text-xs text-amber-100 leading-relaxed">
            <div className="flex items-start gap-2">
              <RefreshCw size={15} className="text-amber-300 shrink-0 mt-0.5" />
              <div>
                <p className="font-bold text-amber-200">{t('Same Title Found in Your Community Sets')}</p>
                <p className="mt-0.5 text-[11px] text-amber-100/90">
                  {t('You already shared')}{' '}<span className="font-bold text-white">{t(dupCheck.match.title)}</span>{' '}{t('to the Community, and your')}{' '}
                  <span className="font-bold text-white">{t(dupCheck.changedFields.join(', '))}</span>{' '}
                  {dupCheck.changedFields.length === 1 ? 'has' : 'have'}{' '}{t('changed. Would you like to update your existing Community version, or change the title below to publish a separate set?')}
                </p>
              </div>
            </div>
            <label className="flex items-center gap-2 rounded-lg border border-amber-400/35 bg-black/35 px-2.5 py-2 cursor-pointer select-none">
              <input
                type="checkbox"
                checked={confirmUpdateExisting}
                onChange={(e) => setConfirmUpdateExisting(e.target.checked)}
                className="h-3.5 w-3.5 rounded accent-amber-400 cursor-pointer shrink-0"
              />
              <span className="text-xs font-bold text-white">
                {t('Yes, update my existing Community Set “')}{t(dupCheck.match.title)}{t('”')}
              </span>
            </label>
          </div>
        )}

        {dupCheck.status === 'combo_warning' && dupCheck.match && (
          <div className="flex items-start gap-2.5 rounded-xl border border-amber-500/45 bg-amber-500/10 px-3 py-2.5 text-xs text-amber-100 leading-relaxed">
            <AlertTriangle size={15} className="text-amber-300 shrink-0 mt-0.5" />
            <div>
              <p className="font-bold text-amber-200">{t('Same Card Combination Already Shared')}</p>
              <p className="mt-0.5 text-[11px] text-amber-100/90">
                {t('A Community Set with the same Core card and 5-card Ink & points combination already exists (')}
                <span className="font-bold text-white">{t(dupCheck.match.title)}</span>{' '}{t('by')}{' '}
                {t(dupCheck.match.author?.username || 'Hunter')}{t('). You can still share yours if you want to publish your own title, notes, or strategy.')}
              </p>
            </div>
          </div>
        )}

        {/* Loadout preview */}
        <div className="rounded-xl border border-white/10 bg-black/30 p-3">
          <VisageLoadoutStrip loadout={loadout} />
        </div>

        {/* Title, Target Adventurer/Element & Description */}
        <div className="space-y-3">
          <label className="block space-y-1">
            <span className="text-[11px] font-bold uppercase tracking-wider text-mh-slate-400">
              {t('Community Set Title')}
            </span>
            <input
              autoFocus
              value={title}
              maxLength={80}
              onChange={(e) => setTitle(e.target.value)}
              placeholder={t('e.g. Flames 4pc + Water 2pc')}
              className="w-full rounded-lg border border-mh-slate-700 bg-mh-slate-900 px-3 py-2 text-sm text-mh-slate-100 outline-none focus:border-mh-gold-500/60"
            />
          </label>

          <div className="space-y-1">
            <span className="text-[11px] font-bold uppercase tracking-wider text-mh-slate-400 block">
              {t('Target Adventurer, Element & Attributes (Optional)')}
            </span>
            <div className="flex flex-wrap items-center gap-1.5">
              <VisageTargetPicker
                adventurerId={targetAdventurerId}
                element={targetElement}
                onChangeAdventurer={(id, suggestedEl) => {
                  setTargetAdventurerId(id);
                  if (suggestedEl !== undefined) setTargetElement(suggestedEl);
                }}
                onChangeElement={setTargetElement}
              />
              <VisageTargetAttributesButton
                targetWeights={targetWeights}
                targetElement={targetElement}
                onChange={setTargetWeights}
              />
            </div>
          </div>

          <label className="block space-y-1">
            <span className="text-[11px] font-bold uppercase tracking-wider text-mh-slate-400">
              {t('Notes / Strategy (Optional)')}
            </span>
            <textarea
              value={description}
              rows={3}
              maxLength={1000}
              onChange={(e) => setDescription(e.target.value)}
              placeholder={t('When to use it, weapon pairings, alternatives…')}
              className="w-full rounded-lg border border-mh-slate-700 bg-mh-slate-900 px-3 py-2 text-sm text-mh-slate-100 outline-none focus:border-mh-gold-500/60 resize-none"
            />
          </label>
        </div>

        {/* Option to remove from personal collection after sharing */}
        {canRemovePersonal && (
          <label
            className={cn(
              'flex items-start gap-2.5 rounded-xl border p-3 cursor-pointer select-none transition-colors',
              removeFromPersonal
                ? 'border-rose-500/50 bg-rose-500/10'
                : 'border-white/10 bg-black/25 hover:border-white/25',
            )}
          >
            <input
              type="checkbox"
              checked={removeFromPersonal}
              onChange={(e) => setRemoveFromPersonal(e.target.checked)}
              className="mt-0.5 h-3.5 w-3.5 shrink-0 rounded accent-rose-400 cursor-pointer"
            />
            <div className="min-w-0 space-y-0.5">
              <div className="flex items-center gap-1.5 text-xs font-bold text-white">
                <Trash2 size={12} className={removeFromPersonal ? 'text-rose-400' : 'text-mh-slate-400'} />
                <span>{t('Remove from My Sets after sharing')}</span>
              </div>
              <p className="text-[11px] text-mh-slate-400 leading-snug">
                {t('Delete your private personal copy once the Community set is published. Leave unchecked to keep editing your personal version separately.')}
              </p>
            </div>
          </label>
        )}

        {error && <p className="text-xs text-red-400">{t(error)}</p>}

        {/* Actions */}
        <div className="flex items-center justify-end gap-2 pt-1">
          <button
            type="button"
            onClick={onClose}
            disabled={sharing}
            className="rounded-xl px-3.5 py-2 text-xs font-semibold text-mh-slate-400 hover:text-white transition-colors cursor-pointer"
          >
            {t('Cancel')}
          </button>
          <button
            type="button"
            disabled={!canSubmit}
            onClick={() =>
              onConfirm({
                title,
                description,
                targetAdventurerId,
                targetElement,
                targetWeights,
                updateCommunityId: isUpdateCandidate && confirmUpdateExisting ? dupCheck.match!.id : null,
                removeFromPersonal: canRemovePersonal && removeFromPersonal,
              })
            }
            className="flex items-center gap-1.5 rounded-xl bg-mh-gold-500 px-4 py-2 text-xs font-bold text-slate-950 hover:bg-mh-gold-400 disabled:opacity-40 disabled:cursor-not-allowed transition-all cursor-pointer shadow-md"
          >
            {sharing ? (
              <Loader2 size={14} className="animate-spin" />
            ) : isUpdateCandidate && confirmUpdateExisting ? (
              <RefreshCw size={14} />
            ) : (
              <Globe size={14} />
            )}
            <span>
              {isUpdateCandidate && confirmUpdateExisting ? t('Update Community Set') : t('Share Copy to Community')}
            </span>
          </button>
        </div>
      </div>
    </div>
  );
}
