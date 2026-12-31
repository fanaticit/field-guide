// ─────────────────────────────────────────────────────────────
// VisageHuntPriority — the "Hunt priority" view of the Visage Cards tab on the Challenges page.
// One row per monster with every open visage challenge on it (cards still to find and better
// rolls), in the hunter's own order: move a monster up or down to plan which to hunt first.
// Each card shows the projects (and their adventurers) that need it.
//
// The order is saved on the challenges themselves (hunter_challenges.sort_order, otherwise unused):
// every open visage challenge of the monster at position n gets sort_order n. Monsters nobody has
// ranked yet (sort_order 0) follow the ranked ones, most-needed first. Small monsters can't be
// focused in game, so they're listed apart at the bottom and aren't ranked.
// ─────────────────────────────────────────────────────────────
import { useMemo, useState } from 'react';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { ArrowDown, ArrowUp, ChevronsUp, Crosshair, ListOrdered, Loader2, RotateCcw, Star } from 'lucide-react';
import { supabase } from '../../lib/supabase';
import { cn } from '../../lib/utils';
import { InkIconComponent } from '../../pages/investigation-notes/VisageCard';
import { getInkConfig } from '../../data/schemas/visage';
import { describeRollEffects } from '../../lib/visageRoll';
import {
  HUNTER_CHALLENGES_KEY,
  getChallengeMonsterId,
  getChallengeMonsterName,
  getChallengeMonsterIcon,
  isVisageRollChallenge,
  type HunterChallenge,
  type MonsterLookup,
} from '../../hooks/useHunterChallenges';
import type { ChallengeProject } from '../../hooks/useChallengeProjects';

const RARITY_NAMES = ['Fine', 'Rare', 'Epic', 'Superior'];

export type VisageHuntKind = 'all' | 'find' | 'roll';

export interface HuntAdventurer {
  name: string;
  image: string | null;
}

export interface VisageHuntRow {
  key: string;
  monsterId: string | null;
  monsterName: string;
  icon: string | null;
  /** Saved position (1 = hunt first); 0 = not ranked yet */
  rank: number;
  /** Small monsters can't be focused, so they're listed apart at the bottom */
  small: boolean;
  challenges: HunterChallenge[];
}

interface ProjectUse {
  project: ChallengeProject;
  adventurer: HuntAdventurer | null;
  /** Rarity the project needs this card at (1–4), for cards to find */
  target: number;
}

interface Props {
  /** Open visage challenges in the current view (all challenges, or one project's) */
  challenges: HunterChallenge[];
  projects: ChallengeProject[];
  challengesById: Map<string, HunterChallenge>;
  adventurersById: Map<string, HuntAdventurer>;
  monstersMap: Map<string, MonsterLookup & { icon?: string | null; tier?: string | null }>;
  /** Show this monster's cards in the normal Cards view */
  onShowCards: (monsterName: string) => void;
  /** Open the item pop-up for a challenge */
  onOpenDetails: (c: HunterChallenge) => void;
  /** This list is the hunter's focus: the Challenges page opens on it */
  isFocus?: boolean;
  /** Focus / stop focusing this list (signed-in hunters only) */
  onToggleFocus?: () => void;
  focusBusy?: boolean;
}

const isFind = (c: HunterChallenge) => !isVisageRollChallenge(c);

function cardName(c: HunterChallenge): string {
  return (c.set_name ?? c.monster_name ?? 'Visage').replace(/^Visage:\s*/, '');
}

const SHORT_EFFECT: Record<string, string> = {
  'Physical Attack': 'Phys Atk',
  'Elemental Critical Damage': 'Elem Crit Dmg',
  'Elemental Damage': 'Elem Dmg',
  'Ultimate Charge Rate': 'Ult Charge',
  Affinity: 'Affinity',
  Defense: 'Def',
  Damage: 'Dmg',
};
/** ['Physical Attack','Physical Attack','Defense'] -> "2× Phys Atk + Def"; one effect -> "Elem Crit Dmg (either slot)" */
function compactEffects(effects: string[] | null | undefined): string {
  if (!effects?.length) return describeRollEffects(effects, true);
  const short = (e: string) => SHORT_EFFECT[e] ?? e.replace(/ Attack$/, ' Atk').replace(/ Damage$/, ' Dmg');
  if (effects.length === 1) return `${short(effects[0])} (either slot)`;
  const counts = new Map<string, number>();
  for (const e of effects) counts.set(e, (counts.get(e) ?? 0) + 1);
  return [...counts].map(([e, n]) => (n > 1 ? `${n}× ${short(e)}` : short(e))).join(' + ');
}

