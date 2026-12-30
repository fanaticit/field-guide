import { msg } from '../i18n/translate';
// ─────────────────────────────────────────────────────────────
// Visage card scan — turns the text read from a game screenshot (OCR lines with their
// positions) into the Check My Card inputs: card, ink, quality, level, base effects and
// resketch slots.
//
// OCR is never perfect, so every read is snapped to the real data:
//   • the card name to the closest visage name ("Visage: Great GirrosLv.1" → Great Girros)
//   • each effect to a known effect name ("nactive Water Attack +30" → Water Attack)
//   • base effect values to the card's own pool at the card's level, which also gives the
//     tier and tells Rare / Epic / Superior apart
//   • resketch values to the resketch pool
//
// Works on the card details screen (Visage list / equipped), the Upgrade screen and the
// adventurer loadout screen (base effects only: the right panel there is the whole loadout).
// No imports: kept pure so it can be tested on its own.
// ─────────────────────────────────────────────────────────────

export interface OcrLine {
  text: string;
  x0: number;
  y0: number;
  x1: number;
  y1: number;
  /** OCR confidence 0-100, when known */
  conf?: number;
}

export interface ScanVisage {
  id: string;
  name: string;
  ink_types: string[];
  base_effect_pools?: Partial<Record<'rare' | 'epic' | 'superior', number>> | null;
}

export interface ScanBaseEffect {
  pool_id: number;
  effect: string;
  tier: number;
  values_by_level: string[];
}

export interface ScanResketchEntry {
  quality: string;
  effect: string;
  values: string[];
}

export interface ScanData {
  visages: ScanVisage[];
  baseEffects: ScanBaseEffect[];
  resketchPool: ScanResketchEntry[];
  /** Ink id → its set bonus texts, to tell the ink from "[ 2-Piece Set ] …" lines when "Ink of …" isn't read */
  inkBonuses?: Record<string, string>;
}

export type ScanQuality = 'Rare' | 'Epic' | 'Superior';

export interface ScanBase {
  effect: string;
  value: number;
  /** null: the value doesn't match this card's pool (likely misread) */
  tier: number | null;
  text: string;
}

export interface ScanSlot {
  effect: string;
  value: number;
  /** false: the value isn't one this effect can roll (likely misread) */
  valid: boolean;
  inactive: boolean;
  text: string;
}

export interface ScanResult {
  card: ScanVisage | null;
  /** The name came from a clear "Visage: …" title (not pieced together from a fragment) */
  cardSure: boolean;
  /** What was read as the card name */
  cardText: string | null;
  ink: string | null;
  inkSure: boolean;
  quality: ScanQuality;
  qualitySure: boolean;
  level: number | null;
  levelSource: 'read' | 'values' | null;
  base: ScanBase[];
  slots: ScanSlot[];
  layout: 'details' | 'upgrade' | 'loadout' | 'unknown';
  notes: string[];
}

export const BASE_EFFECT_NAMES = ['Ultimate Charge Rate', 'Elemental damage', 'Affinity'];
export const RESKETCH_EFFECT_NAMES = [
  msg('Elemental Critical Damage'),
  'Physical Attack',
  'Thunder Attack',
  'Dragon Attack',
  'Water Attack',
  'Fire Attack',
  'Ice Attack',
  msg('Defense'),
  msg('Damage'),
];
// Longest first so "Elemental Critical Damage" wins over "Damage"
const ALL_EFFECTS = [...BASE_EFFECT_NAMES, ...RESKETCH_EFFECT_NAMES].sort((a, b) => b.length - a.length);

const INK_WORDS: Record<string, string> = {
  might: 'might',
  flames: 'flames',
  flame: 'flames',
  fire: 'flames',
  water: 'water',
  thunder: 'thunder',
  combat: 'combat',
  guidance: 'guidance',
  grace: 'grace',
  frost: 'frost',
  ice: 'frost',
  dragon: 'dragon',
  poison: 'poison',
  paralysis: 'paralysis',
  sleep: 'sleep',
  blast: 'blast',
  resonance: 'resonance',
  protection: 'protection',
  tempest: 'kushala_daoras_tempest',
  storm: 'lord_of_the_storm',
  destroyer: 'unyielding_destroyer',
};

