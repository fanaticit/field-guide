// Weakness chips (Free Hunt rows) and Visage Card rarity tags (Field targets).
import type { CSSProperties } from 'react';
import { Crosshair } from 'lucide-react';
import ElementIcon from '../../components/ElementIcon';
import { Link } from '../../i18n/router';
import VisageIcon from '../../components/visage/VisageIcon';
import { linkPath } from '../../seo/site';
import { cn } from '../../lib/utils';
import { useMonsterInfo } from './monsterInfoContext';
import type { MonsterLite } from './objectivesLogic';
import { useT } from '../../i18n/useT';

const ELEMENT_COLOURS: Record<string, string> = {
  fire: 'bg-el-fire/15 text-el-fire border-el-fire/30',
  water: 'bg-el-water/15 text-el-water border-el-water/30',
  thunder: 'bg-el-thunder/15 text-el-thunder border-el-thunder/30',
  ice: 'bg-el-ice/15 text-el-ice border-el-ice/30',
  dragon: 'bg-el-dragon/15 text-el-dragon border-el-dragon/30',
  poison: 'bg-el-poison/15 text-el-poison border-el-poison/30',
  paralysis: 'bg-el-paralysis/15 text-el-paralysis border-el-paralysis/30',
  sleep: 'bg-el-sleep/15 text-el-sleep border-el-sleep/30',
  blast: 'bg-el-blast/15 text-el-blast border-el-blast/30',
  stun: 'bg-amber-400/15 text-amber-300 border-amber-400/30',
};

const label = (s: string) => s.charAt(0).toUpperCase() + s.slice(1);

/** "Weak to" chips for a Free Hunt row */
export function WeaknessChips({ monsterId }: { monsterId: string }) {
  const t = useT();
  const list = useMonsterInfo().weaknesses(monsterId).filter((w) => w && w !== 'none');
  if (list.length === 0) return null;
  return (
    <span className="inline-flex flex-wrap items-center gap-1" title={t('Weak to: {value}', { value: list.map(label).join(', ') })}>
      <span className="text-[13.5px] font-bold uppercase tracking-wider text-mh-slate-500">{t('Weak')}</span>
      {list.map((el) => (
        <span
          key={el}
          className={cn(
            'inline-flex items-center rounded-md border p-0.5 leading-none',
            ELEMENT_COLOURS[el] ?? 'border-mh-slate-700 bg-mh-slate-800 text-mh-slate-300',
          )}
        >
          <ElementIcon element={el} size={24} alt={label(el)} />
        </span>
      ))}
    </span>
  );
}

export const JOURNEY_LINK = '/challenges/monsters?journey=1';

/** Investigation Journey icon: links to the Monsters page with the journey path on */
export function JourneyBadge({ monsterId, className, style }: { monsterId: string; className?: string; style?: CSSProperties }) {
  const t = useT();
  const next = useMonsterInfo().journeyNext(monsterId);
  if (!next) return null;
  return (
    <Link
      to={linkPath(JOURNEY_LINK)}
      title={t('Investigation Challenge Monster')}
      aria-label={t('Investigation Challenge Monster: open the Investigation Journey on the Monsters page')}
      onClick={(e) => e.stopPropagation()}
      style={style}
      className={cn('absolute z-20 flex items-center justify-center drop-shadow-[0_1px_2px_rgba(0,0,0,0.9)] transition-transform hover:scale-125', className)}
    >
      <img src="/img/ui/monster.png" alt="" className="h-full w-full object-contain" draggable={false} />
    </Link>
  );
}

/** Challenge icon corners: top-left, bottom-left, bottom-right (pushed a third of the way out so the monster stays visible) */
const CORNERS = [
  'left-0 top-0 -translate-x-1/3 -translate-y-1/3',
  'bottom-0 left-0 -translate-x-1/3 translate-y-1/3',
  'bottom-0 right-0 translate-x-1/3 translate-y-1/3',
];

/**
 * Badges round a monster icon (parent must be `relative`):
 *   top-right   — Investigation Journey badge, only on the monster to study next
 *   other three — up to 3 challenge icons (Visage, Weapon, Armour, then study tasks; a tail item replaces gear).
 *                 No backing circle; Visage and Armour art fills its box so stays at `size`, the rest are 1.6× bigger.
 */
export function MonsterBadges({ monsterId, size = 20 }: { monsterId: string; size?: number }) {
  const t = useT();
  const { challengeIcons, open } = useMonsterInfo();
  const icons = challengeIcons(monsterId).slice(0, CORNERS.length);
  return (
    <>
      <JourneyBadge monsterId={monsterId} className="-right-1 -top-1 p-0.5" style={{ width: size, height: size }} />
      {icons.map((ic, i) => {
        const px = ic.fullSize ? size : Math.round(size * 1.6);
        return (
          <button
            key={ic.key}
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              open(monsterId, ic.tab);
            }}
            title={t('{label} — click to view', { label: ic.label })}
            aria-label={t(ic.label)}
            style={{ width: px, height: px }}
            className={cn(
              'absolute z-20 flex items-center justify-center drop-shadow-[0_1px_2px_rgba(0,0,0,0.9)] transition-transform hover:scale-125',
              CORNERS[i],
            )}
          >
            {ic.icon ? (
              <img src={ic.icon} alt="" className="h-full w-full object-contain" draggable={false} />
            ) : (
              <Crosshair className="h-full w-full text-white" />
            )}
          </button>
        );
      })}
    </>
  );
}

/**
 * A target monster.
 *   Track Visage Collection on:  its Visage Card in the rarity you own (greyed out if not collected);
 *                                tap → the monster window's Visage tab.
 *   Off:                         just the monster icon; tap → the monster (Challenges tab if tracking them).
 * Badges: see MonsterBadges — each only when that option is on.
 */
export function TargetCard({ monster }: { monster: MonsterLite }) {
  const t = useT();
  const { open, openMonster, trackVisage, visage, challenges } = useMonsterInfo();
  const v = visage(monster.id);
  const owned = Boolean(v?.best);
  const ch = challenges(monster.id);
  const tip = `${monster.name}${v ? ` · Visage Card: ${v.detail}` : ''}${ch.length ? ` · In your Challenges: ${ch.join(', ')}` : ''}`;
  return (
    <div className="relative w-11 shrink-0">
      <button
        type="button"
        onClick={() => (trackVisage ? open(monster.id, 'visages') : openMonster(monster.id))}
        title={t(tip)}
        aria-label={t(tip)}
        className="block w-full rounded-md transition-transform hover:scale-110 active:scale-95"
      >
        {trackVisage ? (
          <VisageIcon
            visage={{ name: monster.name, monster_icon: monster.icon }}
            rarity={v?.best ?? 'fine'}
            className={cn(!owned && 'opacity-45 grayscale')}
          />
        ) : (
          <img src={monster.icon ?? undefined} alt={t(monster.name)} className="aspect-square w-full object-contain" draggable={false} />
        )}
      </button>
      <MonsterBadges monsterId={monster.id} size={18} />
    </div>
  );
}
