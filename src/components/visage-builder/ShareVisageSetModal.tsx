// ─────────────────────────────────────────────────────────────
// ShareVisageSetModal — Confirm title, notes, target adventurer &
// element, then publish a separate Community copy of a personal Visage Set.
// ─────────────────────────────────────────────────────────────
import { useEffect, useState } from 'react';
import { Globe, Loader2, X, Info, Sparkles } from 'lucide-react';
import type { VisageBuildRow, VisageLoadout, VisageTargetWeights } from '../../lib/visageBuild';
import VisageLoadoutStrip from './VisageLoadoutStrip';
import VisageTargetPicker from './VisageTargetPicker';
import VisageTargetAttributesButton from './VisageTargetAttributesButton';

interface Props {
  open: boolean;
  initialTitle: string;
  initialDescription: string;
  initialTargetAdventurerId?: string | null;
  initialTargetElement?: string | null;
  initialTargetWeights?: VisageTargetWeights | null;
  loadout: VisageLoadout;
  /** Existing identical community set, if one is already shared (shown as a gentle heads-up) */
  existingCommunityMatch?: VisageBuildRow | null;
  alreadySharedCount?: number;
  sharing: boolean;
  error: string | null;
  onClose: () => void;
  onConfirm: (v: {
    title: string;
    description: string;
    targetAdventurerId: string | null;
    targetElement: string | null;
    targetWeights: VisageTargetWeights | null;
  }) => void;
}

export default function ShareVisageSetModal({
  open,
  initialTitle,
  initialDescription,
  initialTargetAdventurerId = null,
  initialTargetElement = null,
  initialTargetWeights = null,
  loadout,
  existingCommunityMatch = null,
  alreadySharedCount = 0,
  sharing,
  error,
  onClose,
  onConfirm,
}: Props) {
  const [title, setTitle] = useState(initialTitle);
  const [description, setDescription] = useState(initialDescription);
  const [targetAdventurerId, setTargetAdventurerId] = useState<string | null>(initialTargetAdventurerId);
  const [targetElement, setTargetElement] = useState<string | null>(initialTargetElement);
  const [targetWeights, setTargetWeights] = useState<VisageTargetWeights | null>(initialTargetWeights);

  useEffect(() => {
    if (open) {
      setTitle(initialTitle);
      setDescription(initialDescription);
      setTargetAdventurerId(initialTargetAdventurerId);
      setTargetElement(initialTargetElement);
      setTargetWeights(initialTargetWeights);
    }
  }, [open, initialTitle, initialDescription, initialTargetAdventurerId, initialTargetElement, initialTargetWeights]);

  if (!open) return null;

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
                Share Copy to Community
              </h3>
              <p className="text-xs text-mh-slate-400">
                Publish a standalone copy for other hunters to browse, upvote, and copy.
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="text-mh-slate-500 hover:text-white transition-colors p-1 cursor-pointer"
            aria-label="Close"
          >
            <X size={18} />
          </button>
        </div>

        {/* How separation works */}
        <div className="flex items-start gap-2.5 rounded-xl border border-sky-500/30 bg-sky-500/10 p-3 text-xs text-sky-100 leading-relaxed">
          <Info size={15} className="text-sky-300 shrink-0 mt-0.5" />
          <p>
            Sharing creates a <span className="font-bold text-white">separate copy</span> in the Community Collection.
            Your personal set stays private so you can keep editing or experimenting with it anytime without changing
            the shared community version.
          </p>
        </div>

        {alreadySharedCount > 0 && (
          <div className="flex items-start gap-2 rounded-xl border border-emerald-500/30 bg-emerald-500/10 px-3 py-2 text-[11px] text-emerald-200">
            <Sparkles size={13} className="text-emerald-300 shrink-0 mt-0.5" />
            <span>
              You already shared {alreadySharedCount === 1 ? 'a copy' : `${alreadySharedCount} copies`} of this set to
              the community. Sharing again will publish a new separate snapshot with your current cards and notes.
            </span>
          </div>
        )}

        {existingCommunityMatch && (
          <div className="flex items-start gap-2 rounded-xl border border-amber-500/30 bg-amber-500/10 px-3 py-2 text-[11px] text-amber-200">
            <Info size={13} className="text-amber-300 shrink-0 mt-0.5" />
            <span>
              Heads up: a Community Set with the same cards &amp; inks already exists (
              <span className="font-bold text-white">{existingCommunityMatch.title}</span> by{' '}
              {existingCommunityMatch.author?.username || 'Hunter'}). You can still share yours with your own title and
              notes.
            </span>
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
              Community Set Title
            </span>
            <input
              autoFocus
              value={title}
              maxLength={80}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="e.g. Flames 4pc + Water 2pc"
              className="w-full rounded-lg border border-mh-slate-700 bg-mh-slate-900 px-3 py-2 text-sm text-mh-slate-100 outline-none focus:border-mh-gold-500/60"
            />
          </label>

          <div className="space-y-1">
            <span className="text-[11px] font-bold uppercase tracking-wider text-mh-slate-400 block">
              Target Adventurer, Element &amp; Attributes (Optional)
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
              Notes / Strategy (Optional)
            </span>
            <textarea
              value={description}
              rows={3}
              maxLength={1000}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="When to use it, weapon pairings, alternatives…"
              className="w-full rounded-lg border border-mh-slate-700 bg-mh-slate-900 px-3 py-2 text-sm text-mh-slate-100 outline-none focus:border-mh-gold-500/60 resize-none"
            />
          </label>
        </div>

        {error && <p className="text-xs text-red-400">{error}</p>}

        {/* Actions */}
        <div className="flex items-center justify-end gap-2 pt-1">
          <button
            type="button"
            onClick={onClose}
            disabled={sharing}
            className="rounded-xl px-3.5 py-2 text-xs font-semibold text-mh-slate-400 hover:text-white transition-colors cursor-pointer"
          >
            Cancel
          </button>
          <button
            type="button"
            disabled={!title.trim() || sharing}
            onClick={() => onConfirm({ title, description, targetAdventurerId, targetElement, targetWeights })}
            className="flex items-center gap-1.5 rounded-xl bg-mh-gold-500 px-4 py-2 text-xs font-bold text-slate-950 hover:bg-mh-gold-400 disabled:opacity-40 transition-all cursor-pointer shadow-md"
          >
            {sharing ? <Loader2 size={14} className="animate-spin" /> : <Globe size={14} />}
            <span>Share Copy to Community</span>
          </button>
        </div>
      </div>
    </div>
  );
}
