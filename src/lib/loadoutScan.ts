// ─────────────────────────────────────────────────────────────
// Loadout scan — turns the text read from the game's Adventurer screens (screenshots or
// video frames) into Build Planner picks: adventurer, weapon, the five armour pieces,
// buddy and the Core visage.
//
// Four screens are understood (the title bar isn't read reliably, so each is told apart
// by what its right-hand panel says):
//   • Adventurer/Attribute — the adventurer's name, element and weapon type. A name that
//     isn't an adventurer in the database (the Hunter's own name) means the Fated Adventurer.
//   • Adventurer/Equipment — the weapon and five armour tiles down the left (fixed order:
//     weapon, head, chest, arms, waist, legs), each with its name and "13/15" rarity.
//   • Adventurer/Visage   — "Visage: <name>" and "Ink of …" under the big (Core) card.
//   • Adventurer/Buddy    — "SSR Aryo".
//
// OCR is never perfect, so every read is snapped to the closest real name, and a read that
// isn't close to anything is left empty for the hunter to pick. No imports: kept pure so it
// can be tested on its own (see tests/loadout-scan.test.mjs).
// ─────────────────────────────────────────────────────────────

export type LoadoutScreen = 'attribute' | 'equipment' | 'visage' | 'buddy' | 'unknown';
export type ArmourSlot = 'Head' | 'Chest' | 'Arms' | 'Waist' | 'Legs';
export const ARMOUR_SLOTS: ArmourSlot[] = ['Head', 'Chest', 'Arms', 'Waist', 'Legs'];

/** One line of text; y is 0 (top) – 1 (bottom) within the area it was read from */
export interface ReadLine {
  text: string;
  y: number;
}

/** What was read from one screen */
export interface ScreenReads {
  /** The right-hand panel */
  right: ReadLine[];
  /** The left part (title, equipment list, the big visage card) */
  left: ReadLine[];
  /** Equipment screen: the text of each of the six tiles, one entry per read (pass) */
  tiles?: string[][];
  /** Attribute / Buddy screens: a close-up read of the panel's header (the name, element, weapon type) */
  head?: ReadLine[];
  /** Visage screen: a close-up read of the big card's title ("Visage: …", "Ink of …") */
  card?: ReadLine[];
}

export interface LoadoutScanData {
  adventurers: Array<{ id: string; name: string; is_default: boolean }>;
  weaponTypes: Array<{ id: string; name: string }>;
  /** Every name a weapon has across its rarities */
  weapons: Array<{ id: string; weapon_type_id: string; names: string[] }>;
  armour: Array<{ id: string; slot: string; name: string }>;
  buddies: Array<{ id: string; name: string; tier?: string | null }>;
  visages: Array<{ id: string; name: string; ink_types: string[] }>;
  /** Ink id → its name ("flames" → "Ink of Flames") */
  inks: Array<{ id: string; name: string }>;
}

/** One pick: the matched id (null = not found), what was read, and how close it was (0–1) */
export interface Find {
  id: string | null;
  read: string;
  score: number;
}

export interface ScreenResult {
  screen: LoadoutScreen;
  /** Attribute screen */
  adventurer?: Find & { isDefault: boolean };
  weaponType?: Find;
  /** Equipment screen */
  weapon?: Find & { rarity: number | null };
  armour?: Partial<Record<ArmourSlot, Find & { rarity: number | null }>>;
  /** Buddy screen */
  buddy?: Find;
  /** Visage screen: the Core card */
  visage?: Find & { ink: string | null };
  /** Visage screen: "Proof of Mastery benefit activated" (the Core card counts as 2 toward its set) */
  proofOfMastery?: boolean;
}

/** Everything found across all the screens read */
export interface LoadoutScan {
  screens: LoadoutScreen[];
  adventurer: (Find & { isDefault: boolean }) | null;
  weaponType: Find | null;
  weapon: (Find & { rarity: number | null }) | null;
  armour: Partial<Record<ArmourSlot, Find & { rarity: number | null }>>;
  buddy: Find | null;
  visage: (Find & { ink: string | null }) | null;
  /** true / false when a Visage screen was read, null when none was */
  proofOfMastery: boolean | null;
}

