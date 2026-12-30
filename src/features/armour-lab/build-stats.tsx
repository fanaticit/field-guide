// ─────────────────────────────────────────────────────────────
// "What you get" — the build's stat totals on the armour page.
// A tile shows the always-on total; "~ up to" marks extra that needs a
// condition. Tapping a tile opens the breakdown: which skills add up to
// it, and when each conditional part works.
// ─────────────────────────────────────────────────────────────
import { useCallback, useMemo, useState } from 'react';
import { Sparkles, X, type LucideIcon } from 'lucide-react';
import { ELEMENT_ICON_SRC } from '../../components/ElementIcon';
import { cn } from '../../lib/utils';
import { useSkillEffects } from '../../hooks/useSkillEffects';
import type { BuildResult, LabData } from './logic';
import { buildStats, diffStats, formatStat, indexEffects, type StatId, type StatTotal } from './stats';
import { Modal } from './ui';
import { useT } from '../../i18n/useT';

// In-game icons; element stats use that element's icon. A Lucide icon only if a new stat has none yet.
const UI = '/img/ui/';
const ICON_SRC: Partial<Record<StatId, string>> = {
  affinity: `${UI}EntryIcon_HeartRate.png`,
  damage: `${UI}AttributeIcon_Attack.png`,
  critDamage: `${UI}AttributeIcon_Heart.png`,
  damageTaken: `${UI}AttributeIcon_DamageReduction.png`,
  elemCrit: `${UI}EntryIcon_ElementalDamage.png`,
  allElement: `${UI}EntryIcon_IncreaseDamage.png`,
  elemAttack: `${UI}EntryIcon_IncreaseDamage.png`,
  health: `${UI}AttributeIcon_Brawn.png`,
  healthPct: `${UI}AttributeIcon_Brawn.png`,
  defence: `${UI}AttributeIcon_DefenseBonus.png`,
  defencePct: `${UI}AttributeIcon_DefenseBonus.png`,
  fire: ELEMENT_ICON_SRC.fire,
  water: ELEMENT_ICON_SRC.water,
  thunder: ELEMENT_ICON_SRC.thunder,
  ice: ELEMENT_ICON_SRC.ice,
  dragon: ELEMENT_ICON_SRC.dragon,
  fireAttack: ELEMENT_ICON_SRC.fire,
  waterAttack: ELEMENT_ICON_SRC.water,
  thunderAttack: ELEMENT_ICON_SRC.thunder,
  iceAttack: ELEMENT_ICON_SRC.ice,
  dragonAttack: ELEMENT_ICON_SRC.dragon,
};
const FALLBACK: Partial<Record<StatId, LucideIcon>> = {};

/**
 * `size` is how big the icon is drawn; `box` is how much room it takes in the
 * layout (the old icon size). The difference hangs over the padding, so a
 * bigger icon doesn't make tiles or chips any bigger.
 */
export function StatIcon({ id, size = 28, box = size, className }: { id: StatId; size?: number; box?: number; className?: string }) {
  const src = ICON_SRC[id];
  const overhang = -(size - box) / 2;
  if (src) {
    return (
      <img
        src={src}
        alt=""
        width={size}
        height={size}
        className={cn('pointer-events-none shrink-0 object-contain', className)}
        style={{ width: size, height: size, margin: overhang }}
      />
    );
  }
  const Icon = FALLBACK[id] ?? Sparkles;
  return <Icon size={size - 1} className={cn('shrink-0 text-mh-gold-400', className)} />;
}

export function BuildStats({ data, result, pieceDefence }: { data: LabData; result: BuildResult; pieceDefence: number }) {
  const tx = useT();
  const { data: rows = [] } = useSkillEffects();
  const effects = useMemo(() => indexEffects(rows), [rows]);
  const stats = useMemo(() => buildStats(data, result, effects), [data, result, effects]);
  const [open, setOpen] = useState<StatId | null>(null);
  if (stats.length === 0) return null;

  return (
    <section data-testid="build-stats">
      <h3 className="mb-1 flex items-center justify-between text-[11px] font-bold uppercase tracking-wider text-mh-slate-400">
        {tx('What you get')}
        <span className="font-normal normal-case tracking-normal text-mh-slate-500">
          <span className="font-mono text-mh-gold-300">~</span>{' '}{tx('= more when conditions are met')}
        </span>
      </h3>
      <div className="grid grid-cols-2 gap-1.5">
        {stats.map((t) => (
          <StatTile key={t.def.id} total={t} onClick={() => setOpen(t.def.id)} />
        ))}
      </div>
      {open && <StatBreakdown stats={stats} first={open} pieceDefence={pieceDefence} onClose={() => setOpen(null)} />}
    </section>
  );
}

