// ─────────────────────────────────────────────────────────────
// QuestPicker — tap a box to add a quest you hold.
// Laid out like the "Possible Base Effects" grid on /gallery/check:
// a name on the left, coloured boxes to click on the right.
//   Free Hunt: one row per monster (radiants next to their base) × Hunt / Capture
//   Field:     one row per target (species or any Radiant) × where / weapon
// ─────────────────────────────────────────────────────────────
import { useMemo, useState } from 'react';
import { Plus, Search } from 'lucide-react';
import { useMonsterInfo } from './monsterInfoContext';
import { cn } from '../../lib/utils';
import {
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

type Tone = 'hunt' | 'capture' | 'radiant';

const TONE: Record<Tone, { box: string; text: string }> = {
  hunt: { box: 'bg-emerald-500/10 border-emerald-500/50', text: 'text-emerald-300' },
  capture: { box: 'bg-sky-500/10 border-sky-500/50', text: 'text-sky-300' },
  radiant: { box: 'bg-amber-500/10 border-amber-500/60', text: 'text-amber-300' },
};

export type AddRequest =
  | { kind: 'free_hunt'; monsterId: string; action: 'hunt' | 'capture' }
  | { kind: 'field'; questId: string };

function AddBox({ tone, label, sub, held, disabled, title, onClick }: {
  tone: Tone;
  label: string;
  sub?: string;
  held: number;
  disabled?: boolean;
  title: string;
  onClick: () => void;
}) {
  const t = TONE[tone];
  return (
    <button
      type="button"
      onClick={onClick}
      disabled={disabled}
      title={title}
      className={cn(
        'group/add relative flex min-h-[38px] w-full flex-col items-center justify-center rounded-lg border px-1.5 py-1 text-center transition-all select-none',
        t.box,
        disabled
          ? 'cursor-not-allowed opacity-35'
          : 'cursor-pointer hover:scale-[1.03] hover:shadow-lg hover:ring-2 hover:ring-[var(--theme-accent)]/60 active:scale-95',
        held > 0 && 'ring-1 ring-white/40',
      )}
    >
      <span className={cn('font-mono text-[11px] font-bold leading-tight', t.text)}>{label}</span>
      {sub && <span className="text-[9px] leading-tight text-mh-slate-400">{sub}</span>}
      {!disabled && (
        <Plus size={11} className="absolute right-1 top-1 text-[var(--theme-accent)] opacity-0 transition-opacity group-hover/add:opacity-100" />
      )}
      {held > 0 && (
        <span
          className={cn(
            'absolute -right-1.5 -top-1.5 rounded-full px-1.5 text-[10px] font-bold leading-[16px]',
            held > 1 ? 'bg-red-500 text-white' : 'bg-white text-black',
          )}
        >
          ×{held}
        </span>
      )}
    </button>
  );
}

// ── Free Hunt ─────────────────────────────────────────────────

function FreeHuntPicker({ idx, difficulty, held, full, onAdd }: {
  idx: QuestIndex;
  difficulty: number;
  held: HeldEntry[];
  full: boolean;
  onAdd: (r: AddRequest) => void;
}) {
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
    const hunt = idx.freeHunt.get(`${m.id}|hunt|${difficulty}`);
    const cap = idx.freeHunt.get(`${m.id}|capture|${difficulty}`);
    const nh = counts.get(`${m.id}|hunt`) ?? 0;
    const nc = counts.get(`${m.id}|capture`) ?? 0;
    return (
      <div key={key} className={cn('flex min-w-0 items-center gap-1.5 rounded-lg px-1 py-1', m.is_radiant ? 'bg-amber-500/5' : 'bg-white/[0.02]')}>
        <button
          type="button"
          onClick={() => openMonster(m.id)}
          title={`Open ${m.name}`}
          className="shrink-0 rounded-lg transition-transform hover:scale-110 hover:bg-white/10 active:scale-95"
        >
          <img src={m.icon ?? undefined} alt={m.name} className="h-9 w-9 object-contain" draggable={false} />
        </button>
        <div className="min-w-0 flex-1">
          <p className={cn('truncate text-[11px] font-bold leading-tight', m.is_radiant ? 'text-amber-200' : 'text-white')} title={m.name}>
            {m.name}
          </p>
          <div className="mt-1 flex gap-1">
            <div className="min-w-0 flex-1">
              <AddBox
                tone={m.is_radiant ? 'radiant' : 'hunt'}
                label="Hunt"
                held={nh}
                disabled={full || !hunt}
                title={!hunt ? `No Difficulty ${ROMAN[difficulty]} hunt for ${m.name}` : full ? `You already hold ${MAX_HELD}` : `Add: Hunt ${m.name}`}
                onClick={() => onAdd({ kind: 'free_hunt', monsterId: m.id, action: 'hunt' })}
              />
            </div>
            {/* Radiant monsters can't be captured */}
            {!m.is_radiant && (
              <div className="min-w-0 flex-1">
                <AddBox
                  tone="capture"
                  label="Capture"
                  held={nc}
                  disabled={full || !cap}
                  title={!cap ? `No Difficulty ${ROMAN[difficulty]} capture for ${m.name}` : full ? `You already hold ${MAX_HELD}` : `Add: Capture ${m.name}`}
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
            placeholder="Find a monster"
            className="h-8 w-full rounded-lg border border-mh-slate-700 bg-mh-slate-950 pl-7 pr-2 text-xs text-white placeholder:text-mh-slate-500 focus:border-[var(--theme-accent)] focus:outline-none"
          />
        </label>
        <p className="text-[11px] text-mh-slate-400">
          Each monster has its Radiant beside it. Showing Difficulty <strong className="text-white">{ROMAN[difficulty]}</strong> quests. Greyed boxes aren’t offered at this difficulty.
        </p>
      </div>
      <div className="grid grid-cols-2 gap-1 lg:grid-cols-4">
        {shown.flatMap(([base, twin], i) => [cell(base, `b${i}`), cell(twin, `r${i}`)])}
        {shown.length === 0 && <p className="col-span-full px-2 py-3 text-xs text-mh-slate-500">No monster matches “{q}”.</p>}
      </div>
    </div>
  );
}

// ── Field ─────────────────────────────────────────────────────

/** A target's quests in one table cell, stacked; empty slots keep the rows lined up */
function StackCell({ items, counts, full, onAdd }: {
  items: { quest: AnonQuest | undefined; label: string; tone: Tone }[];
  counts: Map<string, number>;
  full: boolean;
  onAdd: (r: AddRequest) => void;
}) {
  return (
    <div className="flex flex-col gap-1">
      {items.map((it) =>
        it.quest ? (
          <AddBox
            key={it.label}
            tone={it.tone}
            label={it.label}
            held={counts.get(it.quest.id) ?? 0}
            disabled={full}
            title={full ? `You already hold ${MAX_HELD}` : `Add: ${it.quest.objective}`}
            onClick={() => onAdd({ kind: 'field', questId: it.quest!.id })}
          />
        ) : (
          <div key={it.label} className="min-h-[38px] rounded-lg border border-dashed border-white/5" />
        ),
      )}
    </div>
  );
}

const FIELD_ROWS: { key: string; label: string; radiant: boolean; species: string | null }[] = [
  ...SPECIES_ORDER.map((s) => ({ key: s, label: speciesLabel(s), radiant: false, species: s as string | null })),
  { key: 'radiant', label: 'Any Radiant', radiant: true, species: null },
];

// Solid background for the pinned Target column, so columns scroll underneath it
const STICKY_BG = 'bg-[rgb(29,29,34)]';

/**
 * Field quests. Target rows (pinned on the left) × columns that scroll sideways on phones:
 * Weapon (any region: Melee / Ranged), then each region in unlock order (Hunt / Capture).
 */
function FieldPicker({ idx, held, full, onAdd }: { idx: QuestIndex; held: HeldEntry[]; full: boolean; onAdd: (r: AddRequest) => void }) {
  const counts = useMemo(() => {
    const m = new Map<string, number>();
    for (const h of held) if (h.kind === 'field') m.set(h.questId, (m.get(h.questId) ?? 0) + 1);
    return m;
  }, [held]);
  const rowsUsed = FIELD_ROWS.filter((row) => idx.field.some((q) => q.is_radiant === row.radiant && (row.radiant ? !q.species : q.species === row.species)));
  const find = (row: (typeof FIELD_ROWS)[number], f: (q: AnonQuest) => boolean) =>
    idx.field.find((q) => q.is_radiant === row.radiant && (row.radiant ? !q.species : q.species === row.species) && f(q));

  return (
    <div className="space-y-2">
      <p className="text-[11px] text-mh-slate-400">
        Find your quest’s target on the left, then where it’s asked for. <span className="text-emerald-300">Green = hunt</span>,{' '}
        <span className="text-sky-300">blue = capture</span>, <span className="text-amber-300">gold = Radiant</span>. Areas are in the order you unlock them.
      </p>
      <div className="-mx-1 overflow-x-auto overscroll-x-contain px-1 pb-1">
        <table className="w-max border-separate border-spacing-1 text-[11px]">
          <thead>
            <tr className="text-[10px] text-mh-slate-400">
              <th className={cn('sticky left-0 z-10 w-[92px] min-w-[92px] px-1 text-left font-semibold', STICKY_BG)}>Target</th>
              <th className="w-[72px] min-w-[72px] px-1 align-bottom font-semibold">
                <span className="block text-[12px] font-bold text-white">Weapon</span>
                <span className="block font-normal text-mh-slate-500">Any region</span>
              </th>
              {REGIONS.map((r) => (
                <th key={r} className="w-[72px] min-w-[72px] px-1 align-bottom font-semibold">
                  <span className="block text-[11px] font-bold leading-tight text-white">{r}</span>
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {rowsUsed.map((row) => {
              const tone: Tone = row.radiant ? 'radiant' : 'hunt';
              return (
                <tr key={row.key}>
                  <td className={cn('sticky left-0 z-10 px-1.5 py-1 align-middle text-[12px] font-bold leading-tight', STICKY_BG, row.radiant ? 'text-amber-200' : 'text-white')}>
                    {row.label}
                  </td>
                  <td className="align-top">
                    <StackCell
                      counts={counts}
                      full={full}
                      onAdd={onAdd}
                      items={[
                        { label: 'Melee', tone, quest: find(row, (q) => !q.region && q.weapon === 'melee') },
                        { label: 'Ranged', tone, quest: find(row, (q) => !q.region && q.weapon === 'ranged') },
                      ]}
                    />
                  </td>
                  {REGIONS.map((r) => (
                    <td key={r} className="align-top">
                      <StackCell
                        counts={counts}
                        full={full}
                        onAdd={onAdd}
                        items={[
                          { label: 'Hunt', tone, quest: find(row, (q) => q.region === r && q.action === 'hunt') },
                          // Radiant monsters can't be captured
                          ...(row.radiant ? [] : [{ label: 'Capture', tone: 'capture' as Tone, quest: find(row, (q) => q.region === r && q.action === 'capture') }]),
                        ]}
                      />
                    </td>
                  ))}
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </div>
  );
}

// ── Panel ─────────────────────────────────────────────────────

export default function QuestPicker({ idx, difficulty, held, onAdd }: {
  idx: QuestIndex;
  difficulty: number;
  held: HeldEntry[];
  onAdd: (r: AddRequest) => void;
}) {
  const [tab, setTab] = useState<'free_hunt' | 'field'>('free_hunt');
  const full = held.length >= MAX_HELD;
  return (
    <section id="add-quests" className="mho-panel flex scroll-mt-3 flex-col gap-3 px-3 py-3">
      <div className="flex flex-wrap items-center gap-x-3 gap-y-2">
        <h2 className="font-display text-sm font-bold uppercase tracking-wide text-white">
          <span className="text-[var(--theme-accent)]">❖</span> Add quests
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
              {t === 'free_hunt' ? 'Free Hunt' : 'Field'}
            </button>
          ))}
        </div>
        <span className={cn('ml-auto text-[11px] font-semibold', full ? 'text-red-300' : 'text-mh-slate-400')}>
          {full ? `You hold ${MAX_HELD}: complete one to add more` : `Tap a box to add it · ${held.length}/${MAX_HELD}`}
        </span>
      </div>
      {tab === 'free_hunt' ? (
        <FreeHuntPicker idx={idx} difficulty={difficulty} held={held} full={full} onAdd={onAdd} />
      ) : (
        <FieldPicker idx={idx} held={held} full={full} onAdd={onAdd} />
      )}
    </section>
  );
}
