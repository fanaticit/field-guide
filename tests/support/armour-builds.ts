// ─────────────────────────────────────────────────────────────
// armour-builds.ts — Example builds for the armour page
// (/armory/armour) and what the build panel should show for each.
//
// Where the numbers come from: worked out on 2026-12-04 with the page's
// own rules (src/features/armour-lab/logic.ts) from the live armour,
// upgrade and skill tables, and checked against the live page.
//
//   • "spread" builds: picked so that together they show every skill
//     armour can give (88 skills: 85 on pieces + 3 only from set bonuses)
//     and 18 different set bonuses, all at R14.
//   • "rule" builds: one each for the rules the page applies — lowest
//     rarity, 3-piece bonus, a skill over its cap, pieces above my
//     rarity, pieces fixed at their own rarity, an unfinished set bonus.
//
// Updated 2026-12-24 for Season 1 (game data 1.1.7.1): six renamed skills,
// Kadachi Set -> Tobi-Kadachi Set, and rarity up to R17 (was R14).
// Checked against import/MHO_armour.json and MHO_armour_upgrades.csv.
//
// Updated 2026-12-27 for the Season 1 armour skills (Rarity 15-17, game data
// 1.1.7.2): R15-17 now add season-only skills, so every "Upgrading from R…"
// line that used to say "No more skill changes" now names the R15/R16 change,
// and the "every rarity" tables gain those skills in their R15-17 columns.
// Skills, defence and set bonuses at each build's own rarity are unchanged.
// Worked out with the page's own logic.ts from the live tables.
// At the end of Season 1 (18 Feb 2027) run
// supabase/season-end/S1_downgrade_season_rarity.sql; these lines go back to
// "No more skill changes" until Season 2's armour data is imported
// (tests/10-season-end.spec.ts fails as a reminder until the script has run).
//
// WHEN ARMOUR OR SKILLS ARE UPDATED these numbers will change. Run the
// tests, check in the report that every change is one you expect from
// the update, then update the numbers here in the same commit.
//
// Pieces are listed Helm, Chest, Arms, Coil, Greaves ('' = empty slot).
// Skills are [name, level, wasted levels] in the order the page lists them.
// ─────────────────────────────────────────────────────────────

export interface ArmourExpected {
  pieces: number;
  defence: number;
  skills: [name: string, level: number, wasted: number][];
  /** "Set (have/needed) +1 Skill" or "Set (have/needed) N more for +1 Skill" */
  setBonuses: string[];
  /** The "Upgrading from R…" line */
  next: string;
  /** "Slot · Set — needs R…" for pieces that start above my rarity */
  locked: string[];
  /** "Show your skills at every rarity" table: level of each skill at each rarity from..to */
  table: { from: number; to: number; rows: [name: string, levels: number[]][] } | null;
  /** Message after changing rarity on the page */
  change: string | null;
}

export interface ArmourBuild {
  key: string;
  title: string;
  pieces: string[];
  /** Fixed rarity per slot (null = follows my rarity). Empty = all follow. */
  overrides: (number | null)[];
  rarity: number;
  expected: ArmourExpected;
}

