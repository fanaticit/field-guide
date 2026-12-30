// ─────────────────────────────────────────────────────────────
// VisageBuildRow — Clean, compact horizontal list row for Visage Sets.
// Shows: Set Type Icon (Personal vs Community ring), Set Name,
// optional Target Adventurer & Element icons, 5 Visage card icons,
// single/split Ink icon (like /armory/), and responsive action buttons
// whose text hides before the title gets squeezed.
// ─────────────────────────────────────────────────────────────
import {
  Trash2,
  Pencil,
  ExternalLink,
  Layers,
  Share2,
  CopyPlus,
  Loader2,
  Star,
  User,
} from 'lucide-react';
import {
  type VisageBuildRow as TVisageBuildRow,
  type VisageLoadout,
  type ActiveSetBonus,
  VISAGE_BUILD_SLOTS,
  isSlotFilled,
  slotInk,
  slotMissingKey,
  slotPoints,
} from '../../lib/visageBuild';
import SupportSlotTile from './SupportSlotTile';
import { getInkConfig, DEFAULT_VISAGE_RARITY } from '../../data/schemas/visage';
import type { DBAdventurer } from '../../data/schemas/adventurer';
import VisageIcon from '../visage/VisageIcon';
import ElementIcon, { ELEMENT_LABELS } from '../ElementIcon';
import { InkIconComponent } from '../../pages/investigation-notes/VisageCard';
import VisageInkSummaryIcon from './VisageInkSummaryIcon';
import { cn } from '../../lib/utils';
import { useT } from '../../i18n/useT';

const PERSONAL_RING_ICON = '/img/ui/RoleAmulet_Ring_NotEnabled.png';
const PERSONAL_ASSIGNED_RING_ICON = '/img/ui/RoleAmulet_Ring_Enabled.png';
const COMMUNITY_RING_ICON = '/img/ui/RoleAmulet_Ring_Select.png';

interface Props {
  row: TVisageBuildRow;
  loadout: VisageLoadout;
  activeBonuses: ActiveSetBonus[];
  missingKeys: Set<string>;
  targetAdventurer?: DBAdventurer | null;
  targetElement?: string | null;
  /** Number of slots currently assigned from My Cards on this personal set */
  assignedCardsCount?: number;
  isAuthor: boolean;
  fromPlanner?: boolean;
  isCopying?: boolean;
  onOpenInBuilder: () => void;
  onLoadToPlanner: () => void;
  onShareToCommunity?: () => void;
  onCopyToPersonal?: () => void;
  onDelete: () => void;
}

