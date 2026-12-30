// ─────────────────────────────────────────────────────────────
// pages.ts — Titles, descriptions and summary text for every
// public page. Used for <title>/<meta>, the pre-rendered summary
// that appears while an interactive tool loads, the sitemap and
// llms.txt. Edit the wording here; it is not tied to the UI code.
// ─────────────────────────────────────────────────────────────

export interface PageInfo {
  path: string;
  /** <title> text (site name is appended automatically) */
  title: string;
  /** On-page heading in the pre-rendered summary */
  heading: string;
  description: string;
  /** Extra paragraphs for the pre-rendered summary */
  intro?: string[];
  /** Related reference pages shown as links in the summary */
  related?: { label: string; path: string }[];
  /** Section label used for grouping in llms.txt */
  section: 'Home' | 'Armory' | 'Gallery' | 'Challenges' | 'Seasonal' | 'Speed Runs' | 'Reference' | 'About';
}

/** YouTube video for the Investigation Journey guide — paste the link here when it is live. */
export const INVESTIGATION_JOURNEY_VIDEO_URL: string | null = null;

/** YouTube video for the Gallery guide (/gallery) — paste the link here when it is live. */
export const GALLERY_GUIDE_VIDEO_URL: string | null = null;

const REFERENCE_LINKS = {
  monsters: { label: 'Monster list', path: '/monsters/' },
  weapons: { label: 'Weapon list', path: '/weapons/' },
  adventurers: { label: 'Adventurer list', path: '/adventurers/' },
  buddies: { label: 'Buddy list', path: '/buddies/' },
  visages: { label: 'Visage Card list', path: '/visages/' },
};

