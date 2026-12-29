// ─────────────────────────────────────────────────────────────
// report.mjs — How much of the site is translated.
//
//   node scripts/i18n/report.mjs            summary per language
//   node scripts/i18n/report.mjs --missing  …and list what is missing
//   node scripts/i18n/report.mjs --csv      write import/reports/i18n/<lang>.csv
//                                           (English, translation, status, where
//                                           it is used) for the reviewers
//   node scripts/i18n/report.mjs --import <lang> <file.csv>
//                                           merge a reviewed CSV back into
//                                           src/i18n/messages/<lang>.json
//   node scripts/i18n/report.mjs --prune    drop dictionary entries the site
//                                           no longer uses
// Exit code 1 when anything is missing or a translation uses a {placeholder}
// the English doesn't have (so it can gate a build).
// ─────────────────────────────────────────────────────────────
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { collectKeys, LANGS, loadGameNames, loadMessages, unknownPlaceholders } from './keys.mjs';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..');
const args = process.argv.slice(2);

function csvCell(v) {
  const s = String(v ?? '');
  return /[",\n\r]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
}
function parseCsv(text) {
  const rows = []; let row = []; let cell = ''; let q = false;
  text = text.replace(/^\uFEFF/, '');
  for (let i = 0; i < text.length; i++) {
    const c = text[i];
    if (q) {
      if (c === '"' && text[i + 1] === '"') { cell += '"'; i++; }
      else if (c === '"') q = false;
      else cell += c;
    } else if (c === '"') q = true;
    else if (c === ',') { row.push(cell); cell = ''; }
    else if (c === '\n' || c === '\r') { if (c === '\r' && text[i + 1] === '\n') i++; row.push(cell); rows.push(row); row = []; cell = ''; }
    else cell += c;
  }
  if (cell || row.length) { row.push(cell); rows.push(row); }
  return rows;
}
function writeMessages(lang, messages) {
  const file = path.join(ROOT, 'src', 'i18n', 'messages', `${lang}.json`);
  const sorted = Object.fromEntries(Object.entries(messages).sort(([a], [b]) => a.localeCompare(b, 'en')));
  fs.writeFileSync(file, `${JSON.stringify(sorted, null, 2)}\n`);
}

if (args[0] === '--import') {
  const [, lang, csv] = args;
  if (!LANGS.includes(lang) || !csv) throw new Error('Usage: --import <zh-Hans|zh-Hant|ja> <file.csv>');
  const messages = loadMessages(ROOT, lang);
  const [header, ...rows] = parseCsv(fs.readFileSync(csv, 'utf8'));
  const en = header.indexOf('english'); const tr = header.indexOf('translation');
  let changed = 0;
  for (const r of rows) {
    if (!r[en]) continue;
    const v = (r[tr] ?? '').trim();
    if (v && messages[r[en]] !== v) { messages[r[en]] = v; changed++; }
  }
  writeMessages(lang, messages);
  console.log(`${lang}: ${changed} translations updated from ${csv}`);
  process.exit(0);
}

const keys = collectKeys(ROOT);
let problems = 0;
for (const lang of LANGS) {
  const messages = loadMessages(ROOT, lang);
  const names = loadGameNames(ROOT, lang);
  // Texts that are game names (a weapon or set name written in the page code)
  // are covered by the game's own text, so they don't need a dictionary entry.
  const missing = [...keys.keys()].filter((k) => !messages[k] && !names[k]);
  const unused = Object.keys(messages).filter((k) => !keys.has(k));
  const badVars = [...keys.keys()].filter((k) => messages[k] && unknownPlaceholders(k, messages[k]).length);
  const pct = keys.size ? (((keys.size - missing.length) / keys.size) * 100).toFixed(1) : '100';
  console.log(`${lang.padEnd(8)} ${pct}% translated · ${missing.length} missing · ${badVars.length} with wrong {placeholders} · ${unused.length} unused`);
  problems += missing.length + badVars.length;
  if (args.includes('--missing')) {
    for (const k of missing) console.log(`   missing  ${JSON.stringify(k)}  (${keys.get(k).join(', ')})`);
    for (const k of badVars) console.log(`   {vars}   ${JSON.stringify(k)} → ${JSON.stringify(messages[k])}`);
  }
  if (args.includes('--prune') && unused.length) {
    for (const k of unused) delete messages[k];
    writeMessages(lang, messages);
    console.log(`   removed ${unused.length} unused entries`);
  }
  if (args.includes('--csv')) {
    const dir = path.join(ROOT, 'import', 'reports', 'i18n');
    fs.mkdirSync(dir, { recursive: true });
    const lines = [['english', 'translation', 'status', 'used in'].join(',')];
    for (const [k, where] of [...keys.entries()].sort(([a], [b]) => a.localeCompare(b, 'en'))) {
      const v = messages[k] ?? names[k] ?? '';
      const status = !v ? (names[k] ? 'game name' : 'missing') : unknownPlaceholders(k, v).length ? 'check {placeholders}' : 'draft';
      lines.push([k, v, status, where.join(' ')].map(csvCell).join(','));
    }
    const file = path.join(dir, `${lang}.csv`);
    fs.writeFileSync(file, `\uFEFF${lines.join('\r\n')}\r\n`);
    console.log(`   wrote ${path.relative(ROOT, file)}`);
  }
}
console.log(`${keys.size} texts in the site's own wording`);
process.exit(problems ? 1 : 0);
