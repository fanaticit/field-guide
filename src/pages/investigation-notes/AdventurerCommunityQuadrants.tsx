// ─────────────────────────────────────────────────────────────
// AdventurerCommunityQuadrants — "More insights" on the Adventurers page.
//
// Two quadrant charts, SSR and SR. Across: how many of that rarity a hunter
// owns. Up: their total insight levels across those adventurers (1-7 each).
// Every hunter who tracks adventurers is plotted anonymously: hunters in the
// same spot share one bubble, sized by how many there are. You're the star.
// The dashed lines are the community averages, which split the quadrants.
// Data: points from adventurer_community_stats(), counts only, no user ids.
// ─────────────────────────────────────────────────────────────
import { useMemo, useState } from 'react';
import { Users, X } from 'lucide-react';
import { ADVENTURER_RARITY_CONFIG } from '../../data/schemas/adventurer';
import type { AdventurerCommunityStats, CommunityPoint } from '../../hooks/useAdventurerCommunityStats';
import { cn } from '../../lib/utils';
import { useT } from '../../i18n/useT';

type Rarity = 'superior' | 'epic';

export interface QuadrantYou {
  owned: number;
  insight: number;
}

// Chart geometry (SVG units; the SVG scales to its container)
const W = 400;
const H = 290;
const M = { l: 44, r: 16, t: 16, b: 40 };
const PW = W - M.l - M.r;
const PH = H - M.t - M.b;

const QUADRANTS = {
  tr: 'Strong roster',
  br: 'Many, low insight',
  tl: 'Few, built up',
  bl: 'Starting out',
} as const;

function niceStep(range: number) {
  for (const s of [1, 2, 5, 10, 20, 25, 50]) if (range / s <= 6) return s;
  return 100;
}

const bubbleR = (users: number) => 4.5 + 2.4 * Math.sqrt(users);

/** Five-point star centred on (cx, cy). */
function starPath(cx: number, cy: number, r: number) {
  const pts: string[] = [];
  for (let i = 0; i < 10; i++) {
    const rad = i % 2 === 0 ? r : r * 0.45;
    const a = -Math.PI / 2 + (i * Math.PI) / 5;
    pts.push(`${(cx + rad * Math.cos(a)).toFixed(1)},${(cy + rad * Math.sin(a)).toFixed(1)}`);
  }
  return `M${pts.join('L')}Z`;
}

function quadrantOf(owned: number, insight: number, avgOwned: number, avgInsight: number): keyof typeof QUADRANTS {
  const right = owned > avgOwned;
  const top = insight > avgInsight;
  return top ? (right ? 'tr' : 'tl') : right ? 'br' : 'bl';
}

interface ChartProps {
  rarity: Rarity;
  total: number;
  points: CommunityPoint[];
  avgOwned: number;
  avgInsight: number;
  you: QuadrantYou | null;
  trackers: number;
}

