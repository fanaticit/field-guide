// ─────────────────────────────────────────────────────────────
// Season1Spoilers — Update 1.1.7.1 / Season 1 ("Molten Sun & Spark of Blue")
// overview on the General tab of /spoilers/.
// Only shown behind login + "Show Spoilers"; never pre-rendered.
// ─────────────────────────────────────────────────────────────
import type { ReactNode } from 'react';
import { Link } from '../../i18n/router';
import {
  Flame,
  Footprints,
  MapPin,
  Swords,
  Sparkles,
  Compass,
  Maximize2,
  Zap,
} from 'lucide-react';
import { useT } from '../../i18n/useT';
import { msg } from '../../i18n/translate';

const S1 = '/images/spoilers/season1/';

interface MonsterChip {
  id: string;
  name: string;
  icon: string;
  note?: string;
}

const NEW_MONSTERS: MonsterChip[] = [
  { id: '111601', name: 'Dodogama', icon: '/images/monsters/MonsterIcon_Dodogama.png', note: msg('24 Dec') },
  { id: '103601', name: 'Lavasioth', icon: '/images/monsters/MonsterIcon_Lavasioth.png', note: msg('24 Dec') },
  { id: '104501', name: 'Uragaan', icon: '/images/monsters/MonsterIcon_Uragaan.png', note: msg('24 Dec') },
  { id: '100202', name: 'Azure Rathalos', icon: '/images/monsters/MonsterIcon_AzureRathalos.png', note: msg('24 Dec') },
  { id: '105701', name: msg('Zinogre'), icon: '/images/monsters/MonsterIcon_Zinogre.png', note: msg('24 Dec') },
  { id: '104301', name: msg('Deviljho'), icon: '/images/monsters/MonsterIcon_Deviljho.png', note: msg('24 Dec') },
  { id: '140005', name: 'Ice/Dragon Elder (140005)', icon: '/images/monsters/MonsterIcon_PrismireMadking.png', note: msg('24 Dec · Mad King') },
  { id: '102701', name: 'Teostra', icon: '/images/monsters/MonsterIcon_Teostra.png', note: msg('21 Jan') },
];

const RADIANT_MONSTERS: MonsterChip[] = [
  { id: '111610', name: 'Radiant Dodogama', icon: '/images/monsters/MonsterIcon_Dodogama_LightingStone.png', note: msg('3 Jan') },
  { id: '103610', name: 'Radiant Lavasioth', icon: '/images/monsters/MonsterIcon_Lavasioth_LightingStone.png', note: msg('10 Jan') },
  { id: '100211', name: 'Radiant Azure Rathalos', icon: '/images/monsters/MonsterIcon_AzureRathalos_LightingStone.png', note: msg('14 Jan') },
  { id: '205510', name: 'Radiant Barnos', icon: '/images/monsters/MonsterIcon_Barnos.png', note: 'Small' },
  { id: '205810', name: 'Radiant Gastodon', icon: '/images/monsters/MonsterIcon_Gastodon.png', note: 'Small' },
];

const KEY_GALLERY = [
  { src: `${S1}s1-prismire-madking-card.webp`, alt: 'Prismire Madking — Dragon Card art' },
  { src: `${S1}s1-prismire-madking-banner.webp`, alt: 'Prismire Madking — Season 1 Elder Dragon splash' },
  { src: `${S1}s1-prismire-madking-closeup.webp`, alt: 'Prismire Madking — Close-up artwork' },
];

function Block({ icon, title, children }: { icon: ReactNode; title: string; children: ReactNode }) {
  const t = useT();
  return (
    <section className="rounded-xl border border-white/10 bg-black/40 p-5 space-y-3">
      <div className="flex items-center gap-2.5 pb-2 border-b border-white/5 text-mh-gold-400">
        {icon}
        <h3 className="font-display text-sm sm:text-base font-bold text-white">{t(title)}</h3>
      </div>
      {children}
    </section>
  );
}

