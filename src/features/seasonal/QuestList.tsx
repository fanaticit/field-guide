// ─────────────────────────────────────────────────────────────
// QuestList — the quests the hunter holds.
//   Combine hunts: the fewest hunts that clear them all (duplicates first)
//   By area:       Free Hunts, then Field by region
// One tap on ✓ completes a quest (with Undo). "Complete all" asks first.
// ─────────────────────────────────────────────────────────────
import { useState, type ReactNode } from 'react';
import { AlertTriangle, Check, CheckCheck, Copy } from 'lucide-react';
import { cn } from '../../lib/utils';
import { ROMAN, speciesLabel, weaponLabel, type AreaSection, type HuntGroup, type MonsterLite, type Resolved } from './objectivesLogic';
import { ChallengeBadge, JourneyBadge, TargetCard, WeaknessChips } from './monsterInfo';
import { useMonsterInfo } from './monsterInfoContext';

const OBJECTIVE_ICON = '/img/ui/Objective.png';

function Chip({ children, className }: { children: ReactNode; className?: string }) {
  return <span className={cn('rounded-md px-2 py-0.5 text-[15px] font-semibold leading-tight', className)}>{children}</span>;
}

/** The row's name: just what to hunt. Capture / Radiant / region / weapon are shown as labels. */
function targetName(item: Resolved): string {
  if (item.req.mode === 'free_hunt') return item.monster?.name ?? item.label;
  const sp = item.req.species ? speciesLabel(item.req.species) : null;
  if (item.req.radiant) return sp ? `Radiant ${sp}` : 'Any Radiant';
  return sp ?? 'Any monster';
}

export function QuestRow({ item, isDuplicate, flashing, difficulty, onDone }: {
  item: Resolved;
  isDuplicate: boolean;
  flashing: boolean;
  difficulty: number;
  onDone: () => void;
}) {
  const r = item.req;
  const missing = r.mode === 'free_hunt' && !item.quest;
  const { openMonster } = useMonsterInfo();
  return (
    <div
      data-quest-uid={item.uid}
      className={cn(
        'flex items-center gap-2 rounded-xl border px-2 py-1.5 transition-colors',
        isDuplicate ? 'border-emerald-500/70 bg-emerald-500/10' : 'border-white/10 bg-black/25',
        flashing && 'animate-pulse ring-2 ring-[var(--theme-accent)]',
        flashing && isDuplicate && 'ring-emerald-400',
      )}
    >
      {item.monster ? (
        <div className="relative shrink-0">
          <button
            type="button"
            onClick={() => openMonster(item.monster!.id)}
            title={`Open ${item.monster.name}`}
            className="block rounded-lg transition-transform hover:scale-110 hover:bg-white/10 active:scale-95"
          >
            <img src={item.monster.icon ?? OBJECTIVE_ICON} alt={item.monster.name} className="h-12 w-12 object-contain" draggable={false} />
          </button>
          <ChallengeBadge monsterId={item.monster.id} className="-right-1 -top-1 h-5 w-5 p-0.5" />
          <JourneyBadge monsterId={item.monster.id} className="-bottom-1 -left-1 h-5 w-5 p-0.5" />
        </div>
      ) : (
        <img src={OBJECTIVE_ICON} alt="" className="h-12 w-12 shrink-0 object-contain" draggable={false} />
      )}
      <div className="min-w-0 flex-1">
        <p className="truncate text-[13px] font-bold text-white" title={item.quest?.objective ?? item.label}>
          {targetName(item)}
        </p>
        <div className="mt-1 flex flex-wrap items-center gap-1.5">
          {r.mode === 'free_hunt' ? (
            <Chip className="bg-white/10 text-mh-slate-200">Free Hunt · {ROMAN[difficulty]}</Chip>
          ) : (
            <Chip className="bg-white/10 text-mh-slate-200">{r.region ?? 'Any region'}</Chip>
          )}
          {r.capture && <Chip className="bg-sky-500/20 text-sky-200">Capture</Chip>}
          {r.radiant && <Chip className="bg-amber-500/20 text-amber-200">Radiant</Chip>}
          {r.weapon !== 'any' && <Chip className="bg-purple-500/20 text-purple-200">{weaponLabel(r.weapon).replace(/^a /, '')}</Chip>}
          {isDuplicate && (
            <Chip className="flex items-center gap-1 bg-emerald-600 text-white">
              <Copy size={15} /> Duplicate
            </Chip>
          )}
          {r.mode === 'free_hunt' && r.monsterId && <WeaknessChips monsterId={r.monsterId} />}
          {missing && (
            <Chip className="flex items-center gap-1 bg-amber-500/20 text-amber-200">
              <AlertTriangle size={15} /> Not offered at Difficulty {ROMAN[difficulty]}
            </Chip>
          )}
        </div>
      </div>
      <button
        type="button"
        onClick={onDone}
        title="Mark this quest complete"
        aria-label={`Complete: ${item.label}`}
        className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full border-2 border-[var(--theme-accent)]/60 text-[var(--theme-accent)] transition-all hover:bg-[var(--theme-accent)] hover:text-[var(--theme-on-accent)] active:scale-90"
      >
        <Check size={18} strokeWidth={3} />
      </button>
    </div>
  );
}

