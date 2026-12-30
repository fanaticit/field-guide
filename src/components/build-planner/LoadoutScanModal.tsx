// ─────────────────────────────────────────────────────────────
// Scan a loadout — the hunter picks screenshots (or one screen recording) of the game's
// Adventurer screens: Attribute, Equipment, Visage and Buddy. Each is read on their device
// (loadoutScanRead) and snapped to the real data (loadoutScan); the hunter sees what was
// found, then it goes into the Build Planner. Anything not found stays as it was, to pick
// by hand. Nothing is uploaded and the images aren't kept.
// ─────────────────────────────────────────────────────────────
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { useQuery } from '@tanstack/react-query';
import { AlertTriangle, Check, Film, ImageUp, Loader2, Plus, ScanLine, ShieldCheck, Wand2, X } from 'lucide-react';
import { supabase } from '../../lib/supabase';
import { cn } from '../../lib/utils';
import { ARMOUR_NAMES } from '../../data/armourNames';
import { HUNTING_MASTER_EXCEPTION } from '../../lib/visageBuild';
import { INK_CONFIG, INK_OPTIONS, VISAGE_SELECT, normalizeVisageRow } from '../../data/schemas/visage';
import { useBuildPlannerStore, type Adventurer, type ArmourPiece, type Buddy, type Weapon, type WeaponType } from '../../store/buildPlannerStore';
import { loadScanReader, releaseScanReader, type ReaderLoad } from '../../lib/visageScanOcr';
import { openVideo, VideoFormatError, type OpenedVideo } from '../../lib/visageVideo';
import {
  ARMOUR_SLOTS,
  matchScore,
  mergeScreens,
  nameStem,
  parseScreen,
  type ArmourSlot,
  type LoadoutScan,
  type LoadoutScanData,
  type LoadoutScreen,
  type ScreenResult,
} from '../../lib/loadoutScan';
import { findLoadoutStills, frameAt, MAX_LOADOUT_VIDEO_SECONDS, readLoadoutScreen, STEPS_PER_SCREEN, toCanvas } from '../../lib/loadoutScanRead';
import { useT } from '../../i18n/useT';
import { msg } from '../../i18n/translate';

export type LoadoutScanMode = 'images' | 'video';

const SCREEN_LABEL: Record<LoadoutScreen, string> = {
  attribute: 'Attribute',
  equipment: 'Equipment',
  visage: 'Visage',
  buddy: 'Buddy',
  unknown: 'Not recognised',
};

const SLOT_KEY: Record<ArmourSlot, 'helm' | 'chest' | 'gloves' | 'waist' | 'greaves'> = {
  Head: 'helm',
  Chest: 'chest',
  Arms: 'gloves',
  Waist: 'waist',
  Legs: 'greaves',
};

interface ScanLists {
  data: LoadoutScanData;
  adventurers: Adventurer[];
  weaponTypes: WeaponType[];
  weapons: Array<{ id: string; name: string; max_name: string | null; rarity_names: Record<string, string> | null; weapon_type_id: string }>;
  buddies: Buddy[];
}

