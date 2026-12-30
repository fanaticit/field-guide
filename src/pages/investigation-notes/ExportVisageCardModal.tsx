// ─────────────────────────────────────────────────────────────
// "Export image" modal for Check My Card: renders a shareable PNG
// of the card, its stats, and the recommendation underneath, with
// a toggle between Monster Icon (default) and Monster Sketch.
// ─────────────────────────────────────────────────────────────
import { useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { Check, ClipboardCopy, Download, Image as ImageIcon, Loader2, PenTool, X } from 'lucide-react';
import { cn } from '../../lib/utils';
import {
  renderVisageCardImage,
  type VisageCardImageData,
  type VisageExportArtMode,
} from '../../lib/exportVisageCardImage';
import { useT } from '../../i18n/useT';

function slugify(s: string) {
  return (
    s
      .toLowerCase()
      .replace(/^visage:\s*/i, '')
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/^-+|-+$/g, '')
      .slice(0, 60) || 'visage-card'
  );
}

interface ExportVisageCardModalProps {
  open: boolean;
  onClose: () => void;
  /** Snapshot builder for the currently checked card */
  buildData: (artMode: VisageExportArtMode) => VisageCardImageData | null;
  hasSketch: boolean;
  cardName: string;
}

export function ExportVisageCardModal({
  open,
  onClose,
  buildData,
  hasSketch,
  cardName,
}: ExportVisageCardModalProps) {
  const t = useT();
  const [artMode, setArtMode] = useState<VisageExportArtMode>('icon');
  const [busy, setBusy] = useState(false);
  const [blob, setBlob] = useState<Blob | null>(null);
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const renderId = useRef(0);

  // Always default to Monster Icon when opening (or if the current monster has no sketch)
  useEffect(() => {
    if (open) {
      setArtMode('icon');
      setCopied(false);
      setError(null);
    }
  }, [open]);

  useEffect(() => {
    if (!hasSketch && artMode === 'sketch') setArtMode('icon');
  }, [hasSketch, artMode]);

  useEffect(
    () => () => {
      if (previewUrl) URL.revokeObjectURL(previewUrl);
    },
    [previewUrl],
  );

  // Render whenever the modal opens or artwork mode changes
  useEffect(() => {
    if (!open) return;
    const data = buildData(artMode);
    if (!data) return;

    const id = ++renderId.current;
    setBusy(true);
    setError(null);

    (async () => {
      try {
        const canvas = await renderVisageCardImage(data);
        const b = await new Promise<Blob | null>((res) => canvas.toBlob(res, 'image/png'));
        if (id !== renderId.current) return;
        if (!b) throw new Error('Could not create the image.');
        setBlob(b);
        setPreviewUrl((old) => {
          if (old) URL.revokeObjectURL(old);
          return URL.createObjectURL(b);
        });
      } catch (e) {
        console.error('Visage card image export failed', e);
        if (id === renderId.current) {
          setError(e instanceof Error ? e.message : 'Could not create the image.');
        }
      } finally {
        if (id === renderId.current) setBusy(false);
      }
    })();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open, artMode]);

  // Close with Escape
  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    document.addEventListener('keydown', onKey);
    return () => document.removeEventListener('keydown', onKey);
  }, [open, onClose]);

  if (!open) return null;

  const download = () => {
    if (!previewUrl) return;
    const a = document.createElement('a');
    a.href = previewUrl;
    a.download = `mhfg-visage-${slugify(cardName)}.png`;
    a.click();
  };

  const copyImage = async () => {
    if (!blob) return;
    try {
      await navigator.clipboard.write([new ClipboardItem({ 'image/png': blob })]);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      setError('Your browser blocked copying the image — use Download instead.');
    }
  };

  const canCopyImage =
    typeof window !== 'undefined' && 'ClipboardItem' in window && !!navigator.clipboard?.write;

  return createPortal(
    <div
      className="fixed inset-0 z-[100] flex items-center justify-center bg-black/75 p-4 backdrop-blur-sm"
      onMouseDown={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div
        className="mho-panel flex max-h-[94vh] w-full max-w-xl flex-col gap-3 p-4 shadow-2xl"
        role="dialog"
        aria-modal="true"
        aria-label={t('Export Visage Card image')}
      >
        {/* Header */}
        <div className="flex items-center justify-between gap-2">
          <h2 className="flex items-center gap-2 font-display text-base font-bold uppercase tracking-wide text-white">
            <span className="text-xs text-[#FFD700]">❖</span>{t('Export Card Image')}
          </h2>
          <button
            type="button"
            onClick={onClose}
            className="cursor-pointer text-mh-slate-400 hover:text-white"
            title={t('Close')}
          >
            <X size={18} />
          </button>
        </div>

        {/* Artwork Mode Toggle: Monster Icon (default) vs Monster Sketch */}
        <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
          <span className="font-semibold text-mh-slate-300">{t('Card Artwork')}</span>
          <div className="inline-flex rounded-xl border border-white/10 bg-black/40 p-1 gap-1">
            <button
              type="button"
              onClick={() => setArtMode('icon')}
              className={cn(
                'flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-bold transition-all cursor-pointer',
                artMode === 'icon'
                  ? 'bg-mh-gold-500/20 text-mh-gold-300 border border-mh-gold-500/45'
                  : 'text-mh-slate-400 hover:text-white border border-transparent',
              )}
            >
              <ImageIcon size={13} />
              <span>{t('Monster Icon')}</span>
            </button>
            <button
              type="button"
              disabled={!hasSketch}
              onClick={() => setArtMode('sketch')}
              title={hasSketch ? t('Use the monster field-guide sketch') : t('No sketch available for this monster')}
              className={cn(
                'flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-bold transition-all',
                !hasSketch
                  ? 'opacity-40 cursor-not-allowed text-mh-slate-500 border border-transparent'
                  : artMode === 'sketch'
                    ? 'bg-mh-gold-500/20 text-mh-gold-300 border border-mh-gold-500/45 cursor-pointer'
                    : 'text-mh-slate-400 hover:text-white border border-transparent cursor-pointer',
              )}
            >
              <PenTool size={13} />
              <span>{t('Monster Sketch')}</span>
            </button>
          </div>
        </div>

        {/* Image Preview */}
        <div className="relative flex min-h-[240px] flex-1 items-center justify-center overflow-auto rounded-lg border border-white/10 bg-black/40 p-2">
          {previewUrl ? (
            <img
              src={previewUrl}
              alt={t('{cardName} card preview', { cardName })}
              className={cn(
                'max-h-[66vh] w-auto max-w-full rounded-md object-contain shadow-xl transition-opacity',
                busy && 'opacity-50',
              )}
            />
          ) : null}
          {busy && (
            <div className="absolute inset-0 flex items-center justify-center gap-2 text-sm text-mh-slate-300">
              <Loader2 size={16} className="animate-spin" />{' '}{t('Rendering card…')}
            </div>
          )}
        </div>

        {error && <p className="text-xs text-red-400">{t(error)}</p>}

        {/* Actions (Copy Image + Download PNG — no link share) */}
        <div className="flex flex-wrap items-center justify-end gap-2">
          {canCopyImage && (
            <button
              type="button"
              onClick={copyImage}
              disabled={!blob || busy}
              className="btn-mho-panel !px-3 !py-1.5 !text-sm disabled:opacity-50"
            >
              {copied ? <Check size={14} className="text-emerald-400" /> : <ClipboardCopy size={14} />}
              <span>{copied ? t('Copied!') : t('Copy Image')}</span>
            </button>
          )}
          <button
            type="button"
            onClick={download}
            disabled={!previewUrl || busy}
            className="btn-mho-gold flex items-center gap-1.5 !px-3.5 !py-1.5 !text-sm disabled:opacity-50"
          >
            <Download size={14} />
            <span>{t('Download PNG')}</span>
          </button>
        </div>
      </div>
    </div>,
    document.body,
  );
}
