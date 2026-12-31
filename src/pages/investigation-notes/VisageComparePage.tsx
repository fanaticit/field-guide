// ─────────────────────────────────────────────────────────────
// VisageComparePage — /gallery/compare
// The compare list (scans, cards added from Check my Card and from My Cards) shown
// side by side, only like with like:
//   • Same card    — copies of one card in one ink: which copy to keep
//   • Ink & cost   — every card of one ink and one point cost: they compete for
//                    the same place in a set
// Stats come first, with the rating under each card for the chosen adventurer and
// stats. Tick cards to save them to My Cards (signed in) or remove them.
// ─────────────────────────────────────────────────────────────
import { useEffect, useMemo, useState } from 'react';
import { Link, useLocation, useNavigate } from '../../i18n/router';
import { AlertTriangle, ArrowLeft, ArrowRight, Check, Crown, ExternalLink, Layers, Loader2, Save, ScanLine, Sparkles, Trash2, X } from 'lucide-react';
import { useAdminVisages } from '../../hooks/useAdminVisages';
import { useVisageCalculatorEngine } from '../../hooks/useVisageCalculatorData';
import { useUIStore } from '../../store/uiStore';
import { DEFAULT_SECTION_THEMES } from '../../config/themes';
import { useAuthStore } from '../../store/authStore';
import { getInkConfig, VISAGE_RARITY_CONFIG, type DBVisage, type VisageRarity } from '../../data/schemas/visage';
import VisageIcon from '../../components/visage/VisageIcon';
import CompareLens from '../../components/visage/CompareLens';
import { useCompareLens } from '../../hooks/useCompareLens';
import LoginModal from '../../components/auth/LoginModal';
import VisageScanModal from './VisageScanModal';
import VisageVideoImport from './VisageVideoImport';
import { InkIconComponent } from './VisageCard';
import CardLockToggle from '../../components/visage/CardLockToggle';
import { VisageRollChallengeButton } from './VisageRollChallengeButton';
import { useCompareStore, COMPARE_LIMIT, adoptOldScanList } from '../../store/visageCompareStore';
import { useMyVisageCards, useMyVisageBuilds, useSaveVisageCards, useUpdateVisageCard, MY_CARDS_LIMIT } from '../../hooks/useMyVisageCards';
import { activeAssignments, activeSetLabel } from '../../lib/visageActiveSets';
import { usePublicAdventurers } from '../../hooks/useAdminAdventurers';
import { cleanupAdvice, cleanupLabel, CLEANUP_STYLE, type CleanupAdvice } from '../../lib/visageCleanup';
import {
  analyseCompareCard,
  buildGroups,
  compareRank,
  normInk,
  rankKey,
  shortEffect,
  slotValueText,
  type CardAnalysis,
  type CompareEntry,
  type CompareFocus,
  type CompareMode,
} from '../../lib/visageCompare';
import type { RollRarity } from '../../lib/visageCalc';
import { cn } from '../../lib/utils';
import { useT } from '../../i18n/useT';
import { msg } from '../../i18n/translate';

const MODE_KEY = 'visage-compare-mode';

const rarityBadge = (r: RollRarity | null) =>
  r ? VISAGE_RARITY_CONFIG[r.toLowerCase() as VisageRarity].badgeClass : 'border-white/15 bg-white/5 text-mh-slate-300';