const QUALITIES: ScanQuality[] = [msg('Superior'), msg('Epic'), msg('Rare')];

// ── small helpers ────────────────────────────────────────────

const num = (v: string) => parseFloat(String(v).replace('%', '').replace(',', '.'));
const near = (a: number, b: number) => Math.abs(a - b) < 0.006;
const letters = (s: string) => s.toLowerCase().replace(/[^a-z0-9]/g, '');

export function levenshtein(a: string, b: string): number {
  if (a === b) return 0;
  const m = a.length;
  const n = b.length;
  if (!m) return n;
  if (!n) return m;
  let prev = Array.from({ length: n + 1 }, (_, j) => j);
  for (let i = 1; i <= m; i += 1) {
    const cur = [i];
    for (let j = 1; j <= n; j += 1) {
      cur[j] = Math.min(prev[j] + 1, cur[j - 1] + 1, prev[j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1));
    }
    prev = cur;
  }
  return prev[n];
}

const similarity = (a: string, b: string) => {
  const x = letters(a);
  const y = letters(b);
  if (!x || !y) return 0;
  return 1 - levenshtein(x, y) / Math.max(x.length, y.length);
};

const normInk = (ink: string) => {
  const k = ink.toLowerCase();
  if (k === 'fire') return 'flames';
  if (k === 'ice') return 'frost';
  return k;
};

/** "Lv. 10", "Lv.1", "Iv 4", "Lv. 10:" → 10. `glued`: also inside a word ("GirrosLv.1"). */
function readLevel(text: string, glued = false): number | null {
  const m = text.match(glued ? /[LlI|][vV]\s*[.,:]?\s*(\d{1,2})(?!\d)/ : /\b[LlI|][vV]\s*[.,:]?\s*(\d{1,2})(?!\d)/);
  if (!m) return null;
  const n = parseInt(m[1], 10);
  return n >= 1 && n <= 10 ? n : null;
}

interface EffectRead {
  effect: string;
  /** Best guess first; then other readings of a damaged number ("2 44" → 2.44) */
  values: number[];
  value: number;
  percent: boolean;
  inactive: boolean;
}

/** Ways to read a number the OCR may have damaged: "2 44" / "244" (with %) → 2.44 */
function valueReadings(raw: string, percent: boolean): number[] {
  const compact = raw.replace(/\s+/g, ' ').trim();
  const out: number[] = [];
  const push = (n: number) => {
    if (Number.isFinite(n) && !out.some((x) => near(x, n))) out.push(n);
  };
  if (/[.,]/.test(compact)) push(num(compact.replace(/\s/g, '')));
  else if (/\d\s\d/.test(compact)) {
    const [whole, frac] = compact.split(' ');
    push(num(`${whole}.${frac}`));
    push(num(compact.replace(/\s/g, '')));
  } else {
    push(num(compact));
    // A lost decimal point: base / percent values have 1-2 decimals
    if (percent && compact.length >= 3) {
      push(num(`${compact.slice(0, -2)}.${compact.slice(-2)}`));
      push(num(`${compact.slice(0, -1)}.${compact.slice(-1)}`));
    }
  }
  return out;
}

/**
 * "@® Elemental damage +4.88%" → Elemental damage 4.88.
 * The effect name must end the text before the "+" (allowing an OCR slip or two:
 * "lce Attack", "WatepAttack"); anything in front of it may only be icon noise or (a
 * misread of) "Inactive", so set bonus lines like "[ 2-Piece Set ] Dragon damage +5%" are
 * not taken for an effect.
 */
