// ─────────────────────────────────────────────────────────────
// Scan a card — the visitor drops / pastes / picks screenshots of visage cards from the
// game; each is read on their device (visageScanOcr) and matched to the real card data
// (visageScan). One screenshot opens its details; several open a compare list where
// copies of the same card (same ink) are sorted best first. Tap a card to see it in full
// and fill the checker with it.
//
// The list is kept in this browser only (card data, never the screenshots), up to
// SCAN_LIST_LIMIT cards, until the visitor clears it.
// ─────────────────────────────────────────────────────────────
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { AlertTriangle, ArrowLeft, Check, Crown, Dices, ImageUp, Loader2, Plus, ScanLine, ShieldCheck, Trash2, X } from 'lucide-react';
import type { DBVisage } from '../../data/schemas/visage';
import { getInkConfig, VISAGE_RARITY_CONFIG, type VisageRarity } from '../../data/schemas/visage';
import { useVisageBaseEffects, useVisageResketchPool } from '../../hooks/useVisageCalculatorData';
import { useAdminSkills } from '../../hooks/useAdminSkills';
import { parseVisageScan, mergeOcrLines, type ScanResult } from '../../lib/visageScan';
import { readScreenshot, releaseScanReader } from '../../lib/visageScanOcr';
import VisageIcon from '../../components/visage/VisageIcon';
import BaseVerdictBanner from '../../components/visage/BaseVerdictBanner';
import { getBaseVerdict, BRUSH_NAMES, type BaseVerdict, type BaseVerdictKind } from '../../lib/visageBaseVerdict';
import { InkIconComponent } from './VisageCard';
import { cn } from '../../lib/utils';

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

type Phase = 'pick' | 'reading' | 'list' | 'detail';

/** One scanned card in the list */
interface ScanEntry {
  id: string;
  createdAt: number;
  result: ScanResult;
  /** The screenshot, this visit only (never saved) */
  thumb?: string;
}

/** Most cards kept in the list on this device */
export const SCAN_LIST_LIMIT = 150;
const SCAN_LIST_KEY = 'visage-scan-list-v1';

function loadScanList(): ScanEntry[] {
  try {
    const raw = localStorage.getItem(SCAN_LIST_KEY);
    const list = raw ? (JSON.parse(raw) as ScanEntry[]) : [];
    return Array.isArray(list) ? list.filter((e) => e && e.id && e.result).slice(0, SCAN_LIST_LIMIT) : [];
  } catch {
    return [];
  }
}

function saveScanList(list: ScanEntry[]) {
  try {
    // Card data only: the screenshots stay out of storage
    localStorage.setItem(SCAN_LIST_KEY, JSON.stringify(list.map(({ thumb: _thumb, ...e }) => e)));
  } catch {
    /* storage full / blocked: the list still works for this visit */
  }
}

const newId = () => (typeof crypto !== 'undefined' && 'randomUUID' in crypto ? crypto.randomUUID() : `${Date.now()}-${Math.random()}`);

/** Better base verdicts first (base effects can never change) */
const VERDICT_RANK: Record<BaseVerdictKind, number> = { must_keep: 5, high: 4, fixed: 3, mid: 3, low: 2 };

const normInk = (ink: string) => {
  const k = ink.toLowerCase();
  return k === 'fire' ? 'flames' : k === 'ice' ? 'frost' : k;
};

export function ScanCardButton({ onClick, className }: { onClick: () => void; className?: string }) {
  return (
    <button
      type="button"
      onClick={onClick}
      title="Read a card from a game screenshot"
      className={cn(
        'w-full flex items-center justify-center gap-2 rounded-xl border border-mh-gold-500/50 bg-mh-gold-500/10 px-3 py-2 text-xs font-bold text-mh-gold-300 hover:bg-mh-gold-500/20 hover:text-mh-gold-200 transition-colors',
        className,
      )}
    >
      <ScanLine size={15} />
      Scan a card from a screenshot
    </button>
  );
}