export default function VisageComparePage() {
  const t = useT();
  const navigate = useNavigate();
  const galleryTheme = useUIStore((s) => s.sectionThemes['/gallery'] ?? DEFAULT_SECTION_THEMES['/gallery']);
  const user = useAuthStore((s) => s.user);

  const { data: visages = [], isLoading: loadingVisages } = useAdminVisages({ isActive: true, showSpoilers: true });
  const { calc, resketchDataset, isLoading: loadingCalc } = useVisageCalculatorEngine();
  const lensApi = useCompareLens();

  const entries = useCompareStore((s) => s.entries);
  const removeEntries = useCompareStore((s) => s.remove);
  const clearList = useCompareStore((s) => s.clear);
  const setSaved = useCompareStore((s) => s.setSaved);

  const { data: myCards = [] } = useMyVisageCards();
  const saveCards = useSaveVisageCards();
  const updateCard = useUpdateVisageCard();
  const myCardsById = useMemo(() => new Map(myCards.map((r) => [r.id, r])), [myCards]);
  const { data: myBuilds = [] } = useMyVisageBuilds();
  const { data: adventurers = [] } = usePublicAdventurers({ showSpoilers: true });
  /** Saved copy → the adventurer's active set it's in ("Mina’s set"): assign it to them in the game */
  const setOfRow = useMemo(() => {
    const name = (id: string) => adventurers.find((a) => a.id === id)?.name ?? null;
    const m = new Map<string, string>();
    for (const [cardId, a] of activeAssignments(myBuilds)) m.set(cardId, activeSetLabel(a, name));
    return m;
  }, [myBuilds, adventurers]);

  useEffect(() => adoptOldScanList(visages), [visages]);

  const [mode, setMode] = useState<CompareMode>(() => {
    try {
      return localStorage.getItem(MODE_KEY) === 'ink' ? 'ink' : 'card';
    } catch {
      return 'card';
    }
  });
  useEffect(() => {
    try {
      localStorage.setItem(MODE_KEY, mode);
    } catch {
      /* ignore */
    }
  }, [mode]);

  const [activeKey, setActiveKey] = useState<string | null>(null);

  // "Just scanned": the last group of screenshots, together, each with its suggested action
  const lastScan = useCompareStore((s) => s.lastScan);
  const scanIds = useMemo(() => lastScan.filter((id) => entries.some((e) => e.id === id && e.stats)), [lastScan, entries]);
  const [showScan, setShowScan] = useState(false);
  const scanView = showScan && scanIds.length > 0;
  const pickMode = (m: CompareMode) => {
    setShowScan(false);
    setMode(m);
  };

  /** Open on a group, or on the cards just scanned, with a note */
  const applyFocus = (focus: CompareFocus) => {
    if (focus.scan?.length) {
      useCompareStore.getState().setLastScan(focus.scan);
      setShowScan(true);
    } else {
      setShowScan(false);
      if (focus.mode) setMode(focus.mode);
      if (focus.key) setActiveKey(focus.key);
    }
    if (focus.notice) setMessage({ tone: 'ok', text: focus.notice });
  };

  // Opened from My Cards on a group, or from the scan window (router state: { focus })
  const location = useLocation();
  useEffect(() => {
    const focus = (location.state as { focus?: CompareFocus } | null)?.focus;
    if (!focus) return;
    applyFocus(focus);
    navigate(location.pathname, { replace: true, state: null });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [location.state]);
  const [selected, setSelected] = useState<Set<string>>(new Set());
  const [message, setMessage] = useState<{ tone: 'ok' | 'error'; text: string } | null>(null);
  const [confirmClear, setConfirmClear] = useState(false);
  const [scanOpen, setScanOpen] = useState(false);
  const [videoOpen, setVideoOpen] = useState(false);
  const [loginOpen, setLoginOpen] = useState(false);

  // Rate every card for the chosen adventurer and stats
  const analyses = useMemo(() => {
    const ctx = { visages, calc, resketch: resketchDataset, shares: lensApi.shares, wearerElement: lensApi.wearerElement };
    const map = new Map<string, CardAnalysis>();
    for (const e of entries) if (e.stats) map.set(e.id, analyseCompareCard(e.stats, ctx));
    return map;
  }, [entries, visages, calc, resketchDataset, lensApi.shares, lensApi.wearerElement]);

  const groups = useMemo(() => buildGroups(entries, visages, mode), [entries, visages, mode]);
  const otherModeCount = useMemo(() => buildGroups(entries, visages, mode === 'card' ? 'ink' : 'card').length, [entries, visages, mode]);
  const groupActive = groups.find((g) => g.key === activeKey) ?? groups[0] ?? null;
  const active = useMemo(
    () => (scanView ? { key: 'scan', mode, label: msg('Just scanned'), ink: '', entryIds: scanIds } : groupActive),
    [scanView, mode, scanIds, groupActive],
  );

  // Keep a valid group picked
  useEffect(() => {
    if (groupActive && groupActive.key !== activeKey) setActiveKey(groupActive.key);
  }, [groupActive, activeKey]);

  /** The active group's cards, best first */
  const rankedColumns = useMemo(() => {
    if (!active) return [];
    return active.entryIds
      .map((id) => entries.find((e) => e.id === id))
      .filter((e): e is CompareEntry => Boolean(e?.stats && analyses.get(e.id)))
      .map((e) => ({ entry: e, a: analyses.get(e.id)! }))
      .sort((x, y) => compareRank(rankKey(x.entry.stats!, x.a), rankKey(y.entry.stats!, y.a)) || x.entry.addedAt - y.entry.addedAt);
  }, [active, entries, analyses]);

  /** Cards that have nothing to be compared with in this mode (or couldn't be read); not the ones showing as Just scanned */
  const loose = useMemo(() => {
    const grouped = new Set([...groups.flatMap((g) => g.entryIds), ...(scanView ? scanIds : [])]);
    return entries.filter((e) => !grouped.has(e.id));
  }, [groups, entries, scanView, scanIds]);

  /** Lock / keep / meld for every card in the list */
  const adviceByEntry = useMemo(() => {
    // The best copy of each card (same ink) in the whole list
    const best = new Map<string, { id: string; key: number[] }>();
    for (const e of entries) {
      const a = analyses.get(e.id);
      if (!e.stats || !a) continue;
      const k = `${e.stats.visageId}:${normInk(e.stats.ink)}`;
      const key = rankKey(e.stats, a);
      const cur = best.get(k);
      if (!cur || compareRank(key, cur.key) < 0) best.set(k, { id: e.id, key });
    }
    const out = new Map<string, CleanupAdvice>();
    for (const e of entries) {
      const a = analyses.get(e.id);
      if (!e.stats || !a) continue;
      const row = e.savedId ? myCardsById.get(e.savedId) : undefined;
      out.set(
        e.id,
        cleanupAdvice({
          stats: e.stats,
          analysis: a,
          locked: row ? row.is_locked : null,
          inSet: row ? setOfRow.get(row.id) ?? null : null,
          bestCopy: best.get(`${e.stats.visageId}:${normInk(e.stats.ink)}`)?.id === e.id,
        }),
      );
    }
    return out;
  }, [entries, analyses, myCardsById, setOfRow]);

  /** The cards in the table: best first; Just scanned (different cards): lock first, then assign, then meld */
  const columns = useMemo(() => {
    if (!scanView) return rankedColumns;
    const order = { lock: 0, keep: 1, meld: 2 } as const;
    const rank = (id: string) => {
      const a = adviceByEntry.get(id);
      return a ? order[a.action] : 3;
    };
    return [...rankedColumns].sort((x, y) => rank(x.entry.id) - rank(y.entry.id));
  }, [scanView, rankedColumns, adviceByEntry]);

  const selectedEntries = entries.filter((e) => selected.has(e.id));
  const toSave = selectedEntries.filter((e) => e.stats && !e.savedId);

  const toggle = (id: string) =>
    setSelected((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });

  const remove = (ids: string[]) => {
    removeEntries(ids);
    setSelected((prev) => new Set([...prev].filter((id) => !ids.includes(id))));
  };

  const openInChecker = (e: CompareEntry) => {
    if (!e.stats) return;
    navigate('/gallery/check', { state: { loadCard: e.stats, savedId: e.savedId ?? undefined } });
  };

  const saveSelected = async () => {
    setMessage(null);
    if (!user) {
      setLoginOpen(true);
      return;
    }
    if (toSave.length === 0) return;
    const room = MY_CARDS_LIMIT - myCards.length;
    if (toSave.length > room) {
      setMessage({ tone: 'error', text: `My Cards has room for ${Math.max(0, room)} more card${room === 1 ? '' : 's'} (${MY_CARDS_LIMIT} max). Untick some, or remove cards from My Cards.` });
      return;
    }
    try {
      const ids = await saveCards.mutateAsync(toSave.map((e) => e.stats!));
      setSaved(toSave.map((e, i) => ({ id: e.id, savedId: ids[i] ?? null })));
      setSelected(new Set());
      setMessage({ tone: 'ok', text: `Saved ${ids.length} card${ids.length === 1 ? '' : 's'} to My Cards (${myCards.length + ids.length} / ${MY_CARDS_LIMIT}).` });
    } catch (err) {
      setMessage({ tone: 'error', text: err instanceof Error ? err.message : 'Couldn’t save those cards.' });
    }
  };

  /**
   * Lock or unlock a card in My Cards (kept when the unlocked cards are cleared out).
   * A card not saved yet is saved first, then locked.
   */
  const setLock = async (entry: CompareEntry, locked: boolean) => {
    if (!user) {
      setLoginOpen(true);
      throw new Error('Sign in to lock cards in My Cards.');
    }
    let id = entry.savedId ?? null;
    if (!id) {
      if (!entry.stats) throw new Error('This card couldn’t be read.');
      if (myCards.length >= MY_CARDS_LIMIT) throw new Error(`My Cards is full (${MY_CARDS_LIMIT} cards). Remove some first.`);
      const ids = await saveCards.mutateAsync([entry.stats]);
      id = ids[0] ?? null;
      if (!id) throw new Error('Couldn’t save this card.');
      setSaved([{ id: entry.id, savedId: id }]);
    }
    await updateCard.mutateAsync({ id, patch: { is_locked: locked } });
  };

  if (loadingVisages || loadingCalc) {
    return (
      <div className="flex flex-col items-center justify-center p-12 text-mh-slate-400 gap-3">
        <Sparkles className="animate-spin text-amber-400" size={32} />
        <p className="font-display text-sm tracking-wide">{t('Loading cards…')}</p>
      </div>
    );
  }

  const maxSlots = Math.max(1, ...columns.map((c) => Math.max(c.a.unlocked, c.entry.stats!.slots.length)));
  // A card alone at its ink and cost still gets its own group (and its lock / keep / meld advice)
  const bestLabel = mode === 'card' ? 'Best copy' : columns.length === 1 ? 'Only one at this cost' : 'Top pick';

  return (
    <div data-rarity-theme={galleryTheme} className="section-theme space-y-4 max-w-7xl mx-auto pb-12 text-white">
      {/* Header */}
      <div className="mho-panel mho-card-rarity rounded-2xl p-3 sm:p-4 space-y-2 border border-white/10 bg-mh-slate-900/95">
        <div className="flex flex-wrap items-center gap-2 sm:gap-3">
          <Link
            to="/gallery/check"
            title={t('Back to Check my Card')}
            className="flex items-center gap-1.5 px-2.5 py-1.5 rounded-xl bg-white/5 hover:bg-white/10 border border-white/10 text-xs font-semibold text-mh-slate-300 hover:text-white transition-colors"
          >
            <ArrowLeft size={14} />
            <span className="hidden sm:inline">{t('Check my Card')}</span>
          </Link>
          <div className="flex items-center gap-2">
            <span className="text-[#FFD700] text-lg">❖</span>
            <h1 className="font-display text-lg sm:text-xl font-bold tracking-wide uppercase whitespace-nowrap">{t('Compare Cards')}</h1>
          </div>
          <div className="ml-auto flex items-center gap-2">
            <button
              type="button"
              onClick={() => setScanOpen(true)}
              className="flex items-center gap-1.5 rounded-lg border border-mh-gold-500/50 bg-mh-gold-500/10 px-2.5 py-1.5 text-[11px] font-bold text-mh-gold-300 hover:bg-mh-gold-500/20"
            >
              <ScanLine size={13} /> <span className="hidden sm:inline">{t('Scan screenshots')}</span><span className="sm:hidden">{t('Scan')}</span>
            </button>
            <Link
              to="/gallery/my-cards"
              className="flex items-center gap-1.5 rounded-lg border border-white/15 bg-white/5 px-2.5 py-1.5 text-[11px] font-bold text-mh-slate-200 hover:text-white"
            >
              <Layers size={13} />{' '}{t('My Cards')}
            </Link>
            {entries.length > 0 && (
              <button
                type="button"
                onClick={() => setConfirmClear((v) => !v)}
                aria-expanded={confirmClear}
                title={t('Remove every card from the compare list')}
                className="flex items-center gap-1 rounded-lg border border-red-500/30 bg-red-500/10 px-2.5 py-1.5 text-[11px] font-semibold text-red-300 hover:bg-red-500/20"
              >
                <Trash2 size={12} /> <span className="hidden sm:inline">{t('Clear all')}</span>
                <span className="sr-only sm:hidden">{t('Clear all')}</span>
              </button>
            )}
          </div>
        </div>
        {confirmClear && entries.length > 0 && (
          <div className="flex flex-wrap items-center justify-end gap-2 rounded-xl border border-red-500/30 bg-red-500/10 px-3 py-2 text-[11px]" data-compare-clear="">
            <span className="text-red-100">
              {t('Remove all')}{' '}{entries.length}{' '}{t('card')}{entries.length === 1 ? '' : 's'}{' '}{t('from the compare list? My Cards stays as it is.')}
            </span>
            <button
              type="button"
              onClick={() => {
                clearList();
                setSelected(new Set());
                setConfirmClear(false);
              }}
              className="rounded-lg border border-red-500/40 bg-red-500/20 px-2.5 py-1 font-bold text-red-100"
            >
              {t('Clear list')}
            </button>
            <button type="button" onClick={() => setConfirmClear(false)} className="font-semibold text-mh-slate-300 hover:text-white">
              {t('Cancel')}
            </button>
          </div>
        )}
        <p className="text-[11px] leading-snug text-mh-slate-400">
          {t('Compare copies of the')}{' '}<span className="text-mh-slate-200 font-semibold">{t('same card')}</span>{t(', or every card of the')}{' '}
          <span className="text-mh-slate-200 font-semibold">{t('same ink and cost')}</span>{' '}{t('(they compete for the same place in a set). Add cards by scanning screenshots, from Check my Card, or from My Cards. Tick the ones you want and save them to My Cards.')}
        </p>
      </div>

      {entries.length === 0 ? (
        <div className="mho-panel rounded-2xl border border-white/10 p-6 text-center space-y-3" data-compare-empty="">
          <p className="font-display text-sm font-bold">{t('Your compare list is empty')}</p>
          <p className="text-xs text-mh-slate-400">{t('Scan a few screenshots of the same card, or pick cards from My Cards to compare them.')}</p>
          <div className="flex flex-wrap justify-center gap-2">
            <button type="button" onClick={() => setScanOpen(true)} className="btn-mho-gold flex items-center gap-1.5 !px-3 !py-1.5 !text-xs font-bold">
              <ScanLine size={13} />{' '}{t('Scan screenshots')}
            </button>
            <Link to="/gallery/my-cards" className="btn-mho-panel flex items-center gap-1.5 !px-3 !py-1.5 !text-xs font-bold">
              <Layers size={13} />{' '}{t('Add from My Cards')}
            </Link>
          </div>
        </div>
      ) : (
        <>
          {/* Who it's for and which stats count */}
          <div className="mho-panel rounded-2xl border border-white/10 p-3">
            <CompareLens api={lensApi} />
          </div>

          {/* Same card / Ink & cost, then the groups */}
          <div className="space-y-2">
            <div className="flex flex-wrap items-center gap-2">
              <div className="inline-flex rounded-xl border border-white/10 bg-black/30 p-0.5" role="tablist" aria-label={t('Compare by')}>
                {(['card', 'ink'] as const).map((m) => {
                  const count = m === mode ? groups.length : otherModeCount;
                  const on = mode === m && !scanView;
                  return (
                    <button
                      key={m}
                      type="button"
                      role="tab"
                      aria-selected={on}
                      onClick={() => pickMode(m)}
                      className={cn(
                        'rounded-lg px-3 py-1.5 text-[11px] font-bold transition-colors',
                        on ? 'bg-amber-500/20 text-amber-200' : 'text-mh-slate-400 hover:text-white',
                      )}
                    >
                      {m === 'card' ? t('Same card') : t('Same ink & cost')} <span className="opacity-70">({count})</span>
                    </button>
                  );
                })}
                {scanIds.length > 0 && (
                  <button
                    type="button"
                    role="tab"
                    aria-selected={scanView}
                    onClick={() => setShowScan(true)}
                    title={t('The cards from your last group of screenshots, each with its suggested action')}
                    className={cn(
                      'rounded-lg px-3 py-1.5 text-[11px] font-bold transition-colors',
                      scanView ? 'bg-amber-500/20 text-amber-200' : 'text-mh-slate-400 hover:text-white',
                    )}
                  >
                    {t('Just scanned')}{' '}<span className="opacity-70">({scanIds.length})</span>
                  </button>
                )}
              </div>
              <span className="ml-auto text-[10px] text-mh-slate-500">
                {entries.length} / {COMPARE_LIMIT}{' '}{t('cards in the list · on this device')}
              </span>
            </div>

            {groups.length > 0 && (
              <div className="flex flex-wrap gap-1.5" data-compare-groups="">
                {groups.map((g) => {
                  const ink = getInkConfig(g.ink);
                  const isActive = !scanView && g.key === active?.key;
                  return (
                    <button
                      key={g.key}
                      type="button"
                      onClick={() => {
                        setShowScan(false);
                        setActiveKey(g.key);
                      }}
                      data-compare-group={g.label}
                      aria-pressed={isActive}
                      className={cn(
                        'flex items-center gap-1.5 rounded-xl border px-2 py-1 text-[11px] font-bold transition-colors',
                        isActive ? cn(ink.bg, ink.border, ink.text) : 'border-white/10 bg-white/5 text-mh-slate-300 hover:text-white',
                      )}
                    >
                      {g.visage ? (
                        <VisageIcon visage={g.visage} rarity="superior" className="h-6 w-6" />
                      ) : (
                        <InkIconComponent iconName={ink.iconName} size={14} />
                      )}
                      <span>{mode === 'card' ? t(g.label) : `${ink.shortName} · ${g.label}`}</span>
                      <span
                        className="rounded bg-black/30 px-1 text-[10px]"
                        title={g.entryIds.length === 1 ? t('The only card of this ink and cost in your list: still check whether to lock, keep or meld it') : undefined}
                      >
                        ×{g.entryIds.length}
                      </span>
                    </button>
                  );
                })}
              </div>
            )}
          </div>

          {/* The comparison */}
          {active ? (
            <div className="mho-panel rounded-2xl border border-white/10 p-2 sm:p-3 space-y-2" data-compare-table={active.label}>
              <div className="overflow-x-auto">
                <table className="w-full border-separate border-spacing-x-1.5 border-spacing-y-1 text-xs">
                  <thead>
                    <tr>
                      <th className="sticky left-0 z-10 w-px bg-mh-slate-900/95" />
                      {columns.map(({ entry, a }, i) => {
                        const st = entry.stats!;
                        const rar: VisageRarity = 'superior';
                        const ink = getInkConfig(st.ink);
                        const isBest = !scanView && i === 0;
                        return (
                          <th
                            key={entry.id}
                            className={cn(
                              'min-w-[150px] rounded-xl border p-2 text-left align-top font-normal',
                              isBest ? 'border-amber-400/60 bg-amber-500/10' : 'border-white/10 bg-black/30',
                            )}
                            data-compare-card={a.visage?.name ?? ''}
                            data-best-copy={isBest ? 'true' : undefined}
                          >
                            <div className="flex items-start gap-2">
                              {a.visage && <VisageIcon visage={a.visage} rarity={rar} className="h-10 w-10 shrink-0" />}
                              <div className="min-w-0 space-y-0.5">
                                <p className="truncate text-xs font-bold text-white" title={t(a.visage?.name)}>
                                  {t(a.visage?.name.replace(/^Visage:\s*/, '') ?? t('Unknown card'))}
                                </p>
                                <div className="flex flex-wrap items-center gap-1 text-[10px] font-bold">
                                  <span className="rounded border border-white/15 bg-white/5 px-1 text-mh-slate-200">{t('Lv')}{' '}{st.level}</span>
                                  {(mode === 'ink' || scanView) && (
                                    <span className={cn('inline-flex items-center gap-0.5 rounded border px-1', ink.bg, ink.border, ink.text)}>
                                      <InkIconComponent iconName={ink.iconName} size={9} />
                                      {a.visage?.points}{t('pt')}
                                    </span>
                                  )}
                                </div>
                              </div>
                            </div>
                            <div className="mt-1.5 flex flex-wrap items-center gap-1 text-[9px] font-black uppercase">
                              {isBest && (
                                <span className="inline-flex items-center gap-0.5 rounded bg-amber-400 px-1.5 py-px text-slate-950">
                                  <Crown size={9} /> {t(bestLabel)}
                                </span>
                              )}
                              {entry.savedId && (
                                <span className="inline-flex items-center gap-0.5 rounded border border-emerald-500/40 bg-emerald-500/10 px-1.5 py-px text-emerald-300">
                                  <Check size={9} />{' '}{t('In My Cards')}
                                </span>
                              )}
                              {entry.needsCheck && <span className="rounded border border-amber-500/40 px-1.5 py-px text-amber-300">{t('Check')}</span>}
                              {entry.savedId && myCardsById.get(entry.savedId)?.is_locked && (
                                <span
                                  className="inline-flex items-center gap-0.5 rounded border border-amber-400/50 px-1.5 py-px text-amber-200"
                                  title={t('This card is locked in My Cards (kept when you clear out unlocked cards)')}
                                  data-compare-locked=""
                                >
                                  <img src="/img/ui/lock.png" alt="" className="h-2.5 w-2.5" />{' '}{t('Locked')}
                                </span>
                              )}
                            </div>
                          </th>
                        );
                      })}
                    </tr>
                  </thead>
                  <tbody>
                    {[0, 1].map((bi) =>
                      columns.some((c) => c.entry.stats!.base[bi]) ? (
                        <tr key={`b${bi}`}>
                          <th className="sticky left-0 z-10 bg-mh-slate-900/95 px-2 text-left text-[10px] font-bold uppercase tracking-wider text-mh-slate-400">
                            {t('Base')}{' '}{bi + 1}
                          </th>
                          {columns.map(({ entry, a }) => {
                            const b = entry.stats!.base[bi];
                            return (
                              <td key={entry.id} className="rounded-lg bg-black/20 px-2 py-1" data-compare-base={b ? `${b.effect}|${b.tier ?? '?'}` : ''}>
                                {b ? (
                                  <div className="space-y-0.5">
                                    <div className="flex items-center justify-between gap-1.5">
                                      <span className="truncate text-mh-slate-200">{t(shortEffect(b.effect))}</span>
                                      <span className={cn('shrink-0 rounded border px-1 text-[10px] font-bold', rarityBadge(a.base[bi]?.rarity ?? null))}>
                                        {b.tier === null ? 'T?' : `T${b.tier}${a.base[bi]?.maxTier ? `/${a.base[bi].maxTier}` : ''}`}
                                      </span>
                                    </div>
                                    <BaseValue now={a.base[bi]?.atLevel ?? null} lv10={a.base[bi]?.level10 ?? null} level={entry.stats!.level} />
                                  </div>
                                ) : (
                                  <span className="text-mh-slate-600">—</span>
                                )}
                              </td>
                            );
                          })}
                        </tr>
                      ) : null,
                    )}
                    {Array.from({ length: maxSlots }, (_, si) => (
                      <tr key={`s${si}`}>
                        <th className="sticky left-0 z-10 bg-mh-slate-900/95 px-2 text-left text-[10px] font-bold uppercase tracking-wider text-mh-slate-400">
                          {t('Slot')}{' '}{si + 1}
                        </th>
                        {columns.map(({ entry, a }) => {
                          const sl = entry.stats!.slots[si];
                          const locked = si >= a.unlocked;
                          return (
                            <td key={entry.id} className="rounded-lg bg-black/20 px-2 py-1" data-compare-slot={sl ? `${sl.effect}|${sl.value}` : ''}>
                              {sl && !locked ? (
                                <div className="flex items-center justify-between gap-1.5">
                                  <span className="truncate text-mh-slate-200">{t(shortEffect(sl.effect))}</span>
                                  <span className={cn('shrink-0 rounded border px-1 font-mono text-[10px] font-bold', rarityBadge(a.slots[si]))}>
                                    {t(slotValueText(sl.effect, sl.value))}
                                  </span>
                                </div>
                              ) : locked ? (
                                <span className="text-[10px] text-mh-slate-600">{t('Unlocks at Lv')}{' '}{(si + 1) * 2}</span>
                              ) : (
                                <span className="text-mh-slate-600">—</span>
                              )}
                            </td>
                          );
                        })}
                      </tr>
                    ))}

                    {/* The rating under each card */}
                    <tr>
                      <th className="sticky left-0 z-10 bg-mh-slate-900/95 px-2 pt-2 text-left text-[10px] font-bold uppercase tracking-wider whitespace-nowrap text-mh-gold-400">
                        {t('Base verdict')}
                      </th>
                      {columns.map(({ entry, a }) => (
                        <td key={entry.id} className="px-1 pt-2">
                          {a.verdict ? (
                            <span className={cn('inline-block rounded border px-1.5 py-0.5 text-[10px] font-bold', a.verdict.badgeStyle)} title={t(a.verdict.title)}>
                              {t(a.verdict.shortLabel)}
                            </span>
                          ) : (
                            <span className="text-[10px] text-mh-slate-500">{t('Needs both tiers')}</span>
                          )}
                        </td>
                      ))}
                    </tr>
                    <tr>
                      <th className="sticky left-0 z-10 bg-mh-slate-900/95 px-2 text-left text-[10px] font-bold uppercase tracking-wider text-mh-gold-400">
                        {t('Slot score')}
                      </th>
                      {columns.map(({ entry, a }) => (
                        <td key={entry.id} className="px-1" data-compare-score={a.slotScore === null ? '' : a.slotScore.toFixed(1)}>
                          {a.slotScore === null ? (
                            <span className="text-[10px] text-mh-slate-500">{a.unlocked === 0 ? t('No slots yet') : '—'}</span>
                          ) : (
                            <div className="leading-tight">
                              <span className="font-mono text-sm font-black text-white">{t(a.slotScore.toFixed(1))}</span>
                              <span className="text-[10px] text-mh-slate-400"> / 100</span>
                              {a.beats !== null && (
                                <p className="text-[10px] text-mh-slate-400">
                                  {a.chanceBetter !== null && a.chanceBetter <= 0 ? t('Best possible') : t('Top {value}%', { value: Math.max(0.1, 100 - a.beats * 100).toFixed(1) })}
                                </p>
                              )}
                            </div>
                          )}
                        </td>
                      ))}
                    </tr>
                    <tr>
                      <th className="sticky left-0 z-10 bg-mh-slate-900/95 px-2 text-left text-[10px] font-bold uppercase tracking-wider text-mh-gold-400">
                        {t('Power')}
                      </th>
                      {columns.map(({ entry, a }) => (
                        <td key={entry.id} className="px-1 font-mono text-sm font-black text-white">
                          {a.power}
                        </td>
                      ))}
                    </tr>
                    <tr>
                      <th
                        className="sticky left-0 z-10 bg-mh-slate-900/95 px-2 pt-2 text-left align-top text-[10px] font-bold uppercase leading-tight tracking-wider text-mh-gold-400"
                        title={t('What we suggest you do with it in the game. Visage Meld’s Quick Add takes every card that isn’t locked or assigned to an adventurer.')}
                      >
                        {t('Suggested action')}
                      </th>
                      {columns.map(({ entry, a }) => {
                        const adv = adviceByEntry.get(entry.id);
                        const row = entry.savedId ? myCardsById.get(entry.savedId) : undefined;
                        return (
                          <td key={entry.id} className="px-1 pt-2 align-top" data-cleanup-action={adv?.action}>
                            {adv && (
                              <div className="space-y-1 leading-tight">
                                <span className={cn('inline-flex items-center gap-1 rounded border px-1.5 py-0.5 text-[10px] font-black uppercase', CLEANUP_STYLE[adv.action])}>
                                  <ArrowRight size={10} strokeWidth={3} aria-hidden="true" />
                                  {t(cleanupLabel(adv.action, row ? row.is_locked : null))}
                                </span>
                                <p className="text-[10px] text-mh-slate-400">{t(adv.reason)}</p>
                                {adv.warning && <p className="text-[10px] text-amber-300">{t(adv.warning)}</p>}
                                {adv.assigned && (
                                  <>
                                    <p
                                      className={cn('inline-block rounded border px-1.5 py-0.5 text-[10px] font-semibold', VISAGE_RARITY_CONFIG.epic.badgeClass)}
                                      data-compare-assigned=""
                                    >
                                      {t('Assigned in {set}: Quick Add skips it', { set: adv.assigned })}
                                    </p>
                                    {/* In a set until a better card turns up: is there a challenge to find one? */}
                                    {a.visage && entry.stats && (
                                      <VisageRollChallengeButton
                                        card={a.visage}
                                        ink={normInk(entry.stats.ink)}
                                        onRequireLogin={() => setLoginOpen(true)}
                                        label={t('Hunt a better one')}
                                        className="w-full justify-center rounded-lg px-1.5 py-1 text-[10px]"
                                      />
                                    )}
                                  </>
                                )}
                                {adv.action === 'lock' && row && !row.is_locked && (
                                  <button
                                    type="button"
                                    onClick={() => updateCard.mutate({ id: row.id, patch: { is_locked: true } })}
                                    title={t('Done it? Mark it locked in My Cards too')}
                                    className="rounded border border-amber-400 bg-amber-500/25 px-1.5 py-0.5 text-left text-[10px] font-bold text-amber-100 hover:bg-amber-500/40"
                                    data-compare-suggest-lock=""
                                  >
                                    {t('I’ve locked it in game')}
                                  </button>
                                )}
                              </div>
                            )}
                          </td>
                        );
                      })}
                    </tr>
                    <tr>
                      <th className="sticky left-0 z-10 bg-mh-slate-900/95" />
                      {columns.map(({ entry }) => (
                        <td key={entry.id} className="px-1 pt-2">
                          {user && entry.stats && (
                            <div className="mb-1">
                              <CardLockToggle
                                compact
                                locked={Boolean(entry.savedId && myCardsById.get(entry.savedId)?.is_locked)}
                                onChange={(next) => setLock(entry, next)}
                                title={
                                  entry.savedId
                                    ? undefined
                                    : 'Saves this card to My Cards and locks it there, so it stays when you clear out unlocked cards'
                                }
                              />
                            </div>
                          )}
                          <div className="flex items-center gap-1">
                            <label
                              className={cn(
                                'flex flex-1 cursor-pointer items-center gap-1.5 rounded-lg border px-2 py-1 text-[11px] font-bold transition-colors',
                                selected.has(entry.id) ? 'border-amber-400/70 bg-amber-500/15 text-amber-200' : 'border-white/10 bg-white/5 text-mh-slate-300 hover:text-white',
                              )}
                            >
                              <input
                                type="checkbox"
                                checked={selected.has(entry.id)}
                                onChange={() => toggle(entry.id)}
                                className="accent-amber-400"
                                aria-label={t('Select {value}', { value: entry.stats ? analyses.get(entry.id)?.visage?.name ?? 'card' : 'card' })}
                              />
                              {t('Select')}
                            </label>
                            <button
                              type="button"
                              onClick={() => openInChecker(entry)}
                              title={t('Open in Check my Card')}
                              aria-label={t('Open in Check my Card')}
                              className="rounded-md p-1.5 text-mh-slate-400 hover:bg-white/10 hover:text-white"
                            >
                              <ExternalLink size={13} />
                            </button>
                            <button
                              type="button"
                              onClick={() => remove([entry.id])}
                              title={t('Remove from the compare list')}
                              aria-label={t('Remove from the compare list')}
                              className="rounded-md p-1.5 text-mh-slate-500 hover:bg-red-500/15 hover:text-red-300"
                            >
                              <X size={13} />
                            </button>
                          </div>
                        </td>
                      ))}
                    </tr>
                  </tbody>
                </table>
              </div>
              {scanView ? (
              <p className="px-1 text-[10px] text-mh-slate-500">
                {t('The cards from your last group of screenshots, cards to lock first, then to assign, then to meld. Copies of one card, or cards of one ink and cost, are compared on the other tabs. Power is for')}{' '}
                <span className="text-mh-slate-300">{t(lensApi.wearerLabel)}</span>.
              </p>
              ) : (
              <p className="px-1 text-[10px] text-mh-slate-500">
                {t('Sorted best first: base effects count most (they can never be resketched, and a matching pair ranks highest), then the slot score for')}{' '}<span className="text-mh-slate-300">{t(lensApi.statsLabel)}</span>{t(', then the level. Power is for')}{' '}
                <span className="text-mh-slate-300">{t(lensApi.wearerLabel)}</span>.
                {mode === 'ink' && t(' Different monsters give different base effects: check which suit the adventurer.')}{' '}{t('Suggested action:')}{' '}
                <span className="text-mh-slate-300">{t('Lock')}</span>{' '}{t('the cards worth levelling,')}{' '}
                <span className="text-mh-slate-300">{t('assign')}</span>{' '}{t('the ones your sets use and leave them at Lv 1, and Visage Meld’s Quick Add takes the rest.')}
              </p>
              )}
            </div>
          ) : (
            <div className="mho-panel rounded-2xl border border-white/10 p-4 text-center text-xs text-mh-slate-400">
              {mode === 'card'
                ? t('No card has two copies in the list yet. Scan or add another copy of a card to compare them, or switch to Same ink & cost.')
                : t('No two cards share an ink and cost yet. Add more cards of one ink to compare them.')}
            </div>
          )}

          {/* Selected: save or remove */}
          {selected.size > 0 && (
            <div className="sticky bottom-20 sm:bottom-3 z-20 flex flex-wrap items-center gap-2 rounded-2xl border border-amber-400/40 bg-mh-slate-900/95 px-3 py-2 shadow-2xl backdrop-blur-md" data-compare-actions="">
              <span className="text-xs font-bold">
                {selected.size}{' '}{t('selected')}
                {toSave.length !== selected.size && <span className="font-normal text-mh-slate-400"> · {selected.size - toSave.length}{' '}{t('already saved')}</span>}
              </span>
              <div className="ml-auto flex flex-wrap gap-2">
                <button type="button" onClick={() => setSelected(new Set())} className="text-[11px] font-semibold text-mh-slate-400 hover:text-white">
                  {t('Clear selection')}
                </button>
                <button
                  type="button"
                  onClick={() => remove([...selected])}
                  className="flex items-center gap-1 rounded-lg border border-red-500/30 bg-red-500/10 px-2.5 py-1.5 text-[11px] font-semibold text-red-300 hover:bg-red-500/20"
                >
                  <Trash2 size={12} />{' '}{t('Remove from list')}
                </button>
                <button
                  type="button"
                  onClick={saveSelected}
                  disabled={Boolean(user) && (toSave.length === 0 || saveCards.isPending)}
                  className="btn-mho-gold flex items-center gap-1.5 !px-3 !py-1.5 !text-xs font-bold disabled:opacity-50"
                >
                  {saveCards.isPending ? <Loader2 size={13} className="animate-spin" /> : <Save size={13} />}
                  {user ? `Save to My Cards${toSave.length ? ` (${toSave.length})` : ''}` : t('Sign in to save')}
                </button>
              </div>
            </div>
          )}

          {message && (
            <p
              className={cn(
                'flex items-start gap-2 rounded-lg border px-3 py-2 text-xs',
                message.tone === 'ok' ? 'border-emerald-500/30 bg-emerald-500/10 text-emerald-200' : 'border-red-500/30 bg-red-500/10 text-red-200',
              )}
              data-compare-message=""
            >
              {message.tone === 'ok' ? <Check size={14} className="mt-0.5 shrink-0" /> : <AlertTriangle size={14} className="mt-0.5 shrink-0" />}
              <span className="flex-1">
                {t(message.text)}
                {message.tone === 'ok' && (
                  <>
                    {' '}
                    <Link to="/gallery/my-cards" className="font-bold underline">
                      {t('Open My Cards')}
                    </Link>
                  </>
                )}
              </span>
              <button type="button" onClick={() => setMessage(null)} aria-label={t('Dismiss')} className="opacity-60 hover:opacity-100">
                <X size={13} />
              </button>
            </p>
          )}

          {/* Cards with nothing to compare with (in this mode) */}
          {loose.length > 0 && (
            <div className="mho-panel rounded-2xl border border-white/10 p-3 space-y-2" data-compare-loose="">
              <p className="text-[10px] font-bold uppercase tracking-wider text-mh-slate-400">
                {t('Nothing to compare with yet (')}{loose.length})
              </p>
              <ul className="grid gap-1.5 sm:grid-cols-2 lg:grid-cols-3">
                {loose.map((e) => (
                  <LooseCard
                    key={e.id}
                    entry={e}
                    visage={e.stats ? visages.find((v) => v.id === e.stats!.visageId) ?? null : null}
                    selected={selected.has(e.id)}
                    onToggle={() => toggle(e.id)}
                    onOpen={() => openInChecker(e)}
                    onRemove={() => remove([e.id])}
                    advice={adviceByEntry.get(e.id) ?? null}
                  />
                ))}
              </ul>
            </div>
          )}

        </>
      )}

      <VisageScanModal
        open={scanOpen}
        onClose={() => setScanOpen(false)}
        visages={visages}
        onOpenCompare={(focus) => {
          setScanOpen(false);
          if (focus) applyFocus(focus);
        }}
        onOpenVideo={() => setVideoOpen(true)}
      />
      <VisageVideoImport open={videoOpen} onClose={() => setVideoOpen(false)} visages={visages} />
      <LoginModal open={loginOpen} onClose={() => setLoginOpen(false)} />
    </div>
  );
}