export function readEffect(text: string): EffectRead | null {
  // "[ 2-Piece Set ] Affinity +5%." is a set bonus, not an effect on the card
  if (/piece|set\s*[\]|1l]\s|\[\s*\d/i.test(text)) return null;
  const matches = [...text.matchAll(/\+\s*(\d(?:[\d.,]|\s(?=\d))*)\s*(%?)/g)];
  if (!matches.length) return null;
  const last = matches[matches.length - 1];
  const label = text.slice(0, last.index).replace(/[^A-Za-z ]+/g, ' ').replace(/\s+/g, ' ').trim();
  if (!label) return null;
  const flat = label.toLowerCase().replace(/[^a-z]/g, '');

  let best: { name: string; dist: number; used: number } | null = null;
  for (const name of ALL_EFFECTS) {
    const target = name.toLowerCase().replace(/[^a-z]/g, '');
    if (name === 'Damage') {
      // The resketch "Damage" only with a capital D, never "Dragon damage" (a set bonus)
      if (!/(^|[^A-Za-z])Damage$/.test(label) || /(critical|elemental)\s*damage$/i.test(label)) continue;
    }
    const allowed = target.length >= 9 ? 2 : target.length >= 5 ? 1 : 0;
    for (const len of [target.length, target.length - 1, target.length + 1]) {
      if (len <= 0 || len > flat.length) continue;
      const d = levenshtein(flat.slice(-len), target);
      if (d > allowed) continue;
      if (!best || d < best.dist || (d === best.dist && target.length > best.used)) best = { name, dist: d, used: len };
    }
  }
  if (!best) return null;

  const beforeLetters = flat.slice(0, flat.length - best.used);
  let inactive = false;
  if (beforeLetters) {
    // Leftovers in front are icon noise ("re") or a (greyed, often garbled) "Inactive" —
    // anything longer than that is a different line, e.g. a set bonus
    if (beforeLetters.length > 10) return null;
    inactive = beforeLetters.length >= 5;
  }
  const percent = last[2] === '%';
  const values = valueReadings(last[1], percent);
  return { effect: best.name, values, value: values[0], percent, inactive };
}

/** Is this line any use to the parser? (a card title, an effect, an ink, a level or a quality) */
function useful(text: string): boolean {
  return /visage\s*[:;.]|ink\s*of|superior|epic|\brare\b|[LlI][vV]\s*[.,:]?\s*\d/i.test(text) || readEffect(text) !== null;
}

/**
 * Combine two readings of the same screenshot (e.g. one tuned for light text, one for
 * text on gold). Where lines overlap the more useful one is kept, then the more confident.
 */
export function mergeOcrLines(primary: OcrLine[], extra: OcrLine[]): OcrLine[] {
  const out = [...primary];
  for (const e of extra) {
    const i = out.findIndex((p) => {
      const ox = Math.min(p.x1, e.x1) - Math.max(p.x0, e.x0);
      const oy = Math.min(p.y1, e.y1) - Math.max(p.y0, e.y0);
      return ox > 0 && oy > 0.5 * Math.min(p.y1 - p.y0, e.y1 - e.y0);
    });
    if (i === -1) {
      out.push(e);
      continue;
    }
    const p = out[i];
    const pu = useful(p.text);
    const eu = useful(e.text);
    if ((eu && !pu) || (eu === pu && (e.conf ?? 0) > (p.conf ?? 0) + 5)) out[i] = e;
  }
  return out;
}

// ── main ─────────────────────────────────────────────────────

interface Positioned extends OcrLine {
  read: EffectRead;
}