export const PAGES = {
  home: {
    path: '/',
    title: 'Monster Hunter Outlanders Field Guide – Builds, Visage Cards & Monster Data',
    heading: 'Monster Hunter Outlanders Field Guide',
    description:
      'Free Monster Hunter Outlanders tools: build planner, Visage Card checker and collection tracker, plus monster weaknesses, hitzones, weapons and adventurers.',
    section: 'Home',
  },
  updates: {
    path: '/updates',
    title: 'Monster Hunter Outlanders Game Updates & Patch Notes',
    heading: 'Game Updates',
    description:
      'Monster Hunter Outlanders patch notes and game update summaries, plus what changed on the Field Guide with each update.',
    section: 'Home',
  },
  armory: {
    path: '/armory',
    title: 'Community Builds – Monster Hunter Outlanders Gear Builds',
    heading: 'Community Builds',
    description:
      'Browse Monster Hunter Outlanders gear builds shared by other hunters. Filter by role, weapon type or ink and open any build in the Build Planner.',
    intro: [
      'Search by title, author, hunter or weapon, filter by role, weapon type or ink, and open any build to see its equipment, Visage Cards and skills.',
    ],
    related: [REFERENCE_LINKS.weapons, REFERENCE_LINKS.adventurers],
    section: 'Armory',
  },
  planner: {
    path: '/armory/planner',
    title: 'Build Planner – Monster Hunter Outlanders Loadout Calculator',
    heading: 'Build Planner',
    description:
      'Plan a Monster Hunter Outlanders loadout: pick an adventurer, weapon, armour, buddy and Visage Cards and see every active skill and set bonus add up.',
    intro: [
      'Choose an adventurer and weapon, fill each armour slot, add a buddy and up to five Visage Cards, and the planner totals your skills, set bonuses and ink effects. Save builds to share with the community or export them as an image.',
    ],
    related: [REFERENCE_LINKS.weapons, REFERENCE_LINKS.adventurers, REFERENCE_LINKS.buddies, REFERENCE_LINKS.visages],
    section: 'Armory',
  },
  armour: {
    path: '/armory/armour',
    title: 'Armour Sets & Skill Builder | Monster Hunter Outlanders',
    heading: 'Armour',
    description:
      'Every Monster Hunter Outlanders armour set by monster, with each piece’s skills, the rarity each skill level unlocks, and set bonuses. Filter by skill to plan combinations.',
    intro: [
      'Set the rarity your armour is at, pick the skills you want, and see which pieces have them. Build an example set to see how the skills add up, what is capped, and what the next upgrade adds.',
    ],
    related: [REFERENCE_LINKS.monsters],
    section: 'Armory',
  },
  gallery: {
    path: '/gallery',
    title: 'Gallery – Get Better Visage Cards in Monster Hunter Outlanders',
    heading: 'Gallery: your Visage card toolkit',
    description:
      'How to use the Field Guide’s Visage tools for Monster Hunter Outlanders: read your cards in from a screenshot or video, decide what to lock or meld, build a set for each adventurer, then hunt and repeat.',
    intro: [
      'Start with the Road to Visage Album Lv25 until every monster’s card is Superior. Then check your cards with Check my Card, read a whole ink at once from a screen recording into My Cards, and compare copies to see which to lock, which to assign at Lv 1 and which to leave for Visage Meld’s Quick Add.',
      'Build a Visage set for each adventurer, assign your own cards to it, and set challenges for the cards you still need. Go and hunt, then record your cards again and repeat.',
    ],
    related: [REFERENCE_LINKS.visages],
    section: 'Gallery',
  },
  visageSets: {
    path: '/gallery/sets',
    title: 'Visage Sets – Community Visage Card Builds for Monster Hunter Outlanders',
    heading: 'Visage Sets',
    description:
      'Browse Visage Card sets shared by the community and see which ones you can assemble with the cards you own. Filter by ink set and favourite builds.',
    related: [REFERENCE_LINKS.visages],
    section: 'Gallery',
  },
  visageSet: {
    path: '/gallery/set',
    title: 'Visage Set Builder – Monster Hunter Outlanders',
    heading: 'Visage Set Builder',
    description:
      'Build a Monster Hunter Outlanders Visage Card set: combine core and support cards, see active ink set bonuses and core effects, and share your set.',
    related: [REFERENCE_LINKS.visages],
    section: 'Gallery',
  },
  visageCollection: {
    path: '/gallery/collection',
    title: 'Road to Visage Album Lv25 – Visage Collection Tracker | Monster Hunter Outlanders',
    heading: 'Road to Visage Album Lv25',
    description:
      'Get your Monster Hunter Outlanders Visage Album to level 25: tick off every monster’s Visage card, see which monsters still need Superior (or any rarity), and know what to hunt next.',
    related: [REFERENCE_LINKS.visages, REFERENCE_LINKS.monsters],
    section: 'Gallery',
  },
  visageCheck: {
    path: '/gallery/check',
    title: 'Visage Card Checker – Should You Upgrade or Resketch? | Monster Hunter Outlanders',
    heading: 'Visage Card Checker',
    description:
      'Is your Monster Hunter Outlanders Visage Card good? Rate its base tiers and resketch rolls, see every option and value range, and know when to upgrade.',
    intro: [
      'Enter your card’s base effects and resketch slots to see the tier of each roll and the chance a resketch would beat your current set. The guide below explains base effect tiers, resketch roll quality odds, value ranges and costs.',
    ],
    related: [REFERENCE_LINKS.visages],
    section: 'Gallery',
  },
  challenges: {
    path: '/challenges',
    title: 'Hunter’s Challenges – Monster Hunter Outlanders Collection Goals',
    heading: 'Hunter’s Challenges',
    description:
      'Set collection goals for weapons, armour, Visage Cards, adventurers and buddies in Monster Hunter Outlanders and see which monsters to hunt next.',
    related: [REFERENCE_LINKS.monsters, REFERENCE_LINKS.weapons],
    section: 'Challenges',
  },
  challengeAdventurers: {
    path: '/challenges/adventurers',
    title: 'Adventurers Roster Tracker – Monster Hunter Outlanders',
    heading: 'Adventurers',
    description:
      'Every playable Monster Hunter Outlanders adventurer with role, weapon and element. Track who you have recruited and inspect skills and traits.',
    related: [REFERENCE_LINKS.adventurers],
    section: 'Challenges',
  },
  challengeBuddies: {
    path: '/challenges/buddies',
    title: 'Buddies Collection Tracker – Monster Hunter Outlanders',
    heading: 'Buddies',
    description:
      'Every Monster Hunter Outlanders buddy with rarity, combat role, core passive and abilities. Track your companions and their tier levels.',
    related: [REFERENCE_LINKS.buddies],
    section: 'Challenges',
  },
  challengeMonsters: {
    path: '/challenges/monsters',
    title: 'Monster Field Guide & Study Tracker – Monster Hunter Outlanders',
    heading: 'Monster Field Guide',
    description:
      'Monster Hunter Outlanders monsters with species, elements, weaknesses, hitzones and combat stats. Track your Monster Study progress for each monster.',
    intro: [
      'Browse every monster, their species classification, elements, and vulnerabilities. Filter by species to locate regional fauna and track your Study Progress checklist (Unlocked, Hunt in field for the first time, Photo Taken, Ecological Behavior, Hunted 10+, Gold Crowns, and Custom Goals).',
      'Follow the Investigation Journey unlock path to see how many studies unlock each hidden monster, inspect hitzones, hunt levels, craftable weapons and Visage Cards, and send any research task to your Hunter’s Challenges to monitor during hunts.',
    ],
    related: [REFERENCE_LINKS.monsters, { label: 'Investigation Journey', path: '/investigation-journey/' }],
    section: 'Challenges',
  },
  challengeWeapons: {
    path: '/challenges/weapons',
    title: 'Weapons Collection Tracker – Monster Hunter Outlanders',
    heading: 'Weapons Collection',
    description:
      'Compare Monster Hunter Outlanders weapons at Base or Max Grade stats across every rarity level: attack, affinity, element, sharpness, upgrade materials and highest-damage picks.',
    intro: [
      'View every weapon at its Max Grade or Base stats in one sortable list — compare Attack, Affinity, Element and Sharpness at a glance, filter by weapon type, element or max grade, compare any two weapons side by side across every rarity tier, and send crafting goals to your Hunter’s Challenges.',
    ],
    related: [REFERENCE_LINKS.weapons, REFERENCE_LINKS.monsters],
    section: 'Challenges',
  },
  challengeMeals: {
    path: '/challenges/meals',
    title: 'Meals Tracker – Monster Hunter Outlanders Canteen Recipes',
    heading: 'Meals',
    description:
      'Track your unlocked Monster Hunter Outlanders canteen meals, follow the four buff upgrade ladders, compare Research Point value, and send recipes to Hunter’s Challenges.',
    intro: [
      'Track which canteen meals you have unlocked across Damage, Damage Taken, Healing, Part Break and Special skills. Filter by buff or unlock method, switch to the table to sort by Research Point value, and open the full Meals Guide for step-by-step unlock locations.',
    ],
    related: [{ label: 'Meals Guide & How to Unlock', path: '/meals/' }],
    section: 'Challenges',
  },
  seasonalObjectives: {
    path: '/seasonal/objectives',
    title: 'Anonymous Requests Tracker – Seasonal Objectives | Monster Hunter Outlanders',
    heading: 'Seasonal Objectives',
    description:
      'Track your 10 Monster Hunter Outlanders Anonymous Requests, see which ones you can clear in the same hunt, spot duplicates, and count today\u2019s guaranteed Epic Chest rewards.',
    intro: [
      'Pick the Anonymous Requests you hold and the page groups them into the fewest hunts: same monster, same species or any Radiant, in the same region and with a matching weapon type. It also explains the Epic Chest drop rates and the daily appearance part and Radiant Crystal guarantees.',
    ],
    related: [REFERENCE_LINKS.monsters],
    section: 'Seasonal',
  },
  speedRuns: {
    path: '/speed-runs',
    title: 'Speed Runs – Extreme Free Hunt & Arena Leaderboards | Monster Hunter Outlanders',
    heading: 'Speed Runs',
    description:
      'Monster Hunter Outlanders speed run leaderboards for Extreme Free Hunts, Arena, Radiant Hunt, Monster Challenge, Apex Challenge and events: watch the fastest clears, see each squad and build, and add your own time.',
    intro: [
      'Extreme Free Hunts stay the same every week, so each monster at level 15 and above has its own lasting board, Solo and Co-op.',
      'The Arena changes every Monday. Each week has a Solo board, with a filter for every adventurer you can play, and a Squad board. Radiant Hunt has a new Radiant monster every week, ranked by difficulty and then time. Monster Challenge (Master) changes every two weeks, with a board for each tier, and Apex Challenge has a board for each difficulty, Solo and Co-op. They show the squads and builds each hunter used.',
      'Limited-time events such as When Lightning Trembles have their own section, ranked by Challenge Level and then time. Past events stay there, so you can still watch the best runs.',
      'Turn on spoilers in your profile to see what comes next, with weaknesses, so you can prepare.',
      'To add a run you need a video link and your clear time. Your place shows on your hunter profile.',
    ],
    related: [REFERENCE_LINKS.monsters, REFERENCE_LINKS.adventurers, { label: 'Community Builds', path: '/armory/' }],
    section: 'Speed Runs',
  },
  investigationJourney: {
    path: '/investigation-journey',
    title: 'Investigation Journey – How to Unlock the 10 Hidden Monsters | Monster Hunter Outlanders',
    heading: 'Investigation Journey',
    description:
      'How to unlock Radiant Paolumu, Radiant Rathalos, Black Diablos and the other hidden monsters in Monster Hunter Outlanders: the journey path, requirements and rewards.',
    related: [REFERENCE_LINKS.monsters],
    section: 'Reference',
  },
  meals: {
    path: '/meals',
    title: 'Meals Guide – How to Unlock Every Canteen Meal | Monster Hunter Outlanders',
    heading: 'Canteen Meals Guide',
    description:
      'How to unlock every canteen meal in Monster Hunter Outlanders: recipe scrolls, ingredient unlocks, meal ladders, buffs (Damage, Defence, Healing, Part Break, Felyne Moxie & Safeguard) and costs.',
    related: [{ label: 'Meals Tracker', path: '/challenges/meals/' }],
    section: 'Reference',
  },
  privacy: {
    path: '/privacy',
    title: 'Privacy Policy',
    heading: 'Privacy Policy',
    description: 'How the Monster Hunter Outlanders Field Guide collects, uses and protects your information.',
    section: 'About',
  },
  terms: {
    path: '/terms',
    title: 'Terms of Service',
    heading: 'Terms of Service',
    description: 'Terms of use for the Monster Hunter Outlanders Field Guide, an unofficial community fan project.',
    section: 'About',
  },
} satisfies Record<string, PageInfo>;

