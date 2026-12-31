import { AlertTriangle } from 'lucide-react';
import { cn } from '../../lib/utils';
import { getCoreEffectSeason, type CoreEffectSeasonFields } from '../../lib/visageCoreSeason';
import { useT } from '../../i18n/useT';

/** The warning shown under a core effect, like the game's "Season 0 only" line */
export function CoreEffectSeasonNote({
  visage,
  compact = false,
  className,
}: {
  visage: CoreEffectSeasonFields | null | undefined;
  /** Short form ("Season 0 only – no longer active") for small cards and lists */
  compact?: boolean;
  className?: string;
}) {
  const t = useT();
  const s = getCoreEffectSeason(visage, Date.now(), t);
  if (!s) return null;
  const text = compact ? (s.ended ? t('{label} – no longer active', { label: s.label }) : s.label) : s.text;
  return (
    <span
      className={cn(
        'flex items-start gap-1 text-[11px] font-semibold leading-snug',
        s.active ? 'text-amber-300' : 'text-rose-300',
        className,
      )}
      title={s.text}
    >
      <AlertTriangle size={12} className="shrink-0 mt-px" />
      <span>{text}</span>
    </span>
  );
}