/** Together these show every skill armour can give. */
export const SPREAD_BUILDS: ArmourBuild[] = [
  {
    key: 'spread-1',
    title: 'Great Jagras ×2, Kulu-Ya-Ku, Vespoid ×2 at R14',
    pieces: ['201000101', '201000202', '201000103', '202080804', '202080805'],
    overrides: [],
    rarity: 14,
    expected: {
      pieces: 5,
      defence: 940,
      skills: [
        ['Bento Lover', 2, 0], ['Paralysis Resistance', 2, 0], ['Spirit Bind Blade', 2, 0], ['Stun Resistance', 2, 0],
        ['Counter Boost', 1, 0], ['Critical Element', 1, 0], ['Fearless', 1, 0], ['Fire Resistance', 1, 0],
        ['Health Boost', 1, 0], ['Honey Hunter', 1, 0], ['Intimidator', 1, 0], ['Relentless Pursuit', 1, 0],
        ['Thrifty Meal', 1, 0], ['Weakspot Exploit', 1, 0], ['Windproof', 1, 0],
      ],
      setBonuses: [
        'Great Jagras Set I (2/2) +1 Stun Resistance',
        'Vespoid Set I (2/2) +1 Paralysis Resistance',
        'Kulu-Ya-Ku Set I (1/2) 1 more for +1 All-In',
      ],
      next: 'Next skill change at R16: Relentless Pursuit 1→3, Insight 0→1',
      locked: [],
      table: null,
      change: null,
    },
  },
  {
    key: 'spread-2',
    title: 'Pukei-Pukei ×2, Radiant Kulu-Ya-Ku, Radiant Jyuratodus ×2 at R14',
    pieces: ['201000301', '205010202', '201000303', '206010504', '206010505'],
    overrides: [],
    rarity: 14,
    expected: {
      pieces: 5,
      defence: 946,
      skills: [
        ['Bow Skill Boost', 2, 0], ['Poison Resistance', 2, 0], ['Water Resistance', 2, 0], ['Ballistics', 1, 0],
        ['Battle Spirit', 1, 0], ['Botanical Expert', 1, 0], ['Combo Enhancement', 1, 0], ['Grace Under Pressure', 1, 0],
        ['Health Recovery', 1, 0], ['Hunting Instinct', 1, 0], ['Improviser', 1, 0], ['Insight', 1, 0],
        ['Piercing Strike', 1, 0], ['Radiant Sense', 1, 0], ['Water Damage Up', 1, 0],
      ],
      setBonuses: [
        'Pukei-Pukei Set I (2/2) +1 Poison Resistance',
        'Radiant Jyuratodus Set II (2/2) +1 Water Resistance',
        'Radiant Kulu-Ya-Ku Set II (1/2) 1 more for +1 Insight',
      ],
      next: 'Next skill change at R16: Battle Spirit 1→3',
      locked: [],
      table: null,
      change: null,
    },
  },
  {
    key: 'spread-3',
    title: 'King Beetle ×2, Diablos ×2, Anjanath at R14',
    pieces: ['204081001', '208001602', '204081003', '208001604', '203000705'],
    overrides: [],
    rarity: 14,
    expected: {
      pieces: 5,
      defence: 954,
      skills: [
        ['Dragon Damage Up', 3, 0], ['Ammo Enhancement', 2, 0], ['Pierce', 2, 0], ['Adversity', 1, 0],
        ['Blessing', 1, 0], ['Defense Up', 1, 0], ['Fire Damage Up', 1, 0], ['Flawless', 1, 0],
        ['Geo Expert', 1, 0], ['Guard Technique', 1, 0], ['Health Cycle', 1, 0], ['Honey Hunter', 1, 0],
        ['Sleep Resistance', 1, 0], ['Stamina Conversion', 1, 0], ['Tremor Resistance', 1, 0], ['Weakspot Follow-Up', 1, 0],
      ],
      setBonuses: [
        'King Beetle Set I (2/2) +1 Geo Expert',
        'Diablos Set III (2/2) +1 Tremor Resistance',
        'Anjanath Set I (1/3) 2 more for +1 Fire Damage Up',
      ],
      next: 'Next skill change at R16: Flawless 1→2, Weakspot Follow-Up 1→2',
      locked: [],
      table: null,
      change: null,
    },
  },
  {
    key: 'spread-4',
    title: 'High Metal ×2, Tobi-Kadachi ×2, Radiant Anjanath at R14',
    pieces: ['209082401', '204000602', '209082403', '204010704', '204000605'],
    overrides: [],
    rarity: 14,
    expected: {
      pieces: 5,
      defence: 950,
      skills: [
        ['Stamina Conversion', 4, 0], ['Morph Boost', 2, 0], ['Roar Resistance', 2, 0], ['Thunder Resistance', 2, 0],
        ['Breaker', 1, 0], ['Charge Enhancement', 1, 0], ['Gathering Master', 1, 0], ['Ice Resistance', 1, 0],
        ['Master Climber', 1, 0], ['Quick-Bite', 1, 0], ['Relentless Pursuit', 1, 0], ['Unleashed', 1, 0],
      ],
      setBonuses: [
        'High Metal Set I (2/2) +1 Roar Resistance',
        'Tobi-Kadachi Set II (2/2) +1 Thunder Resistance',
        'Radiant Anjanath Set II (1/2) 1 more for +1 Breaker',
      ],
      next: 'At R15: Battle Spirit 0→1',
      locked: [],
      table: null,
      change: null,
    },
  },
  {
    key: 'spread-5',
    title: 'Ingot ×2, Odogaron ×2, Baan at R14',
    pieces: ['204081401', '211001402', '204081403', '211001404', '210001205'],
    overrides: [],
    rarity: 14,
    expected: {
      pieces: 5,
      defence: 956,
      skills: [
        ['Charge Up', 3, 0], ['Blast Resistance', 2, 0], ['Bleeding Resistance', 2, 0], ['Demonic Strength', 2, 0],
        ['Intimidation', 2, 0], ['Iron Skin', 2, 0], ['Fearless', 1, 0], ['Grace Under Pressure', 1, 0],
        ['Hunting Instinct', 1, 0], ['Offensive Defense', 1, 0], ['Recovery Booster', 1, 0], ['Rejuvenation', 1, 0],
        ['Windproof', 1, 0],
      ],
      setBonuses: [
        'Ingot Set II (2/2) +1 Blast Resistance',
        'Odogaron Set III (2/2) +1 Bleeding Resistance',
        'Baan Set III (1/2) 1 more for +1 Iron Skin',
      ],
      next: 'At R15: Fearless 1→2, Windproof 1→2',
      locked: [],
      table: null,
      change: null,
    },
  },
  {
    key: 'spread-6',
    title: 'Radiant Black Diablos ×2, Radiant Great Girros ×2, Radiant Paolumu at R14',
    pieces: ['212011801', '202011102', '202011103', '211011004', '212011805'],
    overrides: [],
    rarity: 14,
    expected: {
      pieces: 5,
      defence: 968,
      skills: [
        ['Airborne', 3, 0], ['Combo Enhancement', 3, 0], ['Thunder Damage Up', 3, 0], ['Insight', 2, 0],
        ['Tremor Resistance', 2, 0], ['Buddy Boost', 1, 0], ['Desperation', 1, 0], ['Flinching-Free', 1, 0],
        ['Item Master', 1, 0], ['Paralysis Resistance', 1, 0], ['Radiant Power Surge', 1, 0], ['Sturdy Guard', 1, 0],
        ['Suppression Recovery', 1, 0],
      ],
      setBonuses: [
        'Radiant Black Diablos Set VI (2/2) +1 Desperation',
        'Radiant Great Girros Set III (2/2) +1 Buddy Boost',
        'Radiant Paolumu Set IV (1/2) 1 more for +1 Grace Under Pressure',
      ],
      next: 'At R15: Weakspot Follow-Up 0→1',
      locked: [],
      table: null,
      change: null,
    },
  },
  {
    key: 'spread-7',
    title: 'Hornetaur, Legiana ×2, Radiant Pink Rathian ×2 at R14',
    pieces: ['201080901', '210001302', '211011903', '210001304', '211011905'],
    overrides: [],
    rarity: 14,
    expected: {
      pieces: 5,
      defence: 966,
      skills: [
        ['Capacity Boost', 3, 0], ['Blessing', 2, 0], ['Flash Draw', 2, 0], ['Insight', 2, 0],
        ['Carving Pro', 1, 0], ['Dragon Resistance', 1, 0], ['Grace Under Pressure', 1, 0], ['Ice Damage Up', 1, 0],
        ['Ice Resistance', 1, 0], ['Radiant Frenzy', 1, 0], ['Recovery Booster', 1, 0], ['Unshaken Resolve', 1, 0],
        ['Weakspot Exploit', 1, 0], ['Windproof', 1, 0],
      ],
      setBonuses: [
        'Legiana Set III (2/2) +1 Ice Resistance',
        'Radiant Pink Rathian Set V (2/2) +1 Radiant Frenzy',
        'Hornetaur Set I (1/2) 1 more for +1 Dragon Resistance',
      ],
      next: 'At R15: Critical Element 0→1',
      locked: [],
      table: null,
      change: null,
    },
  },
  {
    key: 'spread-8',
    title: 'Kulu-Ya-Ku ×2, Barroth ×2, Rathalos at R14',
    pieces: ['201000201', '201000202', '202000403', '202000404', '208001505'],
    overrides: [],
    rarity: 14,
    expected: {
      pieces: 5,
      defence: 942,
      skills: [
        ['Defense Up', 2, 0], ['Fire Resistance', 2, 0], ['Insight', 2, 0], ['Wrecker', 2, 0],
        ['All-In', 1, 0], ['Breaker', 1, 0], ['Carving Master', 1, 0], ['Guard Technique', 1, 0],
        ['Immovable Stance', 1, 0], ['Muck Resistance', 1, 0], ['Stun Resistance', 1, 0], ['Thrifty Meal', 1, 0],
        ['Weakspot Exploit', 1, 0],
      ],
      setBonuses: [
        'Kulu-Ya-Ku Set I (2/2) +1 All-In',
        'Barroth Set I (2/2) +1 Muck Resistance',
        'Rathalos Set II (1/3) 2 more for +1 Weakspot Exploit',
      ],
      next: 'At R15: Recovery Booster 0→1, Weakspot Follow-Up 0→1',
      locked: [],
      table: null,
      change: null,
    },
  },
  {
    key: 'spread-9',
    title: 'Pukei-Pukei ×2, Hunter ×2, Tzitzi-Ya-Ku at R14',
    pieces: ['201000301', '201000302', '211081503', '211081504', '209000905'],
    overrides: [],
    rarity: 14,
    expected: {
      pieces: 5,
      defence: 944,
      skills: [
        ['Ammo Enhancement', 2, 0], ['Botanical Expert', 2, 0], ['Bow Skill Boost', 2, 0], ['Specimen Expert', 2, 0],
        ['Ballistics', 1, 0], ['Blessing', 1, 0], ['Capture Expert', 1, 0], ['Charged Power Shot', 1, 0],
        ['Geo Expert', 1, 0], ['Health Recovery', 1, 0], ['Improviser', 1, 0], ['Poison Resistance', 1, 0],
        ['Stun Resistance', 1, 0], ['Weakspot Exploit', 1, 0],
      ],
      setBonuses: [
        'Pukei-Pukei Set I (2/2) +1 Poison Resistance',
        'Hunter Set I (2/2) +1 Specimen Expert',
        'Tzitzi-Ya-Ku Set III (1/3) 2 more for +1 Relentless Pursuit',
      ],
      next: 'At R15: Improviser 1→2, Weakspot Exploit 1→2',
      locked: [],
      table: null,
      change: null,
    },
  },
];