function StatTile({ total, onClick }: { total: StatTotal; onClick: () => void }) {
  const tx = useT();
  const { def, always, upTo } = total;
  const extra = upTo !== always;
  return (
    <button
      type="button"
      onClick={onClick}
      data-stat={def.id}
      data-always={always}
      data-upto={upTo}
      title={extra ? tx('{value} always, up to {value2} — tap to see how', { value: formatStat(def, always), value2: formatStat(def, upTo) }) : tx('Tap to see how')}
      className="flex items-center gap-1.5 rounded-lg border border-mh-slate-800 bg-mh-slate-950/50 px-2 py-1.5 text-left hover:border-mh-gold-400/60"
    >
      <StatIcon id={def.id} size={32} box={16} />
      <span className="min-w-0 flex-1 truncate text-[11px] text-mh-slate-300">{tx(def.label)}</span>
      <span className="whitespace-nowrap font-mono text-xs font-bold text-mh-slate-100">
        {always !== 0 ? tx(formatStat(def, always)) : <span className="text-mh-slate-500">0</span>}
        {extra && <span className="ml-1 text-mh-gold-300">~{tx(formatStat(def, upTo))}</span>}
      </span>
    </button>
  );
}

function StatBreakdown({ stats, first, pieceDefence, onClose }: {
  stats: StatTotal[];
  first: StatId;
  pieceDefence: number;
  onClose: () => void;
}) {
  const tx = useT();
  // The tapped stat first, then the rest
  const ordered = [...stats].sort((a, b) => Number(b.def.id === first) - Number(a.def.id === first));
  return (
    <Modal onClose={onClose}>
      <div className="flex items-center justify-between border-b border-mh-slate-800 px-4 py-3">
        <h2 className="font-display font-bold text-white">{tx('What your build gives')}</h2>
        <button type="button" onClick={onClose} className="rounded-lg p-1 text-mh-slate-400 hover:text-white" aria-label={tx('Close')}>
          <X size={20} />
        </button>
      </div>
      <div className="max-h-[75vh] space-y-3 overflow-y-auto p-4">
        <p className="text-[11px] text-mh-slate-400">
          <b className="text-mh-slate-200">{tx('Always')}</b>{' '}{tx('parts are on all the time.')}{' '}<b className="text-mh-gold-300">{tx('~ When active')}</b>{' '}{tx('parts need the condition shown — the “up to” total is the best case, with every condition met at once.')}
        </p>
        {ordered.map((t) => (
          <StatSection key={t.def.id} total={t} highlight={t.def.id === first} pieceDefence={t.def.id === 'defence' ? pieceDefence : null} />
        ))}
      </div>
    </Modal>
  );
}