// ── Fuzzy matching ──────────────────────────────────────────

const letters = (s: string) => s.toLowerCase().replace(/[^a-z0-9]/g, '');
const words = (s: string) =>
  s
    .toLowerCase()
    .replace(/[^a-z0-9' ]/g, ' ')
    .split(/\s+/)
    .map((w) => w.replace(/'/g, ''))
    .filter((w) => w.length > 0);

export function levenshtein(a: string, b: string): number {
  if (a === b) return 0;
  if (!a.length) return b.length;
  if (!b.length) return a.length;
  let prev = Array.from({ length: b.length + 1 }, (_, i) => i);
  for (let i = 1; i <= a.length; i += 1) {
    const cur = [i];
    for (let j = 1; j <= b.length; j += 1) {
      cur[j] = Math.min(prev[j] + 1, cur[j - 1] + 1, prev[j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1));
    }
    prev = cur;
  }
  return prev[b.length];
}

const sim = (a: string, b: string) => (a && b ? 1 - levenshtein(a, b) / Math.max(a.length, b.length) : 0);

/** Best similarity of `c` against any same-length stretch of `r` (r longer than c) */
function partialSim(r: string, c: string): number {
  if (r.length <= c.length) return sim(r, c);
  let best = 0;
  for (let i = 0; i + c.length <= r.length; i += 1) {
    best = Math.max(best, sim(r.slice(i, i + c.length), c));
    if (best === 1) break;
  }
  return best;
}

/** A name without its rarity numeral: "Anja Coil VI" → "Anja Coil", "Flammenzahn+ III" → "Flammenzahn" */
export const nameStem = (name: string) => name.replace(/\+?\s+[IVX]+$/, '').replace(/\+$/, '').trim();

/**
 * How well a candidate name fits what was read (0–1). Takes the best of: the whole read,
 * the closest stretch of it, and word by word (OCR glues, splits and drops words, and adds
 * stray marks around them).
 */
export function matchScore(read: string, cand: string): number {
  const r = letters(read);
  const c = letters(cand);
  if (!r || !c) return 0;
  if (c.length >= 8 && r.includes(c)) return 1;
  const whole = sim(r, c);
  const part = c.length >= 5 ? partialSim(r, c) * 0.97 : 0;
  const rw = words(read);
  const cw = words(cand);
  let hit = 0;
  for (const w of cw) {
    let best = 0;
    for (const x of rw) {
      const s = w.length >= 5 && x.includes(w) ? 1 : sim(x, w);
      if (s > best) best = s;
    }
    if (best >= 0.7) hit += best;
  }
  const byWord = cw.length ? (hit / cw.length) * 0.96 : 0;
  return Math.max(whole, part, byWord);
}

/** The read starts with something like "Radiant" ("Radiat", "Radian", "Radiamt…") */
const startsRadiant = (read: string) => {
  const first = letters(read.trim().split(/\s+/).find((w) => letters(w).length >= 3) ?? '').slice(0, 7);
  return first.length >= 4 && sim(first, 'radiant'.slice(0, first.length)) >= 0.6 && first.startsWith('r');
};

/**
 * The candidate that fits best, if it fits well enough and clearly better than the next one.
 * Between good fits, the name that explains more of what was read wins: "Radiamt Rath Heart
 * Mail" holds "Rath Heart Mail" whole, but "Radiant Rath Heart Mail" accounts for all of it.
 */
function bestOf<T>(reads: string[], cands: T[], nameOf: (c: T) => string, min: number): { cand: T | null; score: number; read: string } {
  const scored = cands
    .map((c) => {
      const name = nameOf(c);
      let s = 0;
      let at = '';
      for (const r of reads) {
        const v = matchScore(r, name);
        if (v > s) {
          s = v;
          at = r;
        }
      }
      const n = letters(name);
      const readLen = letters(at).length;
      // "Radiant" in front tells a Radiant piece from the plain one, so weigh that word on its own
      const radiantRead = reads.some(startsRadiant);
      const radiantName = /^radiant\b/i.test(name);
      const rank = s - 0.15 * Math.max(0, 1 - n.length / Math.max(1, readLen)) + (radiantRead === radiantName ? 0.06 : 0);
      return { c, name: n, s, rank, at };
    })
    .sort((a, b) => b.rank - a.rank || b.name.length - a.name.length);
  const best = scored[0];
  const fallbackRead = reads.find((r) => r.trim()) ?? '';
  if (!best || best.s < min) return { cand: null, score: best?.s ?? 0, read: best?.at || fallbackRead };
  // Another name that fits just as well and isn't simply part of this one: don't guess
  const rival = scored.slice(1).find((x) => !best.name.includes(x.name) && x.s >= min && best.rank - x.rank < 0.02);
  if (rival) return { cand: null, score: best.s, read: best.at };
  return { cand: best.c, score: best.s, read: best.at };
}

// ── Which screen ────────────────────────────────────────────

const has = (lines: ReadLine[], re: RegExp) => lines.some((l) => re.test(l.text));

export function classifyScreen(reads: ScreenReads): LoadoutScreen {
  const { right, left } = reads;
  if (has(right, /visage\s*effects|core\s*effects/i) || has(left, /visage\s*[:;]|cost\s*[:;]\s*\d/i)) return 'visage';
  if (has(right, /adventurer\s*boost|core\s*passive/i) || has(right, /^\W*S?S?R\s+[A-Z][a-z]/)) return 'buddy';
  if (has(right, /base\s*attributes/i) || has(right, /engrave|upgrade/i)) return 'attribute';
  if (has(right, /set\s*effects/i) || has(left, /equipment/i) || (reads.tiles && reads.tiles.some((t) => t.some((x) => /\d{1,2}\s*\/\s*\d{2}/.test(x)))))
    return 'equipment';
  return 'unknown';
}

// ── Each screen ─────────────────────────────────────────────

const ELEMENT_WORDS = /^(fire|water|thunder|ice|dragon)$/i;

function parseAttribute(reads: ScreenReads, data: LoadoutScanData): ScreenResult {
  // The name and the element / weapon type chips sit at the top of the panel
  const top = [...(reads.head ?? []), ...reads.right.filter((l) => l.y < 0.22)];
  const chipText = top.map((l) => l.text).join(' ');
  const wt = bestOf([chipText, ...top.map((l) => l.text)], data.weaponTypes, (w) => w.name, 0.8);

  // The name: the first line with real letters that isn't an element or weapon word
  const named = data.adventurers.filter((a) => !a.is_default);
  const nameLines = top
    // Letters only, without the stray single letters OCR adds around a title ("Fanaticit Y")
    .map((l) => l.text.replace(/[^A-Za-z' -]/g, ' ').split(/\s+/).filter((w) => w.length > 1).join(' ').trim())
    .filter((t) => letters(t).length >= 3 && !words(t).every((w) => ELEMENT_WORDS.test(w)));
  let adv: { cand: (typeof named)[number] | null; score: number; read: string } = { cand: null, score: 0, read: nameLines[0] ?? '' };
  for (const t of nameLines) {
    // A whole-line match only: the Hunter's own name must not snap to an adventurer
    for (const a of named) {
      const s = sim(letters(t), letters(a.name));
      const glued = letters(t).includes(letters(a.name)) && letters(a.name).length >= 4 ? 0.95 : 0;
      const v = Math.max(s, glued);
      if (v > adv.score) adv = { cand: a, score: v, read: t };
    }
  }
  const def = data.adventurers.find((a) => a.is_default) ?? null;
  const isNamed = !!adv.cand && adv.score >= 0.75;
  return {
    screen: 'attribute',
    adventurer: isNamed
      ? { id: adv.cand!.id, read: adv.read, score: adv.score, isDefault: false }
      : { id: def?.id ?? null, read: nameLines[0] ?? '', score: 1, isDefault: true },
    weaponType: { id: wt.cand?.id ?? null, read: wt.read, score: wt.score },
  };
}

/** "13/15" → 13; the first number is the piece's rarity */
function readRarity(texts: string[]): number | null {
  const seen = new Map<number, number>();
  for (const raw of texts) {
    // OCR reads the 5 of "/15" as an S now and then
    const t = raw.replace(/([/|]\s*1)[Ss]/g, (_, a: string) => a + '5');
    for (const m of t.matchAll(/(\d{1,2})\s*[/|]\s*(\d{2})/g)) {
      let a = parseInt(m[1], 10);
      const b = parseInt(m[2], 10);
      // "315/15": a stray mark before the number
      if (a > b && a % 100 <= b) a %= 10;
      if (a >= 1 && a <= b && b <= 20) seen.set(a, (seen.get(a) ?? 0) + 1);
    }
  }
  let best: number | null = null;
  let n = 0;
  for (const [k, v] of seen) if (v > n || (v === n && best !== null && k > best)) [best, n] = [k, v];
  return best;
}

/** The name part of a tile read: everything but the rarity line */
const tileName = (t: string) =>
  t
    .split(/\n| \/ /)
    .filter((x) => !/\d{1,2}\s*[/|]\s*\d{2}/.test(x))
    .join(' ')
    .replace(/[^A-Za-z'+ -]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();

function parseEquipment(reads: ScreenReads, data: LoadoutScanData): ScreenResult {
  const tiles = reads.tiles ?? [];
  const out: ScreenResult = { screen: 'equipment', armour: {} };

  // Weapon: snap to any name the weapon has at some rarity
  const wTexts = tiles[0] ?? [];
  const wNames = data.weapons.flatMap((w) => [...new Set(w.names.map(nameStem))].map((n) => ({ id: w.id, n })));
  const w = bestOf(wTexts.map(tileName), wNames, (x) => x.n, 0.62);
  out.weapon = { id: w.cand?.id ?? null, read: w.read, score: w.score, rarity: readRarity(wTexts) };

  ARMOUR_SLOTS.forEach((slot, i) => {
    const texts = tiles[i + 1] ?? [];
    const cands = data.armour.filter((a) => a.slot === slot).map((a) => ({ id: a.id, n: nameStem(a.name) }));
    const m = bestOf(texts.map(tileName), cands, (x) => x.n, 0.62);
    out.armour![slot] = { id: m.cand?.id ?? null, read: m.read, score: m.score, rarity: readRarity(texts) };
  });
  return out;
}

function inkFrom(texts: string[], allowed: string[], data: LoadoutScanData): string | null {
  const inks = data.inks.filter((k) => !allowed.length || allowed.includes(k.id));
  if (inks.length === 1) return inks[0].id;
  const lines = texts.filter((t) => /ink\s*of|tempest|storm|destroyer/i.test(t));
  if (!lines.length) return allowed[0] ?? null;
  const m = bestOf(lines, inks, (k) => k.name, 0.7);
  return m.cand?.id ?? allowed[0] ?? null;
}

function parseVisage(reads: ScreenReads, data: LoadoutScanData): ScreenResult {
  const cardLines = [...(reads.card ?? []), ...reads.left];
  const titles = cardLines.map((l) => l.text).filter((t) => /visage\s*[:;.,]/i.test(t));
  const names = titles.map((t) => t.replace(/^.*?visage\s*[:;.,]\s*/i, ''));
  const m = bestOf(names, data.visages, (v) => v.name, 0.7);
  const card = m.cand;
  // The ink printed on the big card (left), else the active set lines (right)
  const ink = card ? inkFrom([...cardLines.map((l) => l.text), ...reads.right.map((l) => l.text)], card.ink_types, data) : null;
  const proofOfMastery = [...cardLines, ...reads.right].some((l) => /proof\s*of\s*mastery|slot\s*visage\s*set\s*count/i.test(l.text));
  return { screen: 'visage', visage: { id: card?.id ?? null, read: m.read, score: m.score, ink }, proofOfMastery };
}

function parseBuddy(reads: ScreenReads, data: LoadoutScanData): ScreenResult {
  const top = [...(reads.head ?? []), ...reads.right.filter((l) => l.y < 0.25)];
  let tier: string | null = null;
  const reads2: string[] = [];
  for (const l of top) {
    const t = l.text.match(/\b(SSR|SR|R)\s+([A-Za-z][A-Za-z' .-]+)/);
    if (t) {
      // OCR drops letters of the gold tier badge but doesn't add them: the longest read wins
      if (!tier || t[1].length > tier.length) tier = t[1];
      reads2.push(t[2]);
    }
  }
  if (!reads2.length) reads2.push(...top.map((l) => l.text.replace(/[^A-Za-z' -]/g, ' ').trim()).filter((t) => t.length >= 3));
  // "Aryo" (SSR) and "Ario" (SR) differ by one letter, so the tier badge helps, but it's
  // often misread itself ("SR Aryo", "SE Aryo" for SSR Aryo)
  const all = bestOf(reads2, data.buddies, (b) => b.name, 0.75);
  const byTier = tier ? bestOf(reads2, data.buddies.filter((b) => !b.tier || b.tier === tier), (b) => b.name, 0.75) : null;
  // The tier only settles a close call: a clear name read beats a misread badge ("SR Aryo")
  const m = byTier?.cand && byTier.score >= all.score - 0.05 ? byTier : all;
  return { screen: 'buddy', buddy: { id: m.cand?.id ?? null, read: m.read, score: m.score } };
}

export function parseScreen(reads: ScreenReads, data: LoadoutScanData, screen = classifyScreen(reads)): ScreenResult {
  switch (screen) {
    case 'attribute':
      return parseAttribute(reads, data);
    case 'equipment':
      return parseEquipment(reads, data);
    case 'visage':
      return parseVisage(reads, data);
    case 'buddy':
      return parseBuddy(reads, data);
    default:
      return { screen: 'unknown' };
  }
}

// ── All the screens together ───────────────────────────────

const better = <T extends Find>(a: T | null | undefined, b: T | null | undefined): T | null => {
  if (!b || (!b.id && a)) return a ?? null;
  if (!a || !a.id) return b;
  return b.score >= a.score ? b : a; // equal: the later screen wins
};

/** Combine the screens read: per item the surest find (later wins on a tie) */
export function mergeScreens(results: ScreenResult[]): LoadoutScan {
  const out: LoadoutScan = { screens: [], adventurer: null, weaponType: null, weapon: null, armour: {}, buddy: null, visage: null, proofOfMastery: null };
  for (const r of results) {
    if (r.screen !== 'unknown' && !out.screens.includes(r.screen)) out.screens.push(r.screen);
    // A named adventurer beats the Fated default from another screen
    if (r.adventurer) {
      if (!out.adventurer || (out.adventurer.isDefault && !r.adventurer.isDefault)) out.adventurer = r.adventurer;
      else if (out.adventurer.isDefault === r.adventurer.isDefault) out.adventurer = better(out.adventurer, r.adventurer);
    }
    out.weaponType = better(out.weaponType, r.weaponType);
    out.weapon = better(out.weapon, r.weapon);
    for (const s of ARMOUR_SLOTS) {
      const v = better(out.armour[s], r.armour?.[s]);
      if (v) out.armour[s] = v;
    }
    out.buddy = better(out.buddy, r.buddy);
    out.visage = better(out.visage, r.visage);
    if (r.proofOfMastery !== undefined) out.proofOfMastery = !!out.proofOfMastery || r.proofOfMastery;
  }
  return out;
}