const RATHALOS = ['208001501', '208001502', '208001503', '208001504', '208001505'];

/** One build for each rule the page applies. */
export const RULE_BUILDS: ArmourBuild[] = [
  {
    key: 'leather-r1',
    title: 'Lowest rarity: full Leather Set I at R1',
    pieces: ['203080201', '203080202', '203080203', '203080204', '203080205'],
    overrides: [],
    rarity: 1,
    expected: {
      pieces: 5,
      defence: 60,
      skills: [['Fire Resistance', 2, 0], ['Critical Element', 1, 0], ['Iron Skin', 1, 0], ['Item Master', 1, 0], ['Piercing Strike', 1, 0]],
      setBonuses: ['Leather Set I (2/2) +1 Fire Resistance'],
      next: 'Next skill change at R5: Fire Resistance 2→3, Item Master 1→2, Master Climber 0→1, Piercing Strike 1→2, Recovery Booster 0→1',
      locked: [],
      table: null,
      change: null,
    },
  },
  {
    key: 'rathalos-r8',
    title: '3-piece set bonus, part-way through upgrades: full Rathalos Set II at R8',
    pieces: RATHALOS,
    overrides: [],
    rarity: 8,
    expected: {
      pieces: 5,
      defence: 545,
      skills: [
        ['Fire Damage Up', 3, 0], ['Fire Resistance', 3, 0], ['Intimidator', 3, 0], ['Wrecker', 3, 0],
        ['Weakspot Exploit', 2, 0], ['Breaker', 1, 0], ['Health Cycle', 1, 0],
      ],
      setBonuses: ['Rathalos Set II (3/3) +1 Weakspot Exploit'],
      next: 'Next skill change at R10: Breaker 1→2, Fire Damage Up 3→4, Wrecker 3→4',
      locked: [],
      table: {
        from: 6,
        to: 17,
        rows: [
          ['All-In', [0, 0, 0, 0, 0, 0, 0, 0, 0, 1, 1, 1]],
          ['Breaker', [1, 1, 1, 1, 2, 2, 2, 2, 2, 2, 3, 3]],
          ['Fire Damage Up', [3, 3, 3, 3, 4, 4, 4, 4, 4, 4, 4, 4]],
          ['Fire Resistance', [2, 2, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3]],
          ['Health Cycle', [0, 0, 1, 1, 1, 1, 1, 1, 1, 1, 1, 3]],
          ['Intimidator', [1, 1, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3]],
          ['Weakspot Exploit', [2, 2, 2, 2, 2, 2, 2, 2, 2, 2, 3, 3]],
          ['Wrecker', [2, 2, 3, 3, 4, 4, 4, 4, 4, 4, 4, 4]],
        ],
      },
      change: null,
    },
  },
  {
    key: 'vespoid-r5',
    title: 'Skill over its cap: full Vespoid Set I at R5 (Paralysis Resistance 4 of 3)',
    pieces: ['202080801', '202080802', '202080803', '202080804', '202080805'],
    overrides: [],
    rarity: 5,
    expected: {
      pieces: 5,
      defence: 335,
      skills: [['Paralysis Resistance', 3, 1], ['Counter Boost', 2, 0], ['Critical Element', 2, 0], ['Health Boost', 2, 0], ['Windproof', 1, 0]],
      setBonuses: ['Vespoid Set I (2/2) +1 Paralysis Resistance'],
      next: 'Next skill change at R7: Honey Hunter 0→1, Insight 0→1, Windproof 1→2',
      locked: [],
      table: null,
      change: null,
    },
  },
  {
    key: 'radiant-odogaron-r10',
    title: 'Skill over its cap: full Radiant Odogaron Set IV at R10 (Rejuvenation 4 of 3)',
    pieces: ['211011401', '211011402', '211011403', '211011404', '211011405'],
    overrides: [],
    rarity: 10,
    expected: {
      pieces: 5,
      defence: 695,
      skills: [
        ['Demonic Strength', 4, 0], ['Charge Up', 3, 0], ['Combo Enhancement', 3, 0], ['Rejuvenation', 3, 1],
        ['Health Boost', 2, 0], ['Health Cycle', 2, 0], ['All-In', 1, 0], ['Relentless Pursuit', 1, 0],
      ],
      setBonuses: ['Radiant Odogaron Set IV (2/2) +1 Rejuvenation'],
      next: 'Next skill change at R15: Bleeding Resistance 0→1, Hunting Instinct 0→1',
      locked: [],
      table: null,
      change: null,
    },
  },
  {
    key: 'locked-r6',
    title: 'Pieces above my rarity: Radiant Black Diablos Helm and Black Diablos Chest at R6, plus 3 Rathalos',
    pieces: ['212011801', '212001802', '208001503', '208001504', '208001505'],
    overrides: [],
    rarity: 6,
    expected: {
      pieces: 5,
      defence: 603,
      skills: [
        ['Fire Resistance', 2, 0], ['Morph Boost', 2, 0], ['Tremor Resistance', 2, 0], ['Weakspot Exploit', 2, 0],
        ['Wrecker', 2, 0], ['Fearless', 1, 0], ['Guard Technique', 1, 0], ['Intimidator', 1, 0], ['Sturdy Guard', 1, 0],
      ],
      setBonuses: [
        'Rathalos Set II (3/3) +1 Weakspot Exploit',
        'Radiant Black Diablos Set VI (1/2) 1 more for +1 Desperation',
        'Black Diablos Set VI (1/2) 1 more for +1 Sturdy Guard',
      ],
      next: 'Next skill change at R8: Fire Resistance 2→3, Intimidator 1→2, Wrecker 2→3',
      locked: ['Helm · Radiant Black Diablos Set VI — needs R14', 'Chest · Black Diablos Set VI — needs R13'],
      table: {
        from: 6,
        to: 17,
        rows: [
          ['All-In', [0, 0, 0, 0, 0, 0, 0, 0, 0, 1, 1, 1]],
          ['Breaker', [0, 0, 0, 0, 1, 1, 1, 1, 1, 1, 2, 2]],
          ['Fearless', [1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 2, 2]],
          ['Fire Resistance', [2, 2, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3]],
          ['Guard Technique', [1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 2]],
          ['Health Cycle', [0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 2]],
          ['Intimidator', [1, 1, 2, 2, 2, 2, 2, 2, 2, 2, 2, 2]],
          ['Morph Boost', [2, 2, 2, 2, 2, 2, 2, 2, 2, 2, 2, 2]],
          ['Sturdy Guard', [1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1]],
          ['Tremor Resistance', [2, 2, 2, 2, 2, 2, 2, 2, 2, 3, 3, 3]],
          ['Weakspot Exploit', [2, 2, 2, 2, 2, 2, 2, 2, 2, 2, 3, 3]],
          ['Weakspot Follow-Up', [0, 0, 0, 0, 0, 0, 0, 0, 0, 1, 1, 1]],
          ['Wrecker', [2, 2, 3, 3, 4, 4, 4, 4, 4, 4, 4, 4]],
        ],
      },
      change: null,
    },
  },
  {
    key: 'fixed-rarity',
    title: 'Pieces fixed at their own rarity: Rathalos Set II, Helm R6 and Chest R9, the rest at my R14',
    pieces: RATHALOS,
    overrides: [6, 9, null, null, null],
    rarity: 14,
    expected: {
      pieces: 5,
      defence: 767,
      skills: [
        ['Wrecker', 4, 0], ['Fire Damage Up', 3, 0], ['Fire Resistance', 3, 0], ['Breaker', 2, 0],
        ['Intimidator', 2, 0], ['Weakspot Exploit', 2, 0], ['Health Cycle', 1, 0],
      ],
      setBonuses: ['Rathalos Set II (3/3) +1 Weakspot Exploit'],
      next: 'At R15: All-In 0→1',
      locked: [],
      table: null,
      change: null,
    },
  },
  {
    key: 'partial-r12',
    title: 'Unfinished set bonus: 2 Rathalos (needs 3) + 2 Rathian (needs 2), Greaves empty, at R12',
    pieces: ['208001501', '208001502', '207000803', '207000804', ''],
    overrides: [],
    rarity: 12,
    expected: {
      pieces: 4,
      defence: 652,
      skills: [
        ['Fire Damage Up', 4, 0], ['Flash Draw', 2, 0], ['Spirit Bind Blade', 2, 0], ['Botanical Expert', 1, 0],
        ['Breaker', 1, 0], ['Flawless', 1, 0], ['Health Boost', 1, 0], ['Health Cycle', 1, 0],
        ['Intimidator', 1, 0], ['Relentless Pursuit', 1, 0], ['Roar Resistance', 1, 0],
      ],
      setBonuses: ['Rathian Set II (2/2) +1 Health Boost', 'Rathalos Set II (2/3) 1 more for +1 Weakspot Exploit'],
      next: 'Next skill change at R15: Botanical Expert 1→2',
      locked: [],
      table: null,
      change: null,
    },
  },
];