export default function VisageScanModal({
  open,
  onClose,
  visages,
  onApply,
  analyse,
}: {
  open: boolean;
  onClose: () => void;
  visages: DBVisage[];
  onApply: (scan: ScanApply) => void;
  /** Resketch odds for the scanned card, when its slots were read */
  analyse?: (scan: ScanApply) => ScanResketchOdds | null;
}) {
  const { data: baseEffects = [] } = useVisageBaseEffects();
  const { data: resketchPool = [] } = useVisageResketchPool();
  const { data: setSkills = [] } = useAdminSkills({ isSetBonus: true, isActive: true });
  // Ink → its set bonus texts, so the ink can be told from "[ 2-Piece Set ] …" lines
  const inkBonuses = useMemo(() => {
    const out: Record<string, string> = {};
    for (const sk of setSkills) {
      const m = sk.name.match(/ink of\s+(\w+)/i);
      const ink = m ? normInk(m[1]) : /tempest/i.test(sk.name) ? 'kushala_daoras_tempest' : null;
      if (ink) out[ink] = (sk.set_thresholds ?? []).map((t) => t.description ?? '').join(' ');
    }
    return out;
  }, [setSkills]);
  const [entries, setEntries] = useState<ScanEntry[]>(() => loadScanList());
  const [phase, setPhase] = useState<Phase>(() => (loadScanList().length ? 'list' : 'pick'));
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [stage, setStage] = useState<'loading' | 'reading'>('loading');
  const [progress, setProgress] = useState(0);
  const [pass, setPass] = useState<1 | 2>(1);
  const [batch, setBatch] = useState<{ done: number; total: number; preview: string | null }>({ done: 0, total: 0, preview: null });
  const [error, setError] = useState<string | null>(null);
  const [dragging, setDragging] = useState(false);
  const fileRef = useRef<HTMLInputElement>(null);

  useEffect(() => saveScanList(entries), [entries]);

  const close = useCallback(() => {
    if (phase === 'reading') return;
    setError(null);
    setSelectedId(null);
    setPhase(entries.length ? 'list' : 'pick');
    onClose();
  }, [phase, entries.length, onClose]);

  const removeEntry = (id: string) => {
    setEntries((prev) => {
      const gone = prev.find((e) => e.id === id);
      if (gone?.thumb) URL.revokeObjectURL(gone.thumb);
      const next = prev.filter((e) => e.id !== id);
      if (next.length === 0) setPhase('pick');
      return next;
    });
    if (selectedId === id) {
      setSelectedId(null);
      setPhase((p) => (p === 'detail' ? 'list' : p));
    }
  };

  const clearAll = () => {
    entries.forEach((e) => e.thumb && URL.revokeObjectURL(e.thumb));
    setEntries([]);
    setSelectedId(null);
    setPhase('pick');
  };

  // Free the reader when the window closes
  useEffect(() => {
    if (!open) void releaseScanReader();
  }, [open]);

  /** Read one screenshot */
  const readOne = useCallback(
    async (file: File | Blob): Promise<ScanResult> => {
      const onProgress = (st: 'loading' | 'reading', p: number) => {
        setStage(st);
        setProgress(p);
      };
      const data = {
        visages: visages.map((v) => ({ id: v.id, name: v.name, ink_types: v.ink_types, base_effect_pools: v.base_effect_pools ?? null })),
        baseEffects,
        resketchPool,
        inkBonuses,
      };
      setPass(1);
      const first = await readScreenshot(file, onProgress, 'light');
      let r = parseVisageScan(first.lines, first.width, data);
      // Anything unsure: read again tuned for text on gold (e.g. the card popup's title) and combine
      const unsure =
        !r.card || !r.cardSure || !r.inkSure || r.base.length === 0 || r.base.some((b) => b.tier === null) || r.slots.some((sl) => !sl.valid);
      if (unsure) {
        setPass(2);
        const second = await readScreenshot(file, onProgress, 'gold');
        r = parseVisageScan(mergeOcrLines(first.lines, second.lines), first.width, data);
      }
      return r;
    },
    [visages, baseEffects, resketchPool, inkBonuses],
  );

  /** Read several screenshots, one after another, and add them to the list */
  const scanFiles = useCallback(
    async (files: Array<File | Blob>) => {
      const images = files.filter((f) => f.type.startsWith('image/'));
      if (images.length === 0) {
        setError('That isn’t an image. Use a screenshot (PNG or JPG).');
        return;
      }
      const room = SCAN_LIST_LIMIT - entries.length;
      if (room <= 0) {
        setError(`Your list is full (${SCAN_LIST_LIMIT} cards). Remove some cards first.`);
        return;
      }
      const todo = images.slice(0, room);
      setError(images.length > room ? `Only ${room} more card${room === 1 ? '' : 's'} fit in your list (${SCAN_LIST_LIMIT} max).` : null);
      setPhase('reading');
      const added: ScanEntry[] = [];
      for (let i = 0; i < todo.length; i += 1) {
        const thumb = URL.createObjectURL(todo[i]);
        setBatch({ done: i, total: todo.length, preview: thumb });
        setStage('loading');
        setProgress(0);
        try {
          const result = await readOne(todo[i]);
          const entry: ScanEntry = { id: newId(), createdAt: Date.now(), result, thumb };
          added.push(entry);
          setEntries((prev) => [...prev, entry]);
        } catch (err) {
          URL.revokeObjectURL(thumb);
          setError(err instanceof Error ? err.message : 'Couldn’t read that screenshot.');
          if (i === 0 && added.length === 0 && todo.length === 1) {
            setPhase(entries.length ? 'list' : 'pick');
            return;
          }
        }
      }
      setBatch({ done: todo.length, total: todo.length, preview: null });
      // One screenshot: straight to its details; several: the compare list
      if (added.length === 1 && todo.length === 1) {
        setSelectedId(added[0].id);
        setPhase('detail');
      } else {
        setSelectedId(null);
        setPhase(added.length || entries.length ? 'list' : 'pick');
      }
    },
    [entries.length, readOne],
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
      const ink = r.ink ? v.ink_types.find((i) => normInk(i) === r.ink) ?? r.ink : null;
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

  // Verdict, resketch odds and ranking for every card in the list
  const rows = useMemo(() => {
    const out = entries.map((e) => {
      const r = e.result;
      const card = r.card ? visages.find((v) => v.id === r.card!.id) ?? null : null;
      const apply = toApply(r);
      let verdict: BaseVerdict | null = null;
      if (card && r.base.length > 0 && r.base.every((b) => b.tier !== null)) {
        const poolId = card.base_effect_pools?.[r.quality.toLowerCase() as 'rare' | 'epic' | 'superior'];
        if (poolId) {
          verdict = getBaseVerdict(
            r.base.map((b) => ({
              effect: b.effect,
              tier: b.tier!,
              maxTier: Math.max(b.tier!, ...baseEffects.filter((x) => x.pool_id === poolId && x.effect === b.effect).map((x) => x.tier)),
            })),
            BRUSH_NAMES[r.quality],
          );
        }
      }
      let odds: ScanResketchOdds | null = null;
      if (apply && analyse && r.slots.length > 0 && r.slots.every((sl) => sl.valid)) {
        try {
          odds = analyse(apply);
        } catch {
          odds = null;
        }
      }
      const inkKey = apply?.ink ?? r.ink ?? '';
      return { entry: e, card, apply, verdict, odds, group: card ? `${card.id}:${normInk(inkKey)}` : `?:${e.id}`, best: false };
    });
    // Best copy first within each card + ink; groups A–Z by card name
    const score = (x: (typeof out)[number]) => [
      x.verdict ? VERDICT_RANK[x.verdict.kind] : 0,
      x.verdict?.matching ? 1 : 0,
      x.entry.result.base.reduce((n, b) => n + (b.tier ?? 0), 0),
      x.odds ? 1 - x.odds.chanceBetter : 0,
      x.entry.result.level ?? 0,
    ];
    const cmp = (a: (typeof out)[number], b: (typeof out)[number]) => {
      const sa = score(a);
      const sb = score(b);
      for (let i = 0; i < sa.length; i += 1) if (sb[i] !== sa[i]) return sb[i] - sa[i];
      return a.entry.createdAt - b.entry.createdAt;
    };
    out.sort((a, b) => (a.card?.name ?? '~').localeCompare(b.card?.name ?? '~') || a.group.localeCompare(b.group) || cmp(a, b));
    const sizes = new Map<string, number>();
    for (const x of out) sizes.set(x.group, (sizes.get(x.group) ?? 0) + 1);
    const seen = new Set<string>();
    for (const x of out) {
      if ((sizes.get(x.group) ?? 0) > 1 && x.card && !seen.has(x.group)) x.best = true;
      seen.add(x.group);
    }
    return out;
  }, [entries, visages, baseEffects, analyse, toApply]);

  const selected = rows.find((x) => x.entry.id === selectedId) ?? null;
  const result = selected?.entry.result ?? null;
  const verdict = selected?.verdict ?? null;
  const odds = selected?.odds ?? null;
  const scanApply = selected?.apply ?? null;
  const preview = selected?.entry.thumb ?? null;

  if (!open) return null;

  const card = selected?.card ?? null;
  const cardInk = card && result?.ink ? card.ink_types.find((i) => normInk(i) === result.ink) ?? result.ink : result?.ink ?? null;
  const inkCfg = cardInk ? getInkConfig(cardInk) : null;
  const rarity = (result?.quality.toLowerCase() ?? 'superior') as VisageRarity;

  const apply = () => {
    if (!scanApply) return;
    onApply(scanApply);
    setSelectedId(null);
    setPhase('list');
    onClose();
  };

  const pct = Math.round(progress * 100);
  const openPicker = () => fileRef.current?.click();

  return createPortal(
    <div className="fixed inset-0 z-[130] flex items-center justify-center p-3 sm:p-4">
      <div className="fixed inset-0 bg-black/80 backdrop-blur-sm" onClick={close} />
      <div
        role="dialog"
        aria-modal="true"
        aria-label="Scan a card"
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
            <h2 className="font-display text-base font-bold">{entries.length > 1 ? 'Scan & compare cards' : 'Scan a card'}</h2>
            <p className="mt-0.5 flex items-center gap-1.5 text-[11px] text-emerald-300/90">
              <ShieldCheck size={12} /> Read on your device: the screenshot is never uploaded.
            </p>
          </div>
          <button type="button" onClick={close} disabled={phase === 'reading'} className="text-[var(--text-secondary)] hover:text-white disabled:opacity-40" title="Close">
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
            {entries.length > 0 && (
              <button type="button" onClick={() => setPhase('list')} className="flex items-center gap-1.5 text-xs font-semibold text-sky-300 hover:text-white">
                <ArrowLeft size={13} /> Back to your cards ({entries.length})
              </button>
            )}
            <button
              type="button"
              onClick={openPicker}
              className={cn(
                'flex w-full flex-col items-center justify-center gap-2 rounded-2xl border-2 border-dashed px-4 py-8 text-center transition-colors',
                dragging ? 'border-mh-gold-400 bg-mh-gold-500/10' : 'border-white/20 bg-black/30 hover:border-mh-gold-500/60 hover:bg-black/40',
              )}
            >
              <ImageUp size={28} className="text-mh-gold-400" />
              <span className="text-sm font-bold">Choose screenshots</span>
              <span className="text-[11px] text-[var(--text-secondary)]">
                One card, or several to compare them. You can also drop them here or paste one (Ctrl/⌘ + V).
              </span>
            </button>

            {error && (
              <p className="flex items-start gap-2 rounded-lg border border-red-500/30 bg-red-500/10 px-3 py-2 text-xs text-red-200">
                <AlertTriangle size={14} className="mt-0.5 shrink-0" /> {error}
              </p>
            )}

            {/* How to get the best result */}
            <div className="rounded-xl border border-white/10 bg-black/30 p-3 space-y-2.5">
              <p className="text-[11px] font-bold uppercase tracking-wider text-mh-gold-400">For the best result</p>
              <img
                src="/images/scan/scan-example-upgrade.webp"
                alt="Example: the card's Upgrade screen in the game"
                loading="lazy"
                className="w-full rounded-lg border border-white/10"
              />
              <ol className="list-decimal space-y-1 pl-4 text-[11px] text-mh-slate-300">
                <li>
                  In the game open <strong className="text-white">Visage</strong>, tap the card, then{' '}
                  <strong className="text-white">Upgrade</strong>: it shows the name, level and every effect clearly. The
                  card’s details screen (where you equip it) and the card popup (e.g. after a hunt or from the
                  shop) work just as well.
                </li>
                <li>Take a normal full-screen screenshot: no need to crop it.</li>
                <li>Choose one or more above. Several copies of the same card are sorted best first so you can see which to keep.</li>
              </ol>
              <p className="text-[10px] text-mh-slate-500">
                The adventurer loadout screen only shows the big card’s base effects, not its resketch slots. The first
                scan downloads the reader (about 9 MB); after that it’s quick.
              </p>
            </div>
          </>
        )}

        {phase === 'reading' && (
          <div className="flex flex-col items-center gap-3 py-6">
            {batch.preview && <img src={batch.preview} alt="" className="max-h-40 rounded-lg border border-white/10 opacity-60" />}
            <p className="flex items-center gap-2 text-sm font-semibold text-mh-slate-200">
              <Loader2 size={16} className="animate-spin text-mh-gold-400" />
              {batch.total > 1 && <span className="text-mh-gold-300">Card {batch.done + 1} of {batch.total}:</span>}
              {pass === 2 ? 'Taking a closer look…' : stage === 'loading' ? 'Loading the reader…' : `Reading… ${pct}%`}
            </p>
            <div className="h-1.5 w-56 overflow-hidden rounded-full bg-white/10">
              <div className="h-full rounded-full bg-mh-gold-400 transition-all" style={{ width: `${stage === 'loading' ? Math.max(5, pct * 0.3) : 30 + pct * 0.7}%` }} />
            </div>
          </div>
        )}

        {phase === 'list' && (
          <div className="space-y-3">
            <div className="flex flex-wrap items-center gap-2">
              <p className="text-xs text-mh-slate-300">
                <strong className="text-white">{entries.length}</strong> card{entries.length === 1 ? '' : 's'} · saved on this device only
              </p>
              <div className="ml-auto flex gap-2">
                <button type="button" onClick={openPicker} className="btn-mho-gold flex items-center gap-1.5 !px-3 !py-1.5 !text-xs font-bold">
                  <Plus size={13} /> Add screenshots
                </button>
                <button
                  type="button"
                  onClick={clearAll}
                  title="Remove every card from this list"
                  className="flex items-center gap-1 rounded-lg border border-red-500/30 bg-red-500/10 px-2.5 py-1.5 text-[11px] font-semibold text-red-300 hover:bg-red-500/20"
                >
                  <Trash2 size={12} /> Clear all
                </button>
              </div>
            </div>

            {error && (
              <p className="flex items-start gap-2 rounded-lg border border-amber-500/30 bg-amber-500/10 px-3 py-2 text-xs text-amber-200">
                <AlertTriangle size={14} className="mt-0.5 shrink-0" /> {error}
              </p>
            )}

            <ul className="space-y-1.5" data-scan-list="">
              {rows.map((x) => {
                const r = x.entry.result;
                const rar = r.quality.toLowerCase() as VisageRarity;
                const ink = x.apply?.ink ? getInkConfig(x.apply.ink) : null;
                const needsCheck = !x.card || r.base.some((b) => b.tier === null) || r.slots.some((sl) => !sl.valid);
                return (
                  <li key={x.entry.id} data-scan-row={x.card?.name ?? ''} data-best-copy={x.best ? 'true' : undefined}>
                    <div
                      className={cn(
                        'flex items-center gap-2.5 rounded-xl border p-2 transition-colors',
                        x.best ? 'border-amber-400/60 bg-amber-500/10' : 'border-white/10 bg-black/30 hover:border-white/25',
                      )}
                    >
                      <button
                        type="button"
                        onClick={() => {
                          setSelectedId(x.entry.id);
                          setPhase('detail');
                        }}
                        className="flex min-w-0 flex-1 items-center gap-2.5 text-left"
                        title="See this card in full"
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
                            <span className="truncate text-xs font-bold text-white">{x.card?.name ?? 'Unknown card'}</span>
                            {x.best && (
                              <span className="inline-flex items-center gap-0.5 rounded bg-amber-400 px-1.5 text-[9px] font-black uppercase text-slate-950">
                                <Crown size={9} /> Best copy
                              </span>
                            )}
                            {needsCheck && <span className="text-[9px] font-bold text-amber-300">check</span>}
                          </div>
                          <div className="flex flex-wrap items-center gap-1 text-[10px] font-bold">
                            <span className={cn('rounded border px-1', VISAGE_RARITY_CONFIG[rar].badgeClass)}>{r.quality}</span>
                            <span className="rounded border border-white/15 bg-white/5 px-1 text-mh-slate-200">Lv {r.level ?? '?'}</span>
                            {ink && (
                              <span className={cn('inline-flex items-center gap-0.5 rounded border px-1', ink.bg, ink.border, ink.text)}>
                                <InkIconComponent iconName={ink.iconName} size={9} />
                                {ink.shortName}
                              </span>
                            )}
                            {x.verdict && (
                              <span className={cn('rounded border px-1 normal-case', x.verdict.badgeStyle)}>{x.verdict.shortLabel}</span>
                            )}
                          </div>
                          <p className="truncate text-[10px] text-mh-slate-400">
                            {r.base.map((b) => `${b.effect.replace('Ultimate Charge Rate', 'Ult. Charge').replace('Elemental damage', 'Element')} T${b.tier ?? '?'}`).join(' · ') || 'No base effects read'}
                            {r.slots.length > 0 && ` · ${r.slots.length} slot${r.slots.length === 1 ? '' : 's'}`}
                            {x.odds && (x.odds.chanceBetter <= 0 ? ' · slots maxed' : ` · ${x.odds.chanceBetter >= 0.1 ? Math.round(x.odds.chanceBetter * 100) : (x.odds.chanceBetter * 100).toFixed(1)}% better/resketch`)}
                          </p>
                        </div>
                      </button>
                      <button
                        type="button"
                        onClick={() => removeEntry(x.entry.id)}
                        className="shrink-0 rounded-md p-1.5 text-mh-slate-500 hover:bg-red-500/15 hover:text-red-300"
                        title="Remove from the list"
                        aria-label={`Remove ${x.card?.name ?? 'card'}`}
                      >
                        <X size={14} />
                      </button>
                    </div>
                  </li>
                );
              })}
            </ul>

            <p className="text-[10px] text-mh-slate-500">
              Copies of the same card and ink are sorted best first: base effects count most (they can never be resketched,
              and a matching pair ranks highest), then the resketch slots. Tap a card to see it in full or fill in the checker.
            </p>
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
              {preview && <img src={preview} alt="Your screenshot" className="sm:w-56 w-full rounded-lg border border-white/10 object-contain self-start" />}

              <div className="min-w-0 flex-1 space-y-2.5">
                {/* Card */}
                {card ? (
                  <div className="flex items-center gap-3 rounded-xl border border-white/10 bg-black/30 p-2.5">
                    <VisageIcon visage={card} rarity={rarity} className="h-12 w-12 shrink-0" />
                    <div className="min-w-0">
                      <p className="truncate font-display text-sm font-bold">{card.name}</p>
                      <div className="mt-0.5 flex flex-wrap items-center gap-1.5 text-[10px] font-bold">
                        <span className={cn('rounded border px-1.5 py-0.5', VISAGE_RARITY_CONFIG[rarity].badgeClass)}>
                          {result.quality}{!result.qualitySure && ' ?'}
                        </span>
                        <span className="rounded border border-white/15 bg-white/5 px-1.5 py-0.5 text-mh-slate-200">
                          Lv {result.level ?? '?'}
                        </span>
                        {inkCfg && (
                          <span className={cn('inline-flex items-center gap-1 rounded border px-1.5 py-0.5', inkCfg.bg, inkCfg.border, inkCfg.text)}>
                            <InkIconComponent iconName={inkCfg.iconName} size={10} />
                            {inkCfg.shortName}{!result.inkSure && ' ?'}
                          </span>
                        )}
                      </div>
                    </div>
                  </div>
                ) : (
                  <p className="flex items-start gap-2 rounded-lg border border-amber-500/30 bg-amber-500/10 px-3 py-2 text-xs text-amber-200">
                    <AlertTriangle size={14} className="mt-0.5 shrink-0" />
                    Couldn’t tell which card this is{result.cardText ? ` (read “${result.cardText}”)` : ''}. Try the Upgrade
                    screen, or pick the card yourself.
                  </p>
                )}

                {/* Base effects */}
                <div>
                  <p className="mb-1 flex items-center gap-2 text-[10px] font-bold uppercase tracking-wider text-mh-slate-400">
                    Base effects
                    {verdict && (
                      <span className={cn('rounded border px-1.5 py-0.5 text-[9px] normal-case tracking-normal', verdict.badgeStyle)}>
                        {verdict.shortLabel}
                      </span>
                    )}
                  </p>
                  {result.base.length === 0 ? (
                    <p className="text-[11px] text-mh-slate-500">None found</p>
                  ) : (
                    <ul className="space-y-0.5">
                      {result.base.map((b, i) => (
                        <li key={i} className="flex items-center gap-2 text-xs" data-scan-base={`${b.effect}|${b.tier ?? '?'}`}>
                          {b.tier ? <Check size={12} className="shrink-0 text-emerald-400" /> : <AlertTriangle size={12} className="shrink-0 text-amber-400" />}
                          <span className="text-mh-slate-200">{b.effect}</span>
                          <span className="font-mono text-mh-slate-400">+{b.value}%</span>
                          {b.tier ? (
                            <span className="ml-auto rounded bg-white/10 px-1.5 text-[10px] font-bold text-mh-slate-200">Tier {b.tier}</span>
                          ) : (
                            <span className="ml-auto text-[10px] text-amber-300">check</span>
                          )}
                        </li>
                      ))}
                    </ul>
                  )}
                </div>

                {/* Resketch slots */}
                {result.layout !== 'loadout' && (
                  <div>
                    <p className="mb-1 text-[10px] font-bold uppercase tracking-wider text-mh-slate-400">Resketch slots</p>
                    {result.slots.length === 0 ? (
                      <p className="text-[11px] text-mh-slate-500">{(result.level ?? 0) < 2 ? 'None yet (unlock at Lv 2)' : 'None found'}</p>
                    ) : (
                      <ul className="space-y-0.5">
                        {result.slots.map((s, i) => (
                          <li key={i} className="flex items-center gap-2 text-xs" data-scan-slot={`${s.effect}|${s.value}${s.valid ? '' : '?'}`}>
                            {s.valid ? <Check size={12} className="shrink-0 text-emerald-400" /> : <AlertTriangle size={12} className="shrink-0 text-amber-400" />}
                            <span className="text-mh-slate-200">{s.effect}</span>
                            <span className="font-mono text-mh-slate-400">
                              +{s.value}
                              {/(Damage)$/.test(s.effect) ? '%' : ''}
                            </span>
                            {!s.valid && <span className="ml-auto text-[10px] text-amber-300">check</span>}
                          </li>
                        ))}
                      </ul>
                    )}
                  </div>
                )}
              </div>
            </div>

            {/* Resketch slots read: how likely a resketch beats them, and what the checker adds */}
            {result.slots.length > 0 && (
              <div className="flex items-start gap-2 rounded-xl border border-sky-500/30 bg-sky-500/10 px-3 py-2 text-[11px] text-sky-100">
                <Dices size={15} className="mt-0.5 shrink-0 text-sky-300" />
                <div className="space-y-0.5">
                  {odds && (
                    <p className="font-semibold">
                      {odds.chanceBetter <= 0
                        ? `No resketch beats these slots for a ${odds.weightsLabel} build: they're as good as it gets.`
                        : `About ${odds.chanceBetter >= 0.1 ? Math.round(odds.chanceBetter * 100) : (odds.chanceBetter * 100).toFixed(1)}% of resketches would beat these slots for a ${odds.weightsLabel} build (around ${Math.ceil(odds.attempts).toLocaleString()} ${odds.brush} attempt${Math.ceil(odds.attempts) === 1 ? '' : 's'} on average).`}
                    </p>
                  )}
                  <p className="opacity-90">
                    <strong>Fill in the checker</strong> to see more options, such as other stat weights and each slot’s roll, and pick which
                    adventurer this card is for to find out its power level.
                  </p>
                </div>
              </div>
            )}

            {/* Is this copy worth keeping? (the same verdict as Check My Card) */}
            {verdict && <BaseVerdictBanner verdict={verdict} />}

            {result.notes.length > 0 && (
              <ul className="space-y-1 rounded-lg border border-amber-500/30 bg-amber-500/10 px-3 py-2 text-[11px] text-amber-100">
                {result.notes.map((n, i) => (
                  <li key={i} className="flex items-start gap-1.5">
                    <AlertTriangle size={12} className="mt-0.5 shrink-0 text-amber-400" /> {n}
                  </li>
                ))}
              </ul>
            )}

            <div className="flex gap-2">
              <button
                type="button"
                onClick={() => {
                  setSelectedId(null);
                  setPhase('list');
                }}
                className="btn-mho-panel flex flex-1 items-center justify-center gap-1.5 !py-2 !text-xs font-bold"
              >
                <ArrowLeft size={13} /> {entries.length > 1 ? `All scanned cards (${entries.length})` : 'Scan & compare more'}
              </button>
              <button
                type="button"
                onClick={apply}
                disabled={!card}
                className="btn-mho-gold flex flex-1 items-center justify-center gap-1.5 !py-2 !text-xs font-bold disabled:opacity-50"
              >
                <Check size={13} /> Fill in the checker
              </button>
            </div>
          </div>
        )}
      </div>
    </div>,
    document.body,
  );
}
