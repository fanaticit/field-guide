// ─────────────────────────────────────────────────────────────
// QuestPicker — tap a box to add a quest you hold.
//   Free Hunt: one row per monster (radiants next to their base) × Hunt / Capture
//   Field:     one themed area banner row per region (plus Weapon / Any region)
//              × monster-type columns (species + Any Radiant)
// ─────────────────────────────────────────────────────────────
import { useMemo, useState, type ReactNode } from 'react';
import { Crosshair, Plus, Search, Swords } from 'lucide-react';
import { useMonsterInfo } from './monsterInfoContext';
import { cn } from '../../lib/utils';
import { DEFAULT_AREA_BY_NAME, getAreaVisual, type AreaRecord } from '../../data/core/areas';
import {
  DIFFICULTIES,
  MAX_HELD,
  REGIONS,
  ROMAN,
  SPECIES_ORDER,
  speciesLabel,
  type AnonQuest,
  type HeldEntry,
  type MonsterLite,
  type QuestIndex,
} from './objectivesLogic';
import { useT } from '../../i18n/useT';
import { msg } from '../../i18n/translate';

type Tone = 'hunt' | 'capture' | 'radiant';

const TONE: Record<Tone, { box: string; backdropBox: string; text: string }> = {
  hunt: {
    box: 'bg-emerald-500/12 border-emerald-500/55 hover:bg-emerald-500/20',
    backdropBox: 'bg-[#081310]/80 border-emerald-400/70 hover:bg-emerald-950/90 hover:border-emerald-300 shadow-md backdrop-blur-[2px]',
    text: 'text-emerald-200',
  },
  capture: {
    box: 'bg-sky-500/12 border-sky-500/55 hover:bg-sky-500/20',
    backdropBox: 'bg-[#07111a]/80 border-sky-400/70 hover:bg-sky-950/90 hover:border-sky-300 shadow-md backdrop-blur-[2px]',
    text: 'text-sky-200',
  },
  radiant: {
    box: 'bg-amber-500/12 border-amber-500/65 hover:bg-amber-500/22',
    backdropBox: 'bg-[#171106]/82 border-amber-400/75 hover:bg-amber-950/90 hover:border-amber-300 shadow-md backdrop-blur-[2px]',
    text: 'text-amber-200',
  },
};

export type AddRequest =
  | { kind: 'free_hunt'; monsterId: string; action: 'hunt' | 'capture' }
  | { kind: 'field'; questId: string };

/**
 * One clickable quest box. When `blocked` is set the box is greyed out but still
 * hoverable/tappable: it shows `blocked.short` on its face, `blocked.full` as the
 * hover tooltip, and tapping it calls `onBlocked(blocked.full)` so the page can
 * explain why it can't be added (native `disabled` would swallow both).
 */
function AddBox({ tone, label, icon, sub, held, blocked, onBackdrop, title, onClick, onBlocked }: {
  tone: Tone;
  label: string;
  icon?: ReactNode;
  sub?: string;
  held: number;
  blocked?: { short: string; full: string } | null;
  /** Uses higher-contrast frosted dark glass so labels stay crisp over area artwork */
  onBackdrop?: boolean;
  title: string;
  onClick: () => void;
  onBlocked?: (reason: string) => void;
}) {
  const tx = useT();
  const t = TONE[tone];
  const disabled = Boolean(blocked);
  const subText = blocked ? blocked.short : sub;
  return (
    <button
      type="button"
      onClick={() => (blocked ? onBlocked?.(blocked.full) : onClick())}
      aria-disabled={disabled || undefined}
      title={blocked ? tx(blocked.full) : tx(title)}
      className={cn(
        'group/add relative flex min-h-[36px] w-full flex-col items-center justify-center rounded-lg border px-1.5 py-1 text-center transition-all select-none',
        onBackdrop ? t.backdropBox : t.box,
        disabled
          ? 'cursor-help opacity-45 hover:opacity-75'
          : 'cursor-pointer hover:scale-[1.03] hover:shadow-lg hover:ring-2 hover:ring-[var(--theme-accent)]/70 active:scale-95',
        held > 0 && 'ring-1 ring-white/60',
      )}
    >
      <span className={cn('inline-flex items-center gap-1 font-mono text-[11px] font-bold leading-tight', t.text)}>
        {icon}
        {tx(label)}
      </span>
      {subText && <span className={cn('text-[9px] leading-tight', disabled ? 'text-mh-slate-300' : 'text-mh-slate-400')}>{tx(subText)}</span>}
      {!disabled && (
        <Plus size={11} className="absolute right-1 top-1 text-[var(--theme-accent)] opacity-0 transition-opacity group-hover/add:opacity-100" />
      )}
      {held > 0 && (
        <span
          className={cn(
            'absolute -right-1.5 -top-1.5 z-10 rounded-full px-1.5 text-[10px] font-bold leading-[16px] shadow',
            held > 1 ? 'bg-emerald-500 text-white' : 'bg-white text-black',
          )}
        >
          ×{held}
        </span>
      )}
    </button>
  );
}

