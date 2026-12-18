// ─────────────────────────────────────────────────────────────
// VisageBuildRow — Compact horizontal list row for Visage Sets Directory
// Supports Personal sets (Edit, Share copy to Community, Delete) and
// Community sets (Upvote, Copy to My Sets, View).
// ─────────────────────────────────────────────────────────────
import {
  Star,
  Trash2,
  ExternalLink,
  CheckCircle2,
  AlertCircle,
  User,
  Calendar,
  Layers,
  Globe,
  Lock,
  Share2,
  CopyPlus,
  Loader2,
} from 'lucide-react';
import {
  type VisageBuildRow as TVisageBuildRow,
  type VisageLoadout,
  type Buildability,
  type ActiveSetBonus,
  VISAGE_BUILD_SLOTS,
  VISAGE_POINT_CAP,
} from '../../lib/visageBuild';
import { getInkConfig, DEFAULT_VISAGE_RARITY } from '../../data/schemas/visage';
import VisageIcon from '../visage/VisageIcon';
import { InkIconComponent } from '../../pages/investigation-notes/VisageCard';
import { cn } from '../../lib/utils';
import UpvoteButton from './UpvoteButton';
import RankBadge from './RankBadge';

interface Props {
  row: TVisageBuildRow;
  loadout: VisageLoadout;
  buildability: Buildability;
  activeBonuses: ActiveSetBonus[];
  duplicateIds: string[];
  missingKeys: Set<string>;
  isFavorite: boolean;
  isAuthor: boolean;
  isSignedIn: boolean;
  fromPlanner?: boolean;
  sharedCommunityCount?: number;
  isCopying?: boolean;
  onToggleFavorite: () => void;
  /** Position in the community ranking (null when the build has no upvotes yet) */
  rank: number | null;
  hasVoted: boolean;
  voteDisabledReason: string | null;
  onToggleVote: () => void;
  onOpenInBuilder: () => void;
  onLoadToPlanner: () => void;
  onShareToCommunity?: () => void;
  onCopyToPersonal?: () => void;
  onDelete: () => void;
}