function StatSection({ total, highlight, pieceDefence }: { total: StatTotal; highlight: boolean; pieceDefence: number | null }) {
  const tx = useT();
  const { def, always, upTo, parts } = total;
  const steady = parts.filter((p) => p.alwaysOn);
  const conditional = parts.filter((p) => !p.alwaysOn);
  return (
    <section className={cn('rounded-xl border p-3', highlight ? 'border-mh-gold-400/60 bg-mh-gold-500/5' : 'border-mh-slate-800')}>
      <header className="mb-1.5 flex flex-wrap items-baseline gap-x-2">
        <StatIcon id={def.id} size={36} box={18} className="self-center" />
        <h3 className="text-sm font-bold text-white">{tx(def.label)}</h3>
        <span className="font-mono text-sm font-bold text-mh-slate-100">{tx(formatStat(def, always))}</span>
        {upTo !== always && <span className="font-mono text-sm font-bold text-mh-gold-300">{tx('~ up to')}{' '}{tx(formatStat(def, upTo))}</span>}
      </header>
      {def.hint && <p className="mb-1.5 text-[11px] text-mh-slate-500">{tx(def.hint)}</p>}
      {pieceDefence !== null && (
        <p className="mb-1.5 text-[11px] text-mh-slate-400">
          {tx('Armour pieces')}{' '}<b className="font-mono text-mh-slate-200">{pieceDefence}</b>{' '}{tx('+ skills')}{' '}<b className="font-mono text-mh-slate-200">{always}</b> ={' '}
          <b className="font-mono text-white">{pieceDefence + always}</b>{' '}{tx('defence')}
          {upTo !== always && <span className="text-mh-gold-300">{' '}{tx('(up to')}{' '}{pieceDefence + upTo})</span>}
        </p>
      )}
      {steady.length > 0 && (
        <ul className="space-y-0.5">
          {steady.map((p, i) => (
            <li key={`a${i}`} className="flex items-baseline gap-2 text-[11px]">
              <span className="w-12 shrink-0 font-mono font-bold text-mh-slate-100">{tx(formatStat(def, p.value))}</span>
              <span className="text-mh-slate-200">
                {tx(p.skillName)} <span className="text-mh-slate-500">{tx('Lv')}{p.level}</span>
              </span>
              <span className="ml-auto text-[10px] uppercase tracking-wider text-mh-slate-500">{tx('Always')}</span>
            </li>
          ))}
        </ul>
      )}
      {conditional.length > 0 && (
        <ul className={cn('space-y-1', steady.length > 0 && 'mt-1.5 border-t border-mh-slate-800 pt-1.5')}>
          {conditional.map((p, i) => (
            <li key={`c${i}`} className="flex items-baseline gap-2 text-[11px]">
              <span className="w-12 shrink-0 font-mono font-bold text-mh-gold-300">~{tx(formatStat(def, p.value))}</span>
              <span className="min-w-0">
                <span className="text-mh-slate-200">
                  {tx(p.skillName)} <span className="text-mh-slate-500">{tx('Lv')}{p.level}</span>
                </span>
                <span className="block text-mh-slate-400">
                  {tx(p.condition ?? tx('When active'))}
                  {p.durationS && !(p.condition ?? '').includes(`${p.durationS}s`) ? tx(' · lasts {durationS}s', { durationS: p.durationS }) : ''}
                </span>
              </span>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}

/** A function that works out a build's stat totals (empty until skill_effects loads). */
export function useStatsCalculator(data: LabData | null) {
  const { data: rows = [] } = useSkillEffects();
  const effects = useMemo(() => indexEffects(rows), [rows]);
  return useCallback((result: BuildResult): StatTotal[] => (data ? buildStats(data, result, effects) : []), [data, effects]);
}

/** Stat gains and losses from build A to build B, as small coloured chips */
export function StatDiff({ from, to, className }: { from: StatTotal[]; to: StatTotal[]; className?: string }) {
  const tx = useT();
  const deltas = diffStats(from, to);
  if (deltas.length === 0) return <p className={cn('text-[11px] text-mh-slate-500', className)}>{tx('Same stats.')}</p>;
  return (
    <div className={cn('flex flex-wrap gap-1', className)}>
      {deltas.map(({ def, always, upTo }) => {
        const better = (always || upTo) > 0;
        return (
          <span
            key={def.id}
            title={always !== 0 ? `Always ${formatStat(def, always)}${upTo !== always ? `, best case ${formatStat(def, upTo)}` : ''}` : tx('Only when conditions are met: {value}', { value: formatStat(def, upTo) })}
            className={cn(
              'inline-flex items-center gap-1 rounded-md border px-1.5 py-0.5 text-[10px] font-semibold',
              better ? 'border-emerald-500/40 bg-emerald-500/10 text-emerald-200' : 'border-rose-500/40 bg-rose-500/10 text-rose-200',
            )}
          >
            <StatIcon id={def.id} size={24} box={12} />
            {tx(def.label)}
            <span className="font-mono">
              {always !== 0 && tx(formatStat(def, always))}
              {upTo !== always && <span className="text-mh-gold-300">{always !== 0 ? ' ' : ''}~{tx(formatStat(def, upTo))}</span>}
            </span>
          </span>
        );
      })}
    </div>
  );
}

/**
 * The build's two biggest stats as icon + number, for the build card's
 * header (no labels; the tooltip names them). Uses the best-case total and
 * marks it with "~" when part of it needs a condition. Defence is shown
 * separately, so it is left out here.
 */
export function TopStats({ data, result }: { data: LabData; result: BuildResult }) {
  const tx = useT();
  const statsOf = useStatsCalculator(data);
  const top = useMemo(
    () =>
      statsOf(result)
        .filter((t) => t.def.id !== 'defence' && t.def.id !== 'defencePct' && t.upTo > 0)
        .sort((a, b) => b.upTo - a.upTo)
        .slice(0, 2),
    [statsOf, result],
  );
  return (
    <>
      {top.map((t) => {
        const extra = t.upTo !== t.always;
        return (
          <span
            key={t.def.id}
            className="flex items-center gap-1 font-mono text-sm font-bold text-mh-slate-200"
            title={`${t.def.label}: ${formatStat(t.def, t.always)} always${extra ? `, up to ${formatStat(t.def, t.upTo)} when conditions are met` : ''}`}
          >
            <StatIcon id={t.def.id} size={24} box={13} />
            {extra && <span className="text-mh-gold-300">~</span>}
            {tx(formatStat(t.def, t.upTo))}
          </span>
        );
      })}
    </>
  );
}