/** Everything the scan matches against (names only; full rows are fetched for what's found) */
function useLoadoutScanLists() {
  return useQuery({
    queryKey: ['loadout-scan-lists'],
    staleTime: 1000 * 60 * 10,
    queryFn: async (): Promise<ScanLists> => {
      const [adv, wt, wep, arm, bud, vis] = await Promise.all([
        supabase.from('adventurers').select('*').eq('is_active', true).eq('is_spoiler', false),
        supabase.from('weapon_types').select('*').eq('is_active', true),
        supabase.from('weapons').select('id, name, max_name, rarity_names, weapon_type_id').eq('is_active', true).eq('is_spoiler', false).limit(1000),
        supabase.from('armour_pieces').select('id, slot').eq('is_active', true).eq('is_spoiler', false).limit(1000),
        supabase.from('buddies').select('*').eq('is_active', true).eq('is_spoiler', false),
        supabase.from('visages').select('id, name, ink_types').eq('is_active', true).eq('is_spoiler', false).eq('status', 'in_game'),
      ]);
      for (const r of [adv, wt, wep, arm, bud, vis]) if (r.error) throw r.error;
      const weapons = (wep.data ?? []) as ScanLists['weapons'];
      return {
        adventurers: (adv.data ?? []) as Adventurer[],
        weaponTypes: (wt.data ?? []) as WeaponType[],
        weapons,
        buddies: (bud.data ?? []) as Buddy[],
        data: {
          adventurers: ((adv.data ?? []) as Adventurer[]).map((a) => ({ id: a.id, name: a.name, is_default: !!a.is_default })),
          weaponTypes: ((wt.data ?? []) as WeaponType[]).map((w) => ({ id: w.id, name: w.name })),
          weapons: weapons.map((w) => ({
            id: w.id,
            weapon_type_id: w.weapon_type_id,
            names: [...new Set([w.name, w.max_name, ...Object.values(w.rarity_names ?? {})].filter((n): n is string => !!n))],
          })),
          armour: ((arm.data ?? []) as Array<{ id: string; slot: string }>)
            .filter((a) => ARMOUR_NAMES[a.id])
            .map((a) => ({ id: a.id, slot: a.slot, name: ARMOUR_NAMES[a.id] })),
          buddies: ((bud.data ?? []) as Buddy[]).map((b) => ({ id: b.id, name: b.name, tier: b.tier ?? null })),
          visages: ((vis.data ?? []) as Array<{ id: string; name: string; ink_types: string[] | null }>).map((v) => ({
            id: v.id,
            name: v.name,
            ink_types: v.ink_types ?? [],
          })),
          inks: INK_OPTIONS.map((id) => ({ id, name: INK_CONFIG[id]?.name ?? id })),
        },
      };
    },
  });
}

/** One screen read (kept so the list can say which screens were seen) */
interface ReadScreen {
  label: string;
  result: ScreenResult;
}

type Phase = 'pick' | 'reading' | 'review';

