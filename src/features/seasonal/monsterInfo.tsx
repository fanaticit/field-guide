// Weakness chips (Free Hunt rows) and Visage Card rarity tags (Field targets).
import ElementIcon from '../../components/ElementIcon';
import { Link } from 'react-router';
import VisageIcon from '../../components/visage/VisageIcon';
import { linkPath } from '../../seo/site';
import { cn } from '../../lib/utils';
import { useMonsterInfo } from './monsterInfoContext';
import type { MonsterLite } from './objectivesLogic';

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
  const list = useMonsterInfo().weaknesses(monsterId).filter((w) => w && w !== 'none');
  if (list.length === 0) return null;
  return (
    <span className="inline-flex flex-wrap items-center gap-1" title={`Weak to: ${list.map(label).join(', ')}`}>
      <span className="text-[13.5px] font-bold uppercase tracking-wider text-mh-slate-500">Weak</span>
      {list.map((el) => (
        <span
          key={el}
          className={cn(
            'inline-flex items-center gap-1 rounded-md border px-1.5 py-0.5 text-[15px] font-bold leading-none',
            ELEMENT_COLOURS[el] ?? 'border-mh-slate-700 bg-mh-slate-800 text-mh-slate-300',
          )}
        >
          <ElementIcon element={el} size={16} />
          {label(el)}
        </span>
      ))}
    </span>
  );
}

export const JOURNEY_LINK = '/challenges/monsters?journey=1';

/** Challenges icon: the hunter has an active challenge for this monster */
export function ChallengeBadge({ monsterId, className }: { monsterId: string; className?: string }) {
  const list = useMonsterInfo().challenges(monsterId);
  if (list.length === 0) return null;
  return (
    <span
      className={cn('pointer-events-none absolute z-10 flex items-center justify-center rounded-full bg-black/70 ring-1 ring-white/30', className)}
      title={`In your Challenges: ${list.join(', ')}`}
    >
      <img src="/img/ui/Challenge%20Icon.png" alt="In your Challenges" className="h-full w-full object-contain" draggable={false} />
    </span>
  );
}

/** Investigation Journey icon: links to the Monsters page with the journey path on */
export function JourneyBadge({ monsterId, className }: { monsterId: string; className?: string }) {
  const next = useMonsterInfo().journeyNext(monsterId);
  if (!next) return null;
  return (
    <Link
      to={linkPath(JOURNEY_LINK)}
      title="Investigation Challenge Monster"
      aria-label="Investigation Challenge Monster: open the Investigation Journey on the Monsters page"
      onClick={(e) => e.stopPropagation()}
      className={cn('absolute z-20 flex items-center justify-center rounded-full bg-black/75 ring-1 ring-amber-300/70 transition-transform hover:scale-125', className)}
    >
      <img src="/img/ui/monster.png" alt="" className="h-full w-full object-contain" draggable={false} />
    </Link>
  );
}

/**
 * A target monster as its Visage Card, in the rarity the hunter owns (greyed out if not collected).
 * Tap the card to open the monster. Badges: Challenges (top right), Investigation Journey (bottom left).
 */
export function TargetCard({ monster }: { monster: MonsterLite }) {
  const { open, visage, challenges } = useMonsterInfo();
  const v = visage(monster.id);
  const owned = Boolean(v?.best);
  const ch = challenges(monster.id);
  const tip = `${monster.name}${v ? ` · Visage Card: ${v.detail}` : ''}${ch.length ? ` · In your Challenges: ${ch.join(', ')}` : ''}`;
  return (
    <div className="relative w-11 shrink-0">
      <button
        type="button"
        onClick={() => open(monster.id)}
        title={tip}
        aria-label={tip}
        className="block w-full rounded-md transition-transform hover:scale-110 active:scale-95"
      >
        <VisageIcon
          visage={{ name: monster.name, monster_icon: monster.icon }}
          rarity={v?.best ?? 'fine'}
          className={cn(!owned && 'opacity-45 grayscale')}
        />
      </button>
      <ChallengeBadge monsterId={monster.id} className="-right-1 -top-1 h-5 w-5 p-0.5" />
      <JourneyBadge monsterId={monster.id} className="-bottom-1 -left-1 h-5 w-5 p-0.5" />
    </div>
  );
}
