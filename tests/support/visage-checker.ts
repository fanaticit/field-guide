// ─────────────────────────────────────────────────────────────
// visage-checker.ts — Load a card into the Visage Card Checker and
// read what the page shows.
//
// Cards are loaded the way the page restores your last card: through its
// saved-state cookie (mho_visage_checker_state, format v3). That puts the
// exact monster, ink, rarity, level, base rolls, resketch slots, weights
// and adventurer on the page without clicking through every dropdown.
// One test in 6-gallery.spec.ts also enters a card through the controls.
//
// Results are read from the visible text of the page, so the tests check
// what a visitor actually sees.
// ─────────────────────────────────────────────────────────────
import { expect, test, type Page } from '@playwright/test';

export type Quality = 'Rare' | 'Epic' | 'Superior';
export type Element = 'Fire' | 'Water' | 'Thunder' | 'Ice' | 'Dragon';

export interface CheckerExpected {
  /** Label next to Power: 'No adventurer: base power', 'Midori · Fire', 'Fated Adventurer (your Hunter)' */
  wearer: string;
  power: number;
  /** "The same card worn by each element" row. */
  powerByElement: Record<'noMatch' | Element | 'hunterNonElemental', number>;
  pool: number;
  unlockedSlots: number;
  /** Live Roll Rating panel. */
  rating: { rank: 'Rare' | 'Epic' | 'Superior' | 'Unranked'; score: string; detail: string };
  /** Badge on each base slot, e.g. 'Tier 4/4 (10% chance)' or 'Fixed roll'. */
  baseTiers: string[];
  /** Title of the base effects verdict banner. */
  baseVerdict: string;
  /** Resketch analysis (only when every unlocked slot is filled). */
  resketch?: { score: string; percentile: string; chanceBetter: string; cost: string; zenny: string; verdict: string };
  /** Shown instead of the analysis when some unlocked slots are blank. */
  fillPrompt?: string;
  /** Level 1 card: no resketch slots yet. */
  noResketchSlots?: boolean;
}

export interface CheckerCard {
  key: string;
  ink: string;
  inkName: string;
  monster: string;
  visageId: string;
  quality: Quality;
  level: number;
  /** [effect, tier] for each base slot. */
  baseRolls: [string, number][];
  /** [effect, value] for each resketch slot, in slot order. */
  slots: [string, number][];
  /** A named preset ('physical', 'elemental', 'all_attack', 'balanced') or an adventurer element's weights. */
  weights: { preset: string } | { element: Element };
  /** '' = no adventurer; 'default_adventurer' = the player's Hunter. */
  adventurerId: string;
  /** In-game Power readings this card is a copy of. */
  inGame?: string;
  expected: CheckerExpected;
}

const COOKIE = 'mho_visage_checker_state';

/** Same as elementWeights() in VisageCardChecker.tsx. */
const elementWeights = (el: Element) => ({ [`${el} Attack`]: 85, Damage: 5, Defense: 5, 'Physical Attack': 5 });

type CardInput = Pick<CheckerCard, 'visageId' | 'ink' | 'quality' | 'level' | 'slots'> &
  Partial<Pick<CheckerCard, 'baseRolls' | 'weights' | 'adventurerId'>>;

/** The page's saved state for a card. */
export function checkerState(card: CardInput): Record<string, unknown> {
  const s = card.slots.map(([effect, value]) => ({ effect, value }));
  while (s.length < 5) s.push({ effect: '', value: '' as unknown as number });
  const b: { effect: string; tier: number | '' }[] = (card.baseRolls ?? []).map(([effect, tier]) => ({ effect, tier }));
  while (b.length < 2) b.push({ effect: '', tier: '' });
  const state: Record<string, unknown> = {
    v: 3,
    sm: 'monster',
    m: card.visageId,
    i: card.ink,
    q: card.quality,
    l: card.level,
    b,
    s,
    a: card.adventurerId ?? '',
    he: 'None',
  };
  const weights = card.weights ?? { preset: 'physical' };
  if ('preset' in weights) {
    // No weights in the cookie: the page uses its own preset, so a change to a
    // preset in the code shows up in these tests.
    state.p = weights.preset;
  } else {
    state.p = `element:${weights.element}`;
    state.w = elementWeights(weights.element);
  }
  return state;
}