export default function Season1Spoilers({ onImageClick }: { onImageClick: (img: { src: string; alt: string }) => void }) {
  const t = useT();
  return (
    <div className="space-y-6">
      {/* ── Season 1 Hero Header ── */}
      <div className="mho-panel relative overflow-hidden p-5 sm:p-6 border-orange-500/30 shadow-xl space-y-5">
        <div className="flex flex-wrap items-center gap-4">
          <div className="flex h-16 w-16 shrink-0 items-center justify-center rounded-xl border border-orange-500/30 bg-black/50 p-2">
            <img src={`${S1}s1-icon.webp`} alt={t('Season 1')} className="h-full w-full object-contain" />
          </div>
          <div className="min-w-0 flex-1">
            <span className="inline-flex items-center gap-1.5 rounded-full border border-orange-500/35 bg-orange-500/15 px-2.5 py-0.5 text-[10px] font-bold uppercase tracking-wider text-orange-300">
              <Flame size={11} />
              {t('Season 1 · Update 1.1.7.1 · Starts 24 Dec 2026')}
            </span>
            <h2 className="mt-1 font-display text-2xl sm:text-3xl font-extrabold text-white">
              {t('Molten Sun & Spark of Blue')}
            </h2>
            <p className="text-xs sm:text-sm text-mh-slate-400 mt-0.5">
              {t('13 new monsters, a Volcanic Island region, Rarity 17 upgrade cap, Prismire Madking Apex weapons, 72 visages, Investigation Journey 3, and new game mode art.')}
            </p>
          </div>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 items-start">
          <button
            type="button"
            onClick={() => onImageClick({ src: `${S1}s1-key-art.webp`, alt: 'Season 1 Key Art — Molten Sun & Spark of Blue' })}
            className="lg:col-span-8 group relative block aspect-[16/10] w-full rounded-xl overflow-hidden border border-white/10 bg-black/60 cursor-zoom-in shadow-lg"
          >
            <img
              src={`${S1}s1-key-art.webp`}
              alt={t('Season 1 Key Art — Molten Sun & Spark of Blue')}
              className="h-full w-full object-cover object-center group-hover:scale-105 transition-transform duration-300"
            />
            <span className="absolute inset-0 bg-gradient-to-t from-black/80 via-transparent to-transparent opacity-0 group-hover:opacity-100 transition-opacity flex items-end justify-between p-3">
              <span className="text-xs font-semibold text-white drop-shadow">{t('Season 1 Key Art — click to inspect')}</span>
              <Maximize2 size={16} className="text-white drop-shadow" />
            </span>
          </button>

          <div className="lg:col-span-4 grid grid-cols-3 lg:grid-cols-1 gap-2.5">
            {KEY_GALLERY.map((img) => (
              <button
                key={img.src}
                type="button"
                onClick={() => onImageClick(img)}
                className="group relative block aspect-[16/8] lg:aspect-[16/6.4] w-full rounded-xl overflow-hidden border border-white/10 bg-black/60 cursor-zoom-in hover:border-mh-gold-500/50 transition-colors"
              >
                <img
                  src={img.src}
                  alt={t(img.alt)}
                  loading="lazy"
                  className="h-full w-full object-cover object-center group-hover:scale-105 transition-transform duration-300"
                />
                <span className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-black/85 to-transparent px-2.5 py-1.5 text-left text-[10px] font-semibold text-mh-slate-200 truncate">
                  {t(img.alt.split(' — ')[1])}
                </span>
              </button>
            ))}
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 gap-6 md:grid-cols-2">
        {/* ── New Monsters (13) ── */}
        <div className="md:col-span-2">
          <Block icon={<Footprints size={18} />} title={t('New Monsters (13)')}>
            <p className="text-xs sm:text-sm text-mh-slate-300 leading-relaxed">
              {t('They unlock through the season: the main monsters arrive on')}{' '}<strong className="text-white">{t('24 Dec')}</strong>{t(', then the Radiant variants and')}{' '}<strong className="text-white">{t('Teostra')}</strong>{' '}{t('roll out between')}{' '}<strong className="text-white">{t('3 and 21 Jan')}</strong>{t('. Click any monster to view its full hitzones and stats in the Monster Guide.')}
            </p>

            <div className="space-y-3 pt-1">
              <div>
                <p className="mb-2 text-[11px] font-bold uppercase tracking-wider text-orange-300">
                  {t('Fully New to the Game (8)')}
                </p>
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
                  {NEW_MONSTERS.map((m) => (
                    <Link
                      key={m.id}
                      to={`/challenges/monsters?monster=${m.id}`}
                      className="group flex items-center gap-2.5 rounded-xl border border-white/10 bg-mh-slate-900/75 p-2.5 hover:border-orange-500/50 hover:bg-mh-slate-900 transition-all"
                    >
                      <img
                        src={m.icon}
                        alt={t(m.name)}
                        loading="lazy"
                        className="h-10 w-10 shrink-0 object-contain group-hover:scale-110 transition-transform"
                      />
                      <div className="min-w-0">
                        <span className="block text-xs font-bold text-white group-hover:text-orange-300 truncate">
                          {t(m.name)}
                        </span>
                        {m.note && <span className="block text-[10px] text-mh-slate-400 truncate">{t(m.note)}</span>}
                      </div>
                    </Link>
                  ))}
                </div>
              </div>

              <div>
                <p className="mb-2 text-[11px] font-bold uppercase tracking-wider text-amber-300">
                  {t('Radiant Versions (5)')}
                </p>
                <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-2.5">
                  {RADIANT_MONSTERS.map((m) => (
                    <Link
                      key={m.id}
                      to={`/challenges/monsters?monster=${m.id}`}
                      className="group flex items-center gap-2.5 rounded-xl border border-amber-500/20 bg-mh-slate-900/75 p-2.5 hover:border-amber-400/60 hover:bg-mh-slate-900 transition-all"
                    >
                      <img
                        src={m.icon}
                        alt={t(m.name)}
                        loading="lazy"
                        className="h-9 w-9 shrink-0 object-contain group-hover:scale-110 transition-transform"
                      />
                      <div className="min-w-0">
                        <span className="block text-xs font-bold text-white group-hover:text-amber-300 truncate">
                          {t(m.name)}
                        </span>
                        {m.note && <span className="block text-[10px] text-mh-slate-400 truncate">{t(m.note)}</span>}
                      </div>
                    </Link>
                  ))}
                </div>
              </div>
            </div>
          </Block>
        </div>

        {/* ── New Region: Volcanic Island ── */}
        <div className="md:col-span-2">
          <Block icon={<MapPin size={18} />} title={t('New Region: Volcanic Island')}>
            <p className="text-xs sm:text-sm text-mh-slate-300 leading-relaxed">
              {t('The previously unused')}{' '}<strong className="text-white">{t('Volcano')}</strong>{' '}{t('region is now filled in, fitting the')}{' '}<strong className="text-white">{t('“Molten Sun”')}</strong>{' '}{t('season theme, complete with new map icons and loading art. Three sub-areas are named in the art files:')}
            </p>
            <div className="flex flex-wrap gap-2">
              {['Sighing Springs', 'Crystal Cavern', 'Blazing Canyon'].map((area) => (
                <span
                  key={area}
                  className="rounded-lg border border-orange-500/30 bg-orange-500/10 px-3 py-1 text-xs font-bold text-orange-200"
                >
                  {t(area)}
                </span>
              ))}
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-1">
              {[
                { src: `${S1}s1-volcano-region.webp`, alt: 'Volcanic Island — Region overview artwork' },
                { src: `${S1}s1-volcano-canyon.webp`, alt: 'Volcanic Island — Blazing Canyon lava falls' },
              ].map((img) => (
                <button
                  key={img.src}
                  type="button"
                  onClick={() => onImageClick(img)}
                  className="group relative block aspect-[16/10] w-full rounded-xl overflow-hidden border border-white/10 bg-black/60 cursor-zoom-in shadow-md"
                >
                  <img
                    src={img.src}
                    alt={t(img.alt)}
                    loading="lazy"
                    className="h-full w-full object-cover object-center group-hover:scale-105 transition-transform duration-300"
                  />
                  <span className="absolute inset-0 bg-gradient-to-t from-black/80 via-transparent to-transparent flex items-end justify-between p-3">
                    <span className="text-xs font-semibold text-white drop-shadow">{t(img.alt.split(' — ')[1])}</span>
                    <Maximize2 size={14} className="text-white/80 drop-shadow" />
                  </span>
                </button>
              ))}
            </div>
          </Block>
        </div>

        {/* ── Weapons & Armour ── */}
        <Block icon={<Swords size={18} />} title={t('Weapons & Armour')}>
          <ul className="space-y-2 text-xs sm:text-sm text-mh-slate-300 leading-relaxed list-disc list-inside">
            <li>
              <strong className="text-white">{t('Higher upgrade cap (Rarity 17):')}</strong>{' '}{t('every weapon and armour piece can now upgrade past Rarity 14 up to')}{' '}<strong className="text-white">{t('Rarity 17')}</strong>{' '}{t('(~1,900 new upgrade steps, all needing level 56).')}
            </li>
            <li>
              <strong className="text-white">{t('New monster gear:')}</strong> <strong className="text-white">{t('35 new weapons')}</strong>{' '}{t('across all 8 weapon types and')}{' '}<strong className="text-white">{t('10 new 5-piece Rarity-14 armour sets')}</strong>{' '}{t('(including Radiant versions).')}
            </li>
            <li>
              <strong className="text-white">{t('New Apex Challenge (24 Dec):')}</strong> <strong className="text-white">{t('8 new Apex weapons')}</strong>{' '}{t('(one per weapon type), labelled')}{' '}<strong className="text-orange-300">{t('“Prismire Madking”')}</strong>{' '}{t('with its own map icon. Awakening slots unlock at')}{' '}<strong className="text-white">{t('Rarity 15–17')}</strong>{' '}{t('(vs. 10–14 for Ruger Aidal Apex weapons).')}
            </li>
            <li>
              <strong className="text-white">{t('Other gear:')}</strong>
              <ul className="mt-1 ml-5 space-y-1 list-disc text-xs text-mh-slate-400">
                <li>{t('A new 5-piece Season armour set')}</li>
                <li>{t('Ruger Aidal armour gets a')}{' '}<strong className="text-mh-slate-200">{t('Tier IV')}</strong></li>
                <li>{t('A new basic')}{' '}<strong className="text-mh-slate-200">{t('“Adventurers’ Guild”')}</strong>{' '}{t('armour set')}</li>
                <li>{t('Fire / Water / Ice / Thunder / Dragon versions of the')}{' '}<strong className="text-mh-slate-200">{t('Guild Crimson Crest')}</strong>{' '}{t('weapons (no source in data yet)')}</li>
                <li>{t('Legiana-themed season outfit icons')}</li>
              </ul>
            </li>
          </ul>
        </Block>

        {/* ── Skills & Visages ── */}
        <Block icon={<Sparkles size={18} />} title={t('Skills & Visages')}>
          <ul className="space-y-2 text-xs sm:text-sm text-mh-slate-300 leading-relaxed list-disc list-inside">
            <li>
              <strong className="text-white">{t('80 new skill types:')}</strong>{' '}{t('~40 weapon-awakening effects for the new Apex weapons, with the rest from new armour pieces and set bonuses.')}
            </li>
            <li>
              <strong className="text-white">{t('72 new visages:')}</strong>{' '}{t('Fine, Rare, Epic, and Superior versions for every new monster.')}
            </li>
            <li>
              <strong className="text-white">{t('2 new visage sets:')}</strong>{' '}{t('linked to')}{' '}
              <Link to="/challenges/adventurers?adventurer=110001" className="font-semibold text-mh-gold-300 hover:underline">
                {t('Yumia')}
              </Link>{' '}
              {t('and')}{' '}
              <Link to="/challenges/adventurers?adventurer=107004" className="font-semibold text-mh-gold-300 hover:underline">
                {t('Vitrana')}
              </Link>
              .
            </li>
            <li>
              <strong className="text-white">{t('56 visages removed:')}</strong>{' '}{t('all of the old')}{' '}<code className="text-amber-300">“+”</code>{' '}{t('Superior visages (such as')}{' '}<em>{t('Visage: Great Jagras+')}</em>).
            </li>
          </ul>
        </Block>

        {/* ── Activities & New Game Modes ── */}
        <div className="md:col-span-2">
          <Block icon={<Compass size={18} />} title={t('Activities & Upcoming Features')}>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-xs sm:text-sm text-mh-slate-300 leading-relaxed">
              <div className="space-y-2.5">
                <p className="text-[11px] font-bold uppercase tracking-wider text-mh-gold-300">
                  {t('Confirmed in Game Data')}
                </p>
                <ul className="space-y-2 list-disc list-inside">
                  <li>
                    <strong className="text-white">{t('Investigation Journey 3:')}</strong>{' '}{t('6 new steps with Zinogre, Deviljho, Radiant Dodogama, Radiant Lavasioth, and Radiant Azure Rathalos, ending in a grand prize.')}
                  </li>
                  <li>
                    <strong className="text-white">{t('Anonymous Requests (~doubled: 277 → 573):')}</strong>
                    <ul className="mt-1 ml-5 space-y-1 list-disc text-xs text-mh-slate-400">
                      <li>{t('11 new clients')}</li>
                      <li>{t('Many more Radiant-monster requests')}</li>
                      <li>{t('New')}{' '}<strong className="text-mh-slate-200">{t('“Field”')}</strong>{' '}{t('requests (e.g. hunting a monster type with a melee weapon)')}</li>
                    </ul>
                  </li>
                </ul>

                {/* Season Talent icons preview */}
                <div className="pt-2">
                  <p className="text-[11px] font-bold uppercase tracking-wider text-mh-slate-400 mb-2">
                    {t('Season Talents Art Preview')}
                  </p>
                  <div className="flex items-center gap-2.5">
                    {[
                      { src: `${S1}s1-talent-red.webp`, alt: 'Season Talent — Red emblem' },
                      { src: `${S1}s1-talent-yellow.webp`, alt: 'Season Talent — Yellow emblem' },
                      { src: `${S1}s1-talent-green.webp`, alt: 'Season Talent — Green emblem' },
                    ].map((img) => (
                      <button
                        key={img.src}
                        type="button"
                        onClick={() => onImageClick(img)}
                        className="group h-20 w-14 rounded-lg overflow-hidden border border-white/10 bg-black/50 hover:border-mh-gold-500/50 cursor-zoom-in transition-colors"
                      >
                        <img
                          src={img.src}
                          alt={t(img.alt)}
                          loading="lazy"
                          className="h-full w-full object-cover group-hover:scale-105 transition-transform"
                        />
                      </button>
                    ))}
                  </div>
                </div>
              </div>

              <div className="space-y-2.5">
                <p className="text-[11px] font-bold uppercase tracking-wider text-sky-300">
                  {t('From New Art Only (No Mechanics Data Yet)')}
                </p>
                <ul className="space-y-1.5 list-disc list-inside text-xs sm:text-sm">
                  <li><strong className="text-white">{t('Dungeon:')}</strong>{' '}{t('a mode graded S / A / B / C, with season backgrounds.')}</li>
                  <li><strong className="text-white">{t('Bounty Trial:')}</strong>{' '}{t('a card-collection challenge with “Anomaly” stages and reward boxes.')}</li>
                  <li><strong className="text-white">{t('Season Talents:')}</strong>{' '}{t('15 talent icons, likely the season mechanic.')}</li>
                  <li><strong className="text-white">{t('Season Journey:')}</strong>{' '}{t('a new progression screen with a “Growth” button.')}</li>
                  <li><strong className="text-white">{t('Weekly Elder Dragon Challenge:')}</strong>{' '}{t('18 icons.')}</li>
                  <li><strong className="text-white">{t('Returning-Player Event:')}</strong>{' '}{t('3-day login rewards, double rewards, and returnee hunts.')}</li>
                  <li>
                    <strong className="text-white">{t('Misc. art:')}</strong>{' '}{t('crop icons (farming or gathering), “Legend” buttons, 30 new title frames, new emoji & avatar frames, plus new event, shop, and top-up art.')}
                  </li>
                </ul>
              </div>
            </div>
          </Block>
        </div>

        {/* ── Season 2 Early Art Teaser (Kirin) ── */}
        <div className="md:col-span-2">
          <Block icon={<Zap size={18} />} title={t('Early Season 2 Teaser: Kirin (Petal Dance & Dream of Lightning)')}>
            <div className="grid grid-cols-1 sm:grid-cols-12 gap-4 items-center">
              <button
                type="button"
                onClick={() => onImageClick({ src: `${S1}s2-kirin-teaser.webp`, alt: 'Season 2 Teaser — Kirin' })}
                className="sm:col-span-5 group relative block aspect-[16/10] w-full rounded-xl overflow-hidden border border-sky-500/30 bg-black/60 cursor-zoom-in"
              >
                <img
                  src={`${S1}s2-kirin-teaser.webp`}
                  alt={t('Season 2 Teaser — Kirin')}
                  loading="lazy"
                  className="h-full w-full object-cover object-center group-hover:scale-105 transition-transform duration-300"
                />
                <span className="absolute inset-0 bg-gradient-to-t from-black/75 via-transparent to-transparent opacity-0 group-hover:opacity-100 transition-opacity flex items-end justify-between p-2.5">
                  <span className="text-[11px] font-semibold text-white">{t('Click to inspect')}</span>
                  <Maximize2 size={14} className="text-white" />
                </span>
              </button>
              <div className="sm:col-span-7 space-y-1.5 text-xs sm:text-sm text-mh-slate-300 leading-relaxed">
                <p>
                  {t('Season 2 (')}<strong className="text-white">{t('Petal Dance & Dream of Lightning')}</strong>{t(', scheduled for')}{' '}<strong className="text-white">{t('18 Feb 2027')}</strong>{' '}{t('in the season files) also has early key art in the files featuring')}{' '}<strong className="text-sky-300">{t('Kirin')}</strong>{t(', alongside an unscheduled Kirin Gunlance adventurer banner.')}
                </p>
                <p className="text-[11px] text-mh-slate-500">
                  {t('Datamined from the update 1.1.7.1 game files; dates and features can change before release.')}
                </p>
              </div>
            </div>
          </Block>
        </div>
      </div>
    </div>
  );
}