function whatNeeded(c: HunterChallenge): string {
  if (isVisageRollChallenge(c)) {
    const effects = compactEffects(c.roll_effects);
    // "Ink of Frost · 4-point cards" -> "4-pt set"
    const group = c.roll_group_label?.split('·')[1]?.trim().replace(/-point cards?$/i, '-pt set');
    return group ? `${effects} · ${group}` : effects;
  }
  const cur = c.current_rarity ?? 0;
  const goal = Math.min(4, Math.max(1, c.max_rarity || 4));
  return cur > 0 ? `${RARITY_NAMES[cur - 1]} → ${RARITY_NAMES[goal - 1]}` : RARITY_NAMES[goal - 1];
}

/** Small round face; initials when there is no picture */
function Face({ a, size = 'h-4 w-4' }: { a: HuntAdventurer; size?: string }) {
  return a.image
    ? <img src={a.image} alt={a.name} className={cn(size, 'rounded-full border border-black/80 bg-sky-950 object-cover')} />
    : <span className={cn(size, 'flex items-center justify-center rounded-full border border-black/80 bg-sky-800 text-[7px] font-bold')}>{a.name.slice(0, 2)}</span>;
}

/** Saves the new monster order: open visage challenges of the monster at position n get sort_order n. */
function useSaveHuntOrder() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (changes: { id: string; sort_order: number }[]) => {
      // Few rows (one per open visage challenge), so one small update each
      const results = await Promise.all(
        changes.map((ch) => supabase.from('hunter_challenges').update({ sort_order: ch.sort_order }).eq('id', ch.id)),
      );
      const failed = results.find((r) => r.error);
      if (failed?.error) throw failed.error;
    },
    onMutate: async (changes) => {
      await qc.cancelQueries({ queryKey: [HUNTER_CHALLENGES_KEY] });
      const byId = new Map(changes.map((c) => [c.id, c.sort_order]));
      qc.setQueriesData({ queryKey: [HUNTER_CHALLENGES_KEY], exact: false }, (old: unknown) =>
        Array.isArray(old)
          ? (old as HunterChallenge[]).map((c) => (byId.has(c.id) ? { ...c, sort_order: byId.get(c.id)! } : c))
          : old,
      );
    },
    onSettled: () => qc.invalidateQueries({ queryKey: [HUNTER_CHALLENGES_KEY] }),
  });
}

