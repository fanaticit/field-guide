// ─────────────────────────────────────────────────────────────
// Scan a card — the visitor drops / pastes / picks screenshots of visage cards from the
// game; each is read on their device (visageScanOcr) and matched to the real card data
// (visageScan). One screenshot goes into the compare list (visageCompareStore) and opens
// its details; several show the cards just read, then the hunter adds them to the compare
// list (or clears it first) and Compare opens on them (focusForCards).
//
// Card data only is kept (in this browser), never the screenshots.
// ─────────────────────────────────────────────────────────────
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { AlertTriangle, ArrowLeft, ArrowRight, Check, Dices, Film, ImageUp, Loader2, Plus, ScanLine, ShieldCheck, X } from 'lucide-react';
import type { DBVisage } from '../../data/schemas/visage';
import { getInkConfig, VISAGE_RARITY_CONFIG, type VisageRarity } from '../../data/schemas/visage';
import { useVisageBaseEffects } from '../../hooks/useVisageCalculatorData';
import { useScanReader } from '../../hooks/useScanReader';
import type { ScanResult } from '../../lib/visageScan';
import { loadScanReader, releaseScanReader } from '../../lib/visageScanOcr';
import VisageIcon from '../../components/visage/VisageIcon';
import BaseVerdictBanner from '../../components/visage/BaseVerdictBanner';
import { getBaseVerdict, BRUSH_NAMES, type BaseVerdict } from '../../lib/visageBaseVerdict';
import { focusForCards, normInk, scanToStats, COMPARE_QUALITY, type CardStats, type CompareFocus } from '../../lib/visageCompare';
import { useCompareStore, COMPARE_LIMIT, adoptOldScanList } from '../../store/visageCompareStore';
import { InkIconComponent } from './VisageCard';
import { cn } from '../../lib/utils';
import { useT } from '../../i18n/useT';

/** What the checker is filled with. */
export interface ScanApply {
  card: DBVisage;
  /** The card's own ink value */
  ink: string | null;
  quality: 'Rare' | 'Epic' | 'Superior';
  level: number | null;
  base: Array<{ effect: string; tier: number | '' }>;
  slots: Array<{ effect: string; value: number }>;
}

/** How a resketch compares with the scanned slots (worked out by the checker) */
export interface ScanResketchOdds {
  /** Chance one resketch beats the current slots (0-1) */
  chanceBetter: number;
  /** Resketches needed on average to beat it */
  attempts: number;
  brush: string;
  /** Which stat weights it was judged with, e.g. "Physical Attack" */
  weightsLabel: string;
}

type Phase = 'pick' | 'reading' | 'batch' | 'detail';

/** A card read in this visit (kept here even when it isn't added to the compare list) */
interface ReadCard {
  id: string;
  scan: ScanResult;
  stats: CardStats | null;
  needsCheck: boolean;
  /** Its entry in the compare list (null: not added) */
  compareId: string | null;
  /** Rare / Epic: read, but only Superior cards are compared and saved */
  notSuperior: boolean;
}

const newReadId = () =>
  typeof crypto !== 'undefined' && 'randomUUID' in crypto ? crypto.randomUUID() : `${Date.now()}-${Math.random()}`;

/** @deprecated the scan list is now the compare list; kept for older imports */
export const SCAN_LIST_LIMIT = COMPARE_LIMIT;

export function ScanCardButton({ onClick, className, label = 'Scan a card from a screenshot' }: { onClick: () => void; className?: string; label?: string }) {
  const t = useT();
  return (
    <button
      type="button"
      onClick={onClick}
      title={t('Read a card from a game screenshot')}
      className={cn(
        'w-full flex items-center justify-center gap-2 rounded-xl border border-mh-gold-500/50 bg-mh-gold-500/10 px-3 py-2 text-xs font-bold text-mh-gold-300 hover:bg-mh-gold-500/20 hover:text-mh-gold-200 transition-colors',
        className,
      )}
    >
      <ScanLine size={15} />
      {t(label)}
    </button>
  );
}