// ── Free Hunt ─────────────────────────────────────────────────

const fullReason = { short: `${MAX_HELD}/${MAX_HELD} held`, full: `You already hold ${MAX_HELD} quests (the most allowed). Complete or remove one to add more.` };

/** Why a Free Hunt box can't be added right now, or null if it can */
function freeHuntBlock(idx: QuestIndex, m: MonsterLite, action: 'hunt' | 'capture', difficulty: number, full: boolean) {
  const verb = action === 'hunt' ? 'Hunt' : 'Capture';
  if (!idx.freeHunt.get(`${m.id}|${action}|${difficulty}`)) {
    const at = DIFFICULTIES.filter((d) => idx.freeHunt.has(`${m.id}|${action}|${d}`)).map((d) => ROMAN[d]);
    return {
      short: `Not in ${ROMAN[difficulty]}`,
      full: at.length
        ? `There's no "${verb} ${m.name}" Free Hunt at Difficulty ${ROMAN[difficulty]}. It's only offered at Difficulty ${at.join(', ')}. Change the difficulty at the top of the page to add it.`
        : `There's no "${verb} ${m.name}" Free Hunt this season.`,
    };
  }
  return full ? fullReason : null;
}

function FreeHuntPicker({ idx, difficulty, held, full, onAdd, onBlocked }: {
  idx: QuestIndex;
  difficulty: number;
  held: HeldEntry[];
  full: boolean;
  onAdd: (r: AddRequest) => void;
  onBlocked?: (reason: string) => void;
}) {
  const tx = useT();
  const [q, setQ] = useState('');
  const { openMonster } = useMonsterInfo();
  const counts = useMemo(() => {
    const m = new Map<string, number>();
    for (const h of held) if (h.kind === 'free_hunt') m.set(`${h.monsterId}|${h.action}`, (m.get(`${h.monsterId}|${h.action}`) ?? 0) + 1);
    return m;
  }, [held]);
  // Each monster with its Radiant twin to its right: 2 columns (one pair a row), 4 on wide screens
  const pairs = useMemo(() => {
    const out: [MonsterLite | null, MonsterLite | null][] = [];
    const used = new Set<string>();
    for (const base of idx.roster) {
      if (base.is_radiant) continue;
      const twin = idx.roster.find((r) => r.is_radiant && !used.has(r.id) && (r.parent_id === base.id || r.name === `Radiant ${base.name}`)) ?? null;
      if (twin) used.add(twin.id);
      out.push([base, twin]);
    }
    for (const r of idx.roster) if (r.is_radiant && !used.has(r.id)) out.push([null, r]);
    return out;
  }, [idx.roster]);
  const needle = q.trim().toLowerCase();
  const shown = pairs.filter((p) => !needle || p.some((m) => m?.name.toLowerCase().includes(needle)));

  const cell = (m: MonsterLite | null, key: string) => {
    if (!m) return <div key={key} />;
    const nh = counts.get(`${m.id}|hunt`) ?? 0;
    const nc = counts.get(`${m.id}|capture`) ?? 0;
    return (
      <div
        key={key}
        className={cn(
          'flex min-w-0 items-center gap-1.5 rounded-xl border px-1.5 py-1.5 transition-colors',
          m.is_radiant
            ? 'border-amber-500/25 bg-gradient-to-br from-amber-500/10 to-amber-950/15 hover:border-amber-400/45'
            : 'border-white/[0.07] bg-white/[0.03] hover:border-white/15',
        )}
      >
        <button
          type="button"
          onClick={() => openMonster(m.id)}
          title={tx('Open {name}', { name: m.name })}
          className="shrink-0 rounded-lg transition-transform hover:scale-110 hover:bg-white/10 active:scale-95"
        >
          <img src={m.icon ?? undefined} alt={tx(m.name)} className="h-9 w-9 object-contain" draggable={false} />
        </button>
        <div className="min-w-0 flex-1">
          <p className={cn('truncate text-[11px] font-bold leading-tight', m.is_radiant ? 'text-amber-200' : 'text-white')} title={tx(m.name)}>
            {tx(m.name)}
          </p>
          <div className="mt-1 flex gap-1">
            <div className="min-w-0 flex-1">
              <AddBox
                tone={m.is_radiant ? 'radiant' : 'hunt'}
                label={tx('Hunt')}
                held={nh}
                blocked={freeHuntBlock(idx, m, 'hunt', difficulty, full)}
                title={tx('Add: Hunt {name}', { name: m.name })}
                onBlocked={onBlocked}
                onClick={() => onAdd({ kind: 'free_hunt', monsterId: m.id, action: 'hunt' })}
              />
            </div>
            {/* Radiant monsters can't be captured */}
            {!m.is_radiant && (
              <div className="min-w-0 flex-1">
                <AddBox
                  tone="capture"
                  label={tx('Capture')}
                  held={nc}
                  blocked={freeHuntBlock(idx, m, 'capture', difficulty, full)}
                  title={tx('Add: Capture {name}', { name: m.name })}
                  onBlocked={onBlocked}
                  onClick={() => onAdd({ kind: 'free_hunt', monsterId: m.id, action: 'capture' })}
                />
              </div>
            )}
          </div>
        </div>
      </div>
    );
  };

  return (
    <div className="space-y-2">
      <div className="flex flex-wrap items-center gap-2">
        <label className="relative flex-1 min-w-[180px] max-w-xs">
          <Search size={13} className="absolute left-2 top-1/2 -translate-y-1/2 text-mh-slate-500" />
          <input
            value={q}
            onChange={(e) => setQ(e.target.value)}
            placeholder={tx('Find a monster')}
            className="h-8 w-full rounded-lg border border-mh-slate-700 bg-mh-slate-950 pl-7 pr-2 text-xs text-white placeholder:text-mh-slate-500 focus:border-[var(--theme-accent)] focus:outline-none"
          />
        </label>
        <p className="text-[11px] text-mh-slate-400">
          {tx('Each monster has its Radiant beside it. Showing Difficulty')}{' '}<strong className="text-white">{tx(ROMAN[difficulty])}</strong>{' '}{tx('quests. A faded box means that quest doesn’t exist at this difficulty: hover or tap it to see which difficulties have it.')}
        </p>
      </div>
      <div className="grid grid-cols-2 gap-1.5 lg:grid-cols-4">
        {shown.flatMap(([base, twin], i) => [cell(base, `b${i}`), cell(twin, `r${i}`)])}
        {shown.length === 0 && <p className="col-span-full px-2 py-3 text-xs text-mh-slate-500">{tx('No monster matches “')}{tx(q)}”.</p>}
      </div>
    </div>
  );
}

