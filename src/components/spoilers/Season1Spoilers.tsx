// ─────────────────────────────────────────────────────────────
// Season1Spoilers — Update 1.1.7.1 / Season 1 ("Molten Sun & Spark of Blue")
// overview on the General tab of /spoilers/.
// Only shown behind login + "Show Spoilers"; never pre-rendered.
// ─────────────────────────────────────────────────────────────
import type { ReactNode } from 'react';
import { Link } from 'react-router';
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

const S1 = '/images/spoilers/season1/';

interface MonsterChip {
  id: string;
  name: string;
  icon: string;
  note?: string;
}

const NEW_MONSTERS: MonsterChip[] = [
  { id: '111601', name: 'Dodogama', icon: '/images/monsters/MonsterIcon_Dodogama.png', note: '24 Dec' },
  { id: '103601', name: 'Lavasioth', icon: '/images/monsters/MonsterIcon_Lavasioth.png', note: '24 Dec' },
  { id: '104501', name: 'Uragaan', icon: '/images/monsters/MonsterIcon_Uragaan.png', note: '24 Dec' },
  { id: '100202', name: 'Azure Rathalos', icon: '/images/monsters/MonsterIcon_AzureRathalos.png', note: '24 Dec' },
  { id: '105701', name: 'Zinogre', icon: '/images/monsters/MonsterIcon_Zinogre.png', note: '24 Dec' },
  { id: '104301', name: 'Deviljho', icon: '/images/monsters/MonsterIcon_Deviljho.png', note: '24 Dec' },
  { id: '140005', name: 'Ice/Dragon Elder (140005)', icon: '/images/monsters/MonsterIcon_PrismireMadking.png', note: '24 Dec · Mad King' },
  { id: '102701', name: 'Teostra', icon: '/images/monsters/MonsterIcon_Teostra.png', note: '21 Jan' },
];

const RADIANT_MONSTERS: MonsterChip[] = [
  { id: '111610', name: 'Radiant Dodogama', icon: '/images/monsters/MonsterIcon_Dodogama_LightingStone.png', note: '3 Jan' },
  { id: '103610', name: 'Radiant Lavasioth', icon: '/images/monsters/MonsterIcon_Lavasioth_LightingStone.png', note: '10 Jan' },
  { id: '100211', name: 'Radiant Azure Rathalos', icon: '/images/monsters/MonsterIcon_AzureRathalos_LightingStone.png', note: '14 Jan' },
  { id: '205510', name: 'Radiant Barnos', icon: '/images/monsters/MonsterIcon_Barnos.png', note: 'Small' },
  { id: '205810', name: 'Radiant Gastodon', icon: '/images/monsters/MonsterIcon_Gastodon.png', note: 'Small' },
];

const KEY_GALLERY = [
  { src: `${S1}s1-prismire-madking-card.webp`, alt: 'Prismire Madking — Dragon Card art' },
  { src: `${S1}s1-prismire-madking-banner.webp`, alt: 'Prismire Madking — Season 1 Elder Dragon splash' },
  { src: `${S1}s1-prismire-madking-closeup.webp`, alt: 'Prismire Madking — Close-up artwork' },
];

function Block({ icon, title, children }: { icon: ReactNode; title: string; children: ReactNode }) {
  return (
    <section className="rounded-xl border border-white/10 bg-black/40 p-5 space-y-3">
      <div className="flex items-center gap-2.5 pb-2 border-b border-white/5 text-mh-gold-400">
        {icon}
        <h3 className="font-display text-sm sm:text-base font-bold text-white">{title}</h3>
      </div>
      {children}
    </section>
  );
}

