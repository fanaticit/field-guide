// node --experimental-strip-types scripts/loadout-scan/check.mjs scripts/loadout-scan/fixtures/data.json scripts/loadout-scan/fixtures/browser_*.json
// Checks the loadout scan parser against reads of real screenshots.
import fs from 'node:fs';
import { classifyScreen, parseScreen, mergeScreens } from '../../src/lib/loadoutScan.ts';

const [dataPath, ...readPaths] = process.argv.slice(2);
const data = JSON.parse(fs.readFileSync(dataPath, 'utf8'));
const nameOf = (list, id) => (id ? list.find((x) => x.id === id)?.name ?? id : '—');
const results = [];
for (const p of readPaths) {
  const reads = JSON.parse(fs.readFileSync(p, 'utf8'));
  const screen = classifyScreen(reads);
  const r = parseScreen(reads, data, screen);
  results.push(r);
  console.log(`\n${p}: ${screen}`);
  if (r.adventurer) console.log('  adventurer', nameOf(data.adventurers, r.adventurer.id), JSON.stringify(r.adventurer.read), r.adventurer.isDefault ? '(Fated default)' : r.adventurer.score.toFixed(2));
  if (r.weaponType) console.log('  weapon type', nameOf(data.weaponTypes, r.weaponType.id), r.weaponType.score.toFixed(2));
  if (r.weapon) console.log('  weapon', r.weapon.id, data.weapons.find((w) => w.id === r.weapon.id)?.names.at(-1), 'R' + r.weapon.rarity, r.weapon.score.toFixed(2), JSON.stringify(r.weapon.read));
  for (const [s, a] of Object.entries(r.armour ?? {})) console.log('  ', s.padEnd(5), nameOf(data.armour, a.id), 'R' + a.rarity, a.score.toFixed(2), JSON.stringify(a.read));
  if (r.buddy) console.log('  buddy', nameOf(data.buddies, r.buddy.id), r.buddy.score.toFixed(2), JSON.stringify(r.buddy.read));
  if (r.visage) console.log('  visage', nameOf(data.visages, r.visage.id), r.visage.ink, r.visage.score.toFixed(2), JSON.stringify(r.visage.read));
}
const m = mergeScreens(results);
console.log('\nMERGED screens:', m.screens.join(', '));
console.log(' adventurer', nameOf(data.adventurers, m.adventurer?.id), '| weapon type', nameOf(data.weaponTypes, m.weaponType?.id), '| buddy', nameOf(data.buddies, m.buddy?.id), '| visage', nameOf(data.visages, m.visage?.id), m.visage?.ink);