// ── Field ─────────────────────────────────────────────────────

interface FieldCol {
  key: string;
  primary: string;
  secondary?: string;
  radiant: boolean;
  species: string | null;
}

const FIELD_COLS: FieldCol[] = [
  ...SPECIES_ORDER.map((s) => {
    const full = speciesLabel(s);
    const parts = full.split(' ');
    return {
      key: s,
      primary: parts[0],
      secondary: parts.slice(1).join(' ') || undefined,
      radiant: false,
      species: s as string | null,
    };
  }),
  { key: 'radiant', primary: 'Any Radiant', secondary: msg('Field'), radiant: true, species: null },
];

/** A target's quests in one grid cell, stacked vertically. */
function StackCell({ items, counts, full, onBackdrop, onAdd, onBlocked }: {
  items: { quest: AnonQuest | undefined; label: string; icon?: ReactNode; tone: Tone }[];
  counts: Map<string, number>;
  full: boolean;
  onBackdrop?: boolean;
  onAdd: (r: AddRequest) => void;
  onBlocked?: (reason: string) => void;
}) {
  const tx = useT();
  const anyPresent = items.some((it) => Boolean(it.quest));
  if (!anyPresent) {
    return (
      <div className="flex min-h-[76px] items-center justify-center rounded-lg border border-dashed border-white/10 bg-black/15">
        <span className="text-[11px] font-mono text-white/25" aria-hidden>—</span>
      </div>
    );
  }
  return (
    <div className="flex h-full flex-col justify-center gap-1.5">
      {items.map((it) =>
        it.quest ? (
          <AddBox
            key={it.label}
            tone={it.tone}
            label={tx(it.label)}
            icon={it.icon}
            held={counts.get(it.quest.id) ?? 0}
            blocked={full ? fullReason : null}
            onBackdrop={onBackdrop}
            title={tx('Add: {objective}', { objective: it.quest.objective })}
            onBlocked={onBlocked}
            onClick={() => onAdd({ kind: 'field', questId: it.quest!.id })}
          />
        ) : (
          <div key={it.label} className="min-h-[36px] rounded-lg border border-dashed border-white/10 bg-black/15" />
        ),
      )}
    </div>
  );
}