export default function Season1Spoilers({ onImageClick }: { onImageClick: (img: { src: string; alt: string }) => void }) {
  return (
    <div className="space-y-6">
      {/* ── Season 1 Hero Header ── */}
      <div className="mho-panel relative overflow-hidden p-5 sm:p-6 border-orange-500/30 shadow-xl space-y-5">
        <div className="flex flex-wrap items-center gap-4">
          <div className="flex h-16 w-16 shrink-0 items-center justify-center rounded-xl border border-orange-500/30 bg-black/50 p-2">
            <img src={`${S1}s1-icon.webp`} alt="Season 1" className="h-full w-full object-contain" />
          </div>
          <div className="min-w-0 flex-1">
            <span className="inline-flex items-center gap-1.5 rounded-full border border-orange-500/35 bg-orange-500/15 px-2.5 py-0.5 text-[10px] font-bold uppercase tracking-wider text-orange-300">
              <Flame size={11} />
              Season 1 · Update 1.1.7.1 · Starts 24 Dec 2026
            </span>
            <h2 className="mt-1 font-display text-2xl sm:text-3xl font-extrabold text-white">
              Molten Sun &amp; Spark of Blue
            </h2>
            <p className="text-xs sm:text-sm text-mh-slate-400 mt-0.5">
              13 new monsters, a Volcanic Island region, Rarity 17 upgrade cap, Prismire Madking Apex weapons, 72 visages, Investigation Journey 3, and new game mode art.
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
              alt="Season 1 Key Art — Molten Sun & Spark of Blue"
              className="h-full w-full object-cover object-center group-hover:scale-105 transition-transform duration-300"
            />
            <span className="absolute inset-0 bg-gradient-to-t from-black/80 via-transparent to-transparent opacity-0 group-hover:opacity-100 transition-opacity flex items-end justify-between p-3">
              <span className="text-xs font-semibold text-white drop-shadow">Season 1 Key Art — click to inspect</span>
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
                  alt={img.alt}
                  loading="lazy"
                  className="h-full w-full object-cover object-center group-hover:scale-105 transition-transform duration-300"
                />
                <span className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-black/85 to-transparent px-2.5 py-1.5 text-left text-[10px] font-semibold text-mh-slate-200 truncate">
                  {img.alt.split(' — ')[1]}
                </span>
              </button>
            ))}
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 gap-6 md:grid-cols-2">
        {/* ── New Monsters (13) ── */}
        <div className="md:col-span-2">
          <Block icon={<Footprints size={18} />} title="New Monsters (13)">
            <p className="text-xs sm:text-sm text-mh-slate-300 leading-relaxed">
              They unlock through the season: the main monsters arrive on <strong className="text-white">24 Dec</strong>, then the Radiant variants and <strong className="text-white">Teostra</strong> roll out between <strong className="text-white">3 and 21 Jan</strong>. Click any monster to view its full hitzones and stats in the Monster Guide.
            </p>

            <div className="space-y-3 pt-1">
              <div>
                <p className="mb-2 text-[11px] font-bold uppercase tracking-wider text-orange-300">
                  Fully New to the Game (8)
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
                        alt={m.name}
                        loading="lazy"
                        className="h-10 w-10 shrink-0 object-contain group-hover:scale-110 transition-transform"
                      />
                      <div className="min-w-0">
                        <span className="block text-xs font-bold text-white group-hover:text-orange-300 truncate">
                          {m.name}
                        </span>
                        {m.note && <span className="block text-[10px] text-mh-slate-400 truncate">{m.note}</span>}
                      </div>
                    </Link>
                  ))}
                </div>
              </div>

              <div>
                <p className="mb-2 text-[11px] font-bold uppercase tracking-wider text-amber-300">
                  Radiant Versions (5)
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
                        alt={m.name}
                        loading="lazy"
                        className="h-9 w-9 shrink-0 object-contain group-hover:scale-110 transition-transform"
                      />
                      <div className="min-w-0">
                        <span className="block text-xs font-bold text-white group-hover:text-amber-300 truncate">
                          {m.name}
                        </span>
                        {m.note && <span className="block text-[10px] text-mh-slate-400 truncate">{m.note}</span>}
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
          <Block icon={<MapPin size={18} />} title="New Region: Volcanic Island">
            <p className="text-xs sm:text-sm text-mh-slate-300 leading-relaxed">
              The previously unused <strong className="text-white">Volcano</strong> region is now filled in, fitting the <strong className="text-white">“Molten Sun”</strong> season theme, complete with new map icons and loading art. Three sub-areas are named in the art files:
            </p>
            <div className="flex flex-wrap gap-2">
              {['Sighing Springs', 'Crystal Cavern', 'Blazing Canyon'].map((area) => (
                <span
                  key={area}
                  className="rounded-lg border border-orange-500/30 bg-orange-500/10 px-3 py-1 text-xs font-bold text-orange-200"
                >
                  {area}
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
                    alt={img.alt}
                    loading="lazy"
                    className="h-full w-full object-cover object-center group-hover:scale-105 transition-transform duration-300"
                  />
                  <span className="absolute inset-0 bg-gradient-to-t from-black/80 via-transparent to-transparent flex items-end justify-between p-3">
                    <span className="text-xs font-semibold text-white drop-shadow">{img.alt.split(' — ')[1]}</span>
                    <Maximize2 size={14} className="text-white/80 drop-shadow" />
                  </span>
                </button>
              ))}
            </div>
          </Block>
        </div>

        {/* ── Weapons & Armour ── */}
        <Block icon={<Swords size={18} />} title="Weapons & Armour">
          <ul className="space-y-2 text-xs sm:text-sm text-mh-slate-300 leading-relaxed list-disc list-inside">
            <li>
              <strong className="text-white">Higher upgrade cap (Rarity 17):</strong> every weapon and armour piece can now upgrade past Rarity 14 up to <strong className="text-white">Rarity 17</strong> (~1,900 new upgrade steps, all needing level 56).
            </li>
            <li>
              <strong className="text-white">New monster gear:</strong> <strong className="text-white">35 new weapons</strong> across all 8 weapon types and <strong className="text-white">10 new 5-piece Rarity-14 armour sets</strong> (including Radiant versions).
            </li>
            <li>
              <strong className="text-white">New Apex Challenge (24 Dec):</strong> <strong className="text-white">8 new Apex weapons</strong> (one per weapon type), labelled <strong className="text-orange-300">“Prismire Madking”</strong> with its own map icon. Awakening slots unlock at <strong className="text-white">Rarity 15–17</strong> (vs. 10–14 for Ruger Aidal Apex weapons).
            </li>
            <li>
              <strong className="text-white">Other gear:</strong>
              <ul className="mt-1 ml-5 space-y-1 list-disc text-xs text-mh-slate-400">
                <li>A new 5-piece Season armour set</li>
                <li>Ruger Aidal armour gets a <strong className="text-mh-slate-200">Tier IV</strong></li>
                <li>A new basic <strong className="text-mh-slate-200">“Adventurers’ Guild”</strong> armour set</li>
                <li>Fire / Water / Ice / Thunder / Dragon versions of the <strong className="text-mh-slate-200">Guild Crimson Crest</strong> weapons (no source in data yet)</li>
                <li>Legiana-themed season outfit icons</li>
              </ul>
            </li>
          </ul>
        </Block>

        {/* ── Skills & Visages ── */}
        <Block icon={<Sparkles size={18} />} title="Skills & Visages">
          <ul className="space-y-2 text-xs sm:text-sm text-mh-slate-300 leading-relaxed list-disc list-inside">
            <li>
              <strong className="text-white">80 new skill types:</strong> ~40 weapon-awakening effects for the new Apex weapons, with the rest from new armour pieces and set bonuses.
            </li>
            <li>
              <strong className="text-white">72 new visages:</strong> Fine, Rare, Epic, and Superior versions for every new monster.
            </li>
            <li>
              <strong className="text-white">2 new visage sets:</strong> linked to{' '}
              <Link to="/challenges/adventurers?adventurer=110001" className="font-semibold text-mh-gold-300 hover:underline">
                Yumia
              </Link>{' '}
              and{' '}
              <Link to="/challenges/adventurers?adventurer=107004" className="font-semibold text-mh-gold-300 hover:underline">
                Vitrana
              </Link>
              .
            </li>
            <li>
              <strong className="text-white">56 visages removed:</strong> all of the old <code className="text-amber-300">“+”</code> Superior visages (such as <em>Visage: Great Jagras+</em>).
            </li>
          </ul>
        </Block>

        {/* ── Activities & New Game Modes ── */}
        <div className="md:col-span-2">
          <Block icon={<Compass size={18} />} title="Activities & Upcoming Features">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-xs sm:text-sm text-mh-slate-300 leading-relaxed">
              <div className="space-y-2.5">
                <p className="text-[11px] font-bold uppercase tracking-wider text-mh-gold-300">
                  Confirmed in Game Data
                </p>
                <ul className="space-y-2 list-disc list-inside">
                  <li>
                    <strong className="text-white">Investigation Journey 3:</strong> 6 new steps with Zinogre, Deviljho, Radiant Dodogama, Radiant Lavasioth, and Radiant Azure Rathalos, ending in a grand prize.
                  </li>
                  <li>
                    <strong className="text-white">Anonymous Requests (~doubled: 277 → 573):</strong>
                    <ul className="mt-1 ml-5 space-y-1 list-disc text-xs text-mh-slate-400">
                      <li>11 new clients</li>
                      <li>Many more Radiant-monster requests</li>
                      <li>New <strong className="text-mh-slate-200">“Field”</strong> requests (e.g. hunting a monster type with a melee weapon)</li>
                    </ul>
                  </li>
                </ul>

                {/* Season Talent icons preview */}
                <div className="pt-2">
                  <p className="text-[11px] font-bold uppercase tracking-wider text-mh-slate-400 mb-2">
                    Season Talents Art Preview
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
                          alt={img.alt}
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
                  From New Art Only (No Mechanics Data Yet)
                </p>
                <ul className="space-y-1.5 list-disc list-inside text-xs sm:text-sm">
                  <li><strong className="text-white">Dungeon:</strong> a mode graded S / A / B / C, with season backgrounds.</li>
                  <li><strong className="text-white">Bounty Trial:</strong> a card-collection challenge with “Anomaly” stages and reward boxes.</li>
                  <li><strong className="text-white">Season Talents:</strong> 15 talent icons, likely the season mechanic.</li>
                  <li><strong className="text-white">Season Journey:</strong> a new progression screen with a “Growth” button.</li>
                  <li><strong className="text-white">Weekly Elder Dragon Challenge:</strong> 18 icons.</li>
                  <li><strong className="text-white">Returning-Player Event:</strong> 3-day login rewards, double rewards, and returnee hunts.</li>
                  <li>
                    <strong className="text-white">Misc. art:</strong> crop icons (farming or gathering), “Legend” buttons, 30 new title frames, new emoji &amp; avatar frames, plus new event, shop, and top-up art.
                  </li>
                </ul>
              </div>
            </div>
          </Block>
        </div>

        {/* ── Season 2 Early Art Teaser (Kirin) ── */}
        <div className="md:col-span-2">
          <Block icon={<Zap size={18} />} title="Early Season 2 Teaser: Kirin (Petal Dance & Dream of Lightning)">
            <div className="grid grid-cols-1 sm:grid-cols-12 gap-4 items-center">
              <button
                type="button"
                onClick={() => onImageClick({ src: `${S1}s2-kirin-teaser.webp`, alt: 'Season 2 Teaser — Kirin' })}
                className="sm:col-span-5 group relative block aspect-[16/10] w-full rounded-xl overflow-hidden border border-sky-500/30 bg-black/60 cursor-zoom-in"
              >
                <img
                  src={`${S1}s2-kirin-teaser.webp`}
                  alt="Season 2 Teaser — Kirin"
                  loading="lazy"
                  className="h-full w-full object-cover object-center group-hover:scale-105 transition-transform duration-300"
                />
                <span className="absolute inset-0 bg-gradient-to-t from-black/75 via-transparent to-transparent opacity-0 group-hover:opacity-100 transition-opacity flex items-end justify-between p-2.5">
                  <span className="text-[11px] font-semibold text-white">Click to inspect</span>
                  <Maximize2 size={14} className="text-white" />
                </span>
              </button>
              <div className="sm:col-span-7 space-y-1.5 text-xs sm:text-sm text-mh-slate-300 leading-relaxed">
                <p>
                  Season 2 (<strong className="text-white">Petal Dance &amp; Dream of Lightning</strong>, scheduled for <strong className="text-white">18 Feb 2027</strong> in the season files) also has early key art in the files featuring <strong className="text-sky-300">Kirin</strong>, alongside an unscheduled Kirin Gunlance adventurer banner.
                </p>
                <p className="text-[11px] text-mh-slate-500">
                  Datamined from the update 1.1.7.1 game files; dates and features can change before release.
                </p>
              </div>
            </div>
          </Block>
        </div>
      </div>
    </div>
  );
}
