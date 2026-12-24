// Update 1.1.7.2 — Season 1, “Molten Sun & Spark of Blue”.
// From import/Changes (CHANGES.md, data_changes.csv) and the import/*.csv files.
// Monsters with a later start date are announced in `releases`. Characters and
// banners due after launch stay on the Spoilers page.
import type { PatchNotes } from './types';

const fmt = (n: number) => n.toLocaleString('en-GB');
const pct = (o: number, n: number) => `${n > o ? '+' : ''}${Math.round(((n - o) / o) * 100)}%`;

const ODOGARON_HEALTH: [string, number, number, number][] = [
  ['Hunt', 12, 177307, 160619],
  ['Hunt', 14, 347674, 314952],
  ['Hunt', 16, 476889, 432006],
  ['Extreme Hunt', 16, 3715353, 3365672],
];

const RADIANT_WEAKNESS: [string, string][] = [
  ['Fire', 'Radiant Great Jagras, Barroth, Paolumu, Legiana'],
  ['Water', 'Radiant Kulu-Ya-Ku, Anjanath, Tobi-Kadachi'],
  ['Ice', 'Radiant Jyuratodus, Diablos, Black Diablos, Odogaron'],
  ['Thunder', 'Radiant Pukei-Pukei, Rathian, Rathalos'],
  ['Dragon', 'Radiant Great Girros, Radobaan, Pink Rathian, Tzitzi-Ya-Ku'],
];