function QuadrantChart({ rarity, total, points, avgOwned, avgInsight, you, trackers }: ChartProps) {
  const t = useT();
  const cfg = ADVENTURER_RARITY_CONFIG[rarity];
  const [hover, setHover] = useState<{ x: number; y: number; lines: string[] } | null>(null);

  const xMax = Math.max(1, total);
  const dataMaxY = Math.max(7, avgInsight * 1.6, you?.insight ?? 0, ...points.map((p) => p.insight));
  const yStep = niceStep(dataMaxY);
  const yMax = Math.ceil((dataMaxY * 1.1) / yStep) * yStep;

  // Half a step of padding on each side so bubbles at 0 or at the top don't sit on the axes
  const xMin = -0.5;
  const xHi = xMax + 0.5;
  const yMin = -yMax * 0.05;
  const sx = (v: number) => M.l + ((v - xMin) / (xHi - xMin)) * PW;
  const sy = (v: number) => M.t + PH - ((v - yMin) / (yMax - yMin)) * PH;

  const xTicks = Array.from({ length: xMax + 1 }, (_, i) => i).filter((v) => xMax <= 10 || v % 2 === 0 || v === xMax);
  const yTicks = Array.from({ length: Math.floor(yMax / yStep) + 1 }, (_, i) => i * yStep);

  // Big bubbles first so small ones stay visible on top
  const ordered = useMemo(() => [...points].sort((a, b) => b.users - a.users), [points]);
  const isYou = (p: CommunityPoint) => you != null && p.owned === you.owned && p.insight === you.insight;

  const youQuadrant = you ? quadrantOf(you.owned, you.insight, avgOwned, avgInsight) : null;
  const ax = sx(avgOwned);
  const ay = sy(avgInsight);

  const show = (x: number, y: number, lines: string[]) => setHover({ x, y, lines });
  const pointLines = (p: CommunityPoint) => [
    `${p.users} hunter${p.users === 1 ? '' : 's'}${isYou(p) ? ', including you' : ''}`,
    `${p.owned} of ${total} ${cfg.short} owned`,
    `${p.insight} insight level${p.insight === 1 ? '' : 's'} in total`,
  ];

  return (
    <figure className="space-y-2 rounded-xl border border-[var(--border-subtle)] bg-black/30 p-3">
      <figcaption className="space-y-0.5">
        <div className="flex items-baseline justify-between gap-2">
          <h4 className="font-display text-sm font-bold text-white">
            <span style={{ color: cfg.color }}>{t(cfg.short)}</span>{' '}{t('adventurers')}
          </h4>
          <span className="text-[10px] text-mh-slate-400">{trackers}{' '}{t('hunters')}</span>
        </div>
        <p className="text-[11px] leading-snug text-mh-slate-300">
          {you ? (
            <>
              {t('You:')}{' '}<span className="font-semibold text-white">{you.owned}</span>{' '}{t('of')}{' '}{total}{' '}{t('owned,')}{' '}
              <span className="font-semibold text-white">{you.insight}</span>{' '}{t('insight levels.')}{' '}
              {t('Average hunter:')}{' '}{t(avgOwned.toFixed(1))}{' '}{t('owned,')}{' '}{t(avgInsight.toFixed(1))}{' '}{t('levels.')}{' '}
              {youQuadrant && <span className="font-semibold text-white">{t(QUADRANTS[youQuadrant])}.</span>}
            </>
          ) : (
            <>
              {t('Average hunter:')}{' '}{t(avgOwned.toFixed(1))}{' '}{t('of')}{' '}{total}{' '}{t('owned,')}{' '}{t(avgInsight.toFixed(1))}{' '}{t('insight levels. Mark your recruits to see where you sit.')}
            </>
          )}
        </p>
      </figcaption>

      <div className="relative" onMouseLeave={() => setHover(null)}>
        <svg viewBox={`0 0 ${W} ${H}`} className="block h-auto w-full" role="img" aria-label={t('{short} owned against total insight levels for {trackers} hunters', { short: cfg.short, trackers })}>
          {/* Quadrant tint behind your quadrant */}
          {youQuadrant && (
            <rect
              x={youQuadrant.endsWith('r') ? ax : M.l}
              y={youQuadrant.startsWith('t') ? M.t : ay}
              width={youQuadrant.endsWith('r') ? M.l + PW - ax : ax - M.l}
              height={youQuadrant.startsWith('t') ? ay - M.t : M.t + PH - ay}
              fill="white"
              opacity={0.035}
            />
          )}

          {/* Grid + axes */}
          {yTicks.map((v) => (
            <g key={`y${v}`}>
              <line x1={M.l} x2={M.l + PW} y1={sy(v)} y2={sy(v)} stroke="white" strokeOpacity={0.06} />
              <text x={M.l - 7} y={sy(v)} dy="0.32em" textAnchor="end" className="fill-mh-slate-400 text-[10px]">
                {v}
              </text>
            </g>
          ))}
          {xTicks.map((v) => (
            <text key={`x${v}`} x={sx(v)} y={M.t + PH + 15} textAnchor="middle" className="fill-mh-slate-400 text-[10px]">
              {v}
            </text>
          ))}
          <line x1={M.l} x2={M.l} y1={M.t} y2={M.t + PH} stroke="white" strokeOpacity={0.25} />
          <line x1={M.l} x2={M.l + PW} y1={M.t + PH} y2={M.t + PH} stroke="white" strokeOpacity={0.25} />
          <text x={M.l + PW / 2} y={H - 6} textAnchor="middle" className="fill-mh-slate-300 text-[10px] font-semibold">
            {t(cfg.short)}{' '}{t('owned (of')}{' '}{total})
          </text>
          <text
            transform={`translate(11 ${M.t + PH / 2}) rotate(-90)`}
            textAnchor="middle"
            className="fill-mh-slate-300 text-[10px] font-semibold"
          >
            {t('Total insight levels')}
          </text>

          {/* Community averages: the quadrant split */}
          <line x1={ax} x2={ax} y1={M.t} y2={M.t + PH} stroke="white" strokeOpacity={0.35} strokeDasharray="4 4" />
          <line x1={M.l} x2={M.l + PW} y1={ay} y2={ay} stroke="white" strokeOpacity={0.35} strokeDasharray="4 4" />
          <text x={ax + 4} y={M.t + PH - 5} className="fill-mh-slate-400 text-[9px]">{t('avg')}{' '}{t(avgOwned.toFixed(1))}</text>
          <text x={M.l + 4} y={ay - 4} className="fill-mh-slate-400 text-[9px]">{t('avg')}{' '}{t(avgInsight.toFixed(1))}</text>

          {/* Quadrant names, faint, in the outer corners; one is left out when a bubble covers it */}
          {(
            [
              { k: 'tl', x: M.l + 5, y: M.t + 11, anchor: 'start' },
              { k: 'tr', x: M.l + PW - 4, y: M.t + 11, anchor: 'end' },
              { k: 'bl', x: M.l + 5, y: M.t + PH - 6, anchor: 'start' },
              { k: 'br', x: M.l + PW - 4, y: M.t + PH - 6, anchor: 'end' },
            ] as const
          ).map(({ k, x, y, anchor }) => {
            const w = QUADRANTS[k].length * 6.4;
            const x0 = anchor === 'start' ? x : x - w;
            const covered = [...points, ...(you ? [{ ...you, users: 1 }] : [])].some((p) => {
              const r = bubbleR(p.users) + 2;
              const cx = sx(p.owned);
              const cy = sy(p.insight);
              return cx + r > x0 && cx - r < x0 + w && cy + r > y - 9 && cy - r < y + 2;
            });
            return covered ? null : (
              <text key={k} x={x} y={y} textAnchor={anchor} className="fill-mh-slate-500/70 text-[9px] uppercase tracking-wider">
                {t(QUADRANTS[k])}
              </text>
            );
          })}

          {/* Hunters */}
          {ordered.map((p) => {
            const cx = sx(p.owned);
            const cy = sy(p.insight);
            const r = bubbleR(p.users);
            const lines = pointLines(p);
            return (
              <g
                key={`${p.owned}-${p.insight}`}
                tabIndex={0}
                className="cursor-default outline-none"
                onMouseEnter={() => show(cx, cy - r, lines)}
                onFocus={() => show(cx, cy - r, lines)}
                onBlur={() => setHover(null)}
              >
                <circle cx={cx} cy={cy} r={r + 6} fill="transparent" />
                <circle cx={cx} cy={cy} r={r} fill={cfg.color} fillOpacity={0.6} stroke="#0E0F14" strokeWidth={2} />
                {p.users > 1 && r >= 9 && (
                  <text x={cx} y={cy} dy="0.33em" textAnchor="middle" className="pointer-events-none fill-slate-950 text-[9px] font-black">
                    {p.users}
                  </text>
                )}
              </g>
            );
          })}

          {/* You */}
          {you && (() => {
            const cx = sx(you.owned);
            const cy = sy(you.insight);
            const labelLeft = cx > M.l + PW - 40;
            const labelBelow = cy < M.t + 24;
            const lines = [
              'You',
              `${you.owned} of ${total} ${cfg.short} owned`,
              `${you.insight} insight levels in total`,
            ];
            return (
              <g
                tabIndex={0}
                className="outline-none"
                onMouseEnter={() => show(cx, cy - 10, lines)}
                onFocus={() => show(cx, cy - 10, lines)}
                onBlur={() => setHover(null)}
              >
                <circle cx={cx} cy={cy} r={16} fill="transparent" />
                <path d={starPath(cx, cy, 9)} fill="#F8FAFC" stroke="#0E0F14" strokeWidth={2} strokeLinejoin="round" />
                <text
                  x={labelBelow ? cx : labelLeft ? cx - 13 : cx + 13}
                  y={labelBelow ? cy + 21 : cy}
                  dy="0.33em"
                  textAnchor={labelBelow ? (labelLeft ? 'end' : 'middle') : labelLeft ? 'end' : 'start'}
                  className="pointer-events-none fill-white text-[11px] font-bold"
                  style={{ paintOrder: 'stroke', stroke: '#0E0F14', strokeWidth: 3 }}
                >
                  {t('You')}
                </text>
              </g>
            );
          })()}
        </svg>

        {hover && (
          <div
            className="pointer-events-none absolute z-10 -translate-x-1/2 -translate-y-full whitespace-nowrap rounded-lg border border-white/15 bg-mh-slate-950/95 px-2.5 py-1.5 text-[11px] leading-snug shadow-xl"
            style={{ left: `${(100 * hover.x) / W}%`, top: `calc(${(100 * hover.y) / H}% - 6px)` }}
          >
            <div className="font-semibold text-white">{t(hover.lines[0])}</div>
            {hover.lines.slice(1).map((l) => (
              <div key={l} className="text-mh-slate-300">{t(l)}</div>
            ))}
          </div>
        )}
      </div>

      {/* Legend */}
      <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-[10px] text-mh-slate-400">
        <span className="flex items-center gap-1.5">
          <span className="inline-block h-2.5 w-2.5 rounded-full" style={{ background: cfg.color, opacity: 0.8 }} />
          {t('Other hunters (bigger = more hunters)')}
        </span>
        <span className="flex items-center gap-1.5">
          <svg viewBox="0 0 20 20" className="h-3 w-3"><path d={starPath(10, 10, 9)} fill="#F8FAFC" /></svg>
          {t('You')}
        </span>
        <span className="flex items-center gap-1.5">
          <span className="inline-block w-4 border-t border-dashed border-white/50" />
          {t('Average')}
        </span>
      </div>

      <details className="text-[11px] text-mh-slate-300">
        <summary className="cursor-pointer text-[10px] font-semibold text-mh-slate-400 hover:text-white">{t('Show as table')}</summary>
        <table className="mt-1.5 w-full text-left">
          <thead className="text-[10px] uppercase tracking-wider text-mh-slate-500">
            <tr>
              <th className="py-1 font-semibold">{t(cfg.short)}{' '}{t('owned')}</th>
              <th className="py-1 font-semibold">{t('Insight levels')}</th>
              <th className="py-1 text-right font-semibold">{t('Hunters')}</th>
            </tr>
          </thead>
          <tbody>
            {points.map((p) => (
              <tr key={`${p.owned}-${p.insight}`} className={cn('border-t border-white/5', isYou(p) && 'font-semibold text-white')}>
                <td className="py-0.5">{p.owned}</td>
                <td className="py-0.5">{p.insight}</td>
                <td className="py-0.5 text-right">{p.users}{isYou(p) ? t(' (incl. you)') : ''}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </details>
    </figure>
  );
}

interface Props {
  stats: AdventurerCommunityStats;
  /** Your position per rarity; null when you haven't marked any recruits. */
  you: Record<Rarity, QuadrantYou> | null;
  onClose: () => void;
}

export default function AdventurerCommunityQuadrants({ stats, you, onClose }: Props) {
  const t = useT();
  const hasPoints = stats.points.superior.length > 0 || stats.points.epic.length > 0;
  const charts: { rarity: Rarity; total: number; avgOwned: number | null; avgInsight: number | null }[] = [
    { rarity: 'superior', total: stats.ssrTotal, avgOwned: stats.avgSsr, avgInsight: stats.avgSsrInsight },
    { rarity: 'epic', total: stats.srTotal, avgOwned: stats.avgSr, avgInsight: stats.avgSrInsight },
  ];

  return (
    <section data-testid="adventurer-community-insights" className="space-y-3 rounded-2xl border border-[var(--border-subtle)] bg-mh-slate-950/70 p-4">
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <h3 className="flex items-center gap-1.5 font-display text-sm font-bold text-white">
            <Users size={14} className="text-[var(--theme-accent)]" />{' '}{t('Where you sit among')}{' '}{stats.trackers}{' '}{t('hunters')}
          </h3>
          <p className="mt-0.5 text-[11px] leading-snug text-mh-slate-400">
            {t('Every hunter who tracks adventurers, shown anonymously. Across: how many you own. Up: your insight levels added together (1 to 7 per adventurer). The dashed lines are the averages; the free Fated Adventurer isn\'t counted.')}
          </p>
        </div>
        <button
          type="button"
          onClick={onClose}
          title={t('Hide insights')}
          className="shrink-0 rounded-lg border border-white/10 bg-white/5 p-1.5 text-mh-slate-400 hover:text-white"
        >
          <X size={14} />
        </button>
      </div>

      {!hasPoints ? (
        <p className="rounded-lg border border-white/10 bg-black/30 p-3 text-xs text-mh-slate-400">
          {t('These charts aren\'t available yet. Check back soon.')}
        </p>
      ) : (
        <div className="grid gap-3 md:grid-cols-2">
          {charts.map((c) => (
            <QuadrantChart
              key={c.rarity}
              rarity={c.rarity}
              total={c.total}
              points={stats.points[c.rarity]}
              avgOwned={c.avgOwned ?? 0}
              avgInsight={c.avgInsight ?? 0}
              you={you ? you[c.rarity] : null}
              trackers={stats.trackers}
            />
          ))}
        </div>
      )}
    </section>
  );
}
