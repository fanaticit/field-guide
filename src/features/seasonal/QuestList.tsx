// ─────────────────────────────────────────────────────────────
// QuestList — the quests the hunter holds.
//   Combine hunts: the fewest hunts that clear them all (duplicates first)
//   By area:       Free Hunts, then Field by region (with area artwork,
//                  hunts-needed summary, and any-region overlap hints)
// One tap on ✓ completes a quest (with Undo). "Complete all" asks first.
// ─────────────────────────────────────────────────────────────
import { useMemo, useState, type ReactNode } from 'react';
import { AlertTriangle, Check, CheckCheck, Copy, Sparkles } from 'lucide-react';
import { cn } from '../../lib/utils';
import { DEFAULT_AREA_BY_NAME, getAreaVisual, type AreaRecord } from '../../data/core/areas';
import {
  ROMAN,
  compatible,
  minimumHunts,
  speciesLabel,
  weaponLabel,
  type AreaSection,
  type HuntGroup,
  type MonsterLite,
  type Resolved,
} from './objectivesLogic';
import { MonsterBadges, TargetCard, WeaknessChips } from './monsterInfo';
import { useMonsterInfo } from './monsterInfoContext';
import { useT } from '../../i18n/useT';
import { msg } from '../../i18n/translate';

const OBJECTIVE_ICON = '/img/ui/Objective.png';
const WEAPONS_ICON = '/img/ui/weapons.png';

function Chip({ children, className }: { children: ReactNode; className?: string }) {
  return <span className={cn('rounded-md px-2 py-0.5 text-[15px] font-semibold leading-tight', className)}>{children}</span>;
}

/** Biome-styled region pill with mini RegionIcon when available. */
function RegionChip({ region, areasByName }: { region: string | null; areasByName?: ReadonlyMap<string, AreaRecord> }) {
  const t = useT();
  if (!region) {
    return (
      <Chip className="inline-flex items-center gap-1 border border-purple-400/30 bg-purple-500/15 text-purple-100">
        {t('Any region')}
      </Chip>
    );
  }
  const area = areasByName?.get(region) ?? DEFAULT_AREA_BY_NAME.get(region);
  const visual = getAreaVisual(region);
  return (
    <Chip className={cn('inline-flex items-center gap-1', visual.chip)}>
      {area?.icon && <img src={area.icon} alt="" className="h-4 w-4 shrink-0 object-contain" draggable={false} />}
      <span>{t(region)}</span>
    </Chip>
  );
}

/** The row's name: just what to hunt. Capture / Radiant / region / weapon are shown as labels. */
function targetName(item: Resolved): string {
  if (item.req.mode === 'free_hunt') return item.monster?.name ?? item.label;
  const sp = item.req.species ? speciesLabel(item.req.species) : null;
  if (item.req.radiant) return sp ? `Radiant ${sp}` : 'Any Radiant';
  return sp ?? 'Any monster';
}