/** Open the checker with this card loaded. */
export async function loadCard(page: Page, card: CardInput): Promise<void> {
  const baseURL = String(test.info().project.use.baseURL);
  await page.context().addCookies([
    { name: COOKIE, value: encodeURIComponent(JSON.stringify(checkerState(card))), url: baseURL },
  ]);
  await openChecker(page);
}

/** Open the checker and wait until the calculator data has loaded. */
export async function openChecker(page: Page): Promise<void> {
  await page.goto('/gallery/check');
  const main = page.locator('#page-main');
  await expect(main).toContainText('Power (rounded down)', { timeout: 30_000 });
  await expect(main).not.toContainText('Loading Visage Calculator Data');
}

export interface CheckerReading {
  ink?: string;
  monster?: string;
  pool?: number;
  unlockedSlots?: number;
  wearer?: string;
  power?: number;
  /** 'part | chip | points', e.g. 'Thunder Attack +48 | × 2 matches element | 96' */
  powerBreakdown: string[];
  powerByElement: Record<string, number>;
  rating: { rank?: string; score?: string; detail?: string };
  baseTiers: string[];
  baseVerdict?: string;
  resketch?: { score?: string; percentile?: string; chanceBetter?: string; cost?: string; zenny?: string; verdict?: string };
  fillPrompt?: string;
  noResketchSlots: boolean;
}

const titleCase = (s: string) => s.toLowerCase().replace(/\b\w/g, (c) => c.toUpperCase());

/** Read everything the checker currently shows. */
export async function readChecker(page: Page): Promise<CheckerReading> {
  return parseCheckerText(await page.locator('#page-main').innerText());
}