/** Rathalos Set II at R8, then switched to R10 with the page's rarity picker. */
export const RATHALOS_R8 = RULE_BUILDS.find((b) => b.key === 'rathalos-r8')!;
export const RATHALOS_R10: ArmourBuild = {
  key: 'rathalos-r10',
  title: 'Rathalos Set II after switching R8 → R10',
  pieces: RATHALOS,
  overrides: [],
  rarity: 10,
  expected: {
    pieces: 5,
    defence: 680,
    skills: [
      ['Fire Damage Up', 4, 0], ['Wrecker', 4, 0], ['Fire Resistance', 3, 0], ['Intimidator', 3, 0],
      ['Breaker', 2, 0], ['Weakspot Exploit', 2, 0], ['Health Cycle', 1, 0],
    ],
    setBonuses: ['Rathalos Set II (3/3) +1 Weakspot Exploit'],
    next: 'Next skill change at R15: All-In 0→1',
    locked: [],
    table: null,
    change: 'R8 → R10: Breaker 1→2 · Fire Damage Up 3→4 · Wrecker 3→4 · Defence +135',
  },
};

/** Built by clicking on the page: 3 Rathalos + 2 Rathian at R10. */
export const CLICKED_BUILD: ArmourBuild & { clicks: { search: string; buttons: string[] }[] } = {
  key: 'ui-r10',
  title: '3 Rathalos + 2 Rathian at R10, added piece by piece',
  pieces: ['208001501', '208001502', '208001503', '207000804', '207000805'],
  overrides: [],
  rarity: 10,
  clicks: [
    { search: 'Rathalos', buttons: ['Add Rathalos Set II Helm to your build', 'Add Rathalos Set II Chest to your build', 'Add Rathalos Set II Arms to your build'] },
    { search: 'Rathian', buttons: ['Add Rathian Set II Coil to your build', 'Add Rathian Set II Greaves to your build'] },
  ],
  expected: {
    pieces: 5,
    defence: 680,
    skills: [
      ['Fire Damage Up', 4, 0], ['Health Boost', 3, 0], ['Intimidator', 3, 0], ['Roar Resistance', 2, 0],
      ['Spirit Bind Blade', 2, 0], ['Breaker', 1, 0], ['Fire Resistance', 1, 0], ['Flawless', 1, 0],
      ['Health Cycle', 1, 0], ['Weakspot Exploit', 1, 0],
    ],
    setBonuses: ['Rathalos Set II (3/3) +1 Weakspot Exploit', 'Rathian Set II (2/2) +1 Health Boost'],
    next: 'Next skill change at R15: All-In 0→1, Botanical Expert 0→1, Hunting Instinct 0→1',
    locked: [],
    table: null,
    change: null,
  },
};