export default function VisageScanModal({
  open,
  onClose,
  visages,
  onApply,
  analyse,
  onOpenCompare,
  onOpenVideo,
}: {
  open: boolean;
  onClose: () => void;
  visages: DBVisage[];
  /** "Fill in the checker" (left out on pages without the checker) */
  onApply?: (scan: ScanApply) => void;
  /** Resketch odds for the scanned card, when its slots were read */
  analyse?: (scan: ScanApply) => ScanResketchOdds | null;
  /** "Compare" buttons: go to the Compare page (or just close when already on it), opened on `focus` when given */
  onOpenCompare?: (focus?: CompareFocus) => void;
  /** "Update from a video": open the video import */
  onOpenVideo?: () => void;
}) {
  const t = useT();
  const { data: baseEffects = [] } = useVisageBaseEffects();
  const readImage = useScanReader(visages);

  const entries = useCompareStore((s) => s.entries);
  const addToCompare = useCompareStore((s) => s.add);
  const removeFromCompare = useCompareStore((s) => s.remove);

  // Cards from the scan window's old list move into the compare list
  useEffect(() => adoptOldScanList(visages), [visages]);

  const [phase, setPhase] = useState<Phase>('pick');
  // Screenshots added while the cards read are showing join them (read in the callback below)
  const phaseRef = useRef<Phase>('pick');
  useEffect(() => {
    phaseRef.current = phase;
  }, [phase]);
  /** Cards read in the last batch */
  const [readCards, setReadCards] = useState<ReadCard[]>([]);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  /** Screenshots, this visit only (never saved) */
  const thumbs = useRef(new Map<string, string>());
  const [stage, setStage] = useState<'loading' | 'reading'>('loading');
  const [progress, setProgress] = useState(0);
  const [pass, setPass] = useState<1 | 2>(1);
  const [batch, setBatch] = useState<{ done: number; total: number; preview: string | null }>({ done: 0, total: 0, preview: null });
  const [error, setError] = useState<string | null>(null);
  const [dragging, setDragging] = useState(false);
  const fileRef = useRef<HTMLInputElement>(null);

  const close = useCallback(() => {
    if (phase === 'reading') return;
    setError(null);
    setSelectedId(null);
    setPhase(readCards.length > 1 ? 'batch' : 'pick');
    onClose();
  }, [phase, readCards.length, onClose]);

  // Start loading the reader when the window opens; keep it while the page is open
  // (loading it again is slow on a phone) and free it when leaving the page
  useEffect(() => {
    if (open) void loadScanReader().catch(() => {
      /* tried again, with its error shown, on the first read */
    });
  }, [open]);
  useEffect(() => () => void releaseScanReader(), []);

  /** Read one screenshot */
  const readOne = useCallback(
    async (file: File | Blob): Promise<ScanResult> =>
      (
        await readImage(
          file,
          (st, p) => {
            setStage(st);
            setProgress(p);
          },
          setPass,
        )
      ).result,
    [readImage],
  );

  /** Read several screenshots, one after another, and add them to the compare list */
  const scanFiles = useCallback(
    async (files: Array<File | Blob>) => {
      const images = files.filter((f) => f.type.startsWith('image/'));
      if (images.length === 0) {
        setError('That isn’t an image. Use a screenshot (PNG or JPG).');
        return;
      }
      // Several screenshots (or more added to them): read them all first, then the hunter
      // chooses to add them to the compare list or clear it first. One screenshot goes straight in.
      const appending = phaseRef.current === 'batch';
      const asBatch = appending || images.length > 1;
      const room = asBatch ? COMPARE_LIMIT : COMPARE_LIMIT - useCompareStore.getState().entries.length;
      if (room <= 0) {
        setError(`Your compare list is full (${COMPARE_LIMIT} cards). Remove some cards first.`);
        return;
      }
      const todo = images.slice(0, room);
      setError(images.length > room ? `Only ${room} more card${room === 1 ? '' : 's'} fit in your compare list (${COMPARE_LIMIT} max).` : null);
      setPhase('reading');
      const read: ReadCard[] = [];
      let duplicates = 0;
      let notSuperior = 0;
      for (let i = 0; i < todo.length; i += 1) {
        const thumb = URL.createObjectURL(todo[i]);
        setBatch({ done: i, total: todo.length, preview: thumb });
        setStage('loading');
        setProgress(0);
        try {
          const result = await readOne(todo[i]);
          const { stats, needsCheck } = scanToStats(result, visages);
          const isSuperior = result.quality === COMPARE_QUALITY;
          let compareId: string | null = null;
          if (isSuperior && !asBatch) {
            const res = addToCompare([{ source: 'scan', stats, needsCheck, scan: result }]);
            compareId = res.added[0]?.id ?? null;
            duplicates += res.duplicates;
          } else if (!isSuperior) {
            notSuperior += 1;
          }
          const rc: ReadCard = { id: newReadId(), scan: result, stats, needsCheck, compareId, notSuperior: !isSuperior };
          thumbs.current.set(rc.id, thumb);
          read.push(rc);
        } catch (err) {
          URL.revokeObjectURL(thumb);
          setError(err instanceof Error ? err.message : 'Couldn’t read that screenshot.');
        }
      }
      const notes: string[] = [];
      if (notSuperior > 0) {
        notes.push(`${notSuperior} Rare / Epic card${notSuperior === 1 ? ' wasn’t' : 's weren’t'} added: only Superior cards are compared and saved.`);
      }
      if (duplicates > 0) {
        notes.push(`${duplicates} card${duplicates === 1 ? ' was' : 's were'} already in your compare list with the same rolls.`);
      }
      if (notes.length) setError(notes.join(' '));
      setBatch({ done: todo.length, total: todo.length, preview: null });
      setReadCards((prev) => (appending ? [...prev, ...read] : read));
      // One screenshot: straight to its details; several: the cards just read
      if (appending) {
        setSelectedId(null);
        setPhase('batch');
      } else if (read.length === 1 && todo.length === 1) {
        setSelectedId(read[0].id);
        setPhase('detail');
      } else {
        setSelectedId(null);
        setPhase(read.length > 0 ? 'batch' : 'pick');
      }
    },
    [readOne, visages, addToCompare],
  );

  // Paste a screenshot straight in (Ctrl/Cmd + V)
  useEffect(() => {
    if (!open || phase === 'reading') return;
    const onPaste = (e: ClipboardEvent) => {
      const item = [...(e.clipboardData?.items ?? [])].find((i) => i.type.startsWith('image/'));
      const file = item?.getAsFile();
      if (file) {
        e.preventDefault();
        void scanFiles([file]);
      }
    };
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') close();
    };
    window.addEventListener('paste', onPaste);
    window.addEventListener('keydown', onKey);
    return () => {
      window.removeEventListener('paste', onPaste);
      window.removeEventListener('keydown', onKey);
    };
  }, [open, phase, scanFiles, close]);

  /** What "Fill in the checker" sets for a scan */
  const toApply = useCallback(
    (r: ScanResult): ScanApply | null => {
      if (!r.card) return null;
      const v = visages.find((x) => x.id === r.card!.id);
      if (!v) return null;
      const ink = r.ink ? v.ink_types.find((i) => normInk(i) === normInk(r.ink!)) ?? r.ink : null;
      return {
        card: v,
        ink,
        quality: r.quality,
        level: r.level,
        base: r.base.map((b) => ({ effect: b.effect, tier: b.tier ?? '' })),
        slots: r.slots.map((sl) => ({ effect: sl.effect, value: sl.value })),
      };
    },
    [visages],
  );

  const verdictFor = useCallback(
    (r: ScanResult, card: DBVisage | null): BaseVerdict | null => {
      if (!card || r.base.length === 0 || r.base.some((b) => b.tier === null)) return null;
      const poolId = card.base_effect_pools?.[r.quality.toLowerCase() as 'rare' | 'epic' | 'superior'];
      if (!poolId) return null;
      return getBaseVerdict(
        r.base.map((b) => ({
          effect: b.effect,
          tier: b.tier!,
          maxTier: Math.max(b.tier!, ...baseEffects.filter((x) => x.pool_id === poolId && x.effect === b.effect).map((x) => x.tier)),
        })),
        BRUSH_NAMES[r.quality],
      );
    },
    [baseEffects],
  );

  const batchRows = useMemo(
    () =>
      readCards.map((e) => {
        const card = e.stats ? visages.find((v) => v.id === e.stats!.visageId) ?? null : null;
        return { entry: e, card, verdict: verdictFor(e.scan, card) };
      }),
    [readCards, visages, verdictFor],
  );

  if (!open) return null;

  const selectedEntry = selectedId ? readCards.find((e) => e.id === selectedId) ?? null : null;
  const result = selectedEntry?.scan ?? null;
  const card = selectedEntry?.stats ? visages.find((v) => v.id === selectedEntry.stats!.visageId) ?? null : null;
  const verdict = result ? verdictFor(result, card) : null;
  const scanApply = result ? toApply(result) : null;
  let odds: ScanResketchOdds | null = null;
  if (scanApply && analyse && result && result.slots.length > 0 && result.slots.every((sl) => sl.valid)) {
    try {
      odds = analyse(scanApply);
    } catch {
      odds = null;
    }
  }
  const preview = selectedId ? thumbs.current.get(selectedId) ?? null : null;
  const cardInk = selectedEntry?.stats?.ink ?? result?.ink ?? null;
  const inkCfg = cardInk ? getInkConfig(cardInk) : null;
  const rarity = (result?.quality.toLowerCase() ?? 'superior') as VisageRarity;

  const apply = () => {
    if (!scanApply || !onApply) return;
    onApply(scanApply);
    setSelectedId(null);
    setPhase(readCards.length > 1 ? 'batch' : 'pick');
    onClose();
  };

  const openCompare = () => {
    setSelectedId(null);
    setPhase('pick');
    setReadCards([]);
    onOpenCompare?.();
    onClose();
  };
  const batchToSend = readCards.filter((rc) => !rc.notSuperior && rc.stats).length;

  /** The cards read, into the compare list (optionally cleared first), then open Compare on them */
  const sendBatch = (clearFirst: boolean) => {
    const items = readCards
      .filter((rc) => !rc.notSuperior && rc.stats && !rc.compareId)
      .map((rc) => ({ source: 'scan' as const, stats: rc.stats, needsCheck: rc.needsCheck, scan: rc.scan }));
    const store = useCompareStore.getState();
    if (clearFirst) store.clear();
    const res = useCompareStore.getState().add(items);
    const ids = [...res.ids, ...readCards.map((rc) => rc.compareId).filter((id): id is string => Boolean(id))];
    const inList = useCompareStore.getState().entries.filter((e) => ids.includes(e.id));
    const focus = focusForCards(inList, visages);
    if (focus.scan) useCompareStore.getState().setLastScan(focus.scan);
    const parts = [`${res.added.length} card${res.added.length === 1 ? '' : 's'} added${clearFirst ? ' to a fresh compare list' : ''}`];
    if (res.duplicates) parts.push(`${res.duplicates} already in the list with the same rolls`);
    if (res.overLimit) parts.push(`${res.overLimit} didn’t fit (${COMPARE_LIMIT} max)`);
    const notSup = readCards.filter((rc) => rc.notSuperior).length;
    if (notSup) parts.push(`${notSup} Rare / Epic not added`);
    focus.notice = `${parts.join(' · ')}.`;
    for (const url of thumbs.current.values()) URL.revokeObjectURL(url);
    thumbs.current.clear();
    setSelectedId(null);
    setReadCards([]);
    setPhase('pick');
    setError(null);
    onOpenCompare?.(focus);
    onClose();
  };

  const removeBatchCard = (id: string) => {
    const rc = readCards.find((x) => x.id === id);
    if (rc?.compareId) removeFromCompare([rc.compareId]);
    const url = thumbs.current.get(id);
    if (url) URL.revokeObjectURL(url);
    thumbs.current.delete(id);
    setReadCards((prev) => {
      const next = prev.filter((x) => x.id !== id);
      if (next.length === 0) setPhase('pick');
      return next;
    });
  };

  const pct = Math.round(progress * 100);
  const openPicker = () => fileRef.current?.click();
  const compareCount = entries.length;

  /** "Compare (N)" — on every screen that has cards to compare */
  const compareButton = (className?: string) =>
    onOpenCompare && compareCount > 0 ? (
      <button
        type="button"
        onClick={openCompare}
        data-open-compare=""
        className={cn('btn-mho-gold flex items-center justify-center gap-1.5 !py-2 !text-xs font-bold', className)}
      >
        {t('Compare (')}{compareCount}) <ArrowRight size={13} />
      </button>
    ) : null;

  return createPortal(
    <div className="fixed inset-0 z-[130] flex items-center justify-center p-3 sm:p-4">
      <div className="fixed inset-0 bg-black/80 backdrop-blur-sm" onClick={close} />
      <div
        role="dialog"
        aria-modal="true"
        aria-label={t('Scan a card')}
        onDragOver={(e) => {
          e.preventDefault();
          if (phase !== 'reading') setDragging(true);
        }}
        onDragLeave={() => setDragging(false)}
        onDrop={(e) => {
          e.preventDefault();
          setDragging(false);
          const files = [...(e.dataTransfer.files ?? [])];
          if (files.length && phase !== 'reading') void scanFiles(files);
        }}
        className="mho-panel-deep relative w-full max-w-2xl max-h-[92vh] overflow-y-auto p-4 sm:p-5 space-y-4 text-white shadow-2xl"
      >
        <div className="flex items-start gap-3">
          <ScanLine size={22} className="mt-0.5 shrink-0 text-mh-gold-400" />
          <div className="min-w-0 flex-1">
            <h2 className="font-display text-base font-bold">{phase === 'batch' ? t('Cards read') : t('Scan a card')}</h2>
            <p className="mt-0.5 flex items-center gap-1.5 text-[11px] text-emerald-300/90">
              <ShieldCheck size={12} />{' '}{t('Read on your device: the screenshot is never uploaded.')}
            </p>
          </div>
          <button type="button" onClick={close} disabled={phase === 'reading'} className="text-[var(--text-secondary)] hover:text-white disabled:opacity-40" title={t('Close')}>
            <X size={18} />
          </button>
        </div>

        <input
          ref={fileRef}
          type="file"
          accept="image/*"
          multiple
          className="hidden"
          onChange={(e) => {
            const files = [...(e.target.files ?? [])];
            e.target.value = '';
            if (files.length) void scanFiles(files);
          }}
        />

        {phase === 'pick' && (
          <>
            <button
              type="button"
              onClick={openPicker}
              className={cn(
                'flex w-full flex-col items-center justify-center gap-2 rounded-2xl border-2 border-dashed px-4 py-8 text-center transition-colors',
                dragging ? 'border-mh-gold-400 bg-mh-gold-500/10' : 'border-white/20 bg-black/30 hover:border-mh-gold-500/60 hover:bg-black/40',
              )}
            >
              <ImageUp size={28} className="text-mh-gold-400" />
              <span className="text-sm font-bold">{t('Choose screenshots')}</span>
              <span className="text-[11px] text-[var(--text-secondary)]">
                {t('One card, or several to compare them. You can also drop them here or paste one (Ctrl/⌘ + V).')}
              </span>
            </button>

            {error && (
              <p className="flex items-start gap-2 rounded-lg border border-red-500/30 bg-red-500/10 px-3 py-2 text-xs text-red-200">
                <AlertTriangle size={14} className="mt-0.5 shrink-0" /> {t(error)}
              </p>
            )}

            {onOpenVideo && (
              <button
                type="button"
                onClick={() => {
                  onClose();
                  onOpenVideo();
                }}
                className="flex w-full items-center gap-2 rounded-xl border border-sky-500/30 bg-sky-500/10 px-3 py-2 text-left text-[11px] text-sky-100 hover:bg-sky-500/20"
              >
                <Film size={15} className="shrink-0 text-sky-300" />
                <span className="flex-1">
                  <strong>{t('Got a screen recording?')}</strong>{' '}{t('Read every card of an ink from one video.')}
                </span>
                <ArrowRight size={13} className="shrink-0" />
              </button>
            )}

            {compareCount > 0 && onOpenCompare && (
              <div className="flex items-center gap-2 rounded-xl border border-white/10 bg-black/30 px-3 py-2 text-[11px] text-mh-slate-300">
                <span className="flex-1">
                  <strong className="text-white">{compareCount}</strong>{' '}{t('card')}{compareCount === 1 ? '' : 's'}{' '}{t('in your compare list')}
                </span>
                {compareButton('!py-1.5')}
              </div>
            )}

            {/* How to get the best result */}
            <div className="rounded-xl border border-white/10 bg-black/30 p-3 space-y-2.5">
              <p className="text-[11px] font-bold uppercase tracking-wider text-mh-gold-400">{t('For the best result')}</p>
              <img
                src="/images/scan/scan-example-upgrade.webp"
                alt={t('Example: the card\'s Upgrade screen in the game')}
                loading="lazy"
                className="w-full rounded-lg border border-white/10"
              />
              <ol className="list-decimal space-y-1 pl-4 text-[11px] text-mh-slate-300">
                <li>
                  {t('In the game open')}{' '}<strong className="text-white">{t('Visage')}</strong>{t(', tap the card, then')}{' '}
                  <strong className="text-white">{t('Upgrade')}</strong>{t(': it shows the name, level and every effect clearly. The card’s details screen (where you equip it) and the card popup (e.g. after a hunt or from the shop) work just as well.')}
                </li>
                <li>{t('Take a normal full-screen screenshot: no need to crop it.')}</li>
                <li>{t('Choose one or more above. Every Superior card read goes into your compare list, where copies are compared side by side.')}</li>
              </ol>
              <p className="text-[10px] text-mh-slate-500">
                {t('The adventurer loadout screen only shows the big card’s base effects, not its resketch slots. The first scan downloads the reader (about 9 MB); after that it’s quick.')}
              </p>
            </div>
          </>
        )}

        {phase === 'reading' && (
          <div className="flex flex-col items-center gap-3 py-6">
            {batch.preview && <img src={batch.preview} alt="" className="max-h-40 rounded-lg border border-white/10 opacity-60" />}
            <p className="flex items-center gap-2 text-sm font-semibold text-mh-slate-200">
              <Loader2 size={16} className="animate-spin text-mh-gold-400" />
              {batch.total > 1 && <span className="text-mh-gold-300">{t('Card')}{' '}{batch.done + 1}{' '}{t('of')}{' '}{batch.total}:</span>}
              {pass === 2 ? t('Taking a closer look…') : stage === 'loading' ? t('Loading the reader…') : t('Reading… {pct}%', { pct })}
            </p>
            <div className="h-1.5 w-56 overflow-hidden rounded-full bg-white/10">
              <div className="h-full rounded-full bg-mh-gold-400 transition-all" style={{ width: `${stage === 'loading' ? Math.max(5, pct * 0.3) : 30 + pct * 0.7}%` }} />
            </div>
          </div>
        )}

        {phase === 'batch' && (
          <div className="space-y-3">
            <div className="flex flex-wrap items-center gap-2">
              <p className="text-xs text-mh-slate-300">
                <strong className="text-white">{batchRows.length}</strong>{' '}{t('card')}{batchRows.length === 1 ? '' : 's'}{' '}{t('read')}
                {batchRows.some((x) => x.entry.notSuperior) && (
                  <> · {batchRows.filter((x) => x.entry.notSuperior).length}{' '}{t('Rare / Epic won’t be compared')}</>
                )}
              </p>
              <button type="button" onClick={openPicker} className="ml-auto btn-mho-panel flex items-center gap-1.5 !px-3 !py-1.5 !text-xs font-bold">
                <Plus size={13} />{' '}{t('Add screenshots')}
              </button>
            </div>

            {error && (
              <p className="flex items-start gap-2 rounded-lg border border-amber-500/30 bg-amber-500/10 px-3 py-2 text-xs text-amber-200">
                <AlertTriangle size={14} className="mt-0.5 shrink-0" /> {t(error)}
              </p>
            )}

            <ul className="space-y-1.5" data-scan-list="">
              {batchRows.map((x) => {
                const r = x.entry.scan!;
                const rar = r.quality.toLowerCase() as VisageRarity;
                const ink = x.entry.stats ? getInkConfig(x.entry.stats.ink) : null;
                return (
                  <li key={x.entry.id} data-scan-row={x.card?.name ?? ''}>
                    <div className="flex items-center gap-2.5 rounded-xl border border-white/10 bg-black/30 p-2 transition-colors hover:border-white/25">
                      <button
                        type="button"
                        onClick={() => {
                          setSelectedId(x.entry.id);
                          setPhase('detail');
                        }}
                        className="flex min-w-0 flex-1 items-center gap-2.5 text-left"
                        title={t('See this card in full')}
                      >
                        {x.card ? (
                          <VisageIcon visage={x.card} rarity={rar} className="h-11 w-11 shrink-0" />
                        ) : (
                          <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-lg bg-white/5 text-amber-400">
                            <AlertTriangle size={18} />
                          </span>
                        )}
                        <div className="min-w-0 flex-1 space-y-0.5">
                          <div className="flex flex-wrap items-center gap-1.5">
                            <span className="truncate text-xs font-bold text-white">{t(x.card?.name ?? t('Unknown card'))}</span>
                            {x.entry.needsCheck && <span className="text-[9px] font-bold text-amber-300">{t('check')}</span>}
                            {x.entry.notSuperior && (
                              <span className="rounded border border-white/15 px-1 text-[9px] font-bold text-mh-slate-400" title={t('Only Superior cards are compared and saved')}>
                                {t('Not added')}
                              </span>
                            )}
                          </div>
                          <div className="flex flex-wrap items-center gap-1 text-[10px] font-bold">
                            <span className={cn('rounded border px-1', VISAGE_RARITY_CONFIG[rar].badgeClass)}>{t(r.quality)}</span>
                            <span className="rounded border border-white/15 bg-white/5 px-1 text-mh-slate-200">{t('Lv')}{' '}{r.level ?? '?'}</span>
                            {ink && (
                              <span className={cn('inline-flex items-center gap-0.5 rounded border px-1', ink.bg, ink.border, ink.text)}>
                                <InkIconComponent iconName={ink.iconName} size={9} />
                                {t(ink.shortName)}
                              </span>
                            )}
                            {x.verdict && <span className={cn('rounded border px-1 normal-case', x.verdict.badgeStyle)}>{t(x.verdict.shortLabel)}</span>}
                          </div>
                          <p className="truncate text-[10px] text-mh-slate-400">
                            {t(r.base.map((b) => `${b.effect.replace('Ultimate Charge Rate', 'Ult. Charge').replace('Elemental damage', 'Element')} T${b.tier ?? '?'}`).join(' · ') || t('No base effects read'))}
                            {r.slots.length > 0 && t(' · {count} slot{value}', { count: r.slots.length, value: r.slots.length === 1 ? '' : 's' })}
                          </p>
                        </div>
                      </button>
                      <button
                        type="button"
                        onClick={() => removeBatchCard(x.entry.id)}
                        className="shrink-0 rounded-md p-1.5 text-mh-slate-500 hover:bg-red-500/15 hover:text-red-300"
                        title={t('Remove from the compare list')}
                        aria-label={t('Remove {value}', { value: x.card?.name ?? 'card' })}
                      >
                        <X size={14} />
                      </button>
                    </div>
                  </li>
                );
              })}
            </ul>

            <p className="text-[10px] text-mh-slate-500">
              {t('Tap a card to check what was read. On Compare each card gets a suggested action (lock, assign or meld); copies of the same card, or cards of one ink and cost, are shown side by side.')}
            </p>
            {onOpenCompare && batchToSend > 0 ? (
              <div className="space-y-2 rounded-xl border border-amber-400/40 bg-amber-500/10 p-3" data-scan-send="">
                <p className="text-xs text-amber-100">
                  {t('Compare these')}{' '}<strong>{batchToSend}</strong>{' '}{t('card')}{batchToSend === 1 ? '' : 's'}
                  {compareCount > 0 ? (
                    <>
                      {t(': your compare list already has')}{' '}<strong>{compareCount}</strong>{' '}{t('card')}{compareCount === 1 ? '' : 's'}.
                    </>
                  ) : (
                    '.'
                  )}
                </p>
                {compareCount > 0 ? (
                  <div className="grid gap-2 sm:grid-cols-2">
                    <button
                      type="button"
                      onClick={() => sendBatch(true)}
                      className="btn-mho-gold flex items-center justify-center gap-1.5 !py-2 !text-xs font-bold"
                      data-scan-send-clear=""
                    >
                      {t('Clear the list, then compare')}
                    </button>
                    <button
                      type="button"
                      onClick={() => sendBatch(false)}
                      className="btn-mho-panel flex items-center justify-center gap-1.5 !py-2 !text-xs font-bold"
                      data-scan-send-add=""
                    >
                      <Plus size={13} />{' '}{t('Add to the list and compare')}
                    </button>
                  </div>
                ) : (
                  <button
                    type="button"
                    onClick={() => sendBatch(false)}
                    className="btn-mho-gold flex w-full items-center justify-center gap-1.5 !py-2 !text-xs font-bold"
                    data-scan-send-add=""
                  >
                    {t('Compare these')}{' '}{batchToSend} <ArrowRight size={13} />
                  </button>
                )}
              </div>
            ) : (
              compareButton('w-full')
            )}
          </div>
        )}

        {phase === 'detail' && result && (
          <div
            className="space-y-3"
            data-scan-result=""
            data-scan-card={card?.name ?? ''}
            data-scan-ink={cardInk ?? ''}
            data-scan-quality={result.quality}
            data-scan-level={result.level ?? ''}
          >
            <div className="flex flex-col sm:flex-row gap-3">
              {preview && <img src={preview} alt={t('Your screenshot')} className="sm:w-56 w-full rounded-lg border border-white/10 object-contain self-start" />}

              <div className="min-w-0 flex-1 space-y-2.5">
                {/* Card */}
                {card ? (
                  <div className="flex items-center gap-3 rounded-xl border border-white/10 bg-black/30 p-2.5">
                    <VisageIcon visage={card} rarity={rarity} className="h-12 w-12 shrink-0" />
                    <div className="min-w-0">
                      <p className="truncate font-display text-sm font-bold">{t(card.name)}</p>
                      <div className="mt-0.5 flex flex-wrap items-center gap-1.5 text-[10px] font-bold">
                        <span className={cn('rounded border px-1.5 py-0.5', VISAGE_RARITY_CONFIG[rarity].badgeClass)}>
                          {t(result.quality)}{!result.qualitySure && ' ?'}
                        </span>
                        <span className="rounded border border-white/15 bg-white/5 px-1.5 py-0.5 text-mh-slate-200">
                          {t('Lv')}{' '}{result.level ?? '?'}
                        </span>
                        {inkCfg && (
                          <span className={cn('inline-flex items-center gap-1 rounded border px-1.5 py-0.5', inkCfg.bg, inkCfg.border, inkCfg.text)}>
                            <InkIconComponent iconName={inkCfg.iconName} size={10} />
                            {t(inkCfg.shortName)}{!result.inkSure && ' ?'}
                          </span>
                        )}
                      </div>
                    </div>
                  </div>
                ) : (
                  <p className="flex items-start gap-2 rounded-lg border border-amber-500/30 bg-amber-500/10 px-3 py-2 text-xs text-amber-200">
                    <AlertTriangle size={14} className="mt-0.5 shrink-0" />
                    {t('Couldn’t tell which card this is')}{result.cardText ? t(' (read “{cardText}”)', { cardText: result.cardText }) : ''}{t('. Try the Upgrade screen, or pick the card yourself.')}
                  </p>
                )}

                {/* Base effects */}
                <div>
                  <p className="mb-1 flex items-center gap-2 text-[10px] font-bold uppercase tracking-wider text-mh-slate-400">
                    {t('Base effects')}
                    {verdict && (
                      <span className={cn('rounded border px-1.5 py-0.5 text-[9px] normal-case tracking-normal', verdict.badgeStyle)}>
                        {t(verdict.shortLabel)}
                      </span>
                    )}
                  </p>
                  {result.base.length === 0 ? (
                    <p className="text-[11px] text-mh-slate-500">{t('None found')}</p>
                  ) : (
                    <ul className="space-y-0.5">
                      {result.base.map((b, i) => (
                        <li key={i} className="flex items-center gap-2 text-xs" data-scan-base={`${b.effect}|${b.tier ?? '?'}`}>
                          {b.tier ? <Check size={12} className="shrink-0 text-emerald-400" /> : <AlertTriangle size={12} className="shrink-0 text-amber-400" />}
                          <span className="text-mh-slate-200">{t(b.effect)}</span>
                          <span className="font-mono text-mh-slate-400">+{b.value}%</span>
                          {b.tier ? (
                            <span className="ml-auto rounded bg-white/10 px-1.5 text-[10px] font-bold text-mh-slate-200">{t('Tier')}{' '}{b.tier}</span>
                          ) : (
                            <span className="ml-auto text-[10px] text-amber-300">{t('check')}</span>
                          )}
                        </li>
                      ))}
                    </ul>
                  )}
                </div>

                {/* Resketch slots */}
                {result.layout !== 'loadout' && (
                  <div>
                    <p className="mb-1 text-[10px] font-bold uppercase tracking-wider text-mh-slate-400">{t('Resketch slots')}</p>
                    {result.slots.length === 0 ? (
                      <p className="text-[11px] text-mh-slate-500">{(result.level ?? 0) < 2 ? t('None yet (unlock at Lv 2)') : t('None found')}</p>
                    ) : (
                      <ul className="space-y-0.5">
                        {result.slots.map((s, i) => (
                          <li key={i} className="flex items-center gap-2 text-xs" data-scan-slot={`${s.effect}|${s.value}${s.valid ? '' : '?'}`}>
                            {s.valid ? <Check size={12} className="shrink-0 text-emerald-400" /> : <AlertTriangle size={12} className="shrink-0 text-amber-400" />}
                            <span className="text-mh-slate-200">{t(s.effect)}</span>
                            <span className="font-mono text-mh-slate-400">
                              +{s.value}
                              {/(Damage)$/.test(s.effect) ? '%' : ''}
                            </span>
                            {!s.valid && <span className="ml-auto text-[10px] text-amber-300">{t('check')}</span>}
                          </li>
                        ))}
                      </ul>
                    )}
                  </div>
                )}
              </div>
            </div>

            {/* Resketch slots read: how likely a resketch beats them, and what the checker adds */}
            {result.slots.length > 0 && (odds || onApply) && (
              <div className="flex items-start gap-2 rounded-xl border border-sky-500/30 bg-sky-500/10 px-3 py-2 text-[11px] text-sky-100">
                <Dices size={15} className="mt-0.5 shrink-0 text-sky-300" />
                <div className="space-y-0.5">
                  {odds && (
                    <p className="font-semibold">
                      {odds.chanceBetter <= 0
                        ? t('No resketch beats these slots for a {weightsLabel} build: they\'re as good as it gets.', { weightsLabel: odds.weightsLabel })
                        : t('About {value}% of resketches would beat these slots for a {weightsLabel} build (around {value2} {brush} attempt{value3} on average).', { value: odds.chanceBetter >= 0.1 ? Math.round(odds.chanceBetter * 100) : (odds.chanceBetter * 100).toFixed(1), weightsLabel: odds.weightsLabel, value2: Math.ceil(odds.attempts).toLocaleString(), brush: odds.brush, value3: Math.ceil(odds.attempts) === 1 ? '' : 's' })}
                    </p>
                  )}
                  {onApply && (
                    <p className="opacity-90">
                      <strong>{t('Fill in the checker')}</strong>{' '}{t('to see more options, such as other stat weights and each slot’s roll, and pick which adventurer this card is for to find out its power level.')}
                    </p>
                  )}
                </div>
              </div>
            )}

            {/* Is this copy worth keeping? (the same verdict as Check My Card) */}
            {verdict && <BaseVerdictBanner verdict={verdict} />}

            {result.notes.length > 0 && (
              <ul className="space-y-1 rounded-lg border border-amber-500/30 bg-amber-500/10 px-3 py-2 text-[11px] text-amber-100">
                {result.notes.map((n, i) => (
                  <li key={i} className="flex items-start gap-1.5">
                    <AlertTriangle size={12} className="mt-0.5 shrink-0 text-amber-400" /> {t(n)}
                  </li>
                ))}
              </ul>
            )}

            <p className="text-[10px] text-mh-slate-500">
              {selectedEntry?.notSuperior
                ? t('Not added to your compare list: only Superior cards are compared and saved.')
                : selectedEntry?.compareId
                  ? t('Added to your compare list ({compareCount} card{value}).', { compareCount, value: compareCount === 1 ? '' : 's' })
                  : t('Already in your compare list with the same rolls.')}
            </p>

            <div className="flex flex-wrap gap-2">
              {readCards.length > 1 ? (
                <button
                  type="button"
                  onClick={() => {
                    setSelectedId(null);
                    setPhase('batch');
                  }}
                  className="btn-mho-panel flex flex-1 items-center justify-center gap-1.5 !py-2 !text-xs font-bold"
                >
                  <ArrowLeft size={13} />{' '}{t('Cards read (')}{readCards.length})
                </button>
              ) : (
                <button
                  type="button"
                  onClick={() => {
                    setSelectedId(null);
                    setPhase('pick');
                    openPicker();
                  }}
                  className="btn-mho-panel flex flex-1 items-center justify-center gap-1.5 !py-2 !text-xs font-bold"
                >
                  <Plus size={13} />{' '}{t('Scan more')}
                </button>
              )}
              {compareButton('flex-1')}
              {onApply && (
                <button
                  type="button"
                  onClick={apply}
                  disabled={!card}
                  className="btn-mho-gold flex flex-1 items-center justify-center gap-1.5 !py-2 !text-xs font-bold disabled:opacity-50"
                >
                  <Check size={13} />{' '}{t('Fill in the checker')}
                </button>
              )}
            </div>
          </div>
        )}
      </div>
    </div>,
    document.body,
  );
}
