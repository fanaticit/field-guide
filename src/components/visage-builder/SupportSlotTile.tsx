// ─────────────────────────────────────────────────────────────
// SupportSlotTile — a planned support slot (2–5) of a Visage set: not a monster,
// just the ink and point cost of the card it needs. Fills its box like a card icon.
// ─────────────────────────────────────────────────────────────
import { getInkConfig } from '../../data/schemas/visage';
import { InkIconComponent } from '../../pages/investigation-notes/VisageCard';
import { cn } from '../../lib/utils';
import { useT } from '../../i18n/useT';

export default function SupportSlotTile({
  ink,
  points,
  size = 'md',
  className,
}: {
  ink: string;
  points: number;
  /** sm: list rows; md: strips; lg: the builder's slots */
  size?: 'sm' | 'md' | 'lg';
  className?: string;
}) {
  const t = useT();
  const cfg = getInkConfig(ink);
  return (
    <div
      className={cn('flex h-full w-full flex-col items-center justify-center gap-0.5 border', cfg.bg, cfg.border, cfg.text, className)}
      title={t('Any {points}-point {name} card', { points, name: cfg.name })}
      data-support-slot={`${cfg.id}:${points}`}
    >
      <InkIconComponent iconName={cfg.iconName} size={size === 'sm' ? 12 : size === 'md' ? 16 : 26} />
      <span className={cn('font-display font-black leading-none tabular-nums', size === 'sm' ? 'text-[9px]' : size === 'md' ? 'text-[11px]' : 'text-sm')}>
        {points}
        <span className={cn('font-sans font-bold', size === 'lg' ? 'text-[10px]' : 'text-[8px]')}>{' '}{t('pt')}{points === 1 ? '' : 's'}</span>
      </span>
    </div>
  );
}
