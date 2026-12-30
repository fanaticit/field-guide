import { useMemo } from 'react';
import { Link } from '../../i18n/router';
import { getInkConfig } from '../../data/schemas/visage';
import { InkIconComponent } from '../../pages/investigation-notes/VisageCard';
import { Sparkles, Sword, Video } from 'lucide-react';
import {
  fallbackMonster,
  getHighestLevelInk,
  type ArmoryBuild,
  type MonsterLookup,
} from '../../types/armory';
import { getWeaponMaxName, type DBWeapon } from '../../data/schemas/weapon';
import { useAuthStore } from '../../store/authStore';
import { resolveAdventurerMedia } from '../../data/schemas/adventurer';
import AuthorLink from '../profile/AuthorLink';
import { useT } from '../../i18n/useT';

interface ArmoryBuildRowProps {
  build: ArmoryBuild;
  monsterMap: Map<string, MonsterLookup>;
}

export function ArmoryBuildRow({ build, monsterMap }: ArmoryBuildRowProps) {
  const t = useT();
  const gender = useAuthStore((s) => s.profile?.equipment_gender ?? 'male');
  const adventurer = useMemo(
    () => (build.adventurer ? resolveAdventurerMedia(build.adventurer, gender) ?? build.adventurer : null),
    [build.adventurer, gender]
  );
  let role = 'main';
  if (build.description && /<!-- role:support -->/.test(build.description)) {
    role = 'support';
  }
  let hasMastery = false;
  if (Array.isArray(build.build_exceptions) && build.build_exceptions.includes('hunting_master_1')) {
    hasMastery = true;
  }
  if (build.description) {
    const exceptionsMatch = build.description.match(/(?:\r?\n\r?\n)?<!-- exceptions:(.*?) -->/);
    if (exceptionsMatch) {
      try {
        const parsed = JSON.parse(exceptionsMatch[1]);
        if (Array.isArray(parsed) && parsed.includes('hunting_master_1')) {
          hasMastery = true;
        }
      } catch {}
    }
  }

  // Helper to resolve monster icon and name
  const resolveMonster = (monsterId?: string | null) => {
    if (!monsterId) return null;
    const fromMap = monsterMap.get(monsterId);
    if (fromMap && fromMap.icon) return fromMap;
    const fallback = fallbackMonster(monsterId);
    if (fallback) return fallback;
    return { name: fromMap?.name || monsterId, icon: null };
  };

  // Weapon display info
  const weaponMonster = resolveMonster(build.weapon?.monster_id);
  const weaponIcon = weaponMonster?.icon || build.weapon?.image || build.weapon_type?.icon || null;
  const weaponName = build.weapon ? getWeaponMaxName(build.weapon as DBWeapon) : '';
  const weaponTitle = weaponName 
    ? `Weapon: ${weaponName}${weaponMonster?.name ? ` (${weaponMonster.name})` : ''}`
    : build.weapon_type?.name 
      ? `Weapon Type: ${build.weapon_type.name}` 
      : 'No weapon selected';

  // Armor pieces info
  const armorSlots = [
    {
      slotKey: 'helm',
      label: 'H',
      name: 'Helm',
      piece: build.helm,
      placeholder: '/images/armor/helm.png',
    },
    {
      slotKey: 'chest',
      label: 'C',
      name: 'Chest',
      piece: build.chest,
      placeholder: '/images/armor/chest.png',
    },
    {
      slotKey: 'gloves',
      label: 'G',
      name: 'Gloves',
      piece: build.gloves,
      placeholder: '/images/armor/gloves.png',
    },
    {
      slotKey: 'waist',
      label: 'W',
      name: 'Waist',
      piece: build.waist,
      placeholder: '/images/armor/waist.png',
    },
    {
      slotKey: 'greaves',
      label: 'L',
      name: 'Greaves',
      piece: build.greaves,
      placeholder: '/images/armor/greaves.png',
    },
  ];

  // Highest level ink
  const highestInk = getHighestLevelInk(build);

  return (
    <Link
      to={`/armory/planner/${build.id}`}
      className="mho-panel mho-panel-interactive group cursor-pointer flex flex-col sm:flex-row sm:items-center landscape:flex-row landscape:items-center justify-between px-2.5 sm:px-3 py-1.5 gap-1.5 sm:gap-2.5 landscape:gap-2.5 shadow-sm"
    >
      {/* ── Top (Portrait Mobile) / Left (Desktop & Landscape Horizontal): Character Trio + Title/Role ── */}
      <div className="flex items-center gap-2 min-w-0 flex-1">
        {/* Character Trio: Adventurer -> Buddy -> Weapon Type */}
        <div className="flex items-center gap-1 shrink-0">
          {/* Adventurer Icon */}
          <div
            title={t('Adventurer: {value}', { value: adventurer?.name || 'Default' })}
            className="w-7 h-7 sm:w-8 sm:h-8 landscape:w-8 landscape:h-8 rounded-md bg-mh-slate-800 border border-mh-slate-700/80 overflow-hidden flex items-center justify-center shrink-0 shadow-sm"
          >
            {adventurer?.image ? (
              <img
                src={adventurer.image}
                alt={t(adventurer?.name || 'Adventurer')}
                className="w-full h-full object-cover"
              />
            ) : (
              <span className="text-[8px] text-mh-slate-500 font-bold uppercase">{t('Adv')}</span>
            )}
          </div>

          {/* Buddy Icon */}
          <div
            title={t('Buddy: {value}', { value: build.buddy?.name || 'None' })}
            className="w-5 h-5 sm:w-6 sm:h-6 landscape:w-6 landscape:h-6 rounded bg-mh-slate-800 border border-mh-slate-700/80 overflow-hidden flex items-center justify-center shrink-0 shadow-sm"
          >
            {build.buddy?.image ? (
              <img
                src={build.buddy.image}
                alt={t(build.buddy?.name || 'Buddy')}
                className="w-full h-full object-cover"
              />
            ) : (
              <span className="text-[6px] text-mh-slate-600 font-bold">B</span>
            )}
          </div>

          {/* Weapon Type Icon */}
          <div
            title={build.weapon_type?.name ? t('Weapon Type: {name}', { name: build.weapon_type.name }) : t('Weapon Type')}
            className="w-4 h-4 sm:w-5 sm:h-5 landscape:w-5 landscape:h-5 rounded bg-mh-slate-800 border border-mh-slate-700/80 p-0.5 flex items-center justify-center shrink-0 shadow-sm"
          >
            {build.weapon_type?.icon ? (
              <img
                src={build.weapon_type.icon}
                alt={t(build.weapon_type.name)}
                className="w-full h-full object-contain filter drop-shadow"
              />
            ) : (
              <Sword size={9} className="text-mh-slate-400" />
            )}
          </div>
        </div>

        {/* Title, Role badge, Author */}
        <div className="flex items-center gap-1.5 min-w-0 flex-1">
          <h3 className="font-display font-bold text-xs sm:text-sm landscape:text-sm text-mh-slate-100 group-hover:text-white transition-colors truncate">
            {t(build.title)}
          </h3>
          {build.youtube_url && (
            <span
              title={t('Has video guide')}
              className="bg-red-500/15 text-red-400 border border-red-500/30 rounded px-1 py-0 text-[7px] sm:text-[8px] font-bold uppercase tracking-wider flex items-center gap-0.5 shrink-0"
            >
              <Video size={9} className="text-red-400" />
              <span>{t('Video')}</span>
            </span>
          )}
          {role === 'main' ? (
            <span className="bg-emerald-500/15 text-emerald-400 border border-emerald-500/30 rounded px-1 py-0 text-[7px] sm:text-[8px] font-bold uppercase tracking-wider shrink-0">
              {t('Main')}
            </span>
          ) : (
            <span className="bg-amber-500/15 text-amber-400 border border-amber-500/30 rounded px-1 py-0 text-[7px] sm:text-[8px] font-bold uppercase tracking-wider shrink-0">
              {t('Non-Main')}
            </span>
          )}
          {hasMastery && (
            <span
              title={t('Proof of Mastery — Hunting Master I Active')}
              className="bg-rarity-5/20 text-rarity-5 border border-rarity-5/40 rounded px-1 py-0 text-[7px] sm:text-[8px] font-bold uppercase tracking-wider flex items-center gap-0.5 shrink-0"
            >
              <span>{t('❖ Mastery I')}</span>
            </span>
          )}
          <span className="text-[10px] text-mh-slate-400 truncate hidden min-[420px]:inline">
            · <AuthorLink insideLink userId={build.author_id} name={build.author?.username || 'Unknown'} />
          </span>
        </div>

        {/* Mobile Upvotes displayed on Top Row in Portrait */}
        <div className="sm:hidden landscape:hidden flex items-center gap-1 text-[11px] font-bold text-rarity-3 shrink-0 ml-auto">
          <span>↑</span> {build.upvotes}
        </div>
      </div>

      {/* ── Bottom (Portrait Mobile) / Right (Desktop & Horizontal View): Details as Icons in a Row ── */}
      <div className="flex items-center justify-between sm:justify-end landscape:justify-end gap-2 sm:gap-3 landscape:gap-3 shrink-0">
        {/* Row of Equipment Monster Icons + Ink */}
        <div className="flex items-center gap-1 shrink-0">
          {/* Weapon Slot */}
          <div
            title={t(weaponTitle)}
            className={`w-6 h-6 sm:w-7 sm:h-7 landscape:w-7 landscape:h-7 rounded flex items-center justify-center p-0.5 relative border transition-all shrink-0 ${
              weaponIcon
                ? 'bg-mh-slate-800/80 border-mh-slate-700/80'
                : 'bg-mh-slate-850/40 border-dashed border-mh-slate-750'
            }`}
          >
            {weaponIcon ? (
              <img
                src={weaponIcon}
                alt={t(weaponName || 'Weapon')}
                className="w-full h-full object-contain filter drop-shadow"
              />
            ) : (
              <Sword size={10} className="text-mh-slate-600" />
            )}
            <span className="absolute bottom-0 right-0 text-[5px] font-black text-mh-slate-400/80 bg-black/60 rounded px-0.5 leading-none pointer-events-none">
              W
            </span>
          </div>

          {/* Armor Slots */}
          {armorSlots.map((slot) => {
            const m = resolveMonster(slot.piece?.monster_id);
            const slotTitle = slot.piece
              ? `${slot.name}: ${m?.name || slot.piece.id}`
              : `${slot.name}: Empty`;

            return (
              <div
                key={slot.slotKey}
                title={t(slotTitle)}
                className={`w-6 h-6 sm:w-7 sm:h-7 landscape:w-7 landscape:h-7 rounded flex items-center justify-center p-0.5 relative border transition-all shrink-0 ${
                  m?.icon
                    ? 'bg-mh-slate-800/80 border-mh-slate-700/80'
                    : 'bg-mh-slate-850/40 border-dashed border-mh-slate-750'
                }`}
              >
                {m?.icon ? (
                  <img
                    src={m.icon}
                    alt={t(m.name)}
                    className="w-full h-full object-contain filter drop-shadow"
                  />
                ) : (
                  <img
                    src={slot.placeholder}
                    alt={t(slot.name)}
                    className="w-3 h-3 object-contain opacity-20 filter grayscale"
                  />
                )}
                <span className="absolute bottom-0 right-0 text-[5px] font-black text-mh-slate-400/80 bg-black/60 rounded px-0.5 leading-none pointer-events-none">
                  {t(slot.label)}
                </span>
              </div>
            );
          })}

          {/* Thin Divider before Ink */}
          <div className="h-4 w-[1px] bg-mh-slate-700 mx-0.5 shrink-0" />

          {/* Highest Level Ink at the End (Clean symbol, blended on ties) */}
          <div className="shrink-0">
            {highestInk ? (
              highestInk.isTie ? (
                // Blended dual-ink icon for ties
                (() => {
                  const cfgA = getInkConfig(highestInk.inks[0]);
                  const cfgB = getInkConfig(highestInk.inks[1]);
                  return (
                    <div
                      title={t('Tied Inks: {name} & {name2} ({count} pieces each)', { name: cfgA.name, name2: cfgB.name, count: highestInk.count })}
                      className="w-6 h-6 sm:w-7 sm:h-7 landscape:w-7 landscape:h-7 rounded relative overflow-hidden border border-mh-slate-700/90 shadow-sm"
                      style={{
                        background: `linear-gradient(135deg, ${cfgA.glowColor.replace('0.4', '0.25')} 0%, ${cfgA.glowColor.replace('0.4', '0.25')} 48%, rgba(100, 116, 139, 0.5) 50%, ${cfgB.glowColor.replace('0.4', '0.25')} 52%, ${cfgB.glowColor.replace('0.4', '0.25')} 100%)`,
                      }}
                    >
                      <div className="absolute top-0.5 left-0.5">
                        <InkIconComponent iconName={cfgA.iconName} size={9} className={cfgA.text} />
                      </div>
                      <div className="absolute bottom-0.5 right-0.5">
                        <InkIconComponent iconName={cfgB.iconName} size={9} className={cfgB.text} />
                      </div>
                    </div>
                  );
                })()
              ) : (
                // Single highest ink symbol
                (() => {
                  const cfg = getInkConfig(highestInk.inks[0]);
                  return (
                    <div
                      title={t('{name} ({count} pieces)', { name: cfg.name, count: highestInk.count })}
                      className={`w-6 h-6 sm:w-7 sm:h-7 landscape:w-7 landscape:h-7 rounded flex items-center justify-center border relative shadow-sm ${cfg.bg} ${cfg.border}`}
                    >
                      <InkIconComponent iconName={cfg.iconName} size={13} className={cfg.text} />
                    </div>
                  );
                })()
              )
            ) : (
              <div
                title={t('No visages or inks active')}
                className="w-6 h-6 sm:w-7 sm:h-7 landscape:w-7 landscape:h-7 rounded flex items-center justify-center border border-dashed border-mh-slate-750 bg-mh-slate-850/30"
              >
                <Sparkles size={10} className="text-mh-slate-600" />
              </div>
            )}
          </div>
        </div>

        {/* Desktop & Landscape Horizontal View: Upvotes & Date */}
        <div className="hidden sm:flex landscape:flex items-center gap-2.5 text-xs text-mh-slate-400 shrink-0">
          <span className="font-bold text-rarity-3 flex items-center gap-0.5">
            <span>↑</span> {build.upvotes}
          </span>
          <span className="text-[10px] text-mh-slate-500">
            {t(new Date(build.created_at).toLocaleDateString(undefined, { month: 'numeric', day: 'numeric' }))}
          </span>
          <span className="text-rarity-5/80 font-bold group-hover:text-rarity-5 transition-transform group-hover:translate-x-0.5 text-xs">
            →
          </span>
        </div>

        {/* Mobile Portrait Date */}
        <span className="sm:hidden landscape:hidden text-[9px] text-mh-slate-500">
          {t(new Date(build.created_at).toLocaleDateString(undefined, { month: 'short', day: 'numeric' }))}
        </span>
      </div>
    </Link>
  );
}
