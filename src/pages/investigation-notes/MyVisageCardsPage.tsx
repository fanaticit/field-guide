// ─────────────────────────────────────────────────────────────
// MyVisageCardsPage — /gallery/my-cards
// Every copy of a Visage card the hunter has saved (signed in, up to 150): lock the
// ones to keep (as in game), note which set each is in, add notes, and send cards
// to the compare list. Updating a card = scan it again, save the new copy and
// remove the old one. "Remove unlocked" clears an ink before scanning it again.
// ─────────────────────────────────────────────────────────────
import { useMemo, useState } from 'react';
import { Link, useNavigate } from 'react-router';
import { AlertTriangle, ArrowLeft, ArrowRight, Check, ExternalLink, Film, Layers, Loader2, LogIn, ScanLine, Search, Sparkles, StickyNote, Trash2, X } from 'lucide-react';
import { useAdminVisages } from '../../hooks/useAdminVisages';
import { useVisageCalculatorEngine } from '../../hooks/useVisageCalculatorData';
import { useUIStore } from '../../store/uiStore';
import { DEFAULT_SECTION_THEMES } from '../../config/themes';
import { useAuthStore } from '../../store/authStore';
import { getInkConfig, VISAGE_RARITY_CONFIG, type DBVisage, type VisageRarity } from '../../data/schemas/visage';
import VisageIcon from '../../components/visage/VisageIcon';
import LoginModal from '../../components/auth/LoginModal';
import VisageScanModal from './VisageScanModal';
import VisageVideoImport from './VisageVideoImport';
import { InkIconComponent } from './VisageCard';
import { useCompareStore } from '../../store/visageCompareStore';
import { useCompareInkGuard } from '../../components/visage/CompareInkGuard';
import {
  useMyVisageCards,
  useMyVisageBuilds,
  useUpdateVisageCard,
  useDeleteVisageCards,
  rowToStats,
  isMissingTable,
  MY_CARDS_LIMIT,
  type SavedVisageCardRow,
} from '../../hooks/useMyVisageCards';
import { analyseCompareCard, normInk, shortEffect, slotValueText, type CardAnalysis } from '../../lib/visageCompare';
import { WEIGHT_PRESETS } from '../../lib/visageWeights';
import type { RollRarity } from '../../lib/visageCalc';
import { cn } from '../../lib/utils';

const rarityBadge = (r: RollRarity | null) =>
  r ? VISAGE_RARITY_CONFIG[r.toLowerCase() as VisageRarity].badgeClass : 'border-white/15 bg-white/5 text-mh-slate-300';