/** Monsters that clear a field hunt, as Visage Cards in the hunter's rarity. Tap one to open it. */
export function Targets({ targets, className }: { targets: MonsterLite[]; className?: string }) {
  if (targets.length === 0) return null;
  return (
    <div className={cn('flex flex-wrap items-center gap-1', className)}>
      {targets.map((m) => (
        <TargetCard key={m.id} monster={m} />
      ))}
    </div>
  );
}

function GroupCard({ group, dupCount, flash, difficulty, onDone }: {
  group: HuntGroup;
  dupCount: Map<string, number>;
  flash: string | null;
  difficulty: number;
  onDone: (uids: string[]) => void;
}) {
  const [confirming, setConfirming] = useState(false);
  const multi = group.items.length > 1;
  return (
    <div
      className={cn(
        'flex flex-col gap-2 rounded-2xl border p-2.5',
        group.hasDuplicate ? 'border-emerald-500/60 bg-emerald-950/20' : multi ? 'border-[var(--theme-accent)]/50 bg-[var(--bg-superior)]' : 'border-white/10 bg-white/[0.03]',
      )}
    >
      <div className="flex flex-wrap items-start gap-2">
        <span
          className={cn(
            'flex h-7 w-7 shrink-0 items-center justify-center rounded-lg font-display text-sm font-bold',
            multi ? 'bg-[var(--theme-accent)] text-[var(--theme-on-accent)]' : 'bg-white/10 text-mh-slate-300',
          )}
        >
          {group.letter}
        </span>
        <div className="min-w-0 flex-1">
          <p className="text-[13px] font-bold leading-snug text-white">{group.plan}</p>
          <p className="text-[11px] text-mh-slate-400">
            {multi ? (
              <>
                <strong className="text-[var(--theme-accent)]">{group.items.length} quests in one hunt</strong>
                {group.hasDuplicate && <span className="text-emerald-300"> · includes duplicates</span>}
              </>
            ) : (
              'On its own'
            )}
          </p>
        </div>
        {multi &&
          (confirming ? (
            <div className="flex items-center gap-1.5">
              <span className="text-[11px] text-mh-slate-300">Complete all {group.items.length}?</span>
              <button
                type="button"
                onClick={() => {
                  setConfirming(false);
                  onDone(group.items.map((i) => i.uid));
                }}
                className="rounded-lg bg-[var(--theme-accent)] px-2.5 py-1 text-xs font-bold text-[var(--theme-on-accent)]"
              >
                Yes, complete
              </button>
              <button type="button" onClick={() => setConfirming(false)} className="rounded-lg border border-mh-slate-600 px-2 py-1 text-xs text-mh-slate-300 hover:text-white">
                Cancel
              </button>
            </div>
          ) : (
            <button
              type="button"
              onClick={() => setConfirming(true)}
              className="flex items-center gap-1 rounded-lg border border-[var(--theme-accent)]/60 px-2.5 py-1 text-xs font-bold text-[var(--theme-accent)] hover:bg-[var(--theme-accent)] hover:text-[var(--theme-on-accent)]"
            >
              <CheckCheck size={14} /> Complete all
            </button>
          ))}
      </div>
      {group.items[0]?.req.mode === 'field' && <Targets targets={group.targets} />}
      <div className="flex flex-col gap-1.5">
        {group.items.map((it) => (
          <QuestRow
            key={it.uid}
            item={it}
            isDuplicate={(dupCount.get(it.dupKey) ?? 0) > 1}
            flashing={flash === it.uid}
            difficulty={difficulty}
            onDone={() => onDone([it.uid])}
          />
        ))}
      </div>
    </div>
  );
}

export function CombinedView({ groups, dupCount, flash, difficulty, onDone }: {
  groups: HuntGroup[];
  dupCount: Map<string, number>;
  flash: string | null;
  difficulty: number;
  onDone: (uids: string[]) => void;
}) {
  return (
    <div className="grid grid-cols-1 gap-2.5 lg:grid-cols-2">
      {groups.map((g) => (
        <GroupCard key={g.items.map((i) => i.uid).join('|')} group={g} dupCount={dupCount} flash={flash} difficulty={difficulty} onDone={onDone} />
      ))}
    </div>
  );
}

export function AreaView({ areas, targetsByUid, dupCount, flash, difficulty, onDone }: {
  areas: AreaSection[];
  /** Field quests: monsters that clear them */
  targetsByUid: Map<string, MonsterLite[]>;
  dupCount: Map<string, number>;
  flash: string | null;
  difficulty: number;
  onDone: (uids: string[]) => void;
}) {
  return (
    <div className="grid grid-cols-1 gap-3 lg:grid-cols-2">
      {areas.map((a) => (
        <div key={a.id} className="flex flex-col gap-1.5">
          <h3 className="flex items-center gap-2 px-1 text-[11px] font-bold uppercase tracking-wider text-[var(--theme-accent)]">
            {a.label} <span className="font-mono text-mh-slate-500">{a.items.length}</span>
          </h3>
          {a.items.map((it) => (
            <div key={it.uid} className="flex flex-col gap-1">
              <QuestRow
                item={it}
                isDuplicate={(dupCount.get(it.dupKey) ?? 0) > 1}
                flashing={flash === it.uid}
                difficulty={difficulty}
                onDone={() => onDone([it.uid])}
              />
              {it.req.mode === 'field' && <Targets targets={targetsByUid.get(it.uid) ?? []} className="pl-2" />}
            </div>
          ))}
        </div>
      ))}
    </div>
  );
}