export function QuestRow({ item, isDuplicate, flashing, difficulty, areasByName, hideRegionChip, onDone }: {
  item: Resolved;
  isDuplicate: boolean;
  flashing: boolean;
  difficulty: number;
  areasByName?: ReadonlyMap<string, AreaRecord>;
  /** Omit the region chip when already inside a region-specific AreaCard */
  hideRegionChip?: boolean;
  onDone: () => void;
}) {
  const t = useT();
  const r = item.req;
  const missing = r.mode === 'free_hunt' && !item.quest;
  const { openMonster } = useMonsterInfo();
  return (
    <div
      data-quest-uid={item.uid}
      className={cn(
        'flex items-center gap-2 rounded-xl border px-2 py-1.5 transition-colors',
        isDuplicate ? 'border-emerald-500/70 bg-emerald-500/10' : 'border-white/10 bg-black/30',
        flashing && 'animate-pulse ring-2 ring-[var(--theme-accent)]',
        flashing && isDuplicate && 'ring-emerald-400',
      )}
    >
      {item.monster ? (
        <div className="relative shrink-0">
          <button
            type="button"
            onClick={() => openMonster(item.monster!.id)}
            title={t('Open {name}', { name: item.monster.name })}
            className="block rounded-lg transition-transform hover:scale-110 hover:bg-white/10 active:scale-95"
          >
            <img src={item.monster.icon ?? OBJECTIVE_ICON} alt={t(item.monster.name)} className="h-12 w-12 object-contain" draggable={false} />
          </button>
          <MonsterBadges monsterId={item.monster.id} />
        </div>
      ) : (
        <img src={OBJECTIVE_ICON} alt="" className="h-12 w-12 shrink-0 object-contain" draggable={false} />
      )}
      <div className="min-w-0 flex-1">
        <p className="truncate text-[13px] font-bold text-white" title={t(item.quest?.objective ?? t(item.label))}>
          {t(targetName(item))}
        </p>
        <div className="mt-1 flex flex-wrap items-center gap-1.5">
          {r.mode === 'free_hunt' ? (
            !hideRegionChip && <Chip className="bg-white/10 text-mh-slate-200">{t('Free Hunt ·')}{' '}{t(ROMAN[difficulty])}</Chip>
          ) : (
            !hideRegionChip && <RegionChip region={r.region} areasByName={areasByName} />
          )}
          {r.capture ? (
            <Chip className="bg-sky-500/20 text-sky-200">{t('Capture')}</Chip>
          ) : (
            hideRegionChip && r.mode === 'field' && !r.radiant && (
              <Chip className="bg-emerald-500/15 text-emerald-200">{t('Hunt')}</Chip>
            )
          )}
          {r.radiant && <Chip className="bg-amber-500/20 text-amber-200">{t('Radiant')}</Chip>}
          {r.weapon !== 'any' && <Chip className="bg-purple-500/20 text-purple-200">{t(weaponLabel(r.weapon).replace(/^a /, ''))}</Chip>}
          {isDuplicate && (
            <Chip className="flex items-center gap-1 bg-emerald-600 text-white">
              <Copy size={15} />{' '}{t('Duplicate')}
            </Chip>
          )}
          {r.mode === 'free_hunt' && r.monsterId && <WeaknessChips monsterId={r.monsterId} />}
          {missing && (
            <Chip className="flex items-center gap-1 bg-amber-500/20 text-amber-200">
              <AlertTriangle size={15} />{' '}{t('Not offered at Difficulty')}{' '}{t(ROMAN[difficulty])}
            </Chip>
          )}
        </div>
      </div>
      <button
        type="button"
        onClick={onDone}
        title={t('Mark this quest complete')}
        aria-label={t('Complete: {label}', { label: item.label })}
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

function GroupCard({ group, dupCount, flash, difficulty, areasByName, onDone }: {
  group: HuntGroup;
  dupCount: Map<string, number>;
  flash: string | null;
  difficulty: number;
  areasByName?: ReadonlyMap<string, AreaRecord>;
  onDone: (uids: string[]) => void;
}) {
  const t = useT();
  const [confirming, setConfirming] = useState(false);
  const multi = group.items.length > 1;
  const groupRegion = group.items.find((i) => i.req.mode === 'field' && i.req.region)?.req.region ?? null;
  const area = groupRegion ? (areasByName?.get(groupRegion) ?? DEFAULT_AREA_BY_NAME.get(groupRegion)) : null;
  const visual = groupRegion ? getAreaVisual(groupRegion) : null;

  return (
    <div
      className={cn(
        'relative isolate flex flex-col gap-2 overflow-hidden rounded-2xl border p-2.5',
        group.hasDuplicate
          ? 'border-emerald-500/60 bg-emerald-950/20'
          : multi
            ? 'border-[var(--theme-accent)]/50 bg-[var(--bg-superior)]'
            : visual
              ? cn(visual.border, visual.cardBg)
              : 'border-white/10 bg-white/[0.03]',
      )}
    >
      {/* Subtle biome banner wash at the top of region-specific combined hunt cards */}
      {area?.tab_background && (
        <div aria-hidden className="pointer-events-none absolute inset-x-0 top-0 -z-10 h-16 overflow-hidden">
          <img src={area.tab_background} alt="" className="h-full w-full object-cover object-center opacity-35" draggable={false} />
          <div className="absolute inset-0 bg-gradient-to-b from-[#0b0e14]/45 via-[#0b0e14]/80 to-[#0b0e14]" />
        </div>
      )}
      <div className="flex flex-wrap items-start gap-2">
        <span
          className={cn(
            'flex h-7 w-7 shrink-0 items-center justify-center rounded-lg font-display text-sm font-bold',
            multi ? 'bg-[var(--theme-accent)] text-[var(--theme-on-accent)]' : 'bg-white/10 text-mh-slate-300',
          )}
        >
          {t(group.letter)}
        </span>
        <div className="min-w-0 flex-1">
          <p className="flex items-center gap-1.5 text-[13px] font-bold leading-snug text-white">
            {area?.icon && <img src={area.icon} alt="" className="h-5 w-5 shrink-0 object-contain" draggable={false} />}
            <span>{t(group.plan)}</span>
          </p>
          <p className="text-[11px] text-mh-slate-400">
            {multi ? (
              <>
                <strong className="text-[var(--theme-accent)]">{group.items.length}{' '}{t('quests in one hunt')}</strong>
                {group.hasDuplicate && <span className="text-emerald-300">{' '}{t('· includes duplicates')}</span>}
              </>
            ) : (
              t('On its own')
            )}
          </p>
        </div>
        {multi &&
          (confirming ? (
            <div className="flex items-center gap-1.5">
              <span className="text-[11px] text-mh-slate-300">{t('Complete all')}{' '}{group.items.length}?</span>
              <button
                type="button"
                onClick={() => {
                  setConfirming(false);
                  onDone(group.items.map((i) => i.uid));
                }}
                className="rounded-lg bg-[var(--theme-accent)] px-2.5 py-1 text-xs font-bold text-[var(--theme-on-accent)]"
              >
                {t('Yes, complete')}
              </button>
              <button type="button" onClick={() => setConfirming(false)} className="rounded-lg border border-mh-slate-600 px-2 py-1 text-xs text-mh-slate-300 hover:text-white">
                {t('Cancel')}
              </button>
            </div>
          ) : (
            <button
              type="button"
              onClick={() => setConfirming(true)}
              className="flex items-center gap-1 rounded-lg border border-[var(--theme-accent)]/60 px-2.5 py-1 text-xs font-bold text-[var(--theme-accent)] hover:bg-[var(--theme-accent)] hover:text-[var(--theme-on-accent)]"
            >
              <CheckCheck size={14} />{' '}{t('Complete all')}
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
            areasByName={areasByName}
            onDone={() => onDone([it.uid])}
          />
        ))}
      </div>
    </div>
  );
}

export function CombinedView({ groups, dupCount, flash, difficulty, areasByName, onDone }: {
  groups: HuntGroup[];
  dupCount: Map<string, number>;
  flash: string | null;
  difficulty: number;
  areasByName?: ReadonlyMap<string, AreaRecord>;
  onDone: (uids: string[]) => void;
}) {
  return (
    <div className="grid grid-cols-1 gap-2.5 lg:grid-cols-2">
      {groups.map((g) => (
        <GroupCard
          key={g.items.map((i) => i.uid).join('|')}
          group={g}
          dupCount={dupCount}
          flash={flash}
          difficulty={difficulty}
          areasByName={areasByName}
          onDone={onDone}
        />
      ))}
    </div>
  );
}

// ── By Area ────────────────────────────────────────────────────

function AreaCard({ area, anyRegionItems, targetsByUid, dupCount, flash, difficulty, areasByName, onDone }: {
  area: AreaSection;
  /** Held "Any region" weapon quests, used to highlight overlaps on region cards */
  anyRegionItems: Resolved[];
  targetsByUid: Map<string, MonsterLite[]>;
  dupCount: Map<string, number>;
  flash: string | null;
  difficulty: number;
  areasByName?: ReadonlyMap<string, AreaRecord>;
  onDone: (uids: string[]) => void;
}) {
  const t = useT();
  const [confirming, setConfirming] = useState(false);

  const isFreeHunt = area.id === 'free_hunt';
  const isAnyRegion = area.id === 'any';
  const isRegion = !isFreeHunt && !isAnyRegion;

  const record = isRegion ? (areasByName?.get(area.id) ?? DEFAULT_AREA_BY_NAME.get(area.id)) : null;
  const visual = isRegion ? getAreaVisual(area.id) : null;

  const huntsNeeded = useMemo(() => minimumHunts(area.items.map((i) => i.req)).length, [area.items]);
  const canCombine = huntsNeeded < area.items.length;

  // For main regions, find any held "Any region" weapon quests that can piggyback on a quest here
  const piggybackQuests = useMemo(() => {
    if (!isRegion || anyRegionItems.length === 0) return [];
    const seen = new Set<string>();
    const out: Resolved[] = [];
    for (const anyItem of anyRegionItems) {
      if (seen.has(anyItem.dupKey)) continue;
      if (area.items.some((regItem) => compatible(regItem.req, anyItem.req))) {
        seen.add(anyItem.dupKey);
        out.push(anyItem);
      }
    }
    return out;
  }, [isRegion, anyRegionItems, area.items]);

  const title = isFreeHunt ? 'Free Hunts' : isAnyRegion ? 'Any Region' : area.id;
  const subtitle = isFreeHunt
    ? `Difficulty ${ROMAN[difficulty]}`
    : isAnyRegion
      ? 'Weapon quests · clear in any area'
      : msg('Field');

  const cardBorder = isRegion
    ? visual!.border
    : isAnyRegion
      ? 'border-purple-400/35'
      : 'border-[var(--theme-accent)]/35';
  const cardBg = isRegion
    ? visual!.cardBg
    : isAnyRegion
      ? 'bg-purple-950/15'
      : 'bg-white/[0.03]';
  const barClass = isRegion
    ? visual!.bar
    : isAnyRegion
      ? 'bg-purple-400'
      : 'bg-[var(--theme-accent)]';
  const iconSrc = isRegion ? record?.icon : isAnyRegion ? WEAPONS_ICON : OBJECTIVE_ICON;

  return (
    <div className={cn('flex flex-col overflow-hidden rounded-2xl border shadow-md', cardBorder, cardBg)}>
      {/* ── Panoramic Area Header Banner ── */}
      <div className="relative isolate flex flex-wrap items-center gap-2.5 overflow-hidden border-b border-white/10 px-3 py-2.5">
        {record?.tab_background ? (
          <>
            <img
              src={record.tab_background}
              alt=""
              draggable={false}
              className="pointer-events-none absolute inset-0 -z-20 h-full w-full object-cover object-center opacity-90"
            />
            <div
              aria-hidden
              className="pointer-events-none absolute inset-0 -z-10 bg-gradient-to-r from-[#0b0e14]/90 via-[#0b0e14]/60 to-[#0b0e14]/80"
            />
            <div
              aria-hidden
              className={cn('pointer-events-none absolute inset-0 -z-10 bg-gradient-to-r opacity-40', visual!.tint)}
            />
          </>
        ) : (
          <div
            aria-hidden
            className={cn(
              'pointer-events-none absolute inset-0 -z-10 bg-gradient-to-r',
              isAnyRegion
                ? 'from-purple-950/75 via-[#181326]/90 to-[#12121a]/95'
                : 'from-[var(--theme-accent)]/15 via-black/45 to-black/60',
            )}
          />
        )}
        <div className={cn('pointer-events-none absolute inset-y-0 left-0 w-1', barClass)} aria-hidden />

        {iconSrc && (
          <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-white/15 bg-black/50 p-1 shadow backdrop-blur-[2px]">
            <img src={iconSrc} alt="" className="h-full w-full object-contain drop-shadow-[0_1px_3px_rgba(0,0,0,0.9)]" draggable={false} />
          </div>
        )}

        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-center gap-1.5">
            <h3 className="truncate font-display text-sm font-bold tracking-wide text-white drop-shadow-[0_1px_3px_rgba(0,0,0,0.9)]">
              {t(title)}
            </h3>
            <span
              className={cn(
                'rounded-full border px-1.5 py-0.5 font-mono text-[10px] font-bold leading-none',
                isRegion
                  ? visual!.badge
                  : isAnyRegion
                    ? 'border-purple-400/45 bg-purple-500/25 text-purple-100'
                    : 'border-white/20 bg-black/45 text-mh-slate-200',
              )}
            >
              {area.items.length} {area.items.length === 1 ? 'quest' : 'quests'}
            </span>
            {canCombine && (
              <span className="rounded-full border border-[var(--theme-accent)]/60 bg-black/60 px-1.5 py-0.5 text-[10px] font-bold leading-none text-[var(--theme-accent)] backdrop-blur-[2px]">
                {huntsNeeded} {huntsNeeded === 1 ? 'hunt' : 'hunts'}
              </span>
            )}
          </div>
          <p className="text-[11px] font-medium text-mh-slate-300/90 drop-shadow-[0_1px_2px_rgba(0,0,0,0.9)]">{t(subtitle)}</p>
        </div>

        {area.items.length > 1 &&
          (confirming ? (
            <div className="flex items-center gap-1.5 rounded-lg bg-black/70 px-2 py-1 backdrop-blur-sm">
              <span className="text-[11px] text-mh-slate-200">{t('Clear all')}{' '}{area.items.length}?</span>
              <button
                type="button"
                onClick={() => {
                  setConfirming(false);
                  onDone(area.items.map((i) => i.uid));
                }}
                className="rounded-md bg-[var(--theme-accent)] px-2 py-0.5 text-[11px] font-bold text-[var(--theme-on-accent)]"
              >
                {t('Yes')}
              </button>
              <button
                type="button"
                onClick={() => setConfirming(false)}
                className="rounded-md border border-mh-slate-600 px-2 py-0.5 text-[11px] text-mh-slate-300 hover:text-white"
              >
                {t('Cancel')}
              </button>
            </div>
          ) : (
            <button
              type="button"
              onClick={() => setConfirming(true)}
              className="flex items-center gap-1 rounded-lg border border-white/25 bg-black/55 px-2 py-1 text-[11px] font-bold text-white backdrop-blur-[2px] transition-colors hover:border-[var(--theme-accent)] hover:bg-[var(--theme-accent)] hover:text-[var(--theme-on-accent)]"
            >
              <CheckCheck size={13} />{' '}{t('Complete area')}
            </button>
          ))}
      </div>

      {/* ── Any-region weapon overlap callout ── */}
      {piggybackQuests.length > 0 && (
        <div className="flex flex-wrap items-center gap-1.5 border-b border-purple-400/20 bg-purple-950/35 px-3 py-1.5 text-[11px] text-purple-100">
          <Sparkles size={13} className="shrink-0 text-purple-300" />
          <span className="font-semibold text-purple-200">{t('Can also clear here:')}</span>
          {piggybackQuests.map((pq) => (
            <span
              key={pq.uid}
              className="rounded-md border border-purple-400/35 bg-purple-500/20 px-1.5 py-0.5 text-[10px] font-semibold text-purple-100"
            >
              {t(targetName(pq))} · {t(pq.req.weapon)}
            </span>
          ))}
        </div>
      )}

      {/* ── Quests in this area ── */}
      <div className="flex flex-col gap-2 p-2.5">
        {area.items.map((it) => {
          const targets = it.req.mode === 'field' ? (targetsByUid.get(it.uid) ?? []) : [];
          return (
            <div key={it.uid} className="flex flex-col gap-1.5">
              <QuestRow
                item={it}
                isDuplicate={(dupCount.get(it.dupKey) ?? 0) > 1}
                flashing={flash === it.uid}
                difficulty={difficulty}
                areasByName={areasByName}
                hideRegionChip={isRegion || isFreeHunt}
                onDone={() => onDone([it.uid])}
              />
              {targets.length > 0 && <Targets targets={targets} className="pl-2" />}
            </div>
          );
        })}
      </div>
    </div>
  );
}

export function AreaView({ areas, targetsByUid, dupCount, flash, difficulty, areasByName, onDone }: {
  areas: AreaSection[];
  /** Field quests: monsters that clear them */
  targetsByUid: Map<string, MonsterLite[]>;
  dupCount: Map<string, number>;
  flash: string | null;
  difficulty: number;
  areasByName?: ReadonlyMap<string, AreaRecord>;
  onDone: (uids: string[]) => void;
}) {
  const anyRegionItems = useMemo(
    () => areas.find((a) => a.id === 'any')?.items ?? [],
    [areas],
  );

  return (
    <div className="grid grid-cols-1 gap-3 lg:grid-cols-2">
      {areas.map((a) => (
        <AreaCard
          key={a.id}
          area={a}
          anyRegionItems={anyRegionItems}
          targetsByUid={targetsByUid}
          dupCount={dupCount}
          flash={flash}
          difficulty={difficulty}
          areasByName={areasByName}
          onDone={onDone}
        />
      ))}
    </div>
  );
}