export default function MyVisageCardsPage() {
  const navigate = useNavigate();
  const galleryTheme = useUIStore((s) => s.sectionThemes['/gallery'] ?? DEFAULT_SECTION_THEMES['/gallery']);
  const user = useAuthStore((s) => s.user);
  const authLoading = useAuthStore((s) => s.loading);

  const { data: visages = [], isLoading: loadingVisages } = useAdminVisages({ isActive: true, showSpoilers: true });
  const { calc, resketchDataset } = useVisageCalculatorEngine();
  const { data: cards = [], isLoading: loadingCards, error } = useMyVisageCards();
  const { data: builds = [] } = useMyVisageBuilds();
  const deleteCards = useDeleteVisageCards();

  const compareEntries = useCompareStore((s) => s.entries);
  const addToCompare = useCompareStore((s) => s.add);
  const removeFromCompare = useCompareStore((s) => s.remove);

  const [ink, setInk] = useState<string>('all');
  const [query, setQuery] = useState('');
  const [lockedOnly, setLockedOnly] = useState(false);
  const [confirmClearInk, setConfirmClearInk] = useState(false);
  const [notice, setNotice] = useState<string | null>(null);
  const [scanOpen, setScanOpen] = useState(false);
  const [videoOpen, setVideoOpen] = useState(false);
  const [loginOpen, setLoginOpen] = useState(false);

  // Verdict and roll colours for each card (stats only; no adventurer needed here)
  const analyses = useMemo(() => {
    const ctx = { visages, calc, resketch: resketchDataset, shares: WEIGHT_PRESETS[0].weights, wearerElement: null };
    const map = new Map<string, CardAnalysis>();
    for (const c of cards) map.set(c.id, analyseCompareCard(rowToStats(c), ctx));
    return map;
  }, [cards, visages, calc, resketchDataset]);

  const visageOf = (c: SavedVisageCardRow) => visages.find((v) => v.id === c.visage_id) ?? null;

  const inks = useMemo(() => {
    const counts = new Map<string, number>();
    for (const c of cards) counts.set(normInk(c.ink_type), (counts.get(normInk(c.ink_type)) ?? 0) + 1);
    return [...counts.entries()].sort((a, b) => getInkConfig(a[0]).shortName.localeCompare(getInkConfig(b[0]).shortName));
  }, [cards]);

  const shown = useMemo(() => {
    const q = query.trim().toLowerCase();
    return cards.filter(
      (c) =>
        (ink === 'all' || normInk(c.ink_type) === ink) &&
        (!lockedOnly || c.is_locked) &&
        (!q || (visageOf(c)?.name.toLowerCase().includes(q) ?? false) || (c.notes ?? '').toLowerCase().includes(q)),
    );
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [cards, ink, lockedOnly, query, visages]);

  /** Ink → cost → card name, each a section */
  const sections = useMemo(() => {
    const map = new Map<string, { ink: string; points: number; cards: SavedVisageCardRow[] }>();
    for (const c of shown) {
      const v = visageOf(c);
      const key = `${normInk(c.ink_type)}:${v?.points ?? 0}`;
      if (!map.has(key)) map.set(key, { ink: normInk(c.ink_type), points: v?.points ?? 0, cards: [] });
      map.get(key)!.cards.push(c);
    }
    for (const s of map.values()) s.cards.sort((a, b) => (visageOf(a)?.name ?? '').localeCompare(visageOf(b)?.name ?? '') || b.level - a.level);
    return [...map.values()].sort((a, b) => getInkConfig(a.ink).shortName.localeCompare(getInkConfig(b.ink).shortName) || b.points - a.points);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [shown, visages]);

  const inCompare = (id: string) => compareEntries.find((e) => e.savedId === id) ?? null;

  /** Add cards to the compare list; `open`: then go to the Compare page (on this group) */
  const inkGuard = useCompareInkGuard();
  const sendToCompare = (list: SavedVisageCardRow[], open?: { mode?: 'card' | 'ink'; key?: string }) => {
    const items = list.map((c) => ({ source: 'saved' as const, savedId: c.id, stats: rowToStats(c) }));
    const done = (res: ReturnType<typeof addToCompare>) => {
      if (open) {
        navigate('/gallery/compare', { state: { focus: open } });
        return;
      }
      const parts = [`${res.added.length} card${res.added.length === 1 ? '' : 's'} added to the compare list`];
      if (res.duplicates) parts.push(`${res.duplicates} already there`);
      if (res.overLimit) parts.push(`${res.overLimit} didn’t fit`);
      setNotice(parts.join(' · '));
    };
    // A set of cards: ask first if another ink is already in the compare list
    if (list.length > 1) inkGuard.add(items, done);
    else done(addToCompare(items));
  };

  const toggleCompare = (c: SavedVisageCardRow) => {
    const e = inCompare(c.id);
    if (e) removeFromCompare([e.id]);
    else sendToCompare([c]);
  };

  const inkCards = ink === 'all' ? [] : cards.filter((c) => normInk(c.ink_type) === ink);
  const unlockedInInk = inkCards.filter((c) => !c.is_locked);

  const loading = loadingVisages || (Boolean(user) && loadingCards) || authLoading;
  const missingTable = isMissingTable(error);

  return (
    <div data-rarity-theme={galleryTheme} className="section-theme space-y-4 max-w-7xl mx-auto pb-12 text-white">
      {/* Header */}
      <div className="mho-panel mho-card-rarity rounded-2xl p-3 sm:p-4 space-y-2 border border-white/10 bg-mh-slate-900/95">
        <div className="flex flex-wrap items-center gap-2 sm:gap-3">
          <Link
            to="/gallery"
            title="Back to Gallery"
            className="flex items-center gap-1.5 px-2.5 py-1.5 rounded-xl bg-white/5 hover:bg-white/10 border border-white/10 text-xs font-semibold text-mh-slate-300 hover:text-white transition-colors"
          >
            <ArrowLeft size={14} />
            <span className="hidden sm:inline">Gallery</span>
          </Link>
          <div className="flex items-center gap-2">
            <span className="text-[#FFD700] text-lg">❖</span>
            <h1 className="font-display text-lg sm:text-xl font-bold tracking-wide uppercase whitespace-nowrap">My Cards</h1>
            {user && !missingTable && (
              <span className="rounded-lg border border-white/10 bg-black/30 px-2 py-0.5 font-mono text-[11px] text-mh-slate-300" data-my-cards-count="">
                {cards.length} / {MY_CARDS_LIMIT}
              </span>
            )}
          </div>
          <div className="ml-auto flex items-center gap-2">
            <button
              type="button"
              onClick={() => setVideoOpen(true)}
              title="Read every card of an ink from a screen recording"
              className="flex items-center gap-1.5 rounded-lg border border-sky-500/40 bg-sky-500/10 px-2.5 py-1.5 text-[11px] font-bold text-sky-200 hover:bg-sky-500/20"
            >
              <Film size={13} /> <span className="hidden sm:inline">Update from a video</span><span className="sm:hidden">Video</span>
            </button>
            <button
              type="button"
              onClick={() => setScanOpen(true)}
              className="flex items-center gap-1.5 rounded-lg border border-mh-gold-500/50 bg-mh-gold-500/10 px-2.5 py-1.5 text-[11px] font-bold text-mh-gold-300 hover:bg-mh-gold-500/20"
            >
              <ScanLine size={13} /> <span className="hidden sm:inline">Scan screenshots</span><span className="sm:hidden">Scan</span>
            </button>
            <Link
              to="/gallery/compare"
              className="flex items-center gap-1.5 rounded-lg border border-white/15 bg-white/5 px-2.5 py-1.5 text-[11px] font-bold text-mh-slate-200 hover:text-white"
            >
              Compare{compareEntries.length > 0 ? ` (${compareEntries.length})` : ''} <ArrowRight size={13} />
            </Link>
          </div>
        </div>
        <p className="text-[11px] leading-snug text-mh-slate-400">
          Every copy you own, saved to your account. Pick an ink and press{' '}
          <span className="text-mh-slate-200 font-semibold">Lock, keep or meld</span> to see which cards to lock in the game, which to
          assign to an adventurer at Lv 1, and which to leave for Visage Meld’s Quick Add. Cards
          get here from a video, from scanned screenshots (saved on the Compare page), or from Check my Card’s Save button. When a card changes in game, scan it again, save
          the new copy and remove the old one.
        </p>
      </div>

      {loading ? (
        <div className="flex flex-col items-center justify-center p-12 text-mh-slate-400 gap-3">
          <Sparkles className="animate-spin text-amber-400" size={28} />
          <p className="font-display text-sm tracking-wide">Loading your cards…</p>
        </div>
      ) : !user ? (
        <div className="mho-panel rounded-2xl border border-white/10 p-6 text-center space-y-3" data-my-cards-signed-out="">
          <p className="font-display text-sm font-bold">Sign in to keep your cards</p>
          <p className="mx-auto max-w-md text-xs text-mh-slate-400">
            You can scan and compare cards without an account (they stay on this device). Sign in to save the copies you own, up to{' '}
            {MY_CARDS_LIMIT} cards, and see them on any device.
          </p>
          <div className="flex flex-wrap justify-center gap-2">
            <button type="button" onClick={() => setLoginOpen(true)} className="btn-mho-gold flex items-center gap-1.5 !px-3 !py-1.5 !text-xs font-bold">
              <LogIn size={13} /> Sign in
            </button>
            <Link to="/gallery/compare" className="btn-mho-panel flex items-center gap-1.5 !px-3 !py-1.5 !text-xs font-bold">
              Compare cards <ArrowRight size={13} />
            </Link>
          </div>
        </div>
      ) : missingTable ? (
        <p className="flex items-start gap-2 rounded-lg border border-amber-500/30 bg-amber-500/10 px-3 py-2 text-xs text-amber-200">
          <AlertTriangle size={14} className="mt-0.5 shrink-0" /> My Cards isn’t set up on the server yet (the user_visage_cards table is missing).
        </p>
      ) : cards.length === 0 ? (
        <div className="mho-panel rounded-2xl border border-white/10 p-6 text-center space-y-3" data-my-cards-empty="">
          <p className="font-display text-sm font-bold">No saved cards yet</p>
          <p className="mx-auto max-w-md text-xs text-mh-slate-400">
            Screen-record your cards one ink at a time and read them all from the video, scan screenshots and save them from the Compare page, or enter a card on Check my Card and press Save.
          </p>
          <div className="flex flex-wrap justify-center gap-2">
            <button type="button" onClick={() => setVideoOpen(true)} className="btn-mho-gold flex items-center gap-1.5 !px-3 !py-1.5 !text-xs font-bold">
              <Film size={13} /> Update from a video
            </button>
            <button type="button" onClick={() => setScanOpen(true)} className="btn-mho-panel flex items-center gap-1.5 !px-3 !py-1.5 !text-xs font-bold">
              <ScanLine size={13} /> Scan screenshots
            </button>
          </div>
        </div>
      ) : (
        <>
          {/* Filters */}
          <div className="mho-panel rounded-2xl border border-white/10 p-3 space-y-2">
            <div className="flex flex-wrap items-center gap-1.5" data-my-cards-inks="">
              <button
                type="button"
                onClick={() => {
                  setInk('all');
                  setConfirmClearInk(false);
                }}
                aria-pressed={ink === 'all'}
                className={cn(
                  'rounded-xl border px-2.5 py-1 text-[11px] font-bold',
                  ink === 'all' ? 'border-amber-400/70 bg-amber-500/15 text-amber-200' : 'border-white/10 bg-white/5 text-mh-slate-300 hover:text-white',
                )}
              >
                All inks <span className="opacity-70">({cards.length})</span>
              </button>
              {inks.map(([k, n]) => {
                const cfg = getInkConfig(k);
                return (
                  <button
                    key={k}
                    type="button"
                    onClick={() => {
                      setInk(k);
                      setConfirmClearInk(false);
                    }}
                    aria-pressed={ink === k}
                    title={cfg.name}
                    className={cn(
                      'flex items-center gap-1 rounded-xl border px-2 py-1 text-[11px] font-bold',
                      ink === k ? cn(cfg.bg, cfg.border, cfg.text) : 'border-white/10 bg-white/5 text-mh-slate-300 hover:text-white',
                    )}
                  >
                    <InkIconComponent iconName={cfg.iconName} size={14} />
                    <span className="hidden sm:inline">{cfg.shortName}</span>
                    <span className="opacity-70">({n})</span>
                  </button>
                );
              })}
            </div>
            <div className="flex flex-wrap items-center gap-2">
              <label className="flex min-w-0 flex-1 items-center gap-1.5 rounded-lg border border-white/10 bg-black/30 px-2 py-1 sm:max-w-xs">
                <Search size={13} className="text-mh-slate-500" />
                <input
                  value={query}
                  onChange={(e) => setQuery(e.target.value)}
                  placeholder="Search card or notes"
                  className="min-w-0 flex-1 bg-transparent text-xs text-white outline-none placeholder:text-mh-slate-500"
                />
              </label>
              <label className="flex items-center gap-1.5 text-[11px] font-semibold text-mh-slate-300">
                <input type="checkbox" checked={lockedOnly} onChange={(e) => setLockedOnly(e.target.checked)} className="accent-amber-400" />
                Locked only
              </label>
              <div className="ml-auto flex flex-wrap items-center gap-2">
                {ink !== 'all' && inkCards.length > 0 && (
                  <button
                    type="button"
                    onClick={() =>
                      sendToCompare(inkCards, {
                        mode: 'ink',
                        key: `ink:${ink}:${Math.max(0, ...inkCards.map((c) => visageOf(c)?.points ?? 0))}`,
                      })
                    }
                    title="Open Compare with advice on what to lock, keep at Lv 1 (assigned) or send to Visage Meld"
                    className="btn-mho-gold flex items-center gap-1.5 !px-2.5 !py-1.5 !text-[11px] font-bold"
                    data-my-cards-cleanup=""
                  >
                    Lock, keep or meld {getInkConfig(ink).shortName} <ArrowRight size={12} />
                  </button>
                )}
                {shown.length > 1 && (
                  <button
                    type="button"
                    onClick={() => sendToCompare(shown, {})}
                    className="btn-mho-panel flex items-center gap-1.5 !px-2.5 !py-1.5 !text-[11px] font-bold"
                  >
                    <Layers size={12} /> Compare all shown ({shown.length})
                  </button>
                )}
                {ink !== 'all' && unlockedInInk.length > 0 &&
                  (confirmClearInk ? (
                    <span className="flex items-center gap-2 text-[11px]">
                      <span className="text-mh-slate-300">
                        Remove {unlockedInInk.length} unlocked {getInkConfig(ink).shortName} card{unlockedInInk.length === 1 ? '' : 's'}? This can’t be undone.
                      </span>
                      <button
                        type="button"
                        disabled={deleteCards.isPending}
                        onClick={async () => {
                          await deleteCards.mutateAsync(unlockedInInk.map((c) => c.id));
                          setConfirmClearInk(false);
                          setNotice(`Removed ${unlockedInInk.length} card${unlockedInInk.length === 1 ? '' : 's'}. Locked cards were kept.`);
                        }}
                        className="rounded-lg border border-red-500/40 bg-red-500/15 px-2.5 py-1 font-bold text-red-200"
                      >
                        Remove
                      </button>
                      <button type="button" onClick={() => setConfirmClearInk(false)} className="font-semibold text-mh-slate-400 hover:text-white">
                        Cancel
                      </button>
                    </span>
                  ) : (
                    <button
                      type="button"
                      onClick={() => setConfirmClearInk(true)}
                      title="Clear this ink before scanning it again; locked cards are kept"
                      className="flex items-center gap-1 rounded-lg border border-red-500/30 bg-red-500/10 px-2.5 py-1.5 text-[11px] font-semibold text-red-300 hover:bg-red-500/20"
                    >
                      <Trash2 size={12} /> Remove unlocked ({unlockedInInk.length})
                    </button>
                  ))}
              </div>
            </div>
          </div>

          {notice && (
            <p className="flex items-center gap-2 rounded-lg border border-emerald-500/30 bg-emerald-500/10 px-3 py-2 text-xs text-emerald-200" data-my-cards-notice="">
              <Check size={14} className="shrink-0" />
              <span className="flex-1">{notice}</span>
              <button type="button" onClick={() => navigate('/gallery/compare')} className="font-bold underline">
                Open Compare
              </button>
              <button type="button" onClick={() => setNotice(null)} aria-label="Dismiss" className="opacity-60 hover:opacity-100">
                <X size={13} />
              </button>
            </p>
          )}

          {sections.length === 0 ? (
            <p className="text-center text-xs text-mh-slate-400">No cards match.</p>
          ) : (
            sections.map((s) => {
              const cfg = getInkConfig(s.ink);
              return (
                <section key={`${s.ink}:${s.points}`} className="space-y-2">
                  <h2 className="flex items-center gap-2 text-[11px] font-bold uppercase tracking-wider text-mh-slate-300">
                    <span className={cn('inline-flex items-center gap-1 rounded-lg border px-2 py-0.5 normal-case tracking-normal', cfg.bg, cfg.border, cfg.text)}>
                      <InkIconComponent iconName={cfg.iconName} size={12} />
                      {cfg.shortName}
                    </span>
                    {s.points} pt{s.points === 1 ? '' : 's'}
                    <span className="font-normal normal-case tracking-normal text-mh-slate-500">· {s.cards.length} card{s.cards.length === 1 ? '' : 's'}</span>
                    {s.cards.length > 1 && (
                      <button
                        type="button"
                        onClick={() => sendToCompare(s.cards, { mode: 'ink', key: `ink:${s.ink}:${s.points}` })}
                        className="ml-auto font-semibold normal-case tracking-normal text-sky-400 hover:text-sky-300"
                      >
                        Compare these
                      </button>
                    )}
                  </h2>
                  <ul className="grid gap-2 sm:grid-cols-2 xl:grid-cols-3">
                    {s.cards.map((c) => (
                      <SavedCardTile
                        key={c.id}
                        card={c}
                        visage={visageOf(c)}
                        analysis={analyses.get(c.id) ?? null}
                        builds={builds}
                        inCompare={Boolean(inCompare(c.id))}
                        onToggleCompare={() => toggleCompare(c)}
                        onOpen={() => navigate('/gallery/check', { state: { loadCard: rowToStats(c), savedId: c.id } })}
                      />
                    ))}
                  </ul>
                </section>
              );
            })
          )}
        </>
      )}

      <VisageScanModal
        open={scanOpen}
        onClose={() => setScanOpen(false)}
        visages={visages}
        onOpenCompare={() => navigate('/gallery/compare')}
        onOpenVideo={() => setVideoOpen(true)}
      />
      <VisageVideoImport open={videoOpen} onClose={() => setVideoOpen(false)} visages={visages} />
      <LoginModal open={loginOpen} onClose={() => setLoginOpen(false)} />
      {inkGuard.dialog}
    </div>
  );
}

function SavedCardTile({
  card,
  visage,
  analysis,
  builds,
  inCompare,
  onToggleCompare,
  onOpen,
}: {
  card: SavedVisageCardRow;
  visage: DBVisage | null;
  analysis: CardAnalysis | null;
  builds: Array<{ id: string; title: string }>;
  inCompare: boolean;
  onToggleCompare: () => void;
  onOpen: () => void;
}) {
  const update = useUpdateVisageCard();
  const remove = useDeleteVisageCards();
  const [editingNotes, setEditingNotes] = useState(false);
  const [notes, setNotes] = useState(card.notes ?? '');
  const [confirmDelete, setConfirmDelete] = useState(false);
  const st = rowToStats(card);
  const rar: VisageRarity = 'superior';
  const build = builds.find((b) => b.id === card.build_id) ?? null;

  const saveNotes = () => {
    const next = notes.trim().slice(0, 500) || null;
    if (next !== (card.notes ?? null)) update.mutate({ id: card.id, patch: { notes: next } });
    setEditingNotes(false);
  };

  return (
    <li
      className={cn('rounded-xl border p-2.5 space-y-2', card.is_locked ? 'border-amber-400/40 bg-amber-500/[0.06]' : 'border-white/10 bg-black/30')}
      data-saved-card={visage?.name ?? ''}
      data-locked={card.is_locked ? 'true' : undefined}
    >
      <div className="flex items-start gap-2.5">
        {visage && <VisageIcon visage={visage} rarity={rar} className="h-11 w-11 shrink-0" />}
        <div className="min-w-0 flex-1 space-y-0.5">
          <p className="truncate text-xs font-bold">{visage?.name.replace(/^Visage:\s*/, '') ?? 'Unknown card'}</p>
          <div className="flex flex-wrap items-center gap-1 text-[10px] font-bold">
            <span className="rounded border border-white/15 bg-white/5 px-1 text-mh-slate-200">Lv {st.level}</span>
            {analysis?.verdict && <span className={cn('rounded border px-1', analysis.verdict.badgeStyle)}>{analysis.verdict.shortLabel}</span>}
          </div>
        </div>
        <button
          type="button"
          onClick={() => update.mutate({ id: card.id, patch: { is_locked: !card.is_locked } })}
          title={card.is_locked ? 'Locked: kept. Tap to unlock.' : 'Lock this card to keep it'}
          aria-label={card.is_locked ? 'Unlock card' : 'Lock card'}
          aria-pressed={card.is_locked}
          className={cn('shrink-0 rounded-lg border p-1 transition-colors', card.is_locked ? 'border-amber-400/60 bg-amber-500/20' : 'border-white/10 bg-white/5 opacity-50 hover:opacity-100')}
        >
          <img src="/img/ui/lock.png" alt="" className="h-5 w-5 object-contain" />
        </button>
      </div>

      {/* Rolls */}
      <div className="grid grid-cols-1 gap-0.5 text-[11px]">
        {st.base.map((b, i) => (
          <div key={`b${i}`} className="flex items-center justify-between gap-1.5">
            <span className="truncate text-mh-slate-300">{shortEffect(b.effect)}</span>
            <span className="ml-auto flex shrink-0 items-center gap-1.5">
              {analysis?.base[i]?.atLevel && (
                <span className="font-mono text-[11px] font-bold text-white" title={st.level < 10 && analysis.base[i].level10 ? `+${analysis.base[i].level10} at Lv 10` : undefined}>
                  +{analysis.base[i].atLevel}
                  {st.level < 10 && analysis.base[i].level10 && (
                    <span className="ml-1 font-normal text-[10px] text-mh-slate-500">→ {analysis.base[i].level10}</span>
                  )}
                </span>
              )}
              <span className={cn('rounded border px-1 text-[10px] font-bold', rarityBadge(analysis?.base[i]?.rarity ?? null))}>
                {b.tier === null ? 'T?' : `T${b.tier}${analysis?.base[i]?.maxTier ? `/${analysis.base[i].maxTier}` : ''}`}
              </span>
            </span>
          </div>
        ))}
        {st.slots.length > 0 && <div className="my-0.5 border-t border-white/5" />}
        {st.slots.map((sl, i) => (
          <div key={`s${i}`} className="flex items-center justify-between gap-1.5">
            <span className="truncate text-mh-slate-400">{shortEffect(sl.effect)}</span>
            <span className={cn('rounded border px-1 font-mono text-[10px] font-bold', rarityBadge(analysis?.slots[i] ?? null))}>
              {slotValueText(sl.effect, sl.value)}
            </span>
          </div>
        ))}
      </div>

      {/* Set and notes */}
      <div className="space-y-1.5 border-t border-white/5 pt-2">
        <label className="flex items-center gap-1.5 text-[10px] font-semibold text-mh-slate-400">
          <Layers size={11} className="shrink-0" />
          <select
            value={card.build_id ?? ''}
            onChange={(e) => update.mutate({ id: card.id, patch: { build_id: e.target.value || null } })}
            aria-label="Visage set this card is in"
            className="min-w-0 flex-1 rounded-md border border-white/10 bg-mh-slate-900 px-1.5 py-0.5 text-[11px] text-white"
          >
            <option value="">Not in a set</option>
            {builds.map((b) => (
              <option key={b.id} value={b.id}>
                {b.title}
              </option>
            ))}
          </select>
          {build && (
            <Link to={`/gallery/set/${build.id}`} title="Open this set" className="text-sky-400 hover:text-sky-300">
              <ExternalLink size={11} />
            </Link>
          )}
        </label>
        {editingNotes ? (
          <div className="space-y-1">
            <textarea
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              maxLength={500}
              rows={2}
              autoFocus
              placeholder="Notes"
              className="w-full rounded-md border border-white/10 bg-mh-slate-900 px-2 py-1 text-[11px] text-white"
            />
            <div className="flex justify-end gap-2 text-[11px]">
              <button
                type="button"
                onClick={() => {
                  setNotes(card.notes ?? '');
                  setEditingNotes(false);
                }}
                className="font-semibold text-mh-slate-400 hover:text-white"
              >
                Cancel
              </button>
              <button type="button" onClick={saveNotes} className="font-bold text-amber-300 hover:text-amber-200">
                Save
              </button>
            </div>
          </div>
        ) : (
          <button
            type="button"
            onClick={() => setEditingNotes(true)}
            className="flex w-full items-start gap-1.5 text-left text-[11px] text-mh-slate-400 hover:text-white"
          >
            <StickyNote size={11} className="mt-0.5 shrink-0" />
            <span className={cn('min-w-0 flex-1 whitespace-pre-wrap break-words', !card.notes && 'italic text-mh-slate-500')}>{card.notes || 'Add a note'}</span>
          </button>
        )}
      </div>

      {/* Actions */}
      <div className="flex items-center gap-1.5 border-t border-white/5 pt-2">
        <button
          type="button"
          onClick={onToggleCompare}
          aria-pressed={inCompare}
          className={cn(
            'flex flex-1 items-center justify-center gap-1 rounded-lg border px-2 py-1 text-[11px] font-bold transition-colors',
            inCompare ? 'border-emerald-500/40 bg-emerald-500/10 text-emerald-300' : 'border-white/10 bg-white/5 text-mh-slate-200 hover:text-white',
          )}
        >
          {inCompare ? <Check size={12} /> : <Layers size={12} />} {inCompare ? 'In compare' : 'Compare'}
        </button>
        <button type="button" onClick={onOpen} title="Open in Check my Card" aria-label="Open in Check my Card" className="rounded-md p-1.5 text-mh-slate-400 hover:bg-white/10 hover:text-white">
          <ExternalLink size={13} />
        </button>
        {confirmDelete ? (
          <span className="flex items-center gap-1.5 text-[11px]">
            <button
              type="button"
              disabled={remove.isPending}
              onClick={() => remove.mutate([card.id])}
              className="rounded-md border border-red-500/40 bg-red-500/15 px-2 py-0.5 font-bold text-red-200"
            >
              {remove.isPending ? <Loader2 size={11} className="animate-spin" /> : 'Remove'}
            </button>
            <button type="button" onClick={() => setConfirmDelete(false)} className="font-semibold text-mh-slate-400 hover:text-white">
              Keep
            </button>
          </span>
        ) : (
          <button
            type="button"
            onClick={() => setConfirmDelete(true)}
            disabled={card.is_locked}
            title={card.is_locked ? 'Unlock the card to remove it' : 'Remove from My Cards'}
            aria-label="Remove from My Cards"
            className="rounded-md p-1.5 text-mh-slate-500 hover:bg-red-500/15 hover:text-red-300 disabled:opacity-30 disabled:hover:bg-transparent"
          >
            <Trash2 size={13} />
          </button>
        )}
      </div>
    </li>
  );
}
