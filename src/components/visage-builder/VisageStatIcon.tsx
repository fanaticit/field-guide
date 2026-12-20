// ─────────────────────────────────────────────────────────────
// VisageStatIcon — Maps Visage attribute / element effect names to
// the exact in-game icons used on /armory/armour/ (ELEMENT_ICON_SRC
// and /img/ui/EntryIcon_* / AttributeIcon_*).
// ─────────────────────────────────────────────────────────────
import { Sparkles } from 'lucide-react';
import { ELEMENT_ICON_SRC } from '../ElementIcon';
import { cn } from '../../lib/utils';

const UI = '/img/ui/';

/** Returns the in-game icon image path for a Visage base or resketch stat name, or null if none. */
function visageStatIconSrc(effect: string): string | null {
  const k = effect.toLowerCase().trim();
  if (k.includes('fire')) return ELEMENT_ICON_SRC.fire;
  if (k.includes('water')) return ELEMENT_ICON_SRC.water;
  if (k.includes('thunder')) return ELEMENT_ICON_SRC.thunder;
  if (k.includes('ice') || k.includes('frost')) return ELEMENT_ICON_SRC.ice;
  if (k.includes('dragon')) return ELEMENT_ICON_SRC.dragon;
  if (k.includes('physical')) return `${UI}EntryIcon_PhysicalDamage.png`;
  if (k.includes('elemental crit')) return `${UI}EntryIcon_ElementalDamage.png`;
  if (k.includes('elemental')) return `${UI}EntryIcon_IncreaseDamage.png`;
  if (k.includes('affinity')) return `${UI}EntryIcon_HeartRate.png`;
  if (k.includes('crit')) return `${UI}AttributeIcon_Heart.png`;
  if (k.includes('damage reduction') || k.includes('damage taken')) return `${UI}AttributeIcon_DamageReduction.png`;
  if (k.includes('damage') || k.includes('attack')) return `${UI}AttributeIcon_Attack.png`;
  if (k.includes('defense') || k.includes('defence')) return `${UI}AttributeIcon_DefenseBonus.png`;
  if (k === 'hp' || k.includes('health') || k.includes('max hp')) return `${UI}AttributeIcon_Brawn.png`;
  if (k.includes('ultimate') || k.includes('charge') || k.includes('buff')) return `${UI}EntryIcon_GainBuff.png`;
  return null;
}

export default function VisageStatIcon({
  effect,
  size = 20,
  box = size,
  className,
}: {
  effect: string;
  size?: number;
  box?: number;
  className?: string;
}) {
  const src = visageStatIconSrc(effect);
  const overhang = -(size - box) / 2;
  if (src) {
    return (
      <img
        src={src}
        alt=""
        draggable={false}
        width={size}
        height={size}
        className={cn('pointer-events-none shrink-0 object-contain', className)}
        style={{ width: size, height: size, margin: overhang }}
      />
    );
  }
  return <Sparkles size={Math.max(12, box - 2)} className={cn('shrink-0 text-mh-gold-400', className)} />;
}