export default function VisageHuntPriority({
  challenges,
  projects,
  challengesById,
  adventurersById,
  monstersMap,
  onShowCards,
  onOpenDetails,
  isFocus = false,
  onToggleFocus,
  focusBusy = false,
}: Props) {
  const [kind, setKind] = useState<VisageHuntKind>('all');
  const saveOrder = useSaveHuntOrder();

  /** Which projects need each challenge, with the project's adventurer and target */
  const usesByChallenge = useMemo(() => {
    const map = new Map<string, ProjectUse[]>();
    for (const p of projects) {
      const advItem = p.items.find((i) => i.slot === 'adventurer');
      const advId = advItem ? challengesById.get(advItem.challenge_id)?.adventurer_id : null;
      const adventurer = advId ? adventurersById.get(advId) ?? null : null;
      for (const item of p.items) {
        map.set(item.challenge_id, [...(map.get(item.challenge_id) ?? []), { project: p, adventurer, target: item.target_level }]);
      }
    }
    // A set-wide roll is one project item (its first card stands for the group): every card of the group
    // shares the group's projects
    const byGroup = new Map<string, ProjectUse[]>();
    for (const c of challengesById.values()) {
      if (c.roll_group_id && map.has(c.id)) byGroup.set(c.roll_group_id, [...(byGroup.get(c.roll_group_id) ?? []), ...map.get(c.id)!]);
    }
    for (const c of challengesById.values()) {
      const g = c.roll_group_id ? byGroup.get(c.roll_group_id) : undefined;
      if (!g) continue;
      const own = map.get(c.id) ?? [];
      map.set(c.id, [...own, ...g.filter((u) => !own.some((o) => o.project.id === u.project.id))]);
    }
    return map;
  }, [projects, challengesById, adventurersById]);

  // One row per monster, in the saved order
  const rows: VisageHuntRow[] = useMemo(() => {
    const map = new Map<string, VisageHuntRow>();
    for (const c of challenges) {
      const monsterId = getChallengeMonsterId(c, undefined, monstersMap);
      const monsterName = getChallengeMonsterName(c, undefined, monstersMap) ?? cardName(c);
      const key = monsterId ?? monsterName;
      const row = map.get(key) ?? {
        key,
        monsterId,
        monsterName,
        icon: getChallengeMonsterIcon(c, undefined, monstersMap) ?? c.piece_image ?? null,
        rank: 0,
        small: (monsterId ? monstersMap.get(monsterId)?.tier : null) === 'small',
        challenges: [],
      };
      row.challenges.push(c);
      if ((c.sort_order ?? 0) > 0) row.rank = row.rank ? Math.min(row.rank, c.sort_order) : c.sort_order;
      map.set(key, row);
    }
    const needs = (r: VisageHuntRow) => new Set(r.challenges.flatMap((c) => (usesByChallenge.get(c.id) ?? []).map((u) => u.project.id))).size;
    return [...map.values()].sort((a, b) =>
      Number(a.small) - Number(b.small)
      || (a.rank || 1e9) - (b.rank || 1e9)
      || needs(b) - needs(a)
      || b.challenges.length - a.challenges.length
      || a.monsterName.localeCompare(b.monsterName));
  }, [challenges, monstersMap, usesByChallenge]);

  /** Monsters that can be ranked (large) – small monsters are kept apart */
  const ranked = useMemo(() => rows.filter((r) => !r.small), [rows]);
  const shown = useMemo(
    () => rows
      .map((r) => ({ ...r, challenges: r.challenges.filter((c) => kind === 'all' || (kind === 'find') === isFind(c)) }))
      .filter((r) => r.challenges.length > 0),
    [rows, kind],
  );
  const shownLarge = shown.filter((r) => !r.small);
  const shownSmall = shown.filter((r) => r.small);

  const counts = useMemo(() => {
    const find = challenges.filter(isFind).length;
    return { all: challenges.length, find, roll: challenges.length - find };
  }, [challenges]);
  const anyRanked = ranked.some((r) => r.rank > 0);

  /** Saves `order` (row keys, first = hunt first) as positions 1, 2, 3 … */
  const save = (order: string[]) => {
    const pos = new Map(order.map((k, i) => [k, i + 1]));
    const changes: { id: string; sort_order: number }[] = [];
    for (const r of ranked) {
      const n = pos.get(r.key) ?? 0;
      for (const c of r.challenges) if ((c.sort_order ?? 0) !== n) changes.push({ id: c.id, sort_order: n });
    }
    if (changes.length) saveOrder.mutate(changes, { onError: (err) => window.alert(err instanceof Error ? err.message : 'Could not save the order.') });
  };
  const move = (key: string, to: number) => {
    const order = ranked.map((r) => r.key).filter((k) => k !== key);
    order.splice(Math.max(0, Math.min(order.length, to)), 0, key);
    save(order);
  };
  const resetOrder = () => {
    if (!window.confirm('Clear your hunt order? Monsters go back to most-needed first.')) return;
    const changes = rows.flatMap((r) => r.challenges).filter((c) => (c.sort_order ?? 0) !== 0).map((c) => ({ id: c.id, sort_order: 0 }));
    if (changes.length) saveOrder.mutate(changes);
  };

  const renderRow = (r: VisageHuntRow, small: boolean) => {
            const position = small ? -1 : ranked.findIndex((x) => x.key === r.key);
            const busy = saveOrder.isPending;
            return (
              <li
                key={r.key}
                data-hunt-row={r.monsterName}
                className="flex items-center gap-2 rounded-lg border border-white/10 bg-black/25 px-2 py-1"
              >
                {small ? null : (
                <div className="flex shrink-0 items-center gap-px pt-0.5">
                  <span className={cn(
                    'mr-0.5 flex h-5 w-5 items-center justify-center rounded-full font-mono text-[10px] font-black',
                    position === 0 ? 'bg-[var(--theme-accent)] text-black' : 'bg-sky-900 text-sky-200',
                  )}>
                    {position + 1}
                  </span>
                  <div className="flex flex-col">
                    <button type="button" disabled={position === 0 || busy} onClick={() => move(r.key, position - 1)}
                      title="Move up" aria-label={`Move ${r.monsterName} up`}
                      className="rounded text-sky-400 hover:bg-white/10 hover:text-white disabled:opacity-20 disabled:hover:bg-transparent">
                      <ArrowUp size={12} />
                    </button>
                    <button type="button" disabled={position === ranked.length - 1 || busy} onClick={() => move(r.key, position + 1)}
                      title="Move down" aria-label={`Move ${r.monsterName} down`}
                      className="rounded text-sky-400 hover:bg-white/10 hover:text-white disabled:opacity-20 disabled:hover:bg-transparent">
                      <ArrowDown size={12} />
                    </button>
                  </div>
                  <button type="button" disabled={position === 0 || busy} onClick={() => move(r.key, 0)}
                    title="Move to the top" aria-label={`Move ${r.monsterName} to the top`}
                    className="hidden rounded p-px text-sky-400 hover:bg-white/10 hover:text-white disabled:opacity-20 disabled:hover:bg-transparent sm:block">
                    <ChevronsUp size={12} />
                  </button>
                </div>
                )}

                {/* Monster (once) */}
                <button
                  type="button"
                  onClick={() => onShowCards(r.monsterName)}
                  title={`Show ${r.monsterName}'s cards in the Cards view`}
                  className="flex w-[5.5rem] shrink-0 items-center gap-1.5 text-left sm:w-32"
                >
                  {r.icon ? (
                    <img src={r.icon} alt="" className="h-6 w-6 shrink-0 rounded-md bg-black/40 object-contain sm:h-7 sm:w-7" />
                  ) : (
                    <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-md bg-black/40"><Crosshair size={13} className="text-sky-500" /></span>
                  )}
                  <span className="min-w-0 text-[11px] font-bold leading-tight text-white hover:underline sm:text-[12px]">{r.monsterName}</span>
                </button>

                {/* Cards on this monster: one small line each */}
                <div className="flex min-w-0 flex-1 flex-col gap-0.5">
                  {r.challenges.map((c) => {
                    const uses = usesByChallenge.get(c.id) ?? [];
                    const ink = c.ink_type ? getInkConfig(c.ink_type) : null;
                    const faces = uses.filter((u) => u.adventurer);
                    const tip = [
                      `${isFind(c) ? 'Find' : 'Better roll'}: ${cardName(c)}${ink ? ` (${ink.shortName})` : ''} – ${whatNeeded(c)}`,
                      uses.length ? `Needed by: ${uses.map((u) => (u.adventurer ? `${u.adventurer.name} (${u.project.name})` : u.project.name)).join(', ')}` : 'Not in a project',
                    ].join('\n');
                    return (
                      <button
                        type="button"
                        key={c.id}
                        onClick={() => onOpenDetails(challengesById.get(c.id) ?? c)}
                        title={tip}
                        className="flex w-full min-w-0 items-center gap-1.5 rounded px-1 py-0.5 text-left hover:bg-white/5"
                      >
                        <span className={cn(
                          'w-7 shrink-0 rounded px-0.5 text-center text-[8px] font-black uppercase leading-[14px] sm:w-8',
                          isFind(c) ? 'bg-emerald-500/20 text-emerald-300' : 'bg-violet-500/20 text-violet-300',
                        )}>
                          {isFind(c) ? 'Find' : 'Roll'}
                        </span>
                        {ink && <span className="shrink-0"><InkIconComponent iconName={ink.iconName} size={11} /></span>}
                        <span className={cn('min-w-0 flex-1 truncate text-[11px]', isFind(c) ? 'text-white' : 'text-sky-200')}>
                          {whatNeeded(c)}
                        </span>
                        {faces.length > 0 ? (
                          <span className="flex shrink-0 -space-x-1">
                            {faces.slice(0, 4).map((u) => <Face key={u.project.id} a={u.adventurer!} />)}
                            {faces.length > 4 && <span className="pl-1.5 text-[9px] text-sky-400">+{faces.length - 4}</span>}
                          </span>
                        ) : uses.length > 0 ? (
                          <span className="hidden max-w-[7rem] shrink-0 truncate rounded bg-sky-950 px-1 text-[9px] text-sky-300 sm:block">{uses[0].project.name}</span>
                        ) : (
                          <span className="hidden shrink-0 text-[9px] italic text-sky-600 sm:block">no project</span>
                        )}
                      </button>
                    );
                  })}
                </div>
              </li>
            );
  };

  return (
    <div className="mho-panel-deep space-y-2 p-2.5 sm:p-3" data-visage-hunt-priority="">
      {/* Header */}
      <div className="flex flex-wrap items-start justify-between gap-2 border-b border-white/10 pb-2">
        <div className="min-w-0">
          <div className="flex items-center gap-2">
            <ListOrdered size={15} className="text-[var(--theme-accent)]" />
            <h2 className="font-display text-sm font-bold uppercase tracking-wider text-white">Visage hunt priority</h2>
            {saveOrder.isPending && <Loader2 size={13} className="animate-spin text-sky-400" />}
          </div>
          <p className="mt-1 text-[11px] text-sky-500 leading-snug max-w-2xl">
            Monsters you still need a card or a better roll from — top = hunt next. Faces show the adventurers who need each card; tap a card for its options.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-1.5">
          {onToggleFocus && (
            <button
              type="button"
              onClick={onToggleFocus}
              disabled={focusBusy}
              aria-pressed={isFocus}
              title={isFocus
                ? 'Your focus — the Challenges page opens on this list. Tap to stop focusing.'
                : 'Make this your focus: the Challenges page opens on this list (replaces a focus project)'}
              className={cn(
                'flex items-center gap-1 rounded-full border px-2 py-1 text-[11px] font-bold transition-colors disabled:opacity-50',
                isFocus
                  ? 'border-yellow-400/60 bg-yellow-400/15 text-yellow-300 hover:bg-yellow-400/25'
                  : 'border-white/15 text-sky-400 hover:border-yellow-400/50 hover:text-yellow-300',
              )}
            >
              {focusBusy ? <Loader2 size={11} className="animate-spin" /> : <Star size={11} className={isFocus ? 'fill-yellow-400' : ''} />}
              {isFocus ? 'Focus' : 'Set focus'}
            </button>
          )}
          {([
            ['all', 'All'],
            ['find', 'Find a card'],
            ['roll', 'Better roll'],
          ] as [VisageHuntKind, string][]).map(([id, label]) => (
            <button
              key={id}
              type="button"
              onClick={() => setKind(id)}
              className={cn(
                'flex items-center gap-1.5 rounded-lg border px-2.5 py-1 text-[11px] font-bold transition-all',
                kind === id
                  ? 'border-[var(--theme-accent)] bg-[color-mix(in_srgb,var(--theme-accent)_18%,transparent)] text-white'
                  : 'border-[var(--border-subtle)] bg-black/30 text-[var(--text-secondary)] hover:text-white',
              )}
            >
              {label}
              <span className="rounded-full bg-black/30 px-1.5 font-mono text-[10px]">{counts[id]}</span>
            </button>
          ))}
          {anyRanked && (
            <button
              type="button"
              onClick={resetOrder}
              title="Forget your order: most-needed monsters first"
              className="flex items-center gap-1 rounded-lg border border-[var(--border-subtle)] bg-black/30 px-2 py-1 text-[11px] font-semibold text-[var(--text-secondary)] hover:text-white"
            >
              <RotateCcw size={11} /> Reset order
            </button>
          )}
        </div>
      </div>

      {shown.length === 0 ? (
        <p className="py-8 text-center text-xs text-sky-500">
          {counts.all === 0
            ? 'No visage cards on your list. Add them from the Visage Sets page, a monster, or a card in a Visage Set build.'
            : 'Nothing of this kind on your list.'}
        </p>
      ) : (
        <>
          {shownLarge.length > 0 && (
            <ol className="gap-1.5 xl:columns-2 [&>li]:mb-1.5 [&>li]:break-inside-avoid">
              {shownLarge.map((r) => renderRow(r, false))}
            </ol>
          )}
          {shownSmall.length > 0 && (
            <div className="space-y-1.5 border-t border-white/10 pt-2">
              <p className="text-[10px] font-bold uppercase tracking-wider text-sky-500">
                Small monsters <span className="font-normal normal-case tracking-normal text-sky-600">· can't be focused, so they stay at the bottom</span>
              </p>
              <ul className="gap-1.5 opacity-80 xl:columns-2 [&>li]:mb-1.5 [&>li]:break-inside-avoid">
                {shownSmall.map((r) => renderRow(r, true))}
              </ul>
            </div>
          )}
        </>
      )}
    </div>
  );
}