export function parseVisageScan(lines: OcrLine[], imageWidth: number, data: ScanData): ScanResult {
  const notes: string[] = [];
  const clean = lines
    .map((l) => ({ ...l, text: (l.text || '').replace(/[’‘]/g, "'").replace(/\s+/g, ' ').trim() }))
    .filter((l) => l.text);
  const all = clean.map((l) => l.text).join('\n');

  // Which screen is this?
  const layout: ScanResult['layout'] = /visage\s*\/\s*upgrade|upgrade cost|effects overview|max level/i.test(all)
    ? 'upgrade'
    : /adventurer\s*\/\s*visage|rec\.?\s*visages|quick\s*(un)?equip|^\s*quick\s*$|cost\s*[:;]?\s*\d+\s*\/\s*\d+|visage effects[\s\S]*details\s*>/im.test(all)
      ? 'loadout'
      : /cost\s*[:;]\s*\d\b|set effects|core effects/i.test(all)
        ? 'details'
        : 'unknown';

  // ── Card name ──
  let card: ScanVisage | null = null;
  let cardText: string | null = null;
  let titleLevel: number | null = null;
  let bestScore = 0;
  for (const l of clean) {
    const m = l.text.match(/visage\s*[:;.]\s*(.+)$/i);
    if (!m) continue;
    const lv = readLevel(m[1], true);
    const raw = m[1].replace(/\s*[LlI|][vV]\s*[.,:]?\s*\d{1,2}(?!\d).*$/, '').trim();
    for (const v of data.visages) {
      const s = similarity(raw, v.name);
      if (s > bestScore) {
        bestScore = s;
        card = v;
        cardText = raw;
      }
    }
    if (lv !== null && titleLevel === null) titleLevel = lv;
  }
  // No "Visage:" title read: look for a card name anywhere ("Md Radiant Radobaan &]")
  if (bestScore < 0.75) {
    let bestLen = 0;
    for (const l of clean) {
      const flat = letters(l.text);
      if (flat.length < 4) continue;
      for (const v of data.visages) {
        const name = letters(v.name);
        if (name.length < 5 || name.length <= bestLen) continue;
        let hit = flat.includes(name);
        if (!hit && name.length >= 8) {
          // allow one slip in longer names
          for (let k = 0; k + name.length <= flat.length && !hit; k += 1) hit = levenshtein(flat.slice(k, k + name.length), name) <= 1;
        }
        // The whole line should be (mostly) the name, so effect text naming a monster doesn't count
        if (hit && name.length >= flat.length * 0.6) {
          bestLen = name.length;
          card = v;
          cardText = l.text;
          bestScore = 0.9;
          // A garbled "Radiant" in front ("agent Radobaan") means the Radiant card
          const at = flat.indexOf(name);
          const before = at > 0 ? flat.slice(0, at) : '';
          const radiant = data.visages.find((x) => letters(x.name) === `radiant${name}`);
          if (radiant && before.length >= 3) {
            const tail = 'radiant'.slice(-Math.min(7, before.length));
            if (levenshtein(before.slice(-tail.length), tail) <= 2) card = radiant;
          }
        }
      }
    }
  }
  if (bestScore < 0.75) {
    if (cardText) notes.push(`Couldn't match the card name “${cardText}”: pick the card yourself.`);
    else notes.push('No card name found: pick the card yourself.');
    card = null;
  }

  // ── Level ──
  let level: number | null = titleLevel;
  let levelSource: ScanResult['levelSource'] = level !== null ? 'read' : null;
  /** The level wasn't next to the card name, so it's a guess the values may overrule */
  let levelGuessed = false;
  if (level === null) {
    // The biggest "Lv. N" on screen is the card's own (the small ones are the card grid)
    let tallest = 0;
    for (const l of clean) {
      const lv = readLevel(l.text);
      if (lv === null || l.text.replace(/[^A-Za-z]/g, '').length > 4) continue;
      const h = l.y1 - l.y0;
      if (h > tallest) {
        tallest = h;
        level = lv;
      }
    }
    if (level !== null) {
      levelSource = 'read';
      levelGuessed = true;
    }
  }

  // Some screens say the quality ("Superior / Visage")
  let qualityText: ScanQuality | null = null;
  for (const l of clean) {
    const w = letters(l.text);
    for (const q of QUALITIES) if (w === q.toLowerCase() || w === `${q.toLowerCase()}visage`) qualityText = q;
  }

  // ── Effect lines, grouped into columns ──
  const effects: Positioned[] = [];
  for (const l of clean) {
    const read = readEffect(l.text);
    if (read) effects.push({ ...l, read });
  }
  const tol = imageWidth * 0.04;
  const columns: Positioned[][] = [];
  for (const e of [...effects].sort((a, b) => a.x0 - b.x0)) {
    const col = columns.find((c) => Math.abs(c[0].x0 - e.x0) <= tol);
    if (col) col.push(e);
    else columns.push([e]);
  }
  for (const c of columns) c.sort((a, b) => a.y0 - b.y0);

  const poolFor = (q: ScanQuality) => (card?.base_effect_pools?.[q.toLowerCase() as 'rare'] ?? null);
  /** Tier of a base value in a pool at a level (null = no match) */
  const tierAndValue = (poolId: number | null, read: EffectRead, lvl: number): { tier: number; value: number } | null => {
    if (!poolId) return null;
    for (const value of read.values) {
      const hit = data.baseEffects.find(
        (b) => b.pool_id === poolId && b.effect === read.effect && b.values_by_level[lvl - 1] !== undefined && near(num(b.values_by_level[lvl - 1]), value),
      );
      if (hit) return { tier: hit.tier, value };
    }
    return null;
  };
  const tierOf = (poolId: number | null, read: EffectRead, lvl: number) => tierAndValue(poolId, read, lvl)?.tier ?? null;
  const ALL_LEVELS = Array.from({ length: 10 }, (_, i) => i + 1);
  // A guessed level is tried first, but any level may win if the values only fit that one
  const levelsToTry = (lvl: number | null) => (lvl && !levelGuessed ? [lvl] : lvl ? [lvl, ...ALL_LEVELS.filter((l) => l !== lvl)] : ALL_LEVELS);

  // Score each column: how many of its first two base lines fit the card's pool
  let best: { col: Positioned[]; q: ScanQuality; lvl: number | null; hits: number; total: number; x: number } | null = null;
  for (const col of columns) {
    const baseLines = col.filter((e) => BASE_EFFECT_NAMES.includes(e.read.effect)).slice(0, 2);
    let colBest = { q: (qualityText ?? msg('Superior')) as ScanQuality, lvl: level, hits: 0 };
    // The quality written on screen is tried first, so it wins a tie
    for (const q of qualityText ? [qualityText, ...QUALITIES.filter((x) => x !== qualityText)] : QUALITIES) {
      for (const lvl of levelsToTry(level)) {
        const hits = baseLines.filter((b) => tierOf(poolFor(q), b.read, lvl) !== null).length;
        if (hits > colBest.hits) colBest = { q, lvl, hits };
      }
    }
    const cand = { col, ...colBest, total: col.length, x: col[0].x0 };
    if (
      !best ||
      cand.hits > best.hits ||
      (cand.hits === best.hits && cand.total > best.total) ||
      (cand.hits === best.hits && cand.total === best.total && cand.x > best.x)
    ) {
      best = cand;
    }
  }

  let quality: ScanQuality = msg('Superior');
  let qualitySure = false;
  const base: ScanBase[] = [];
  const slots: ScanSlot[] = [];

  if (best) {
    const col = best.col;
    const baseLines = col.filter((e) => BASE_EFFECT_NAMES.includes(e.read.effect)).slice(0, 2);

    if (best.hits > 0) {
      quality = best.q;
      // Sure when no other quality fits the values just as well
      const others = QUALITIES.filter((q) => q !== best!.q && poolFor(q) !== poolFor(best!.q)).some((q) =>
        levelsToTry(best!.lvl).some(
          (lvl) => baseLines.filter((b) => tierOf(poolFor(q), b.read, lvl) !== null).length >= best!.hits,
        ),
      );
      qualitySure = !others || quality === qualityText;
      if (levelGuessed && best.lvl !== null && best.lvl !== level) {
        // The guessed level doesn't fit the values: go by the values when only one level fits
        const fits = ALL_LEVELS.filter(
          (lvl) => baseLines.every((b) => tierOf(poolFor(quality), b.read, lvl) !== null),
        );
        level = fits.length === 1 ? fits[0] : best.lvl;
        levelSource = 'values';
        if (fits.length !== 1) notes.push('Couldn’t read the level for sure: check the card level.');
      }
      if (level === null && best.lvl !== null) {
        // Level not on screen: the values tell us, if only one level fits
        const fits = Array.from({ length: 10 }, (_, i) => i + 1).filter(
          (lvl) => baseLines.every((b) => tierOf(poolFor(quality), b.read, lvl) !== null),
        );
        if (fits.length === 1) {
          level = fits[0];
          levelSource = 'values';
        } else {
          notes.push('Level not shown on this screen: check the card level.');
        }
      }
    }

    for (const b of baseLines) {
      const hit = level ? tierAndValue(poolFor(quality), b.read, level) : null;
      const tier = hit?.tier ?? null;
      base.push({ effect: b.read.effect, value: hit?.value ?? b.read.value, tier, text: b.text });
      if (tier === null && card) notes.push(`“${b.text}” doesn't match ${card.name}'s ${quality} base effects: check it.`);
    }

    // Resketch slots: below the base effects, above the "Core Effects" / "Set Effects" headings
    if (layout === 'loadout') {
      notes.push('This screen only shows the base effects: open the card (or its Upgrade screen) to read the resketch slots.');
    } else {
      const lastBaseY = baseLines.length ? baseLines[baseLines.length - 1].y0 : -1;
      const colX = col[0].x0;
      const stopY = Math.min(
        ...clean
          .filter((l) => /core effects|set effects|upgrade cost|new slot unlocks/i.test(l.text) && Math.abs(l.x0 - colX) < imageWidth * 0.08 && l.y0 > lastBaseY)
          .map((l) => l.y0),
        Infinity,
      );
      const pool = data.resketchPool.filter((p) => p.quality === quality);
      for (const e of col) {
        if (e.y0 <= lastBaseY || e.y0 >= stopY) continue;
        if (!RESKETCH_EFFECT_NAMES.includes(e.read.effect)) continue;
        // Snap to the pool's own value so it lines up with the checker's value list
        let value: number | undefined;
        for (const x of e.read.values) {
          const hit = pool.find((p) => p.effect === e.read.effect && p.values.some((v) => near(num(v), x)));
          if (hit) {
            value = num(hit.values.find((v) => near(num(v), x))!);
            break;
          }
        }
        const valid = value !== undefined;
        slots.push({ effect: e.read.effect, value: value ?? e.read.value, valid, inactive: e.read.inactive, text: e.text });
        if (!valid) notes.push(`“${e.text}” isn't a value ${e.read.effect} can roll on a ${quality} card: check it.`);
      }
      const unlocked = level ? (level < 2 ? 0 : level < 4 ? 1 : level < 6 ? 2 : level < 8 ? 3 : level < 10 ? 4 : 5) : 5;
      if (slots.length > unlocked) {
        notes.push(`Found ${slots.length} resketch slots but a Lv ${level} card has ${unlocked}: kept the first ${unlocked}.`);
        slots.splice(unlocked);
      }
    }
  } else {
    notes.push('No effects found: is the card’s effect list on screen?');
  }
  if (base.length === 0 && qualityText) {
    quality = qualityText;
    qualitySure = true;
  }

  // ── Ink ──
  let ink: string | null = null;
  let inkSure = false;
  if (card) {
    const own = card.ink_types.map(normInk);
    const votes = new Map<string, number>();
    for (const l of clean) {
      for (const m of l.text.matchAll(/ink\s*of\s*([a-z]+)|(tempest)|lord\s*of\s*the\s*(storm)|unyielding\s*(destroyer)/gi)) {
        const id = INK_WORDS[(m[1] ?? m[2] ?? m[3] ?? m[4] ?? '').toLowerCase()];
        if (id && own.includes(id)) votes.set(id, (votes.get(id) ?? 0) + 1);
      }
    }
    let top = [...votes.entries()].sort((a, b) => b[1] - a[1])[0];
    if (!top && own.length > 1 && data.inkBonuses) {
      // "Ink of …" not read: tell the ink from its set bonus text, using the words that
      // only that ink's bonuses have (Grace and Guidance both give "Ultimate charge rate +5%")
      const words = (t: string) => new Set(t.toLowerCase().match(/[a-z]{4,}/g) ?? []);
      const seen = words(all);
      const sets = own.map((i) => ({ ink: i, w: words(data.inkBonuses?.[i] ?? '') }));
      const scored = sets
        .map(({ ink: i, w }) => ({
          ink: i,
          score: [...w].filter((x) => seen.has(x) && !sets.some((o) => o.ink !== i && o.w.has(x))).length,
        }))
        .sort((a, b) => b.score - a.score);
      if (scored[0] && scored[0].score >= 2 && scored[0].score > (scored[1]?.score ?? 0)) top = [scored[0].ink, 1];
    }
    if (top) {
      ink = top[0];
      inkSure = true;
    } else if (own.length === 1) {
      ink = own[0];
      inkSure = true;
    } else {
      ink = own[0] ?? null;
      notes.push('Couldn’t read the ink: check the ink set.');
    }
  }

  const cardSure = Boolean(card) && bestScore >= 0.85 && bestScore !== 0.9;
  return { card, cardSure, cardText, ink, inkSure, quality, qualitySure, level, levelSource, base, slots, layout, notes };
}