// ── Stat totals ("What you get") ─────────────────────────────
// Worked out on 2026-12-18 from public.skill_effects (generated from the
// game export by scripts/build_skill_effects_sql.py). always = always on;
// upTo = with every condition met. Stats not listed must not appear.

export interface StatsCase {
  title: string;
  build: Pick<ArmourBuild, 'pieces' | 'overrides' | 'rarity'> & { expected: Pick<ArmourExpected, 'pieces'> };
  stats: Record<string, { always: number; upTo: number }>;
}

export const RADIANT_BLACK_DIABLOS = ['212011801', '212011802', '212011803', '212011804', '212011805'];

export const STATS_CASES: StatsCase[] = [
  {
    title: 'Rathalos Set II at R10: conditional damage, fire and Radiant bonus',
    build: { pieces: RATHALOS, overrides: [], rarity: 10, expected: { pieces: 5 } },
    stats: {
      affinity: { always: 0, upTo: 8 }, // Weakspot Exploit Lv2, weak points only
      damage: { always: 0, upTo: 16 }, // Wrecker Lv4, Great Sword after a stagger
      fire: { always: 12, upTo: 30 }, // Fire Damage Up Lv4: +12%, +30% in total vs Radiant
      elemAttack: { always: 0, upTo: 25 }, // Wrecker Lv4
    },
  },
  {
    title: 'Radiant Black Diablos Set VI at R14: Radiant Power Surge health cost, Desperation',
    build: { pieces: RADIANT_BLACK_DIABLOS, overrides: [], rarity: 14, expected: { pieces: 5 } },
    stats: {
      affinity: { always: 10, upTo: 10 }, // Insight Lv5
      damage: { always: 9, upTo: 44 }, // Radiant Power Surge 9 always; Desperation 23 + Offensive Defense 12
      healthPct: { always: -60, upTo: -60 }, // Radiant Power Surge Lv3: −60% on purpose, keeps you under low-health skill limits
      defence: { always: 0, upTo: 50 }, // Desperation, below 61 health
    },
  },
];