/** Pull the values out of the checker's visible text. */
export function parseCheckerText(raw: string): CheckerReading {
  const text = raw.replace(/\r/g, '');
  const get = (re: RegExp) => text.match(re)?.[1]?.trim();

  // Card artwork strip: "4 Pts / Thunder / Tobi-Kadachi / Pool #107 / • / 4/5 Slots"
  const art = text.match(/\d+ Pts\n([^\n]+)\n([^\n]+)\nPool #(\d+|—)\n•\n(\d)\/5 Slots/i);

  // Power breakdown: "Your card right now / <wearer> / <rows…> / Power (rounded down) / 443"
  const bd = text.match(/Your card right now\n([^\n]+)\n([\s\S]*?)\nPower \(rounded down\)\n(\d+)/i);
  const lines = bd ? bd[2].split('\n').map((l) => l.trim()).filter(Boolean) : [];
  const powerBreakdown: string[] = [];
  for (let i = 0; i + 2 < lines.length; i += 3) {
    powerBreakdown.push(`${lines[i]} | ${lines[i + 1]} | ${lines[i + 2]}`);
  }

  // "The same card worn by each element": "No match 347 / Fire 387 / Thunder 443 ★ / …"
  const powerByElement: Record<string, number> = {};
  const els = get(/The same card worn by each element\n([\s\S]*?)\nLevel points by rarity/i) ?? '';
  for (const line of els.split('\n')) {
    const m = line.trim().match(/^(.+?) (\d+)(?: ★)?$/);
    if (m) powerByElement[m[1]] = Number(m[2]);
  }

  // Live Roll Rating: "SUPERIOR ROLL / 32.8 / 100 / Top 3.3%"
  const lr = text.match(/Live Roll Rating\n([^\n]+)\n([^\n]+)\n([^\n]+)/i);

  // Whole lines only: the guide further down the page also mentions a "fixed roll".
  const baseTiers = [...text.matchAll(/^(?:Tier (\d)\/(\d) \((\d+)% chance\)|Fixed roll)$/gim)].map((m) =>
    m[1] ? `Tier ${m[1]}/${m[2]} (${m[3]}% chance)` : 'Fixed roll',
  );

  const hasAnalysis = /Current Set Score\n/i.test(text);
  return {
    ink: art?.[1],
    monster: art?.[2],
    pool: art ? Number(art[3]) : undefined,
    unlockedSlots: art ? Number(art[4]) : undefined,
    wearer: bd?.[1],
    power: bd ? Number(bd[3]) : undefined,
    powerBreakdown,
    powerByElement,
    rating: { rank: lr ? titleCase(lr[1].replace(/ roll$/i, '')) : undefined, score: lr?.[2], detail: lr?.[3] },
    baseTiers,
    // Case-sensitive on purpose: the banner title is in normal case, the badge above it is in capitals.
    // Every title the shared verdict (src/lib/visageBaseVerdict.ts) can give, longest first
    baseVerdict: get(
      /\n(Fixed Elder Base Effects|Must Keep — Max-Tier, Matching Base Effects|Must Keep — Max-Tier Base Roll|High-Tier Matching Base \(Worth Upgrading & Sketching\)|High-Tier Base \(Worth Upgrading & Sketching\)|Good Base Rolls, Mixed Effects|Good Rolls, Mixed Effects|Mixed Base Effects|Weak Base Roll|Decent Base)\n/,
    ),
    resketch: hasAnalysis
      ? {
          score: get(/Current Set Score\n([^\n]+)/i),
          percentile: get(/Percentile Rank\n([^\n]+)/i),
          chanceBetter: get(/Chance Better \/ Roll\n([^\n]+)/i),
          cost: get(/Cost Per Resketch\n([^\n]+)/i),
          zenny: get(/Cost Per Resketch\n[^\n]+\n([^\n]+)/i),
          verdict: get(/\n((?:🏆|💎|🛡️|⚖️|⚡)[^\n]+)/),
        }
      : undefined,
    fillPrompt: get(/(Fill all \d+ unlocked slots? for a reroll verdict \(\d+\/\d+ entered\))/i),
    noResketchSlots: /Resketch slots unlock from card Lv\. 2/i.test(text),
  };
}

/**
 * Wait for the adventurer list to load (it arrives after the card), then
 * check every value the page shows against the expected ones. Uses soft
 * checks so the report lists every value that differs, not just the first.
 */
export async function expectCard(page: Page, want: CheckerExpected): Promise<CheckerReading> {
  await expect
    .poll(async () => (await readChecker(page)).wearer, { message: 'Power label (who wears the card)', timeout: 15_000 })
    .toBe(want.wearer);
  const got = await readChecker(page);

  expect.soft(got.power, 'Power').toBe(want.power);
  expect.soft(got.powerByElement, 'Power for each element').toEqual({
    'No match': want.powerByElement.noMatch,
    Fire: want.powerByElement.Fire,
    Water: want.powerByElement.Water,
    Thunder: want.powerByElement.Thunder,
    Ice: want.powerByElement.Ice,
    Dragon: want.powerByElement.Dragon,
    'Hunter, non-elemental': want.powerByElement.hunterNonElemental,
  });
  expect.soft(got.pool, 'Base effect pool').toBe(want.pool);
  expect.soft(got.unlockedSlots, 'Unlocked resketch slots').toBe(want.unlockedSlots);
  expect.soft(got.rating, 'Live Roll Rating').toEqual(want.rating);
  expect.soft(got.baseTiers, 'Base slot tiers').toEqual(want.baseTiers);
  expect.soft(got.baseVerdict, 'Base effects verdict').toBe(want.baseVerdict);

  if (want.resketch) {
    expect.soft(got.resketch, 'Resketch analysis').toEqual(want.resketch);
  } else {
    expect.soft(got.resketch, 'Resketch analysis should not show yet').toBeUndefined();
  }
  if (want.fillPrompt) expect.soft(got.fillPrompt, 'Prompt to fill the remaining slots').toBe(want.fillPrompt);
  if (want.noResketchSlots) expect.soft(got.noResketchSlots, 'Message: slots unlock from Lv. 2').toBe(true);
  return got;
}
