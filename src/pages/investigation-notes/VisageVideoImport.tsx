// ─────────────────────────────────────────────────────────────
// VisageVideoImport — "Update from a video": the player screen-records the game's
// Visage screen while tapping through one ink's cards; every card is found and read on
// this device (visageVideo + useScanReader), then reviewed before anything is saved.
//
// Signed in: update that ink in My Cards (replace the unlocked cards, replace all, or
// only add new ones). Saved cards with exactly the same rolls are kept with their notes
// and set, and take the game's lock. Guests: the cards go to the compare list.
// ─────────────────────────────────────────────────────────────
import { useEffect, useMemo, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { Link, useNavigate } from '../../i18n/router';
import { AlertTriangle, ArrowRight, Check, Film, Layers, Loader2, LogIn, RefreshCw, ShieldCheck, Upload, X } from 'lucide-react';
import { getInkConfig, type DBVisage } from '../../data/schemas/visage';
import VisageIcon from '../../components/visage/VisageIcon';
import LoginModal from '../../components/auth/LoginModal';
import { InkIconComponent } from './VisageCard';
import { useScanReader } from '../../hooks/useScanReader';
import { isScanReaderReady, loadScanReader, releaseScanReader, type ReaderLoad } from '../../lib/visageScanOcr';
import { useAuthStore } from '../../store/authStore';
import { useCompareInkGuard } from '../../components/visage/CompareInkGuard';
import { useMyVisageCards, useMyVisageBuilds, useApplyInkUpdate, rowToStats, MY_CARDS_LIMIT } from '../../hooks/useMyVisageCards';
import { COMPARE_QUALITY, normInk, sameStats, scanToStats, shortEffect, type CardStats } from '../../lib/visageCompare';
import type { ScanResult } from '../../lib/visageScan';
import {
  MAX_VIDEO_SECONDS,
  VideoFormatError,
  VideoSlowError,
  detailsThumb,
  detectLocked,
  drawFrame,
  findCardStops,
  flipRotation,
  openVideo,
  planInkUpdate,
  seekTo,
  type InkUpdateMode,
} from '../../lib/visageVideo';
import { cn } from '../../lib/utils';
import { useT } from '../../i18n/useT';
import { msg } from '../../i18n/translate';

type Phase = 'intro' | 'opening' | 'preparing' | 'finding' | 'reading' | 'review' | 'done';

/** How long to wait for a video to open: the first go, then one automatic retry */
const OPEN_TIMEOUTS = [25_000, 45_000];

/** Why a card is left out by default */
type Skip = 'not-superior' | 'other-ink' | 'seen' | 'repeat' | null;

interface VideoCard {
  id: string;
  /** Seconds into the video */
  t: number;
  thumb: string;
  scan: ScanResult;
  stats: CardStats | null;
  needsCheck: boolean;
  /** The game's padlock (null: not seen) */
  locked: boolean | null;
  /** Same rolls as the card just before it, but locked differently: another copy */
  copyOfPrevious: boolean;
  /** Same rolls and lock as the card just before it: probably the same card twice */
  sameAsPrevious: boolean;
  /** Same rolls as an earlier card (not the one just before): probably seen twice */
  seenEarlier: boolean;
}

/** The choices, in order; the ink's icon and name go between `before` and "cards" */
const MODE_TEXT: Record<InkUpdateMode, { before: string; help: string }> = {
  replace_all: { before: 'Replace all', help: msg('My Cards ends up with exactly the cards in the video, locked ones included.') },
  replace_unlocked: { before: 'Replace unlocked', help: msg('Locked cards in My Cards always stay.') },
  add_only: { before: 'Only add new', help: msg('Nothing is removed from My Cards.') },
};

const newId = () => (typeof crypto !== 'undefined' && 'randomUUID' in crypto ? crypto.randomUUID() : `${Date.now()}-${Math.random()}`);

export default function VisageVideoImport({ open, onClose, visages }: { open: boolean; onClose: () => void; visages: DBVisage[] }) {
  const tx = useT();
  const user = useAuthStore((s) => s.user);
  const readImage = useScanReader(visages);
  // The card list as it is now (a video chosen while the page loads is read once it's there)
  const visagesRef = useRef(visages);
  useEffect(() => {
    visagesRef.current = visages;
  }, [visages]);
  const { data: myCards = [] } = useMyVisageCards();
  const applyUpdate = useApplyInkUpdate();

  const [phase, setPhase] = useState<Phase>('intro');
  const [error, setError] = useState<string | null>(null);
  const [progress, setProgress] = useState(0);
  const [reading, setReading] = useState<{ done: number; total: number; thumb: string | null }>({ done: 0, total: 0, thumb: null });
  const [cards, setCards] = useState<VideoCard[]>([]);
  /** Stops where no card could be read (a menu, the phone's Control Centre… or a card the reader missed), with a picture of each */
  const [unread, setUnread] = useState<Array<{ t: number; thumb: string }>>([]);
  const [stopCount, setStopCount] = useState(0);
  const [videoInfo, setVideoInfo] = useState<{ name: string; seconds: number; cut: boolean } | null>(null);
  const [ink, setInk] = useState<string>('');
  const [include, setInclude] = useState<Record<string, boolean>>({});
  const [lockOverride, setLockOverride] = useState<Record<string, boolean>>({});
  const [mode, setMode] = useState<InkUpdateMode>('replace_all');
  const [result, setResult] = useState<string | null>(null);
  /** Opening the video: which go (1, or 2 after an automatic retry), the file, and seconds waited */
  const [opening, setOpening] = useState<{ attempt: number; name: string; mb: number; since: number } | null>(null);
  const [openSeconds, setOpenSeconds] = useState(0);
  /** The last video chosen, so a failed read can be tried again without choosing it again */
  const lastFileRef = useRef<File | null>(null);
  const [canRetry, setCanRetry] = useState(false);
  /** The text reader that reads each card: loaded when this window opens (the first time on a device it downloads about 9 MB) */
  const [reader, setReader] = useState<{ status: 'idle' | 'loading' | 'ready' | 'error' } & ReaderLoad>({
    status: isScanReaderReady() ? 'ready' : 'idle',
    progress: isScanReaderReady() ? 1 : 0,
    label: '',
  });
  /** What happened when, for the last video (shown with an error so it can be sent to us) */
  const logRef = useRef<string[]>([]);
  const logStart = useRef(0);
  const log = (msg: string) => {
    logRef.current.push(`${((performance.now() - logStart.current) / 1000).toFixed(1)}s ${msg}`);
  };
  const [copiedLog, setCopiedLog] = useState(false);
  /** The ink My Cards was just updated for (offers the lock / keep / meld advice) */
  const [savedInk, setSavedInk] = useState<string | null>(null);
  const navigate = useNavigate();
  const [loginOpen, setLoginOpen] = useState(false);
  const [dragging, setDragging] = useState(false);
  const abortRef = useRef<AbortController | null>(null);
  const fileRef = useRef<HTMLInputElement>(null);

  const busy = phase === 'opening' || phase === 'preparing' || phase === 'finding' || phase === 'reading';

  const reset = () => {
    setPhase('intro');
    setError(null);
    setCards([]);
    setInclude({});
    setLockOverride({});
    setResult(null);
    setCanRetry(false);
    setOpening(null);
    setSavedInk(null);
    setVideoInfo(null);
    setUnread([]);
    setStopCount(0);
  };

  const close = () => {
    abortRef.current?.abort();
    if (phase === 'done') reset();
    onClose();
  };

  /** Load the text reader (reports progress); true when it's ready */
  const ensureReader = async () => {
    if (isScanReaderReady()) {
      setReader({ status: 'ready', progress: 1, label: msg('Card reader ready') });
      return true;
    }
    setReader((r) => ({ ...r, status: 'loading', label: r.label || 'Getting the card reader ready' }));
    try {
      await loadScanReader((p) => setReader({ status: p.progress >= 1 ? 'ready' : 'loading', ...p }));
      setReader({ status: 'ready', progress: 1, label: msg('Card reader ready') });
      return true;
    } catch {
      setReader({ status: 'error', progress: 0, label: msg('The card reader didn’t load') });
      return false;
    }
  };

  // Start loading the text reader as soon as the window opens, while the video is being chosen
  useEffect(() => {
    if (open) void ensureReader();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open]);

  // Keep the reader while the page is open (loading it again is slow on a phone); free it when leaving
  useEffect(() => () => void releaseScanReader(), []);

  // Escape closes (not while reading: use Stop)
  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && !busy) close();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open, busy, phase]);

  // Seconds spent opening the video (shown so it doesn't look stuck)
  useEffect(() => {
    if (phase !== 'opening' || !opening) return;
    setOpenSeconds(0);
    const t = window.setInterval(() => setOpenSeconds(Math.floor((Date.now() - opening.since) / 1000)), 500);
    return () => window.clearInterval(t);
  }, [phase, opening]);

  /** Find every card in the video and read it */
  const readVideo = async (file: File) => {
    if (!file.type.startsWith('video/') && !/\.(mp4|mov|m4v|webm|mkv)$/i.test(file.name)) {
      setError('That isn’t a video. Choose a screen recording (MP4 or MOV).');
      setCanRetry(false);
      return;
    }
    reset();
    lastFileRef.current = file;
    logRef.current = [];
    logStart.current = performance.now();
    setCopiedLog(false);
    log(`chose ${file.name} (${file.type || 'no type'}, ${(file.size / 1_048_576).toFixed(1)} MB) · reader ${isScanReaderReady() ? 'ready' : 'not ready'} · ${navigator.userAgent}`);
    const abort = new AbortController();
    abortRef.current = abort;
    setPhase('opening');
    let v: Awaited<ReturnType<typeof openVideo>> | null = null;
    try {
      // iPhones are often slow with a video the first time; a second go usually works, so try once more by itself
      for (let attempt = 1; !v; attempt += 1) {
        setOpening({ attempt, name: file.name, mb: file.size / 1_048_576, since: Date.now() });
        try {
          v = await openVideo(file, { signal: abort.signal, timeoutMs: OPEN_TIMEOUTS[attempt - 1] });
        } catch (err) {
          log(`open attempt ${attempt} failed: ${err instanceof Error ? err.message : String(err)}`);
          if (err instanceof VideoSlowError && attempt < OPEN_TIMEOUTS.length && !abort.signal.aborted) continue;
          throw err;
        }
      }
      log(`video open: ${v.width}×${v.height}, ${v.duration.toFixed(1)}s, turned ${v.rotate}°`);
      setOpening(null);
      // The reader must be ready before any card is read (the first time it's still downloading)
      if (!isScanReaderReady()) {
        setPhase('preparing');
        log('waiting for the card reader');
        if (!(await ensureReader())) throw new Error('The card reader didn’t load. Check your connection and press Try again.');
        if (abort.signal.aborted) throw new DOMException('Stopped', 'AbortError');
      }
      log('card reader ready');
      setVideoInfo({ name: file.name, seconds: Math.round(v.duration), cut: v.duration > MAX_VIDEO_SECONDS });
      const canvas = document.createElement('canvas');
      // A turned recording: check which way round from a frame in the middle
      if (v.rotate !== 0) {
        setPhase('finding');
        const probe = async () => {
          await seekTo(v!, v!.duration / 2);
          drawFrame(v!, canvas, Math.min(v!.width, 2600));
          return Boolean((await readImage(canvas)).result.card);
        };
        if (!(await probe())) {
          flipRotation(v);
          if (!(await probe())) flipRotation(v);
        }
      }
      setPhase('finding');
      setProgress(0);
      const stops = await findCardStops(v, setProgress, abort.signal);
      log(`found ${stops.length} card stops`);
      if (stops.length === 0) throw new Error('No cards found. Stay on each card for about a second while recording.');
      setStopCount(stops.length);

      setPhase('reading');
      const found: VideoCard[] = [];
      const missed: Array<{ t: number; thumb: string }> = [];
      for (let i = 0; i < stops.length; i += 1) {
        // The middle of the stop first; if no card is read there, other frames of the same stop
        let read: Awaited<ReturnType<typeof readImage>> | null = null;
        let t = stops[i].readTimes[0];
        let firstThumb = '';
        for (const at of stops[i].readTimes) {
          if (abort.signal.aborted) throw new DOMException('Stopped', 'AbortError');
          await seekTo(v, at);
          drawFrame(v, canvas, Math.min(v.width, 2600));
          const thumb = detailsThumb(canvas);
          if (!firstThumb) firstThumb = thumb;
          setReading({ done: i, total: stops.length, thumb });
          const r = await readImage(canvas);
          if (r.result.card) {
            read = r;
            t = at;
            break;
          }
        }
        if (!read) {
          // e.g. the phone's Control Centre when stopping the recording: shown in the review so a missed card can be spotted
          log(`stop ${stops[i].start.toFixed(1)}–${stops[i].end.toFixed(1)}s: no card read (${stops[i].readTimes.length} frames tried)`);
          missed.push({ t: stops[i].readTimes[0], thumb: firstThumb });
          continue;
        }
        if (t !== stops[i].readTimes[0]) log(`stop ${stops[i].start.toFixed(1)}–${stops[i].end.toFixed(1)}s: read at ${t.toFixed(1)}s`);
        const { stats, needsCheck } = scanToStats(read.result, visagesRef.current);
        found.push({
          id: newId(),
          t,
          thumb: detailsThumb(canvas),
          scan: read.result,
          stats,
          needsCheck,
          locked: detectLocked(canvas, read.lines, read.width),
          copyOfPrevious: false,
          sameAsPrevious: false,
          seenEarlier: false,
        });
        setCards([...found]);
      }
      // Same rolls twice. Right after each other: a second copy when the padlocks differ,
      // otherwise probably the same card twice (e.g. a notification covered it). Later on:
      // probably seen again. Each can be ticked if it really is another copy.
      found.forEach((c, i) => {
        if (!c.stats) return;
        const prev = found[i - 1];
        if (prev?.stats && sameStats(prev.stats, c.stats)) {
          if (prev.locked !== null && c.locked !== null && prev.locked !== c.locked) c.copyOfPrevious = true;
          else c.sameAsPrevious = true;
        } else if (found.slice(0, i).some((p) => p.stats && sameStats(p.stats, c.stats!))) c.seenEarlier = true;
      });
      // The ink most cards have
      const votes = new Map<string, number>();
      for (const c of found) if (c.stats && c.stats.quality === COMPARE_QUALITY) votes.set(normInk(c.stats.ink), (votes.get(normInk(c.stats.ink)) ?? 0) + 1);
      setInk([...votes.entries()].sort((a, b) => b[1] - a[1])[0]?.[0] ?? '');
      log(`read ${found.length} cards, ${missed.length} stops without a card`);
      setCards(found);
      setUnread(missed);
      setPhase('review');
      if (found.length === 0) setError('No cards could be read. Record the Visage screen with a card’s details on the right.');
    } catch (err) {
      log(`stopped: ${err instanceof Error ? `${err.name}: ${err.message}` : String(err)}`);
      if (err instanceof DOMException && err.name === 'AbortError') {
        setPhase('intro');
        setError(null);
        setCanRetry(Boolean(lastFileRef.current));
      } else {
        setPhase('intro');
        setCanRetry(true);
        setError(
          err instanceof VideoSlowError
            ? `${err.message} Phones are sometimes slow with a video the first time: press Try again, it usually works the second time. If it still won’t open, open this page on the phone that recorded it, or set Settings → Camera → Formats → Most Compatible and record again.`
            : err instanceof VideoFormatError
              ? `${err.message} If it’s an iPhone recording, open this page on that iPhone (Safari plays it), or set Settings → Camera → Formats → Most Compatible and record again.`
              : err instanceof Error
                ? err.message
                : 'Couldn’t read that video.',
        );
      }
    } finally {
      v?.close();
      abortRef.current = null;
    }
  };

  const skipReason = (c: VideoCard): Skip => {
    if (!c.stats || c.stats.quality !== COMPARE_QUALITY) return 'not-superior';
    if (ink && normInk(c.stats.ink) !== ink) return 'other-ink';
    if (c.sameAsPrevious) return 'repeat';
    if (c.seenEarlier) return 'seen';
    return null;
  };
  const isIncluded = (c: VideoCard) => (skipReason(c) === 'not-superior' ? false : include[c.id] ?? skipReason(c) === null);
  const lockOf = (c: VideoCard) => lockOverride[c.id] ?? c.locked ?? false;

  const chosen = cards.filter(isIncluded);
  const inks = useMemo(() => {
    const set = new Set<string>();
    for (const c of cards) if (c.stats && c.stats.quality === COMPARE_QUALITY) set.add(normInk(c.stats.ink));
    return [...set];
  }, [cards]);

  const existing = useMemo(() => myCards.map((r) => ({ id: r.id, stats: rowToStats(r), locked: r.is_locked })), [myCards]);
  // Copies used in a set: when a card changed in the game, the copy in a set is updated first
  const { data: myBuilds = [] } = useMyVisageBuilds();
  const cardsInSets = useMemo(() => {
    const ids = new Set<string>();
    for (const b of myBuilds) for (const id of Object.values(b.matched_card_ids ?? {})) if (typeof id === 'string') ids.add(id);
    return ids;
  }, [myBuilds]);
  const plan = useMemo(
    () => (ink ? planInkUpdate(existing, chosen.map((c) => ({ stats: c.stats!, locked: lockOf(c) })), ink, mode, cardsInSets) : null),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [existing, chosen.map((c) => `${c.id}:${lockOf(c)}`).join(','), ink, mode, cardsInSets],
  );
  const finalCount = plan ? myCards.length - plan.remove.length + plan.add.length : myCards.length;
  const inkCfg = ink ? getInkConfig(ink) : null;

  const save = async () => {
    if (!plan) return;
    setError(null);
    if (finalCount > MY_CARDS_LIMIT) {
      setError(`That would make ${finalCount} cards in My Cards (${MY_CARDS_LIMIT} max). Untick some cards or remove others first.`);
      return;
    }
    try {
      const { added } = await applyUpdate.mutateAsync(plan);
      const parts = [`${added} added`];
      if (plan.update.length) parts.push(`${plan.update.length} updated (new level or slots, still in their sets)`);
      if (plan.kept.length) parts.push(`${plan.kept.length} already saved and kept`);
      if (plan.remove.length) parts.push(`${plan.remove.length} removed`);
      if (plan.untouched.length) parts.push(`${plan.untouched.length} not in the video left as they were`);
      setResult(`${inkCfg?.name ?? 'Ink'} updated: ${parts.join(', ')}.`);
      setSavedInk(ink);
      setPhase('done');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Couldn’t update My Cards.');
    }
  };

  const inkGuard = useCompareInkGuard();
  const sendToCompare = () => {
    inkGuard.add(
      chosen.map((c) => ({ source: 'scan' as const, stats: c.stats, needsCheck: c.needsCheck, scan: c.scan })),
      (res) => {
        const parts = [`${res.added.length} card${res.added.length === 1 ? '' : 's'} added to the compare list`];
        if (res.duplicates) parts.push(`${res.duplicates} already there`);
        if (res.overLimit) parts.push(`${res.overLimit} didn’t fit`);
        setResult(`${parts.join(' · ')}.`);
        setPhase('done');
      },
    );
  };

  /** Put this ink's saved cards in the compare list and open the lock / keep / meld advice */
  const openCleanup = () => {
    if (!savedInk) return;
    const rows = myCards.filter((r) => normInk(r.ink_type) === savedInk);
    const points = Math.max(0, ...rows.map((r) => visages.find((v) => v.id === r.visage_id)?.points ?? 0));
    inkGuard.add(
      rows.map((r) => ({ source: 'saved' as const, savedId: r.id, stats: rowToStats(r) })),
      () => {
        close();
        navigate('/gallery/compare', { state: { focus: { mode: 'ink', key: `ink:${savedInk}:${points}` } } });
      },
    );
  };

  if (!open) return null;

  const pct = Math.round(progress * 100);

  return createPortal(
    <div className="fixed inset-0 z-[130] flex items-center justify-center p-3 sm:p-4">
      <div className="fixed inset-0 bg-black/80 backdrop-blur-sm" onClick={busy ? undefined : close} />
      <div
        role="dialog"
        aria-modal="true"
        aria-label={tx('Update from a video')}
        onDragOver={(e) => {
          e.preventDefault();
          if (phase === 'intro') setDragging(true);
        }}
        onDragLeave={() => setDragging(false)}
        onDrop={(e) => {
          e.preventDefault();
          setDragging(false);
          const f = e.dataTransfer.files?.[0];
          if (f && phase === 'intro') void readVideo(f);
        }}
        className="mho-panel-deep relative w-full max-w-3xl max-h-[92vh] overflow-y-auto p-4 sm:p-5 space-y-4 text-white shadow-2xl"
      >
        <div className="flex items-start gap-3">
          <Film size={22} className="mt-0.5 shrink-0 text-mh-gold-400" />
          <div className="min-w-0 flex-1">
            <h2 className="font-display text-base font-bold">{tx('Update from a video')}</h2>
            <p className="mt-0.5 flex items-center gap-1.5 text-[11px] text-emerald-300/90">
              <ShieldCheck size={12} />{' '}{tx('Read on your device: the video is never uploaded.')}
            </p>
          </div>
          <button type="button" onClick={close} disabled={busy} className="text-[var(--text-secondary)] hover:text-white disabled:opacity-40" title={tx('Close')}>
            <X size={18} />
          </button>
        </div>

        <input
          ref={fileRef}
          type="file"
          accept="video/*,.mov,.mp4,.m4v,.webm"
          className="hidden"
          onChange={(e) => {
            const f = e.target.files?.[0];
            e.target.value = '';
            if (f) void readVideo(f);
          }}
        />

        {phase === 'intro' && (
          <>
            <button
              type="button"
              onClick={() => fileRef.current?.click()}
              className={cn(
                'flex w-full flex-col items-center justify-center gap-2 rounded-2xl border-2 border-dashed px-4 py-7 text-center transition-colors',
                dragging ? 'border-mh-gold-400 bg-mh-gold-500/10' : 'border-white/20 bg-black/30 hover:border-mh-gold-500/60 hover:bg-black/40',
              )}
            >
              <Upload size={26} className="text-mh-gold-400" />
              <span className="text-sm font-bold">{tx('Choose a screen recording')}</span>
              <span className="text-[11px] text-[var(--text-secondary)]">{tx('MP4 or MOV, up to')}{' '}{MAX_VIDEO_SECONDS / 60}{' '}{tx('minutes. You can also drop it here.')}</span>
            </button>

            {/* The text reader: loading while the video is chosen */}
            <p className="flex items-center justify-center gap-1.5 text-[11px] text-mh-slate-400" data-video-reader={reader.status}>
              {reader.status === 'ready' ? (
                <>
                  <Check size={12} className="text-emerald-400" />{' '}{tx('Card reader ready')}
                </>
              ) : reader.status === 'error' ? (
                <>
                  <AlertTriangle size={12} className="text-amber-400" />{' '}{tx('The card reader didn’t load: it’s tried again when you choose a video.')}
                </>
              ) : (
                <>
                  <Loader2 size={12} className="animate-spin text-mh-gold-400" /> {tx(reader.label || tx('Getting the card reader ready'))}…{' '}
                  {Math.round(reader.progress * 100)}% <span className="text-mh-slate-500">{tx('(first time only, about 9 MB)')}</span>
                </>
              )}
            </p>

            {(error || (canRetry && lastFileRef.current)) && (
              <div className={cn('flex flex-wrap items-start gap-2 rounded-lg border px-3 py-2 text-xs', error ? 'border-red-500/30 bg-red-500/10 text-red-200' : 'border-white/10 bg-black/30 text-mh-slate-300')} data-video-error={error ? '' : undefined}>
                {error && <AlertTriangle size={14} className="mt-0.5 shrink-0" />}
                <p className="min-w-0 flex-1">{tx(error ?? tx('Stopped reading {value}.', { value: lastFileRef.current?.name ?? 'the video' }))}</p>
                {canRetry && lastFileRef.current && (
                  <button
                    type="button"
                    onClick={() => lastFileRef.current && void readVideo(lastFileRef.current)}
                    className="btn-mho-gold flex shrink-0 items-center gap-1.5 !px-3 !py-1.5 !text-xs font-bold"
                    data-video-retry=""
                  >
                    <RefreshCw size={13} />{' '}{tx('Try again')}
                  </button>
                )}
                {error && logRef.current.length > 0 && (
                  <details className="w-full text-[10px] text-red-200/80" data-video-log="">
                    <summary className="cursor-pointer select-none">{tx('What happened (to send us if it keeps failing)')}</summary>
                    <pre className="mt-1 max-h-40 overflow-auto whitespace-pre-wrap rounded bg-black/40 p-2 font-mono text-[10px] text-mh-slate-300">
                      {tx(logRef.current.join('\n'))}
                    </pre>
                    <button
                      type="button"
                      onClick={() => {
                        void navigator.clipboard?.writeText(logRef.current.join('\n')).then(() => setCopiedLog(true));
                      }}
                      className="mt-1 font-semibold text-red-100 underline"
                    >
                      {copiedLog ? 'Copied' : 'Copy'}
                    </button>
                  </details>
                )}
              </div>
            )}

            <div className="grid gap-3 sm:grid-cols-[1fr_1.1fr]">
              <div className="rounded-xl border border-white/10 bg-black/30 p-3 space-y-2">
                <p className="text-[11px] font-bold uppercase tracking-wider text-mh-gold-400">{tx('How to record')}</p>
                <ol className="list-decimal space-y-1.5 pl-4 text-[11px] text-mh-slate-300">
                  <li>
                    {tx('In the game open')}{' '}<strong className="text-white">{tx('Visage')}</strong>{' '}{tx('and use')}{' '}<strong className="text-white">{tx('Set Filter')}</strong>{' '}{tx('to show one ink, e.g. Ink of Frost.')}
                  </li>
                  <li>
                    {tx('Start a screen recording:')}
                    <ul className="mt-0.5 list-disc space-y-0.5 pl-4 text-mh-slate-400">
                      <li>
                        <strong className="text-mh-slate-200">{tx('iPhone / iPad:')}</strong>{' '}{tx('Control Centre → Screen Recording.')}
                      </li>
                      <li>
                        <strong className="text-mh-slate-200">{tx('Android:')}</strong>{' '}{tx('Quick Settings → Screen recorder (on Samsung also in Game Booster).')}
                      </li>
                    </ul>
                  </li>
                  <li>
                    {tx('Tap each card in turn and')}{' '}<strong className="text-white">{tx('stay on it for about a second')}</strong>{tx(', until its details on the right stop changing. Scroll down for the rest.')}
                  </li>
                  <li>{tx('Stop the recording and choose it above.')}</li>
                </ol>
                <p className="text-[10px] text-mh-slate-500">
                  {tx('Turn on Do Not Disturb so notifications don’t cover the cards. Record the screen itself: filming it with another phone won’t read well. If an iPhone video won’t open here, open this page on that iPhone, or set Settings → Camera → Formats → Most Compatible and record again.')}
                </p>
              </div>
              <div className="rounded-xl border border-white/10 bg-black/30 p-3 space-y-2">
                <p className="text-[11px] font-bold uppercase tracking-wider text-mh-gold-400">{tx('The screen to record')}</p>
                <img
                  src="/images/scan/scan-example-details.webp"
                  alt={tx('Example: the Visage screen with a card\'s details on the right')}
                  loading="lazy"
                  className="w-full rounded-lg border border-white/10"
                />
                <p className="text-[10px] text-mh-slate-500">
                  {tx('Your cards on the left, the chosen card’s name, level and effects on the right. Locked cards (gold padlock) are saved as locked.')}
                </p>
              </div>
            </div>
          </>
        )}

        {phase === 'opening' && opening && (
          <div className="flex flex-col items-center gap-3 py-6 text-center" data-video-opening={opening.attempt}>
            <p className="flex items-center gap-2 text-sm font-semibold text-mh-slate-200">
              <Loader2 size={16} className="animate-spin text-mh-gold-400" />
              {opening.attempt === 1 ? tx('Opening your video…') : tx('Still opening: trying again…')}
              <span className="font-mono text-xs text-mh-slate-400">{openSeconds}s</span>
            </p>
            <p className="text-[10px] text-mh-slate-500">
              {tx(opening.name)} · {opening.mb >= 10 ? Math.round(opening.mb) : tx(opening.mb.toFixed(1))}{' '}{tx('MB')}
            </p>
            {(opening.attempt > 1 || openSeconds >= 8) && (
              <p className="max-w-sm text-[11px] leading-relaxed text-mh-slate-400">
                {opening.attempt === 1
                  ? tx('Phones can take a while to open a video the first time. Keep this page open; if it doesn’t open, it’s tried again by itself.')
                  : tx('The second go usually works. Keep this page open and the screen on.')}
              </p>
            )}
            <button type="button" onClick={() => abortRef.current?.abort()} className="text-[11px] font-semibold text-mh-slate-400 hover:text-white">
              {tx('Stop')}
            </button>
          </div>
        )}

        {phase === 'preparing' && (
          <div className="flex flex-col items-center gap-3 py-6 text-center" data-video-preparing="">
            <p className="flex items-center gap-2 text-sm font-semibold text-mh-slate-200">
              <Loader2 size={16} className="animate-spin text-mh-gold-400" />
              {tx(reader.label || tx('Getting the card reader ready'))}… {Math.round(reader.progress * 100)}%
            </p>
            <div className="h-1.5 w-64 overflow-hidden rounded-full bg-white/10">
              <div className="h-full rounded-full bg-mh-gold-400 transition-all" style={{ width: `${Math.round(reader.progress * 100)}%` }} />
            </div>
            <p className="max-w-sm text-[11px] leading-relaxed text-mh-slate-400">
              {tx('The first time on this device the card reader downloads (about 9 MB). After that it’s ready straight away.')}
            </p>
            <button type="button" onClick={() => abortRef.current?.abort()} className="text-[11px] font-semibold text-mh-slate-400 hover:text-white">
              {tx('Stop')}
            </button>
          </div>
        )}

        {(phase === 'finding' || phase === 'reading') && (
          <div className="flex flex-col items-center gap-3 py-5" data-video-progress="">
            {phase === 'reading' && reading.thumb && <img src={reading.thumb} alt="" className="max-h-44 rounded-lg border border-white/10" />}
            <p className="flex items-center gap-2 text-sm font-semibold text-mh-slate-200">
              <Loader2 size={16} className="animate-spin text-mh-gold-400" />
              {phase === 'finding' ? tx('Finding the cards… {pct}%', { pct }) : tx('Reading card {value} of {total}', { value: reading.done + 1, total: reading.total })}
            </p>
            <div className="h-1.5 w-64 overflow-hidden rounded-full bg-white/10">
              <div
                className="h-full rounded-full bg-mh-gold-400 transition-all"
                style={{ width: `${phase === 'finding' ? pct * 0.3 : 30 + (70 * reading.done) / Math.max(1, reading.total)}%` }}
              />
            </div>
            {videoInfo && (
              <p className="text-[10px] text-mh-slate-500">
                {tx(videoInfo.name)} · {videoInfo.seconds}s{videoInfo.cut ? tx(' (only the first {value} minutes are read)', { value: MAX_VIDEO_SECONDS / 60 }) : ''}
                {cards.length > 0 && tx(' · {count} card{value} so far', { count: cards.length, value: cards.length === 1 ? '' : 's' })}
              </p>
            )}
            <button type="button" onClick={() => abortRef.current?.abort()} className="text-[11px] font-semibold text-mh-slate-400 hover:text-white">
              {tx('Stop')}
            </button>
          </div>
        )}

        {phase === 'review' && (
          <div className="space-y-3" data-video-review="">
            <div className="flex flex-wrap items-center gap-2 text-xs">
              <p className="text-mh-slate-300">
                <strong className="text-white">{cards.length}</strong>{' '}{tx(cards.length === 1 ? 'card' : 'cards')}{' '}{tx('read from')}{' '}
                <strong className="text-white" data-video-stops={stopCount}>{stopCount}</strong>{' '}{tx(stopCount === 1 ? 'stop' : 'stops')}
                {videoInfo && <>{' '}{tx('in')}{' '}{videoInfo.seconds}{tx('s of video')}</>} · <strong className="text-white">{chosen.length}</strong>{' '}{tx('ticked ·')}{' '}
                <span className="inline-flex items-center gap-0.5" data-video-locked-count={cards.filter((c) => c.locked).length}>
                  <img src="/img/ui/lock.png" alt="" className="h-3 w-3" />
                  <strong className="text-white">{cards.filter((c) => c.locked).length}</strong>{' '}{tx('locked in the game')}
                </span>
              </p>
              {inks.length > 0 && (
                <div className="ml-auto flex items-center gap-1.5" data-video-ink={ink}>
                  <span className="text-[10px] uppercase tracking-wider text-mh-slate-400">{tx('Ink')}</span>
                  {inks.map((k) => {
                    const cfg = getInkConfig(k);
                    return (
                      <button
                        key={k}
                        type="button"
                        onClick={() => {
                          setInk(k);
                          setInclude({});
                        }}
                        aria-pressed={ink === k}
                        title={tx(cfg.name)}
                        className={cn(
                          'flex items-center gap-1 rounded-lg border px-2 py-1 text-[11px] font-bold',
                          ink === k ? cn(cfg.bg, cfg.border, cfg.text) : 'border-white/10 bg-white/5 text-mh-slate-400 hover:text-white',
                        )}
                      >
                        <InkIconComponent iconName={cfg.iconName} size={13} />
                        {tx(cfg.shortName)}
                      </button>
                    );
                  })}
                </div>
              )}
            </div>

            {error && (
              <p className="flex items-start gap-2 rounded-lg border border-red-500/30 bg-red-500/10 px-3 py-2 text-xs text-red-200">
                <AlertTriangle size={14} className="mt-0.5 shrink-0" /> {tx(error)}
              </p>
            )}

            <ul className="grid gap-2 sm:grid-cols-2 lg:grid-cols-3" data-video-cards="">
              {cards.map((c) => {
                const v = c.stats ? visages.find((x) => x.id === c.stats!.visageId) ?? null : null;
                const skip = skipReason(c);
                const on = isIncluded(c);
                const locked = lockOf(c);
                return (
                  <li
                    key={c.id}
                    data-video-card={v?.name ?? ''}
                    data-included={on ? 'true' : 'false'}
                    data-locked={locked ? 'true' : 'false'}
                    className={cn('flex gap-2 rounded-xl border p-2', on ? 'border-amber-400/40 bg-amber-500/[0.06]' : 'border-white/10 bg-black/30 opacity-70')}
                  >
                    <img src={c.thumb} alt={tx('What the video showed for {value}', { value: v?.name ?? 'this card' })} className="h-28 w-auto shrink-0 rounded-md border border-white/10 object-contain" />
                    <div className="min-w-0 flex-1 space-y-1">
                      <div className="flex items-start gap-1.5">
                        {v && <VisageIcon visage={v} rarity="superior" className="h-8 w-8 shrink-0" />}
                        <div className="min-w-0 flex-1">
                          <p className="truncate text-xs font-bold">{tx(v?.name.replace(/^Visage:\s*/, '') ?? tx('Unknown card'))}</p>
                          <p className="text-[10px] text-mh-slate-400">
                            {c.scan.quality !== COMPARE_QUALITY ? tx(c.scan.quality) : `Lv ${c.scan.level ?? '?'}`} · {c.stats?.slots.length ?? 0}{' '}{tx('slot')}
                            {(c.stats?.slots.length ?? 0) === 1 ? '' : 's'} ·{' '}
                            {c.locked === null && lockOverride[c.id] === undefined ? (
                              <span className="text-amber-300" title={tx('The padlock next to Cost couldn’t be seen: tap the lock to set it')}>{tx('padlock not seen')}</span>
                            ) : locked ? (
                              <span className="font-semibold text-amber-300">{lockOverride[c.id] === undefined ? tx('locked in the game') : 'locked'}</span>
                            ) : (
                              <span>{tx('not locked')}</span>
                            )}
                          </p>
                        </div>
                        <button
                          type="button"
                          onClick={() => setLockOverride((o) => ({ ...o, [c.id]: !locked }))}
                          title={c.locked === null ? tx('Couldn’t see the padlock: tap to set it') : locked ? tx('Locked in the game') : tx('Not locked')}
                          aria-label={locked ? tx('Locked: tap to unlock') : tx('Not locked: tap to lock')}
                          aria-pressed={locked}
                          className={cn('shrink-0 rounded-md border p-0.5', locked ? 'border-amber-400/60 bg-amber-500/20' : 'border-white/10 opacity-50 hover:opacity-100')}
                        >
                          <img src="/img/ui/lock.png" alt="" className="h-4 w-4 object-contain" />
                        </button>
                      </div>
                      <ul className="space-y-px text-[10px] text-mh-slate-300">
                        {c.scan.base.map((b, i) => (
                          <li key={i} className="flex justify-between gap-1">
                            <span className="truncate">{tx(shortEffect(b.effect))}</span>
                            <span className="shrink-0 font-mono">
                              +{b.value}% <span className={b.tier ? 'text-mh-slate-400' : 'text-amber-300'}>T{b.tier ?? '?'}</span>
                            </span>
                          </li>
                        ))}
                      </ul>
                      <div className="flex flex-wrap gap-1 text-[9px] font-bold">
                        {c.needsCheck && <span className="rounded border border-amber-500/40 px-1 text-amber-300" title={tx('Compare with the picture')}>{tx('Check')}</span>}
                        {skip === 'not-superior' && <span className="rounded border border-white/15 px-1 text-mh-slate-400">{tx('Only Superior cards are saved')}</span>}
                        {skip === 'other-ink' && (
                          <span
                            className="rounded border border-white/15 px-1 text-mh-slate-400"
                            title={tx('Not {value}. Tick it to add it to My Cards too: only {value2} cards are ever replaced.', { value: inkCfg?.name ?? 'this ink', value2: inkCfg?.shortName ?? 'this ink' })}
                          >
                            {tx('Another ink')}{c.stats ? ` · ${getInkConfig(c.stats.ink).shortName}` : ''}
                          </span>
                        )}
                        {skip === 'repeat' && (
                          <span className="rounded border border-white/15 px-1 text-mh-slate-400" title={tx('Same rolls and padlock as the card before it. Tick it if it\'s another copy.')}>
                            {tx('Same as the card before')}
                          </span>
                        )}
                        {skip === 'seen' && <span className="rounded border border-white/15 px-1 text-mh-slate-400" title={tx('Same rolls as a card earlier in the video. Tick it if it\'s another copy.')}>{tx('Seen earlier')}</span>}
                        {c.copyOfPrevious && <span className="rounded border border-sky-500/40 px-1 text-sky-300" title={tx('Same rolls as the card before it')}>{tx('2nd copy')}</span>}
                      </div>
                      {skip !== 'not-superior' && (
                        <label className="flex cursor-pointer items-center gap-1.5 text-[11px] font-semibold text-mh-slate-200">
                          <input
                            type="checkbox"
                            checked={on}
                            onChange={() => setInclude((m) => ({ ...m, [c.id]: !on }))}
                            className="accent-amber-400"
                            aria-label={tx('Include {value}', { value: v?.name ?? 'card' })}
                          />
                          {tx('Include')}
                        </label>
                      )}
                    </div>
                  </li>
                );
              })}
            </ul>

            {/* Stops where no card was read: usually a menu or the phone's own screen, but a missed card shows up here */}
            {unread.length > 0 && (
              <details className="rounded-xl border border-white/10 bg-black/30 p-2 text-xs" data-video-unread={unread.length}>
                <summary className="cursor-pointer select-none text-mh-slate-300">
                  {unread.length} stop{unread.length === 1 ? '' : 's'} with no card read
                  <span className="text-mh-slate-500"> · usually a menu or the phone’s own screen. If a card is shown here, record it again and stay on it a little longer.</span>
                </summary>
                <ul className="mt-2 flex flex-wrap gap-2">
                  {unread.map((u) => (
                    <li key={u.t} className="flex flex-col items-center gap-0.5">
                      <img src={u.thumb} alt={`What the video showed at ${u.t.toFixed(1)}s`} className="h-24 w-auto rounded-md border border-white/10 object-contain" />
                      <span className="text-[10px] text-mh-slate-500">{u.t.toFixed(1)}s</span>
                    </li>
                  ))}
                </ul>
              </details>
            )}

            {/* Save */}
            {user ? (
              <div className="rounded-xl border border-white/10 bg-black/30 p-3 space-y-2" data-video-save="">
                <p className="flex items-center gap-1.5 text-xs font-bold">
                  {tx('Update')}{' '}{inkCfg && <InkIconComponent iconName={inkCfg.iconName} size={13} />}
                  {tx(inkCfg?.name ?? tx('this ink'))}{' '}{tx('in My Cards')}
                </p>
                <div className="grid gap-1.5 sm:grid-cols-3">
                  {(Object.keys(MODE_TEXT) as InkUpdateMode[]).map((m) => (
                    <label
                      key={m}
                      className={cn(
                        'flex cursor-pointer items-start gap-2 rounded-lg border p-2 text-[11px]',
                        mode === m ? 'border-amber-400/70 bg-amber-500/10' : 'border-white/10 bg-white/5 hover:border-white/25',
                      )}
                    >
                      <input type="radio" name="video-mode" checked={mode === m} onChange={() => setMode(m)} className="mt-0.5 accent-amber-400" />
                      <span>
                        <span className="flex flex-wrap items-center gap-1 font-bold text-white">
                          {tx(MODE_TEXT[m].before)}
                          {inkCfg && (
                            <span className={cn('inline-flex items-center gap-0.5', inkCfg.text)}>
                              <InkIconComponent iconName={inkCfg.iconName} size={12} />
                              {tx(inkCfg.shortName)}
                            </span>
                          )}
                          {tx('cards')}
                        </span>
                        <span className="text-mh-slate-400">{tx(MODE_TEXT[m].help)}</span>
                      </span>
                    </label>
                  ))}
                </div>
                {plan && (
                  <p className="text-[11px] text-mh-slate-300" data-video-plan="">
                    {tx('Adds')}{' '}<strong className="text-white">{plan.add.length}</strong>{' '}{tx('· keeps')}{' '}<strong className="text-white">{plan.kept.length}</strong>{' '}{tx('already saved (notes and set stay)')}
                    {plan.update.length > 0 && (
                      <>
                        {' '}{tx('· updates')}{' '}<strong className="text-emerald-300">{plan.update.length}</strong>{' '}{tx('that changed in the game (they stay in their sets)')}
                      </>
                    )}{' '}
                    {tx('· removes')}{' '}<strong className={plan.remove.length ? 'text-red-300' : 'text-white'}>{plan.remove.length}</strong>
                    {plan.untouched.length > 0 && (
                      <>
                        {' '}{tx('· leaves')}{' '}<strong className="text-white">{plan.untouched.length}</strong>{' '}{tx('not in the video')}
                      </>
                    )}
                    <span className="text-mh-slate-500">{' '}{tx('· My Cards:')}{' '}{finalCount} / {MY_CARDS_LIMIT}</span>
                  </p>
                )}
                <div className="flex flex-wrap justify-end gap-2">
                  <button type="button" onClick={sendToCompare} disabled={chosen.length === 0} className="btn-mho-panel flex items-center gap-1.5 !px-3 !py-1.5 !text-xs font-bold disabled:opacity-40">
                    <Layers size={13} />{' '}{tx('Add to compare list instead')}
                  </button>
                  <button
                    type="button"
                    onClick={save}
                    disabled={!plan || applyUpdate.isPending || (plan.add.length + plan.remove.length + plan.update.length + plan.lock.length + plan.unlock.length === 0)}
                    className="btn-mho-gold flex items-center gap-1.5 !px-3 !py-1.5 !text-xs font-bold disabled:opacity-40"
                  >
                    {applyUpdate.isPending ? <Loader2 size={13} className="animate-spin" /> : <Check size={13} />}{' '}{tx('Update My Cards')}
                  </button>
                </div>
              </div>
            ) : (
              <div className="flex flex-wrap items-center gap-2 rounded-xl border border-white/10 bg-black/30 p-3 text-[11px] text-mh-slate-300" data-video-save="">
                <span className="flex-1">{tx('Sign in to keep these in My Cards, or compare them on this device.')}</span>
                <button type="button" onClick={() => setLoginOpen(true)} className="btn-mho-panel flex items-center gap-1.5 !px-3 !py-1.5 !text-xs font-bold">
                  <LogIn size={13} />{' '}{tx('Sign in')}
                </button>
                <button type="button" onClick={sendToCompare} disabled={chosen.length === 0} className="btn-mho-gold flex items-center gap-1.5 !px-3 !py-1.5 !text-xs font-bold disabled:opacity-40">
                  <Layers size={13} />{' '}{tx('Add')}{' '}{chosen.length}{' '}{tx('to compare list')}
                </button>
              </div>
            )}

            <button type="button" onClick={reset} className="text-[11px] font-semibold text-mh-slate-400 hover:text-white">
              {tx('Choose another video')}
            </button>
          </div>
        )}

        {phase === 'done' && (
          <div className="space-y-3 py-2 text-center" data-video-done="">
            <p className="flex items-center justify-center gap-2 text-sm font-semibold text-emerald-200">
              <Check size={16} /> {tx(result)}
            </p>
            {savedInk && (
              <div className="mx-auto max-w-md rounded-lg border border-amber-500/40 bg-amber-500/10 p-3 text-left text-xs text-amber-100/90">
                <p className="mb-2">
                  {tx('Next: see which')}{' '}{tx(inkCfg?.name ?? '')}{' '}{tx('cards to')}{' '}<strong>{tx('lock')}</strong>{tx(', which to')}{' '}<strong>{tx('assign')}</strong>{' '}{tx('to an adventurer and leave at Lv 1, and which to send to')}{' '}<strong>{tx('Visage Meld → Quick Add')}</strong>.
                </p>
                <button
                  type="button"
                  onClick={openCleanup}
                  className="btn-mho-gold flex items-center gap-1.5 !px-3 !py-1.5 !text-xs font-bold"
                  data-video-cleanup=""
                >
                  {tx('Lock, keep or meld these')}{' '}<ArrowRight size={13} />
                </button>
              </div>
            )}
            <div className="flex flex-wrap justify-center gap-2">
              <Link to="/gallery/my-cards" onClick={close} className="btn-mho-panel flex items-center gap-1.5 !px-3 !py-1.5 !text-xs font-bold">
                {tx('My Cards')}
              </Link>
              <Link to="/gallery/compare" state={{ focus: { mode: 'ink' } }} onClick={close} className="btn-mho-gold flex items-center gap-1.5 !px-3 !py-1.5 !text-xs font-bold">
                {tx('Compare')}{' '}<ArrowRight size={13} />
              </Link>
            </div>
          </div>
        )}
      </div>
      <LoginModal open={loginOpen} onClose={() => setLoginOpen(false)} />
      {inkGuard.dialog}
    </div>,
    document.body,
  );
}