/** A base effect's value now, and at Lv 10 when the card isn't there yet (the fair way to compare copies) */
function BaseValue({ now, lv10, level }: { now: string | null; lv10: string | null; level: number }) {
  const t = useT();
  if (!now) return null;
  return (
    <div className="flex items-baseline justify-between gap-1.5 font-mono text-[11px]" data-compare-base-value={now}>
      <span className="font-bold text-white">+{t(now)}</span>
      {level < 10 && lv10 && <span className="text-[10px] text-mh-slate-400">{t('Lv 10: +')}{t(lv10)}</span>}
    </div>
  );
}

function LooseCard({
  entry,
  visage,
  selected,
  onToggle,
  onOpen,
  onRemove,
  advice,
}: {
  entry: CompareEntry;
  visage: DBVisage | null;
  selected: boolean;
  onToggle: () => void;
  onOpen: () => void;
  onRemove: () => void;
  advice: CleanupAdvice | null;
}) {
  const t = useT();
  const st = entry.stats;
  const rar: VisageRarity = 'superior';
  const ink = st ? getInkConfig(st.ink) : null;
  return (
    <li className="flex items-center gap-2 rounded-xl border border-white/10 bg-black/30 p-2" data-compare-loose-card={visage?.name ?? ''}>
      {st && (
        <input type="checkbox" checked={selected} onChange={onToggle} className="accent-amber-400" aria-label={t('Select {value}', { value: visage?.name ?? 'card' })} />
      )}
      {visage ? (
        <VisageIcon visage={visage} rarity={rar} className="h-9 w-9 shrink-0" />
      ) : (
        <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-white/5 text-amber-400">
          <AlertTriangle size={16} />
        </span>
      )}
      <div className="min-w-0 flex-1">
        <p className="truncate text-xs font-bold">{t(visage?.name.replace(/^Visage:\s*/, '') ?? t('Unknown card (couldn’t read it)'))}</p>
        {st && (
          <div className="flex flex-wrap items-center gap-1 text-[10px] font-bold">
            <span className="rounded border border-white/15 bg-white/5 px-1 text-mh-slate-200">{t('Lv')}{' '}{st.level}</span>
            {ink && (
              <span className={cn('inline-flex items-center gap-0.5 rounded border px-1', ink.bg, ink.border, ink.text)}>
                <InkIconComponent iconName={ink.iconName} size={9} />
                {t(ink.shortName)} · {visage?.points}{t('pt')}
              </span>
            )}
            {entry.savedId && (
              <span className="inline-flex items-center gap-0.5 text-emerald-300">
                <Check size={9} />{' '}{t('Saved')}
              </span>
            )}
            {entry.needsCheck && <span className="text-amber-300">{t('check')}</span>}
            {advice && (
              <span
                className={cn('rounded border px-1', CLEANUP_STYLE[advice.action])}
                title={[t(advice.reason), advice.warning && t(advice.warning), advice.assigned && t('Assigned in {set}: Quick Add skips it', { set: advice.assigned })].filter(Boolean).join(' · ')}
                data-cleanup-action={advice.action}
              >
                {t(cleanupLabel(advice.action, null))}
              </span>
            )}
          </div>
        )}
      </div>
      {st && (
        <button type="button" onClick={onOpen} title={t('Open in Check my Card')} aria-label={t('Open in Check my Card')} className="rounded-md p-1.5 text-mh-slate-400 hover:bg-white/10 hover:text-white">
          <ExternalLink size={13} />
        </button>
      )}
      <button type="button" onClick={onRemove} title={t('Remove from the compare list')} aria-label={t('Remove from the compare list')} className="rounded-md p-1.5 text-mh-slate-500 hover:bg-red-500/15 hover:text-red-300">
        <X size={13} />
      </button>
    </li>
  );
}
