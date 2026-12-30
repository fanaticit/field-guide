// ─────────────────────────────────────────────────────────────
// VisageInkSummaryIcon — Single or half-and-half dual Ink icon
// matching the Community Planner Builds on /armory/.
// ─────────────────────────────────────────────────────────────
import { Sparkles } from 'lucide-react';
import { getInkConfig } from '../../data/schemas/visage';
import type { ActiveSetBonus } from '../../lib/visageBuild';
import { InkIconComponent } from '../../pages/investigation-notes/VisageCard';
import { cn } from '../../lib/utils';
import { useT } from '../../i18n/useT';

interface Props {
  activeBonuses: ActiveSetBonus[];
  className?: string;
}

export default function VisageInkSummaryIcon({ activeBonuses, className }: Props) {
  const t = useT();
  // Prefer inks that achieved a set bonus; if 2+ active (e.g. 4pc+2pc, 2pc+2pc, 4pc+1pc), show half-and-half.
  const achieved = activeBonuses.filter((b) => b.achieved.length > 0);
  let primary: ActiveSetBonus | null = null;
  let secondary: ActiveSetBonus | null = null;

  if (achieved.length >= 2) {
    primary = achieved[0];
    secondary = achieved[1];
  } else if (achieved.length === 1) {
    primary = achieved[0];
  } else if (activeBonuses.length >= 2 && activeBonuses[0].count === activeBonuses[1].count) {
    primary = activeBonuses[0];
    secondary = activeBonuses[1];
  } else if (activeBonuses.length >= 1) {
    primary = activeBonuses[0];
  }

  if (!primary) {
    return (
      <div
        title={t('No active Ink set')}
        className={cn(
          'w-7 h-7 sm:w-8 sm:h-8 rounded-md flex items-center justify-center border border-dashed border-mh-slate-750 bg-mh-slate-850/30 shrink-0',
          className,
        )}
      >
        <Sparkles size={11} className="text-mh-slate-600" />
      </div>
    );
  }

  if (secondary) {
    const cfgA = getInkConfig(primary.ink);
    const cfgB = getInkConfig(secondary.ink);
    const tierA = primary.achieved[primary.achieved.length - 1];
    const tierB = secondary.achieved[secondary.achieved.length - 1];
    const titleText = `${cfgA.name} (${tierA ? `${tierA.pieces}pc` : `${primary.count}`}) & ${cfgB.name} (${tierB ? `${tierB.pieces}pc` : `${secondary.count}`})`;

    return (
      <div
        title={t(titleText)}
        className={cn(
          'w-7 h-7 sm:w-8 sm:h-8 rounded-md relative overflow-hidden border border-mh-slate-700/90 shadow-sm shrink-0',
          className,
        )}
        style={{
          background: `linear-gradient(135deg, ${cfgA.glowColor.replace('0.4', '0.28')} 0%, ${cfgA.glowColor.replace('0.4', '0.28')} 48%, rgba(100, 116, 139, 0.55) 50%, ${cfgB.glowColor.replace('0.4', '0.28')} 52%, ${cfgB.glowColor.replace('0.4', '0.28')} 100%)`,
        }}
      >
        <div className="absolute top-0.5 left-0.5">
          <InkIconComponent iconName={cfgA.iconName} size={11} className={cfgA.text} />
        </div>
        <div className="absolute bottom-0.5 right-0.5">
          <InkIconComponent iconName={cfgB.iconName} size={11} className={cfgB.text} />
        </div>
      </div>
    );
  }

  const cfg = getInkConfig(primary.ink);
  const tier = primary.achieved[primary.achieved.length - 1];
  const titleText = `${cfg.name} (${tier ? `${tier.pieces}pc active` : `${primary.count} cards`})`;

  return (
    <div
      title={t(titleText)}
      className={cn(
        'w-7 h-7 sm:w-8 sm:h-8 rounded-md flex items-center justify-center border relative shadow-sm shrink-0',
        cfg.bg,
        cfg.border,
        className,
      )}
    >
      <InkIconComponent iconName={cfg.iconName} size={15} className={cfg.text} />
    </div>
  );
}
