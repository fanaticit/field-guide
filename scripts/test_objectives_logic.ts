// Checks the Objectives rules engine against the CSV's "Same hunt as" column.
//   node --experimental-strip-types scripts/test_objectives_logic.ts
// Expected: every pair agrees, except Radiant + Capture pairs, which the CSV lists as the
// same hunt but the page keeps apart on purpose (Radiant monsters can't be captured).
import { readFileSync } from 'node:fs';
import { compatible, minimumHunts, type Requirement } from '../src/features/seasonal/objectivesLogic.ts';

function parseCsv(text: string): Record<string, string>[] {
  const rows: string[][] = [];
  let row: string[] = [], cell = '', q = false;
  for (let i = 0; i < text.length; i++) {
    const c = text[i];
    if (q) {
      if (c === '"' && text[i + 1] === '"') { cell += '"'; i++; }
      else if (c === '"') q = false;
      else cell += c;
    } else if (c === '"') q = true;
    else if (c === ',') { row.push(cell); cell = ''; }
    else if (c === '\n') { row.push(cell.replace(/\r$/, '')); rows.push(row); row = []; cell = ''; }
    else cell += c;
  }
  if (cell || row.length) { row.push(cell); rows.push(row); }
  const [head, ...body] = rows;
  return body.filter((r) => r.length > 1).map((r) => Object.fromEntries(head.map((h, i) => [h.replace(/^﻿/, ''), r[i] ?? ''])));
}

const rows = parseCsv(readFileSync(new URL('../import/MHO_anonymous_requests.csv', import.meta.url), 'utf8'));
const species = (s: string) => (!s || s === 'Any' ? null : s.toLowerCase().replace(/ /g, '_'));
const req = new Map<string, Requirement & { band: string }>();
for (const r of rows) {
  const fh = r['Mode'] === 'Free Hunt';
  req.set(r['Quest ID'], {
    mode: fh ? 'free_hunt' : 'field',
    monsterId: fh ? r['Monster ID'] : null,
    species: species(r['Species']),
    radiant: r['Radiant'] === 'yes',
    capture: r['Action'] === 'Capture',
    region: !r['Region'] || r['Region'] === 'Any' ? null : r['Region'],
    weapon: (r['Weapon'] || 'Any').toLowerCase() as Requirement['weapon'],
    band: r['Free Hunt band'],
  });
}

let agree = 0;
const radiantCapture: string[] = [];
const other: string[] = [];
const ids = [...req.keys()];
for (const a of ids) {
  const same = new Set(rows.find((r) => r['Quest ID'] === a)!['Same hunt as (quest IDs)'].split(/\s+/).filter(Boolean));
  for (const b of ids) {
    if (a === b) continue;
    const ra = req.get(a)!, rb = req.get(b)!;
    // The page applies one Free Hunt difficulty to every Free Hunt
    const ours = compatible(ra, rb) && (ra.mode !== 'free_hunt' || ra.band === rb.band);
    const theirs = same.has(b);
    if (ours === theirs) agree++;
    else if (!ours && theirs && (ra.radiant || rb.radiant) && (ra.capture || rb.capture)) radiantCapture.push(`${a}~${b}`);
    else other.push(`${a}~${b} ours=${ours} csv=${theirs}`);
  }
}
console.log(`Pairs agreeing: ${agree}`);
console.log(`Radiant + Capture pairs the CSV combines (kept apart on purpose): ${radiantCapture.length / 2}`);
console.log(`Other disagreements: ${other.length}`);
other.slice(0, 20).forEach((o) => console.log('  ', o));

// Grouping sanity: a mixed bag of 10 field quests
const bag = ['7005734', '7005739', '7005746', '7005750', '7005764', '7005740', '7005775', '7005760', '7005757', '7005773'].map((id) => req.get(id)!);
const groups = minimumHunts(bag);
console.log(`10 sample field quests → ${groups.length} hunts:`, groups.map((g) => g.map((i) => rows.find((r) => r['Quest ID'] === ['7005734', '7005739', '7005746', '7005750', '7005764', '7005740', '7005775', '7005760', '7005757', '7005773'][i])!['Objective'])));
for (const g of groups) for (const i of g) for (const j of g) if (i !== j && !compatible(bag[i], bag[j])) throw new Error('invalid group');
console.log(other.length === 0 ? 'PASS' : 'FAIL');
process.exit(other.length === 0 ? 0 : 1);