/**
 * Field quests transposed:
 *   Rows    = Weapon (Any region), then each main region in game unlock order,
 *             backed by its in-game AreaExploration tab banner and RegionIcon.
 *   Columns = Monster species + Any Radiant.
 */
function FieldPicker({ idx, held, full, areasByName, onAdd, onBlocked }: {
  idx: QuestIndex;
  held: HeldEntry[];
  full: boolean;
  areasByName?: ReadonlyMap<string, AreaRecord>;
  onAdd: (r: AddRequest) => void;
  onBlocked?: (reason: string) => void;
}) {
  const tx = useT();
  const counts = useMemo(() => {
    const m = new Map<string, number>();
    for (const h of held) if (h.kind === 'field') m.set(h.questId, (m.get(h.questId) ?? 0) + 1);
    return m;
  }, [held]);

  // Count how many held field quests belong to each row (for a subtle badge on the row label)
  const heldByRow = useMemo(() => {
    const m = new Map<string, number>();
    for (const h of held) {
      if (h.kind !== 'field') continue;
      const q = idx.byId.get(h.questId);
      if (!q) continue;
      const key = q.region ?? '__weapon__';
      m.set(key, (m.get(key) ?? 0) + 1);
    }
    return m;
  }, [held, idx.byId]);

  const colsUsed = FIELD_COLS.filter((col) =>
    idx.field.some((q) => q.is_radiant === col.radiant && (col.radiant ? !q.species : q.species === col.species)),
  );
  const find = (col: FieldCol, f: (q: AnonQuest) => boolean) =>
    idx.field.find((q) => q.is_radiant === col.radiant && (col.radiant ? !q.species : q.species === col.species) && f(q));

  const gridTemplate = { gridTemplateColumns: `minmax(156px, 184px) repeat(${colsUsed.length}, minmax(88px, 1fr))` };
  const weaponHeld = heldByRow.get('__weapon__') ?? 0;

  return (
    <div className="space-y-2.5">
      <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-[11px] text-mh-slate-400">
        <span>{tx('Pick the area row, then tap the monster type.')}</span>
        <span className="inline-flex flex-wrap items-center gap-2">
          <span className="inline-flex items-center gap-1 text-emerald-300">
            <span className="h-2 w-2 rounded-full bg-emerald-400" />{' '}{tx('Hunt')}
          </span>
          <span className="inline-flex items-center gap-1 text-sky-300">
            <span className="h-2 w-2 rounded-full bg-sky-400" />{' '}{tx('Capture')}
          </span>
          <span className="inline-flex items-center gap-1 text-amber-300">
            <span className="h-2 w-2 rounded-full bg-amber-400" />{' '}{tx('Radiant')}
          </span>
        </span>
      </div>

      <div className="-mx-1 overflow-x-auto overscroll-x-contain px-1 pb-1">
        <div className="min-w-[700px] space-y-2">
          {/* ── Monster type column headers ── */}
          <div className="grid items-end gap-1.5 px-2.5 pb-0.5" style={gridTemplate}>
            <div className="sticky left-0 z-10 text-[10px] font-bold uppercase tracking-wider text-mh-slate-400">
              {tx('Area / Condition')}
            </div>
            {colsUsed.map((col) => (
              <div
                key={col.key}
                className={cn(
                  'rounded-lg px-1.5 py-1 text-center',
                  col.radiant
                    ? 'border border-amber-500/35 bg-amber-500/10'
                    : 'border border-white/[0.06] bg-white/[0.03]',
                )}
              >
                <span className={cn('block text-[11px] font-bold leading-tight', col.radiant ? 'text-amber-200' : 'text-white')}>
                  {tx(col.primary)}
                </span>
                {col.secondary && (
                  <span className={cn('block text-[9px] font-medium uppercase tracking-wider leading-tight', col.radiant ? 'text-amber-300/75' : 'text-mh-slate-400')}>
                    {tx(col.secondary)}
                  </span>
                )}
              </div>
            ))}
          </div>

          {/* ── Weapon (Any region) row ── */}
          <div
            className="relative isolate grid items-stretch gap-1.5 overflow-clip rounded-xl border border-purple-400/35 bg-gradient-to-r from-purple-950/60 via-[#171324]/90 to-[#11121a]/95 p-2 shadow-md"
            style={gridTemplate}
          >
            <div className="pointer-events-none absolute inset-y-0 left-0 w-1 bg-purple-400" aria-hidden />
            <div className="sticky left-0 z-10 flex items-center gap-2.5 rounded-lg pl-2 pr-2 max-md:bg-[#191428]/95 max-md:backdrop-blur-md">
              <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-purple-400/35 bg-purple-950/70 p-1.5 shadow-inner">
                <img src="/img/ui/weapons.png" alt="" className="h-full w-full object-contain" draggable={false} />
              </div>
              <div className="min-w-0">
                <p className="truncate text-[13px] font-bold leading-tight text-white">{tx('Weapon')}</p>
                <p className="text-[10px] font-medium text-purple-200/85">{tx('Any region')}</p>
                {weaponHeld > 0 && (
                  <span className="mt-0.5 inline-block rounded-full border border-purple-400/45 bg-purple-500/25 px-1.5 text-[9px] font-bold text-purple-100">
                    {weaponHeld}{' '}{tx('held')}
                  </span>
                )}
              </div>
            </div>

            {colsUsed.map((col) => {
              const tone: Tone = col.radiant ? 'radiant' : 'hunt';
              return (
                <div key={col.key} className="min-w-0">
                  <StackCell
                    counts={counts}
                    full={full}
                    onBackdrop
                    onAdd={onAdd}
                    onBlocked={onBlocked}
                    items={[
                      { label: 'Melee', icon: <Swords size={11} className="shrink-0 opacity-85" />, tone, quest: find(col, (q) => !q.region && q.weapon === 'melee') },
                      { label: 'Ranged', icon: <Crosshair size={11} className="shrink-0 opacity-85" />, tone, quest: find(col, (q) => !q.region && q.weapon === 'ranged') },
                    ]}
                  />
                </div>
              );
            })}
          </div>

          {/* ── Main region rows with TabBg artwork & RegionIcon ── */}
          {REGIONS.map((regionName) => {
            const area = areasByName?.get(regionName) ?? DEFAULT_AREA_BY_NAME.get(regionName);
            const visual = getAreaVisual(regionName);
            const regionHeld = heldByRow.get(regionName) ?? 0;

            return (
              <div
                key={regionName}
                className={cn(
                  'group/row relative isolate grid items-stretch gap-1.5 overflow-clip rounded-xl border p-2 shadow-lg transition-colors',
                  visual.border,
                )}
                style={gridTemplate}
              >
                {/* Full-bleed in-game region tab banner behind the entire row */}
                {area?.tab_background && (
                  <img
                    src={area.tab_background}
                    alt=""
                    draggable={false}
                    className="pointer-events-none absolute inset-0 -z-20 h-full w-full object-cover object-center opacity-90 transition-transform duration-500 group-hover/row:scale-[1.02]"
                  />
                )}
                {/* Directional biome scrim: darker behind title, lighter behind buttons so colours pop */}
                <div
                  aria-hidden
                  className="pointer-events-none absolute inset-0 -z-10 bg-gradient-to-r from-[#0b0e14]/90 via-[#0b0e14]/45 to-[#0b0e14]/55"
                />
                <div
                  aria-hidden
                  className={cn('pointer-events-none absolute inset-0 -z-10 bg-gradient-to-r opacity-45', visual.tint)}
                />
                {/* Left biome accent bar */}
                <div className={cn('pointer-events-none absolute inset-y-0 left-0 w-1', visual.bar)} aria-hidden />

                {/* Area icon + name (sticky when horizontally scrolling on phones) */}
                <div className="sticky left-0 z-10 flex items-center gap-2 rounded-lg pl-2 pr-2 max-md:bg-[#0e1218]/90 max-md:backdrop-blur-md">
                  {area?.icon && (
                    <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl border border-white/15 bg-black/50 p-1 shadow-md backdrop-blur-[2px]">
                      <img
                        src={area.icon}
                        alt=""
                        draggable={false}
                        className="h-full w-full object-contain drop-shadow-[0_1px_3px_rgba(0,0,0,0.9)]"
                      />
                    </div>
                  )}
                  <div className="min-w-0">
                    <p className="text-[13px] font-bold leading-tight text-white drop-shadow-[0_1px_3px_rgba(0,0,0,0.95)]">
                      {tx(regionName)}
                    </p>
                    {regionHeld > 0 && (
                      <span className={cn('mt-1 inline-block rounded-full border px-1.5 text-[9px] font-bold leading-[15px]', visual.badge)}>
                        {regionHeld}{' '}{tx('held')}
                      </span>
                    )}
                  </div>
                </div>

                {/* Monster-type columns */}
                {colsUsed.map((col) => {
                  const tone: Tone = col.radiant ? 'radiant' : 'hunt';
                  return (
                    <div key={col.key} className="min-w-0">
                      <StackCell
                        counts={counts}
                        full={full}
                        onBackdrop
                        onAdd={onAdd}
                        onBlocked={onBlocked}
                        items={[
                          { label: 'Hunt', tone, quest: find(col, (q) => q.region === regionName && q.action === 'hunt') },
                          // Radiant monsters can't be captured
                          ...(col.radiant
                            ? []
                            : [{ label: 'Capture', tone: 'capture' as Tone, quest: find(col, (q) => q.region === regionName && q.action === 'capture') }]),
                        ]}
                      />
                    </div>
                  );
                })}
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}

// ── Panel ─────────────────────────────────────────────────────

export default function QuestPicker({ idx, difficulty, held, areasByName, onAdd, onBlocked }: {
  idx: QuestIndex;
  difficulty: number;
  held: HeldEntry[];
  areasByName?: ReadonlyMap<string, AreaRecord>;
  onAdd: (r: AddRequest) => void;
  /** Called with a plain-English reason when a faded (unavailable) box is tapped */
  onBlocked?: (reason: string) => void;
}) {
  const tx = useT();
  const [tab, setTab] = useState<'free_hunt' | 'field'>('free_hunt');
  const full = held.length >= MAX_HELD;
  return (
    <section id="add-quests" className="mho-panel flex scroll-mt-3 flex-col gap-3 px-3 py-3">
      <div className="flex flex-wrap items-center gap-x-3 gap-y-2">
        <h2 className="font-display text-sm font-bold uppercase tracking-wide text-white">
          <span className="text-[var(--theme-accent)]">❖</span>{' '}{tx('Add quests')}
        </h2>
        <div className="flex rounded-xl border border-mh-slate-700 bg-mh-slate-900/90 p-1 text-xs">
          {(['free_hunt', 'field'] as const).map((t) => (
            <button
              key={t}
              type="button"
              onClick={() => setTab(t)}
              className={cn(
                'rounded-lg px-3 py-1 font-semibold transition-all',
                tab === t ? 'bg-[var(--theme-accent)] font-bold text-[var(--theme-on-accent)]' : 'text-mh-slate-400 hover:text-white',
              )}
            >
              {t === 'free_hunt' ? tx('Free Hunt') : tx('Field')}
            </button>
          ))}
        </div>
        <span className={cn('ml-auto text-[11px] font-semibold', full ? 'text-red-300' : 'text-mh-slate-400')}>
          {full ? tx('You hold {MAX_HELD}: complete one to add more', { MAX_HELD }) : tx('Tap a box to add it · {count}/{MAX_HELD}', { count: held.length, MAX_HELD })}
        </span>
      </div>
      {tab === 'free_hunt' ? (
        <FreeHuntPicker idx={idx} difficulty={difficulty} held={held} full={full} onAdd={onAdd} onBlocked={onBlocked} />
      ) : (
        <FieldPicker idx={idx} held={held} full={full} areasByName={areasByName} onAdd={onAdd} onBlocked={onBlocked} />
      )}
    </section>
  );
}