export default function VisageBuildRow({
  row,
  loadout,
  activeBonuses,
  missingKeys,
  targetAdventurer = null,
  targetElement = null,
  assignedCardsCount = 0,
  isAuthor,
  fromPlanner = false,
  isCopying = false,
  onOpenInBuilder,
  onLoadToPlanner,
  onShareToCommunity,
  onCopyToPersonal,
  onDelete,
}: Props) {
  const t = useT();
  const isCommunity = row.is_published;
  const hasAssignedCards = !isCommunity && assignedCardsCount > 0;
  const canEdit = !isCommunity && isAuthor;
  const elementLabel = targetElement ? ELEMENT_LABELS[targetElement.toLowerCase()] ?? targetElement : null;

  return (
    <div
      onClick={onOpenInBuilder}
      className="mho-panel mho-panel-interactive flex flex-col md:flex-row md:items-center justify-between gap-2.5 px-3 py-2 sm:px-3.5 sm:py-2.5 group cursor-pointer"
      data-visage-set={row.id}
    >
      {/* ── Left: Ring Icon, Set Name, Target Adventurer & Element Icons ── */}
      <div className="flex items-center gap-2.5 min-w-0 flex-1">
        <img
          src={
            isCommunity
              ? COMMUNITY_RING_ICON
              : hasAssignedCards
                ? PERSONAL_ASSIGNED_RING_ICON
                : PERSONAL_RING_ICON
          }
          alt={isCommunity ? t('Community Set') : hasAssignedCards ? t('My Set (My Cards Assigned)') : t('My Set')}
          title={
            isCommunity
              ? t('Community Set')
              : hasAssignedCards
                ? t('My Personal Set · {assignedCardsCount} card{value} assigned from My Cards', { assignedCardsCount, value: assignedCardsCount === 1 ? '' : 's' })
                : t('My Personal Set')
          }
          className="w-7 h-7 sm:w-8 sm:h-8 object-contain shrink-0 drop-shadow"
        />

        <h3
          onClick={onOpenInBuilder}
          className="font-display text-sm sm:text-base font-bold text-white group-hover:text-[#FFD700] transition-colors truncate min-w-[100px] flex-1"
          title={t(row.title)}
        >
          {t(row.title)}
        </h3>

        {row.is_active && isAuthor && (
          <span
            className="inline-flex shrink-0 items-center gap-1 rounded-md border border-emerald-400/60 bg-emerald-500/15 px-1.5 py-0.5 text-[10px] font-bold text-emerald-200"
            title={t('{value}’s active set: its My Cards copies can’t be used in another active set', { value: targetAdventurer?.name ?? 'This adventurer' })}
            data-active-set-badge=""
          >
            <Star size={10} className="fill-current" />{' '}{t('Active')}{targetAdventurer ? t(' for {name}', { name: targetAdventurer.name }) : ''}
          </span>
        )}

        {/* Optional Target Adventurer icon & Element icon */}
        {(targetAdventurer || targetElement) && (
          <div className="flex items-center gap-1.5 shrink-0">
            {targetAdventurer && (
              <div
                title={t('Target Adventurer: {name}', { name: targetAdventurer.name })}
                className="w-7 h-7 rounded-md overflow-hidden bg-mh-slate-900 border border-amber-500/40 flex items-center justify-center shrink-0 shadow-sm"
              >
                {targetAdventurer.image ? (
                  <img
                    src={targetAdventurer.image}
                    alt={t(targetAdventurer.name)}
                    className="w-full h-full object-cover"
                  />
                ) : (
                  <User size={13} className="text-amber-300" />
                )}
              </div>
            )}
            {targetElement && (
              <div
                title={t('Target Element: {elementLabel}', { elementLabel })}
                className="w-7 h-7 rounded-md bg-black/40 border border-white/15 flex items-center justify-center shrink-0 shadow-sm"
              >
                <ElementIcon element={targetElement} size={18} />
              </div>
            )}
          </div>
        )}
      </div>

      {/* ── Right: 5 Visage Icons, Single/Half-and-Half Ink Icon & Responsive Action Buttons ── */}
      <div className="flex items-center justify-between md:justify-end gap-2.5 sm:gap-3 shrink-0 pt-2 md:pt-0 border-t md:border-t-0 border-white/10">
        {/* 5 Visages + Single/Split Ink Icon */}
        <div className="flex items-center gap-1.5 shrink-0">
          <div className="flex items-center gap-1 shrink-0">
            {VISAGE_BUILD_SLOTS.map((slot) => {
              const entry = loadout[slot];
              const { visage } = entry;
              const ink = slotInk(entry);
              const pts = slotPoints(entry);
              const isCore = slot === 'core';
              const cfg = getInkConfig(ink);
              const mKey = slotMissingKey(entry);
              const isMissing = Boolean(mKey && missingKeys.has(mKey));
              const planned = !visage && isSlotFilled(entry) && ink;

              return (
                <div
                  key={slot}
                  title={
                    visage
                      ? `${visage.name}${ink ? ` · ${cfg.shortName}` : ''}${isMissing ? ' (not owned)' : ''}`
                      : planned
                        ? t('Any {pts}-point {name} card{value}', { pts, name: cfg.name, value: isMissing ? ' (none owned)' : '' })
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
                  ) : planned ? (
                    <SupportSlotTile ink={ink!} points={pts} size="sm" className="rounded" />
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
                        alt={t('Not owned')}
                        className="w-3.5 h-3.5 object-contain drop-shadow"
                      />
                    </div>
                  )}
                </div>
              );
            })}
          </div>

          <div className="h-5 w-px bg-white/10 shrink-0" />

          {/* Single or Half-and-Half Ink Icon (matching /armory/) */}
          <VisageInkSummaryIcon activeBonuses={activeBonuses} />
        </div>

        {/* Action Buttons — text labels collapse to icons first (hidden below xl) so the title stays visible */}
        <div className="flex items-center gap-1.5 shrink-0">
          {/* Send to Planner */}
          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              onLoadToPlanner();
            }}
            title={fromPlanner ? t('Use in Build Planner') : t('Send to Build Planner')}
            aria-label={fromPlanner ? t('Use in Build Planner') : t('Send to Build Planner')}
            className={cn(
              'flex h-7 items-center justify-center gap-1.5 whitespace-nowrap rounded-lg px-2 xl:px-2.5 text-xs font-bold transition-all shadow-sm cursor-pointer',
              fromPlanner
                ? 'bg-mh-gold-500 border border-mh-gold-400 text-slate-950 hover:bg-mh-gold-400'
                : 'bg-amber-500/20 border border-amber-500/40 text-amber-300 hover:bg-amber-500/30 hover:border-amber-400 hover:text-amber-200',
            )}
          >
            <Layers size={13} className={fromPlanner ? 'text-slate-950 shrink-0' : 'text-amber-400 shrink-0'} />
            <span className="hidden xl:inline">{fromPlanner ? t('Use in Planner') : 'Planner'}</span>
          </button>

          {/* Edit (personal) / View (community) */}
          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              onOpenInBuilder();
            }}
            title={canEdit ? t('Edit this set in the Builder') : t('View this set in the Builder')}
            aria-label={canEdit ? 'Edit' : 'View'}
            className="btn-mho-panel !h-7 !px-2 xl:!px-2.5 !py-0 !text-xs flex items-center justify-center gap-1.5 cursor-pointer"
          >
            {canEdit ? (
              <Pencil size={12} className="text-[#FFD700] shrink-0" />
            ) : (
              <ExternalLink size={12} className="text-[#FFD700] shrink-0" />
            )}
            <span className="hidden xl:inline">{canEdit ? 'Edit' : 'View'}</span>
          </button>

          {/* Share (personal) / Copy to My Sets (community) */}
          {!isCommunity && isAuthor && onShareToCommunity && (
            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                onShareToCommunity();
              }}
              title={t('Share a separate copy to Community')}
              aria-label={t('Share to Community')}
              className="flex h-7 items-center justify-center gap-1.5 whitespace-nowrap rounded-lg bg-sky-500/15 border border-sky-400/40 px-2 xl:px-2.5 text-xs font-bold text-sky-200 hover:bg-sky-500/25 hover:text-white transition-all cursor-pointer"
            >
              <Share2 size={12} className="shrink-0" />
              <span className="hidden xl:inline">{t('Share')}</span>
            </button>
          )}

          {isCommunity && onCopyToPersonal && (
            <button
              type="button"
              disabled={isCopying}
              onClick={(e) => {
                e.stopPropagation();
                onCopyToPersonal();
              }}
              title={t('Copy this set into My Sets')}
              aria-label={t('Copy to My Sets')}
              className="flex h-7 items-center justify-center gap-1.5 whitespace-nowrap rounded-lg bg-emerald-500/15 border border-emerald-400/40 px-2 xl:px-2.5 text-xs font-bold text-emerald-200 hover:bg-emerald-500/25 hover:text-white transition-all disabled:opacity-50 cursor-pointer"
            >
              {isCopying ? (
                <Loader2 size={12} className="animate-spin shrink-0" />
              ) : (
                <CopyPlus size={12} className="shrink-0" />
              )}
              <span className="hidden xl:inline">{t('Copy')}</span>
            </button>
          )}

          {/* Delete */}
          {isAuthor && (
            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                onDelete();
              }}
              title={isCommunity ? t('Delete community set') : t('Delete personal set')}
              aria-label={isCommunity ? t('Delete community set') : t('Delete personal set')}
              className="flex h-7 items-center justify-center gap-1.5 rounded-lg border border-[var(--border-subtle)] bg-black/30 px-2 text-rose-400 hover:text-rose-300 hover:border-rose-500/40 transition-colors cursor-pointer"
            >
              <Trash2 size={13} className="shrink-0" />
              <span className="hidden 2xl:inline text-xs font-bold">{t('Delete')}</span>
            </button>
          )}
        </div>
      </div>
    </div>
  );
}