export const PATCH_1_1_7_2: PatchNotes = {
  version: '1.1.7.2',
  title: 'Season 1: Molten Sun & Spark of Blue',
  date: '2026-12-24',
  headlines: [
    'Season 1, “Molten Sun & Spark of Blue”, starts 24 Dec at 20:00 UTC and runs until 18 Feb 2027.',
    'Seven new large monsters arrive on 24 Dec at 21:00 UTC: Dodogama, Lavasioth, Uragaan, Azure Rathalos, Zinogre, Deviljho and Umbral Ruger Aidal.',
    'Weapons and armour can now be upgraded to Rarity 17 (was 14).',
    '87 new weapons and 11 new armour sets to forge across the season, including 48 Umbral Ruger Aidal Apex weapons.',
    'A new region, Magma Lake, with three areas to explore.',
    'New Charge Blade adventurer Yumia, plus Investigation Journey 3 and 296 new Anonymous Requests.',
  ],
  releases: [
    { name: 'Radiant Dodogama', icon: '/images/monsters/MonsterIcon_Dodogama_LightingStone.png', at: '2027-01-03T21:00:00Z', detail: 'Weak to Dragon' },
    { name: 'Radiant Lavasioth', icon: '/images/monsters/MonsterIcon_Lavasioth_LightingStone.png', at: '2027-01-10T21:00:00Z', detail: 'Weak to Ice' },
    { name: 'Radiant Azure Rathalos', icon: '/images/monsters/MonsterIcon_AzureRathalos_LightingStone.png', at: '2027-01-14T21:00:00Z', detail: 'Weak to Dragon' },
    { name: 'Teostra', icon: '/images/monsters/MonsterIcon_Teostra.png', at: '2027-01-21T21:00:00Z', detail: 'Elder Dragon. Weak to Water and Ice' },
  ],
  spoilerNotice:
    'More characters and banners are due later in the season. Their names, dates and art are on the Spoilers page.',
  sections: [
    {
      id: 'season-1-monsters',
      title: 'New Monsters',
      icon: 'new',
      wide: true,
      summary: 'Available from 24 Dec at 21:00 UTC. Open a monster for its hitzones, breakable parts, gear and Visages.',
      cards: [
        { name: 'Dodogama', icon: '/images/monsters/MonsterIcon_Dodogama.png', to: '/monsters/dodogama/', detail: 'Fanged Wyvern · Blast. Weak to Thunder' },
        { name: 'Lavasioth', icon: '/images/monsters/MonsterIcon_Lavasioth.png', to: '/monsters/lavasioth/', detail: 'Piscine Wyvern · Fire. Weak to Water' },
        { name: 'Uragaan', icon: '/images/monsters/MonsterIcon_Uragaan.png', to: '/monsters/uragaan/', detail: 'Brute Wyvern · Fire and Sleep. Weak to Water' },
        { name: 'Azure Rathalos', icon: '/images/monsters/MonsterIcon_AzureRathalos.png', to: '/monsters/azure-rathalos/', detail: 'Flying Wyvern · Fire and Poison. Weak to Dragon' },
        { name: 'Zinogre', icon: '/images/monsters/MonsterIcon_Zinogre.png', to: '/monsters/zinogre/', detail: 'Fanged Wyvern · Thunder. Weak to Ice' },
        { name: 'Deviljho', icon: '/images/monsters/MonsterIcon_Deviljho.png', to: '/monsters/deviljho/', detail: 'Brute Wyvern · Dragon. Weak to Thunder and Dragon' },
        { name: 'Umbral Ruger Aidal', icon: '/images/monsters/MonsterIcon_PrismireMadking.png', to: '/monsters/umbral-ruger-aidal/', detail: 'Elder Dragon. Weak to Ice and Dragon' },
      ],
      links: [
        { label: 'Radiant Barnos', to: '/monsters/radiant-barnos/' },
        { label: 'Radiant Gastodon', to: '/monsters/radiant-gastodon/' },
        { label: 'All monsters', to: '/monsters/' },
      ],
      note: 'Two small monsters, Radiant Barnos and Radiant Gastodon, are new as well.',
    },
    {
      id: 'season-1-weapons',
      title: 'New Weapons',
      icon: 'items',
      wide: true,
      summary: 'Forged from the new monsters, starting at Rarity 14. The Apex weapons need materials from the new Apex Challenge, which opens 24 Dec at 20:00 UTC.',
      groups: [
        {
          title: 'Dodogama',
          to: '/monsters/dodogama/',
          note: 'Blast weapons',
          items: [
            { label: 'Gama Cannon', to: '/weapons/gama-cannon-vi/', detail: 'Heavy Bowgun' },
            { label: 'Gama Pilebunker', to: '/weapons/gama-pilebunker-vi/', detail: 'Lance' },
            { label: 'Gama Silt', to: '/weapons/gama-silt-vi/', detail: 'Charge Blade' },
          ],
        },
        {
          title: 'Lavasioth',
          to: '/monsters/lavasioth/',
          note: 'Fire weapons',
          items: [
            { label: 'Lava Blaze', to: '/weapons/lava-blaze-vi/', detail: 'Great Sword' },
            { label: 'Lava Cyclone', to: '/weapons/lava-cyclone-vi/', detail: 'Dual Blades' },
          ],
        },
        {
          title: 'Uragaan',
          to: '/monsters/uragaan/',
          note: 'Fire weapons',
          items: [
            { label: 'Brazenridge', to: '/weapons/brazenridge-vi/', detail: 'Long Sword' },
            { label: 'Brazencord', to: '/weapons/brazencord-vi/', detail: 'Bow' },
            { label: 'Brass Breaker', to: '/weapons/brass-breaker-vi/', detail: 'Hammer' },
          ],
        },
        {
          title: 'Azure Rathalos',
          to: '/monsters/azure-rathalos/',
          note: 'Fire weapons',
          items: [
            { label: 'Wyvern Blade "Azure"', to: '/weapons/wyvern-blade-azure-vi/', detail: 'Long Sword' },
            { label: 'Azure Mightbow', to: '/weapons/azure-mightbow-vi/', detail: 'Bow' },
            { label: 'Blue Wing', to: '/weapons/blue-wing-vi/', detail: 'Great Sword' },
            { label: 'Blue Tail', to: '/weapons/blue-tail-vi/', detail: 'Lance' },
            { label: 'Halberion Blade', to: '/weapons/halberion-blade-vi/', detail: 'Charge Blade' },
          ],
        },
        {
          title: 'Zinogre',
          to: '/monsters/zinogre/',
          note: 'Thunder weapons',
          items: [
            { label: 'Usurper\'s Boltslicer', to: '/weapons/usurpers-boltslicer-vi/', detail: 'Long Sword' },
            { label: 'Usurper\'s Rumble', to: '/weapons/usurpers-rumble-vi/', detail: 'Bow' },
            { label: 'Severing Bolt', to: '/weapons/severing-bolt-vi/', detail: 'Great Sword' },
            { label: 'Usurper\'s Fulgur', to: '/weapons/usurpers-fulgur-vi/', detail: 'Dual Blades' },
            { label: 'Mightning', to: '/weapons/mightning-vi/', detail: 'Heavy Bowgun' },
            { label: 'Thunderpierce', to: '/weapons/thunderpierce-vi/', detail: 'Lance' },
            { label: 'Usurper\'s Lightning', to: '/weapons/usurpers-lightning-vi/', detail: 'Charge Blade' },
            { label: 'Usurper\'s Thunder', to: '/weapons/usurpers-thunder-vi/', detail: 'Hammer' },
          ],
        },
        {
          title: 'Deviljho',
          to: '/monsters/deviljho/',
          note: 'Dragon weapons',
          items: [
            { label: 'Reaver "Cruelty"', to: '/weapons/reaver-cruelty-vi/', detail: 'Long Sword' },
            { label: 'Insurgent\'s Bow', to: '/weapons/insurgents-bow-vi/', detail: 'Bow' },
            { label: 'Berserker Sword', to: '/weapons/berserker-sword-vi/', detail: 'Great Sword' },
            { label: 'Wrath & Rancor', to: '/weapons/wrath-and-rancor-vi/', detail: 'Dual Blades' },
            { label: 'Gluttonous Cannon', to: '/weapons/gluttonous-cannon-vi/', detail: 'Heavy Bowgun' },
            { label: 'Grief Lance', to: '/weapons/grief-lance-vi/', detail: 'Lance' },
            { label: 'Tyrant\'s Charge Blade', to: '/weapons/tyrants-charge-blade-vi/', detail: 'Charge Blade' },
            { label: 'Devil\'s Due', to: '/weapons/devils-due-vi/', detail: 'Hammer' },
          ],
        },
        {
          title: 'Umbral Ruger Aidal (Apex)',
          to: '/monsters/umbral-ruger-aidal/',
          note: 'Full names end in “- Accursed”. Each also comes in Water, Fire, Ice, Thunder and Dragon versions, 48 in total',
          items: [
            { label: 'Manic Précieuse', to: '/weapons/manic-precieuse-accursed/', detail: 'Long Sword' },
            { label: 'Insensate Rabicano', to: '/weapons/insensate-rabicano-accursed/', detail: 'Bow' },
            { label: 'Delirant Murgleys', to: '/weapons/delirant-murgleys-accursed/', detail: 'Great Sword' },
            { label: 'Unhinged Balisarda', to: '/weapons/unhinged-balisarda-accursed/', detail: 'Dual Blades' },
            { label: 'Tormented Agramante', to: '/weapons/tormented-agramante-accursed/', detail: 'Heavy Bowgun' },
            { label: 'Phrenetic Rodomonte', to: '/weapons/phrenetic-rodomonte-accursed/', detail: 'Lance' },
            { label: 'Haunted Roncevaux', to: '/weapons/haunted-roncevaux-accursed/', detail: 'Charge Blade' },
            { label: 'Irascible Termagant', to: '/weapons/irascible-termagant-accursed/', detail: 'Hammer' },
          ],
        },
        {
          title: 'Radiant Dodogama',
          comingAt: '2027-01-03T21:00:00Z',
          note: 'Same weapon types as the regular version',
          items: [
            { label: 'Radiant Gama Cannon', detail: 'Heavy Bowgun' },
            { label: 'Radiant Gama Pilebunker', detail: 'Lance' },
            { label: 'Radiant Gama Silt', detail: 'Charge Blade' },
          ],
        },
        {
          title: 'Radiant Lavasioth',
          comingAt: '2027-01-10T21:00:00Z',
          note: 'Same weapon types as the regular version',
          items: [
            { label: 'Radiant Lava Blaze', detail: 'Great Sword' },
            { label: 'Radiant Lava Cyclone', detail: 'Dual Blades' },
          ],
        },
        {
          title: 'Radiant Azure Rathalos',
          comingAt: '2027-01-14T21:00:00Z',
          note: 'Same weapon types as the regular version',
          items: [
            { label: 'Radiant Wyvern Blade "Azure"', detail: 'Long Sword' },
            { label: 'Radiant Azure Mightbow', detail: 'Bow' },
            { label: 'Radiant Blue Wing', detail: 'Great Sword' },
            { label: 'Radiant Blue Tail', detail: 'Lance' },
            { label: 'Radiant Halberion Blade', detail: 'Charge Blade' },
          ],
        },
      ],
      links: [
        { label: 'All weapons', to: '/weapons/' },
        { label: 'Compare weapons', to: '/challenges/weapons' },
      ],
      note: 'The files also hold 40 elemental Guild Crimson Crest weapons, but nothing in the data says how to get them yet, so they aren’t counted here.',
    },
    {
      id: 'season-1-armour',
      title: 'New Armour Sets',
      icon: 'items',
      wide: true,
      summary: 'Every set has five pieces. The monster sets start at Rarity 14. Each link opens the monster’s page, with its armour, weapons and materials.',
      groups: [
        {
          title: 'Available with the season',
          items: [
            { label: 'Dodogama Set', to: '/monsters/dodogama/', detail: '2 pieces: Thrifty Meal +1' },
            { label: 'Lavasioth Set', to: '/monsters/lavasioth/', detail: '2 pieces: Recovery Booster +1' },
            { label: 'Uragaan Set', to: '/monsters/uragaan/', detail: '2 pieces: Defense Up +1' },
            { label: 'Azure Rathalos Set', to: '/monsters/azure-rathalos/', detail: '2 pieces: Master Climber +1' },
            { label: 'Zinogre Set', to: '/monsters/zinogre/', detail: '2 pieces: Intimidator +1' },
            { label: 'Deviljho Set', to: '/monsters/deviljho/', detail: '2 pieces: Quick-Bite +1' },
            { label: 'Umbral Ruger Aidal Set', to: '/monsters/umbral-ruger-aidal/', detail: '2 pieces: Skyglow Suppression +1' },
            { label: 'Adventurers’ Guild Set', to: '/armory/armour', detail: 'Rarity 1 · 2 pieces: Adversity +1' },
          ],
        },
        {
          title: 'Arriving in January',
          items: [
            { label: 'Radiant Dodogama Set', detail: '3 Jan · 2 pieces: Suppression Recovery +1' },
            { label: 'Radiant Lavasioth Set', detail: '10 Jan · 2 pieces: Improviser +1' },
            { label: 'Radiant Azure Rathalos Set', detail: '14 Jan · 2 pieces: Perfect +1' },
          ],
        },
        {
          title: 'Now forgeable',
          items: [
            { label: 'Ruger Aidal Set', to: '/monsters/ruger-aidal/', detail: 'Rarity 9 · 3 pieces: Weakspot Follow-Up +1' },
          ],
        },
      ],
      links: [{ label: 'Compare armour and skills', to: '/armory/armour' }],
    },
    {
      id: 'rarity-17',
      title: 'Upgrade Cap Raised to Rarity 17',
      icon: 'progression',
      summary: 'Existing weapons and armour gain three more upgrade steps, and the final one has to wait for January.',
      bullets: [
        'Rarity 15: weapons need Dodogama Wyvern Gems. Armour needs Dodogama, Lavasioth or Zinogre gems. Requires level 56.',
        'Rarity 16: weapons need Uragaan Wyvern Gems. Armour needs Uragaan, Azure Rathalos or Deviljho gems.',
        'Rarity 17: weapons need Radiant Dodogama Wyvern Gems (from 3 Jan). Armour needs gems from Radiant Dodogama, Radiant Lavasioth (10 Jan) or Radiant Azure Rathalos (14 Jan).',
        'Umbral Ruger Aidal Apex weapons use Radiant Blaze Crystals instead, and their awakening slots open at Rarity 15, 16 and 17.',
      ],
    },
    {
      id: 'magma-lake',
      title: 'New Region: Magma Lake',
      icon: 'content',
      summary: 'A volcanic region with three areas: Steaming Hot Springs, Crystal Cave and Lava Canyon.',
      bullets: ['Four of the new Anonymous Requests send you there, including one for Radiant monsters.'],
    },
    {
      id: 'season-1-modes',
      title: 'Game Modes and Challenges',
      icon: 'content',
      wide: true,
      summary: 'Hunting modes get far more stages this season. These come from the stage files, so some may open later in the season.',
      bullets: [
        'Apex Challenge: the new season is against Umbral Ruger Aidal and opens 24 Dec at 20:00 UTC. Tiers in the earlier Ruger Aidal season now unlock by owning a Rarity 9 or Rarity 13 Ruger Aidal Apex weapon.',
        'Monster Challenge (Master): four new tiers, Master 6 to 9, with 8 stages each. One Master 8 stage takes place in a new arena, with fights against Ruger Aidal and Umbral Ruger Aidal.',
        'Marathon Hunt: a new Difficulty VI, and roughly twice as many courses at every difficulty.',
        'Radiant Hunt: six more rotations are ready – Great Girros, Rathian, Odogaron, Radobaan, Legiana and Black Diablos.',
        'Bounty Contest: 8 new levels with Great Girros, Jyuratodus, Barroth, Radiant Great Jagras and Radiant Barroth, plus 12 more Anomaly modifiers.',
        'Limited-time challenges are set up for Zinogre, Deviljho and Teostra. The files don’t give dates for them.',
        'Free Hunt and Extreme Free Hunt: a hunt for each new monster except Teostra and Umbral Ruger Aidal.',
        'Story: new Chapter 7 main quests and four side quests.',
      ],
    },
    {
      id: 'radiant-elements',
      title: 'Radiant Monsters: Weak Element Hits Much Harder',
      icon: 'balance',
      wide: true,
      summary: 'The elemental hitzone values for each Radiant monster’s main weakness go up a lot, often to about double. Bringing the right element matters more now.',
      table: {
        caption: 'Element whose hitzone values rose, by Radiant monster',
        headers: ['Bring', 'Against'],
        rows: RADIANT_WEAKNESS,
      },
      note: 'For example, some Radiant Great Jagras parts go from 244 to 500 against Fire. A few of these monsters take slightly less from their other elements.',
    },
    {
      id: 'season-1-balance',
      title: 'Monster Health and Attack',
      icon: 'health',
      summary: 'Radiant Odogaron loses about 9% health in every mode.',
      table: {
        caption: 'Radiant Odogaron health changes in update 1.1.7.2',
        headers: ['Mode', 'Before', 'After', 'Change'],
        rows: ODOGARON_HEALTH.map(([mode, lv, o, n]) => [`${mode} Lv ${lv}`, fmt(o), fmt(n), pct(o, n)]),
      },
      bullets: [
        'Radiant Great Jagras (level 15 hunt) gains 12% health: 758,459 → 848,461.',
        'Extreme Hunts: 5 less attack for Black Diablos and for Radiant Rathalos, Legiana, Radobaan, Pink Rathian and Black Diablos.',
      ],
    },
    {
      id: 'season-1-recruitment',
      title: 'New Adventurer, Buddies and Banners',
      icon: 'recruitment',
      bullets: [
        'Yumia (SSR, Charge Blade, Dragon, Assault) is featured in Blight of Thorns, 24 Dec 20:00 UTC to 22 Jan 02:59 UTC.',
        'Arkaya returns in the rotating banner Pillar of the Desert on the same dates.',
        'Freya’s Crimson Authority banner also runs until 22 Jan. Stylia’s Heart of the Thaw ends 24 Dec at 19:59 UTC.',
        'New buddies: Tuva (R) comes with Yumia, and Thornwind (SSR) comes from Rutaco’s Rumbling Furnace.',
      ],
      links: [
        { label: 'Yumia', to: '/adventurers/yumia/' },
        { label: 'Arkaya', to: '/adventurers/arkaya/' },
        { label: 'Tuva', to: '/buddies/tuva/' },
        { label: 'Thornwind', to: '/buddies/thornwind/' },
      ],
    },
    {
      id: 'journey-3',
      title: 'Investigation Journey 3 and Requests',
      icon: 'progression',
      bullets: [
        'Journey 3 adds six steps: Zinogre, Deviljho, Radiant Dodogama, Radiant Lavasioth, Radiant Azure Rathalos and a grand prize.',
        'Journeys 1 and 2 are quicker: each unlock needs 120 fewer Investigation Notes studies. The first now needs 30 instead of 150.',
        'Anonymous Requests go from 277 to 573, including more Radiant and field hunts.',
      ],
      links: [
        { label: 'Investigation Journey', to: '/investigation-journey/' },
        { label: 'Seasonal objectives', to: '/seasonal/objectives' },
      ],
    },
    {
      id: 'visages-skills',
      title: 'Visages and Skills',
      icon: 'items',
      bullets: [
        '72 new Visages: Fine, Rare, Epic and Superior versions for each new monster.',
        'New Visage set Unyielding Destroyer – 2 pieces: Dragon damage +5%. 4 pieces: elemental damage +20% for 60s after hitting the same part 5 times in a row.',
        'New Visage set Lord of the Storm – 2 pieces: Ice damage +5%. 4 pieces: elemental damage +20%, and Ice damage +10% for 90s after a successful Guard.',
        'Kushala Daora’s Tempest is labelled “S0 only”, so its set bonus should stop when Season 0 ends on 24 Dec.',
        'All 56 “+” Visages, such as Great Jagras+, are gone from the files.',
        '80 new skill types, including the Synergic family and elemental Surge skills.',
      ],
      links: [{ label: 'All Visages', to: '/visages/' }],
    },
    {
      id: 'season-1-events',
      title: 'Events',
      icon: 'content',
      bullets: [
        'Return to the Hunt: a three-day check-in for returning players.',
        'Hunting Invitation and By the Campfire: two login events.',
        'Blight of Thorns: try Yumia in a trial stage for rewards.',
        'S1 Top-Up Gift: rewards for topping up Crimson Crest Coins.',
      ],
    },
    {
      id: 'season-1-adventurers',
      title: 'Adventurer Changes',
      icon: 'balance',
      bullets: [
        'Madelyn and Stylia: Regenerative Factor now gives 0.5% Skill 2 and 3 damage per 1% extra Ultimate charge efficiency, not 5%. Its bonus to Ultimate recovery drops from 20% to 2%. This may be a text correction rather than a nerf.',
        'Luka: Arc Slash is now Arc Drift, and Swift Follow-Up is now Thunder Blade Follow-up.',
        'Keres’ Keepsake is now called Cruelclaw Shatterblade, and Rhodes’ title is now Pounding Smith.',
        'Barim and Reefcore: their Core Passives now say they need an ultimate to suppress the monster.',
      ],
    },
    {
      id: 'season-1-fixes',
      title: 'Renames and Smaller Changes',
      icon: 'fixes',
      wide: true,
      bullets: [
        'Skills renamed: Peril Averted → Close Call, Instinct → All-In, Deterrence → Intimidator, Honey Harvester → Honey Hunter, Carve Master → Carving Master, Unflinching Carver → Carving Pro, Capturing Expert → Capture Expert.',
        'Meals renamed: Lava Cocoa Cake → Melty Chocolate Tart, Golden Tonic Soup → Nourishing Goldspring Broth.',
        'Armour set names lose their tier number, so “Great Jagras Set I” is now “Great Jagras Set”.',
        'Visage Boxes that came from Palico’s Secret Treasure are now listed in the Season Shop.',
        'Monster descriptions, ecology notes and hunting tips were rewritten for around 50 monsters.',
      ],
    },
  ],
  disclaimer:
    'Values come straight from the game files, not official patch notes. Dates and content can still change. Health and attack are the game’s internal base values; in-game fights may scale them for squads.',
};