export function LoadoutScanModal({
  mode,
  onClose,
  onApplied,
}: {
  mode: LoadoutScanMode;
  onClose: () => void;
  onApplied: (message: string) => void;
}) {
  const t = useT();
  const lists = useLoadoutScanLists();
  const store = useBuildPlannerStore();
  const fileRef = useRef<HTMLInputElement>(null);
  const abortRef = useRef<AbortController | null>(null);
  const [phase, setPhase] = useState<Phase>('pick');
  const [reader, setReader] = useState<ReaderLoad | null>(null);
  const [progress, setProgress] = useState<{ label: string; value: number }>({ label: '', value: 0 });
  const [screens, setScreens] = useState<ReadScreen[]>([]);
  const [error, setError] = useState<string | null>(null);
  const [applying, setApplying] = useState(false);
  const [dragging, setDragging] = useState(false);

  // Load the reader as soon as the window opens (first time: ~9 MB, then cached)
  useEffect(() => {
    let live = true;
    loadScanReader((p) => live && setReader(p)).catch(() => live && setError('Could not load the text reader. Check your connection and try again.'));
    return () => {
      live = false;
      abortRef.current?.abort();
      void releaseScanReader();
    };
  }, []);

  const scan: LoadoutScan = useMemo(() => mergeScreens(screens.map((s) => s.result)), [screens]);

  const waitForLists = useCallback(async (): Promise<ScanLists> => {
    if (lists.data) return lists.data;
    const r = await lists.refetch();
    if (!r.data) throw new Error('Could not load the game data. Check your connection and try again.');
    return r.data;
  }, [lists]);

  const readImages = useCallback(
    async (files: File[]) => {
      const images = files.filter((f) => f.type.startsWith('image/'));
      if (!images.length) {
        setError('Those files aren’t screenshots. Choose images (PNG or JPG).');
        return;
      }
      setError(null);
      setPhase('reading');
      try {
        const L = await waitForLists();
        const found: ReadScreen[] = [];
        const total = images.length * STEPS_PER_SCREEN;
        let done = 0;
        for (let i = 0; i < images.length; i += 1) {
          setProgress({ label: images.length > 1 ? `Screenshot ${i + 1} of ${images.length}` : 'Reading the screenshot', value: done / total });
          const canvas = await toCanvas(images[i]);
          const { reads, screen } = await readLoadoutScreen(canvas, {
            onStep: () => {
              done += 1;
              setProgress((p) => ({ ...p, value: Math.min(0.99, done / total) }));
            },
          });
          done = (i + 1) * STEPS_PER_SCREEN;
          found.push({ label: images[i].name || `Screenshot ${i + 1}`, result: parseScreen(reads, L.data, screen) });
        }
        setScreens((prev) => [...prev, ...found]);
        setPhase('review');
      } catch (err) {
        setError(err instanceof Error ? err.message : 'Something went wrong reading the screenshots.');
        setPhase(screens.length ? 'review' : 'pick');
      }
    },
    [waitForLists, screens.length],
  );

  const readVideo = useCallback(
    async (file: File) => {
      setError(null);
      setPhase('reading');
      const ac = new AbortController();
      abortRef.current = ac;
      let v: OpenedVideo | null = null;
      try {
        const L = await waitForLists();
        setProgress({ label: msg('Opening the video'), value: 0 });
        v = await openVideo(file, { signal: ac.signal });
        setProgress({ label: msg('Finding the screens'), value: 0 });
        const times = await findLoadoutStills(v, (p) => setProgress({ label: msg('Finding the screens'), value: p * 0.3 }), ac.signal);
        if (!times.length) throw new VideoFormatError('No still screens were found. Pause for a moment on each screen while recording.');
        const found: ReadScreen[] = [];
        let equipmentDone = false;
        for (let i = 0; i < times.length; i += 1) {
          if (ac.signal.aborted) throw new DOMException('Stopped', 'AbortError');
          setProgress({ label: `Reading screen ${i + 1} of ${times.length}`, value: 0.3 + (0.7 * i) / times.length });
          const canvas = await frameAt(v, times[i]);
          const { reads, screen } = await readLoadoutScreen(canvas, { skipEquipment: equipmentDone });
          if (screen === 'unknown') continue;
          if (screen === 'equipment' && equipmentDone) continue;
          const result = parseScreen(reads, L.data, screen);
          // All six tiles found: later Equipment frames needn't be read again
          if (screen === 'equipment' && result.weapon?.id && ARMOUR_SLOTS.every((s) => result.armour?.[s]?.id)) equipmentDone = true;
          found.push({ label: `${SCREEN_LABEL[screen]} at ${times[i].toFixed(1)} s`, result });
        }
        setScreens((prev) => [...prev, ...found]);
        setPhase('review');
      } catch (err) {
        if (err instanceof DOMException && err.name === 'AbortError') {
          setPhase(screens.length ? 'review' : 'pick');
          return;
        }
        setError(err instanceof Error ? err.message : 'Something went wrong reading the video.');
        setPhase(screens.length ? 'review' : 'pick');
      } finally {
        v?.close();
        abortRef.current = null;
      }
    },
    [waitForLists, screens.length],
  );

  const onFiles = useCallback(
    (files: File[]) => {
      if (!files.length) return;
      if (mode === 'video') {
        const vid = files.find((f) => f.type.startsWith('video/')) ?? files[0];
        void readVideo(vid);
      } else {
        void readImages(files);
      }
    },
    [mode, readImages, readVideo],
  );

  // Paste a screenshot (Ctrl/⌘ + V)
  useEffect(() => {
    if (mode !== 'images') return;
    const onPaste = (e: ClipboardEvent) => {
      const files = [...(e.clipboardData?.files ?? [])].filter((f) => f.type.startsWith('image/'));
      if (files.length && phase !== 'reading') onFiles(files);
    };
    window.addEventListener('paste', onPaste);
    return () => window.removeEventListener('paste', onPaste);
  }, [mode, phase, onFiles]);

  // ── What the review list shows ──
  const L = lists.data;
  const advName = (id: string | null | undefined) => L?.adventurers.find((a) => a.id === id)?.name ?? null;
  /** The weapon's name as the game showed it: of all its names, the one closest to what was read */
  const weaponName = (id: string | null | undefined, read: string) => {
    const w = L?.data.weapons.find((x) => x.id === id);
    if (!w) return null;
    let best = w.names[w.names.length - 1] ?? null;
    let score = -1;
    for (const n of w.names) {
      const s = matchScore(read, n);
      if (s > score) [best, score] = [n, s];
    }
    // The numeral follows the rarity, which is shown beside it
    return best ? nameStem(best) : null;
  };
  const armourName = (id: string | null | undefined) => (id && ARMOUR_NAMES[id] ? nameStem(ARMOUR_NAMES[id]) : null);

  const rows: Array<{ key: string; label: string; value: string | null; read: string; extra?: string }> = [];
  if (scan.adventurer) {
    rows.push({
      key: 'adv',
      label: 'Adventurer',
      value: advName(scan.adventurer.id),
      read: scan.adventurer.read,
      extra: scan.adventurer.isDefault && scan.adventurer.read ? `“${scan.adventurer.read}” isn’t an adventurer: your Hunter` : undefined,
    });
    if (scan.adventurer.isDefault)
      rows.push({ key: 'wt', label: msg('Weapon type'), value: L?.weaponTypes.find((w) => w.id === (scan.weaponType?.id ?? weaponTypeOf(scan, L)))?.name ?? null, read: scan.weaponType?.read ?? '' });
  }
  if (scan.weapon) rows.push({ key: 'wep', label: 'Weapon', value: weaponName(scan.weapon.id, scan.weapon.read), read: scan.weapon.read, extra: scan.weapon.rarity ? `Rarity ${scan.weapon.rarity}` : undefined });
  for (const s of ARMOUR_SLOTS) {
    const a = scan.armour[s];
    if (a) rows.push({ key: s, label: s, value: armourName(a.id), read: a.read, extra: a.rarity ? `Rarity ${a.rarity}` : undefined });
  }
  if (scan.buddy) rows.push({ key: 'bud', label: 'Buddy', value: L?.buddies.find((b) => b.id === scan.buddy!.id)?.name ?? null, read: scan.buddy.read });
  if (scan.visage)
    rows.push({
      key: 'vis',
      label: msg('Core visage'),
      value: L?.data.visages.find((v) => v.id === scan.visage!.id)?.name ?? null,
      read: scan.visage.read,
      extra: scan.visage.ink ? INK_CONFIG[scan.visage.ink as keyof typeof INK_CONFIG]?.name : undefined,
    });
  if (scan.proofOfMastery) rows.push({ key: 'pom', label: msg('Proof of Mastery'), value: 'On (the Core card counts as 2)', read: '' });
  const foundCount = rows.filter((r) => r.value).length;
  const missingScreens = (['attribute', 'equipment', 'visage', 'buddy'] as LoadoutScreen[]).filter((s) => !scan.screens.includes(s));

  // ── Into the planner ──
  const apply = async () => {
    if (!L) return;
    setApplying(true);
    setError(null);
    try {
      const ids = (s: ArmourSlot) => scan.armour[s]?.id;
      const armourIds = ARMOUR_SLOTS.map(ids).filter((x): x is string => !!x);
      const [wRow, aRows, vRow] = await Promise.all([
        scan.weapon?.id ? supabase.from('weapons').select('*').eq('id', scan.weapon.id).single() : Promise.resolve({ data: null, error: null }),
        armourIds.length ? supabase.from('armour_pieces').select('*').in('id', armourIds) : Promise.resolve({ data: [], error: null }),
        scan.visage?.id ? supabase.from('visages').select(VISAGE_SELECT).eq('id', scan.visage.id).single() : Promise.resolve({ data: null, error: null }),
      ]);
      for (const r of [wRow, aRows, vRow]) if (r.error) throw r.error;
      const weapon = (wRow.data as Weapon | null) ?? null;
      // Monster names for the armour cards (the planner joins them the same way)
      const pieces = (aRows.data ?? []) as ArmourPiece[];
      const monsterIds = [...new Set(pieces.map((p) => p.monster_id).filter(Boolean))];
      const monsters = monsterIds.length ? (await supabase.from('monsters').select('id, name, icon').in('id', monsterIds)).data ?? [] : [];
      const mMap = new Map((monsters as Array<{ id: string; name: string; icon: string | null }>).map((m) => [m.id, m]));

      const done: string[] = [];
      const fated = L.adventurers.find((a) => a.is_default) ?? null;
      const typeId = scan.weaponType?.id ?? weapon?.weapon_type_id ?? null;

      // Adventurer: the one read, else (when the weapon or armour was read) the current one if
      // it can use that weapon, else the Fated Adventurer
      let adv: Adventurer | null = scan.adventurer?.id ? L.adventurers.find((a) => a.id === scan.adventurer!.id) ?? null : null;
      if (!adv && (weapon || pieces.length)) {
        const cur = store.adventurer;
        const fits = cur && (cur.is_default || !weapon || cur.allowed_weapon_types?.includes(weapon.weapon_type_id));
        adv = fits ? cur : fated;
      }
      if (adv && adv.id !== store.adventurer?.id) {
        store.setAdventurer(adv);
        done.push(adv.name);
      }
      // The weapon type, as picking the adventurer by hand does (setting it clears the weapon,
      // so it goes before the weapon)
      const wantType = adv?.is_default ? typeId : adv?.allowed_weapon_types?.[0] ?? null;
      if (adv && wantType && useBuildPlannerStore.getState().weaponType?.id !== wantType) {
        const wt = L.weaponTypes.find((w) => w.id === wantType);
        if (wt) store.setWeaponType(wt);
      }
      if (weapon) {
        const advNow = useBuildPlannerStore.getState().adventurer;
        if (!advNow || advNow.is_default || advNow.allowed_weapon_types?.includes(weapon.weapon_type_id)) {
          store.setWeapon(weapon);
          done.push('weapon');
        }
      }
      let armourCount = 0;
      for (const s of ARMOUR_SLOTS) {
        const p = pieces.find((x) => x.id === ids(s));
        if (!p) continue;
        const m = mMap.get(p.monster_id);
        store.setArmour(SLOT_KEY[s], { ...p, monster_name: m?.name ?? p.monster_id, ...(m?.icon ? { monster_icon: m.icon } : {}) } as ArmourPiece);
        armourCount += 1;
      }
      if (armourCount) done.push(`${armourCount} armour piece${armourCount === 1 ? '' : 's'}`);
      const buddy = scan.buddy?.id ? L.buddies.find((b) => b.id === scan.buddy!.id) ?? null : null;
      if (buddy) {
        store.setBuddy(buddy);
        done.push('buddy');
      }
      if (vRow.data) {
        const v = normalizeVisageRow(vRow.data as Record<string, unknown>);
        store.setVisage('core', v as never);
        if (scan.visage?.ink && v.ink_types.includes(scan.visage.ink as never)) store.setSlotInkType('core', scan.visage.ink);
        done.push('Core visage');
      }
      // Proof of Mastery (read on the Visage screen): the planner's Hunting Master I option
      // (only switched on: a missed read mustn't switch it off)
      if (scan.proofOfMastery && !useBuildPlannerStore.getState().buildExceptions.includes(HUNTING_MASTER_EXCEPTION)) {
        store.toggleBuildException(HUNTING_MASTER_EXCEPTION);
        done.push('Proof of Mastery');
      }
      onApplied(done.length ? `Scan added: ${done.join(', ')}` : 'Nothing to add from the scan');
      onClose();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not add the scan to the planner.');
    } finally {
      setApplying(false);
    }
  };

  const pick = () => fileRef.current?.click();
  const close = () => {
    if (phase === 'reading') abortRef.current?.abort();
    onClose();
  };
  const readerReady = (reader?.progress ?? 0) >= 1;

  return createPortal(
    <div className="fixed inset-0 z-[130] flex items-center justify-center p-3 sm:p-4">
      <div className="fixed inset-0 bg-black/80 backdrop-blur-sm" onClick={close} />
      <div
        role="dialog"
        aria-modal="true"
        aria-label={mode === 'video' ? t('Scan a loadout video') : t('Scan loadout screenshots')}
        onDragOver={(e) => {
          e.preventDefault();
          if (phase !== 'reading') setDragging(true);
        }}
        onDragLeave={() => setDragging(false)}
        onDrop={(e) => {
          e.preventDefault();
          setDragging(false);
          if (phase !== 'reading') onFiles([...(e.dataTransfer.files ?? [])]);
        }}
        className="mho-panel-deep relative w-full max-w-xl max-h-[92vh] overflow-y-auto p-4 sm:p-5 space-y-4 text-white shadow-2xl"
        data-loadout-scan=""
      >
        <div className="flex items-start gap-3">
          {mode === 'video' ? <Film size={22} className="mt-0.5 shrink-0 text-mh-gold-400" /> : <ScanLine size={22} className="mt-0.5 shrink-0 text-mh-gold-400" />}
          <div className="min-w-0 flex-1">
            <h2 className="font-display text-base font-bold">{phase === 'review' ? t('What the scan found') : mode === 'video' ? t('Scan a loadout video') : t('Scan loadout screenshots')}</h2>
            <p className="mt-0.5 flex items-center gap-1.5 text-[11px] text-emerald-300/90">
              <ShieldCheck size={12} />{' '}{t('Read on your device: nothing is uploaded.')}
            </p>
          </div>
          <button type="button" onClick={close} className="text-[var(--text-secondary)] hover:text-white" title={t('Close')}>
            <X size={18} />
          </button>
        </div>

        <input
          ref={fileRef}
          type="file"
          accept={mode === 'video' ? 'video/*' : 'image/*'}
          multiple={mode === 'images'}
          className="hidden"
          onChange={(e) => {
            const files = [...(e.target.files ?? [])];
            e.target.value = '';
            onFiles(files);
          }}
        />

        {error && (
          <p className="flex items-start gap-2 rounded-lg border border-red-500/30 bg-red-500/10 px-3 py-2 text-xs text-red-200">
            <AlertTriangle size={14} className="mt-0.5 shrink-0" /> {t(error)}
          </p>
        )}

        {phase === 'pick' && (
          <>
            <button
              type="button"
              onClick={pick}
              className={cn(
                'flex w-full flex-col items-center justify-center gap-2 rounded-2xl border-2 border-dashed px-4 py-8 text-center transition-colors',
                dragging ? 'border-mh-gold-400 bg-mh-gold-500/10' : 'border-white/20 bg-black/30 hover:border-mh-gold-500/60 hover:bg-black/40',
              )}
            >
              {mode === 'video' ? <Film size={28} className="text-mh-gold-400" /> : <ImageUp size={28} className="text-mh-gold-400" />}
              <span className="text-sm font-bold">{mode === 'video' ? t('Choose a screen recording') : t('Choose screenshots')}</span>
              <span className="text-[11px] text-[var(--text-secondary)]">
                {mode === 'video'
                  ? t('Up to {value} minutes. You can also drop it here.', { value: MAX_LOADOUT_VIDEO_SECONDS / 60 })
                  : t('One or more screens of the same adventurer. You can also drop or paste them here.')}
              </span>
            </button>
            {!readerReady && reader && (
              <p className="flex items-center gap-2 text-[11px] text-mh-slate-400">
                <Loader2 size={12} className="animate-spin" /> {t(reader.label)} ({Math.round(reader.progress * 100)}%)
              </p>
            )}
            <div className="rounded-xl border border-white/10 bg-black/30 p-3 space-y-2">
              <p className="text-[11px] font-bold uppercase tracking-wider text-mh-gold-400">{t('How to')}</p>
              <ol className="list-decimal space-y-1 pl-4 text-[11px] text-mh-slate-300">
                <li>
                  {t('In the game open')}{' '}<strong className="text-white">{t('Adventurer')}</strong>{' '}{t('and pick the adventurer (or your Hunter).')}
                </li>
                <li>
                  {mode === 'video' ? t('Record the screen while you tap through') : t('Take a full-screen screenshot of')}{' '}{t('the')}{' '}
                  <strong className="text-white">{t('Attribute')}</strong>, <strong className="text-white">{t('Equipment')}</strong>,{' '}
                  <strong className="text-white">{t('Visage')}</strong>{' '}{t('and')}{' '}<strong className="text-white">{t('Buddy')}</strong>{' '}{t('tabs')}
                  {mode === 'video' ? t(', stopping for a second on each.') : '.'}
                </li>
                <li>{t('Check what was found, then add it. Anything missed or wrong you can change in the planner.')}</li>
              </ol>
              <p className="text-[10px] text-mh-slate-500">
                {t('A name that isn’t an adventurer (your Hunter’s own name) fills in the Fated Adventurer. Visage slots 2–5 and upgrade levels aren’t filled: the planner only takes the Core card.')}
              </p>
            </div>
          </>
        )}

        {phase === 'reading' && (
          <div className="flex flex-col items-center gap-3 py-6">
            <p className="flex items-center gap-2 text-sm font-semibold text-mh-slate-200">
              <Loader2 size={16} className="animate-spin text-mh-gold-400" />
              {!readerReady && reader ? t(reader.label) : t(progress.label || t('Reading…'))}
            </p>
            <div className="h-1.5 w-56 overflow-hidden rounded-full bg-white/10">
              <div
                className="h-full rounded-full bg-mh-gold-400 transition-all"
                style={{ width: `${Math.round((readerReady ? Math.max(0.04, progress.value) : (reader?.progress ?? 0) * 0.3) * 100)}%` }}
              />
            </div>
            <button type="button" onClick={() => abortRef.current?.abort()} className={cn('text-[11px] text-mh-slate-400 hover:text-white', mode !== 'video' && 'hidden')}>
              {t('Stop')}
            </button>
          </div>
        )}

        {phase === 'review' && (
          <div className="space-y-3">
            <p className="text-xs text-mh-slate-300">
              {t('Read')}{' '}{screens.length}{' '}{t('screen')}{screens.length === 1 ? '' : 's'}
              {scan.screens.length > 0 && <> ({t(scan.screens.map((s) => SCREEN_LABEL[s]).join(', '))})</>}.{' '}
              <strong className="text-white">{foundCount}</strong>{' '}{t('found.')}
            </p>
            {screens.some((s) => s.result.screen === 'unknown') && (
              <p className="text-[11px] text-amber-200/90">
                {screens.filter((s) => s.result.screen === 'unknown').length}{' '}{t('screenshot(s) weren’t an Adventurer screen and were skipped.')}
              </p>
            )}
            {rows.length > 0 ? (
              <ul className="divide-y divide-white/5 rounded-xl border border-white/10 bg-black/30" data-scan-rows="">
                {rows.map((r) => (
                  <li key={r.key} className="flex items-start gap-2.5 px-3 py-2">
                    {r.value ? <Check size={14} className="mt-0.5 shrink-0 text-emerald-400" /> : <AlertTriangle size={14} className="mt-0.5 shrink-0 text-amber-400" />}
                    <div className="min-w-0 flex-1">
                      <p className="text-xs">
                        <span className="text-mh-slate-400">{t(r.label)}: </span>
                        {r.value ? <strong className="text-white">{t(r.value)}</strong> : <span className="text-amber-200">{t('not found, pick it in the planner')}</span>}
                        {r.extra && <span className="text-mh-slate-400"> · {t(r.extra)}</span>}
                      </p>
                      {r.read && !r.value && <p className="truncate text-[10px] text-mh-slate-500">{t('Read: “')}{t(r.read)}”</p>}
                    </div>
                  </li>
                ))}
              </ul>
            ) : (
              <p className="rounded-lg border border-amber-500/30 bg-amber-500/10 px-3 py-2 text-xs text-amber-200">
                {t('Nothing was found. Use full-screen screenshots of the Adventurer screens (Attribute, Equipment, Visage, Buddy).')}
              </p>
            )}
            {missingScreens.length > 0 && rows.length > 0 && (
              <p className="text-[11px] text-mh-slate-400">{t('Not seen:')}{' '}{t(missingScreens.map((s) => SCREEN_LABEL[s]).join(', '))}{t('. Add them to fill in more.')}</p>
            )}
            <div className="flex flex-wrap items-center gap-2">
              <button type="button" onClick={pick} className="btn-mho-panel flex items-center gap-1.5 !px-3 !py-1.5 !text-xs font-bold">
                <Plus size={13} /> {mode === 'video' ? t('Add another video') : t('Add screenshots')}
              </button>
              <button
                type="button"
                onClick={() => void apply()}
                disabled={!foundCount || applying || !L}
                className="ml-auto btn-mho-gold flex items-center gap-1.5 !px-3.5 !py-1.5 !text-xs font-bold disabled:opacity-50"
              >
                {applying ? <Loader2 size={13} className="animate-spin" /> : <Wand2 size={13} />}{' '}{t('Add to the planner')}
              </button>
            </div>
          </div>
        )}
      </div>
    </div>,
    document.body,
  );
}

/** The weapon type when none was read on the Attribute screen: the scanned weapon's */
function weaponTypeOf(scan: LoadoutScan, L: ScanLists | undefined): string | null {
  if (!scan.weapon?.id || !L) return null;
  return L.weapons.find((w) => w.id === scan.weapon!.id)?.weapon_type_id ?? null;
}