export default function VisageBuildRow({
  row,
  loadout,
  buildability,
  activeBonuses,
  duplicateIds,
  missingKeys,
  isFavorite,
  isAuthor,
  isSignedIn,
  fromPlanner = false,
  sharedCommunityCount = 0,
  isCopying = false,
  onToggleFavorite,
  rank,
  hasVoted,
  voteDisabledReason,
  onToggleVote,
  onOpenInBuilder,
  onLoadToPlanner,
  onShareToCommunity,
  onCopyToPersonal,
  onDelete,
}: Props) {
  const isCommunity = row.is_published;
  const dateStr = new Date(row.created_at).toLocaleDateString(undefined, {
    month: 'short',
    day: 'numeric',
  });

  return (
    <div
      onClick={onOpenInBuilder}
      className="mho-panel mho-panel-interactive flex flex-col md:flex-row md:items-center justify-between gap-3 p-3 sm:px-4 sm:py-3 group cursor-pointer"
    >
      {/* ── Left: Favorite Star, Title, Scope Badge, Author & Description ── */}
      <div className="flex items-start gap-2.5 min-w-0 md:w-1/3">
        {/* Favorite Star Button */}
        <button
          type="button"
          onClick={(e) => {
            e.stopPropagation();
            onToggleFavorite();
          }}
          title={isFavorite ? 'Remove from favorites' : 'Add to favorites'}
          className={cn(
            'p-1.5 -ml-1 rounded-lg transition-colors shrink-0',
            isFavorite
              ? 'text-[#FFD700] hover:text-white'
              : 'text-[var(--text-secondary)] hover:text-[#FFD700] hover:bg-white/10',
          )}
        >
          <Star size={16} className={cn(isFavorite && 'fill-[#FFD700]')} />
        </button>

        {isCommunity && (
          <UpvoteButton count={row.upvotes} voted={hasVoted} disabledReason={voteDisabledReason} onClick={onToggleVote} />
        )}

        <div className="min-w-0 space-y-1">
          <div className="flex items-center gap-1.5 flex-wrap">
            {isCommunity && rank !== null && <RankBadge rank={rank} />}
            <h3
              onClick={onOpenInBuilder}
              className="font-display text-sm sm:text-base font-bold text-white hover:text-[#FFD700] cursor-pointer transition-colors truncate"
              title={row.title}
            >
              {row.title}
            </h3>
            {isCommunity ? (
              <span className="inline-flex items-center gap-1 shrink-0 text-amber-300 text-[10px] font-bold px-1.5 py-0.5 rounded bg-amber-500/15 border border-amber-500/35">
                <Globe size={9} />
                Community
              </span>
            ) : (
              <span className="inline-flex items-center gap-1 shrink-0 text-sky-300 text-[10px] font-bold px-1.5 py-0.5 rounded bg-sky-500/15 border border-sky-500/35">
                <Lock size={9} />
                Personal
              </span>
            )}
            {!isCommunity && sharedCommunityCount > 0 && (
              <span
                className="inline-flex items-center gap-1 shrink-0 text-emerald-300 text-[9px] font-bold px-1.5 py-0.5 rounded bg-emerald-500/10 border border-emerald-500/30"
                title="A separate copy of this set has been shared to the Community Collection"
              >
                <Globe size={9} />
                Shared copy
              </span>
            )}
          </div>

          <div className="flex items-center gap-2 text-[11px] text-mh-slate-500">
            <span className="flex items-center gap-1 truncate">
              <User size={11} />
              <span className="truncate text-mh-slate-400">
                {row.author?.username || (isAuthor ? 'You' : 'Hunter')}
              </span>
            </span>
            <span>&bull;</span>
            <span className="flex items-center gap-1 shrink-0">
              <Calendar size={11} />
              <span>{dateStr}</span>
            </span>
            {duplicateIds.length > 0 && (
              <>
                <span>&bull;</span>
                <span className="text-amber-400 text-[10px]" title="Duplicate cards equipped">
                  ⚠ Dupes
                </span>
              </>
            )}
          </div>

          {row.description && (
            <p className="text-[11px] text-mh-slate-400 line-clamp-1 italic">{row.description}</p>
          )}
        </div>
      </div>

      {/* ── Middle: 5 Cards Mini Strip & Set Bonuses ── */}
      <div className="flex flex-col sm:flex-row items-start sm:items-center gap-3 shrink-0">
        {/* 5 Cards Mini Strip */}
        <div className="flex items-center gap-1 shrink-0">
          {VISAGE_BUILD_SLOTS.map((slot) => {
            const { visage, ink } = loadout[slot];
            const isCore = slot === 'core';
            const cfg = getInkConfig(ink);
            const isMissing = visage && ink && missingKeys.has(`${visage.id}:${ink}`);

            return (
              <div
                key={slot}
                title={
                  visage
                    ? `${visage.name}${ink ? ` · ${cfg.shortName}` : ''}${isMissing ? ' (not owned)' : ''}`
                    : 'Empty'
                }
                className={cn(
                  'relative w-8 h-10 sm:w-9 sm:h-11 rounded border bg-mh-slate-800 flex items-center justify-center overflow-hidden shrink-0',
                  isCore ? 'border-rarity-5/80 ring-1 ring-rarity-5/30' : 'border-mh-slate-700',
                  isMissing && 'opacity-50',
                )}
              >
                {visage ? (
                  <VisageIcon visage={visage} rarity={DEFAULT_VISAGE_RARITY} />
                ) : (
                  <span className="text-mh-slate-600 text-xs">—</span>
                )}

                {/* Ink Dot */}
                {visage && ink && (
                  <div className="absolute bottom-0 right-0 w-4 h-4 flex items-center justify-center drop-shadow-[0_1px_2px_rgba(0,0,0,0.9)]">
                    <InkIconComponent iconName={cfg.iconName} size={9} />
                  </div>
                )}

                {isMissing && (
                  <div className="absolute inset-0 flex items-center justify-center bg-black/40">
                    <img
                      src="/img/ui/lock.png"
                      alt="Not owned"
                      className="w-3.5 h-3.5 object-contain drop-shadow"
                    />
                  </div>
                )}
              </div>
            );
          })}
        </div>

        {/* Set Bonuses Badges */}
        <div className="flex flex-wrap items-center gap-1 max-w-[200px]">
          {activeBonuses.length > 0 ? (
            activeBonuses.map((b) => {
              const cfg = getInkConfig(b.ink);
              const activeTier = b.achieved[b.achieved.length - 1];
              return (
                <span
                  key={b.ink}
                  className={cn(
                    'flex items-center gap-1 px-1.5 py-0.5 rounded text-[10px] font-bold border',
                    cfg.bg,
                    cfg.border,
                    cfg.text,
                  )}
                  title={`${b.name} (${b.count} cards)${activeTier ? ` - ${activeTier.pieces}pc effect` : ''}`}
                >
                  <InkIconComponent iconName={cfg.iconName} size={9} />
                  <span>{cfg.shortName}</span>
                  <span className="opacity-70 font-mono">({b.count})</span>
                </span>
              );
            })
          ) : (
            <span className="text-[10px] text-mh-slate-500 italic">No set bonus</span>
          )}
        </div>
      </div>

      {/* ── Right: Points, Buildability & Action Buttons ── */}
      <div className="flex items-center justify-between sm:justify-end gap-3 shrink-0 pt-2 md:pt-0 border-t md:border-t-0 border-white/10">
        {/* Points & Buildability */}
        <div className="flex sm:flex-col items-center sm:items-end gap-2 sm:gap-0.5">
          <span className="text-[11px] font-bold text-mh-slate-300">
            {row.total_points} / {VISAGE_POINT_CAP} pts
          </span>

          <div>
            {isSignedIn ? (
              buildability.buildable ? (
                <span className="flex items-center gap-1 text-[11px] font-bold text-emerald-400">
                  <CheckCircle2 size={12} />
                  <span>Buildable</span>
                </span>
              ) : (
                <span
                  className="flex items-center gap-1 text-[11px] font-semibold text-amber-400"
                  title={`Missing: ${buildability.missing.map((m) => `${m.visage.name} (${getInkConfig(m.ink).shortName})`).join(', ')}`}
                >
                  <AlertCircle size={11} className="shrink-0" />
                  <span>Missing {buildability.missing.length}</span>
                </span>
              )
            ) : (
              <span className="text-[10px] text-mh-slate-500">Sign in to check</span>
            )}
          </div>
        </div>

        {/* Action Buttons */}
        <div className="flex flex-wrap items-center gap-1.5">
          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              onLoadToPlanner();
            }}
            title="Send this set to the Build Planner"
            className={cn(
              'flex h-7 items-center gap-1.5 whitespace-nowrap rounded-lg px-2.5 text-xs font-bold transition-all shadow-sm cursor-pointer',
              fromPlanner
                ? 'bg-mh-gold-500 border border-mh-gold-400 text-slate-950 hover:bg-mh-gold-400'
                : 'bg-amber-500/20 border border-amber-500/40 text-amber-300 hover:bg-amber-500/30 hover:border-amber-400 hover:text-amber-200',
            )}
          >
            <Layers size={12} className={fromPlanner ? 'text-slate-950' : 'text-amber-400'} />
            <span>{fromPlanner ? 'Use in Planner' : 'Send to Planner'}</span>
          </button>

          {/* Personal Set: Share copy to Community */}
          {!isCommunity && isAuthor && onShareToCommunity && (
            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                onShareToCommunity();
              }}
              title="Share a separate copy of this set to the Community Collection"
              className="flex h-7 items-center gap-1 whitespace-nowrap rounded-lg bg-sky-500/15 border border-sky-400/40 px-2 text-xs font-bold text-sky-200 hover:bg-sky-500/25 hover:text-white transition-all cursor-pointer"
            >
              <Share2 size={12} />
              <span>Share</span>
            </button>
          )}

          {/* Community Set: Copy to My Sets */}
          {isCommunity && onCopyToPersonal && (
            <button
              type="button"
              disabled={isCopying}
              onClick={(e) => {
                e.stopPropagation();
                onCopyToPersonal();
              }}
              title="Copy this community set into your personal Visage Sets"
              className="flex h-7 items-center gap-1 whitespace-nowrap rounded-lg bg-emerald-500/15 border border-emerald-400/40 px-2 text-xs font-bold text-emerald-200 hover:bg-emerald-500/25 hover:text-white transition-all disabled:opacity-50 cursor-pointer"
            >
              {isCopying ? <Loader2 size={12} className="animate-spin" /> : <CopyPlus size={12} />}
              <span>Copy to My Sets</span>
            </button>
          )}

          {isAuthor && (
            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                onDelete();
              }}
              title={isCommunity ? 'Delete community set' : 'Delete personal set'}
              className="flex h-7 w-7 items-center justify-center rounded-lg border border-[var(--border-subtle)] bg-black/30 text-rose-400 hover:text-rose-300 hover:border-rose-500/40 transition-colors cursor-pointer"
            >
              <Trash2 size={13} />
            </button>
          )}

          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              onOpenInBuilder();
            }}
            className="btn-mho-panel !px-2.5 !py-1 !text-xs cursor-pointer"
          >
            <span>{!isCommunity && isAuthor ? 'Edit' : 'View'}</span>
            <ExternalLink size={12} className="text-[#FFD700]" />
          </button>
        </div>
      </div>
    </div>
  );
}