export type PageKey = keyof typeof PAGES;

/** Reference (database) section copy, keyed by URL segment. */
export const REFERENCE = {
  monsters: {
    singular: 'Monster',
    plural: 'Monsters',
    title: 'All Monsters – Weaknesses, Hitzones & Stats | Monster Hunter Outlanders',
    description:
      'Every monster in Monster Hunter Outlanders with species, elements, weaknesses, hitzone values and hunt stats. Pick a monster to see where to hit it.',
    toolPath: '/challenges/monsters',
    toolLabel: 'Open the Monster Field Guide',
  },
  weapons: {
    singular: 'Weapon',
    plural: 'Weapons',
    title: 'All Weapons – Stats & Upgrades | Monster Hunter Outlanders',
    description:
      'Every weapon in Monster Hunter Outlanders by type, with highest-damage picks, attack, element, affinity, rarity-by-rarity upgrade stats and source monsters.',
    toolPath: '/challenges/weapons',
    toolLabel: 'Compare & track weapons',
  },
  adventurers: {
    singular: 'Adventurer',
    plural: 'Adventurers',
    title: 'All Adventurers – Roles, Skills & Weapons | Monster Hunter Outlanders',
    description:
      'Every playable adventurer in Monster Hunter Outlanders with role, weapon, element, skills and traits.',
    toolPath: '/challenges/adventurers',
    toolLabel: 'Open the Adventurer tracker',
  },
  buddies: {
    singular: 'Buddy',
    plural: 'Buddies',
    title: 'All Buddies – Companion Skills & Passives | Monster Hunter Outlanders',
    description:
      'Every buddy companion in Monster Hunter Outlanders with rarity, combat role, core passive and skills.',
    toolPath: '/challenges/buddies',
    toolLabel: 'Open the Buddy tracker',
  },
  visages: {
    singular: 'Visage Card',
    plural: 'Visage Cards',
    title: 'All Visage Cards – Core Effects & Inks | Monster Hunter Outlanders',
    description:
      'Every Visage Card in Monster Hunter Outlanders with its monster, core effect, ink types, points and max levels per rarity.',
    toolPath: '/gallery/my-cards',
    toolLabel: 'Open My Cards',
  },
} as const;

export type ReferenceKind = keyof typeof REFERENCE;
export const REFERENCE_KINDS = Object.keys(REFERENCE) as ReferenceKind[];
