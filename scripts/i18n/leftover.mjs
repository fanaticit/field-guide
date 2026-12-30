// ─────────────────────────────────────────────────────────────
// leftover.mjs — Opens pages of a running site in a browser and lists the
// English text still shown on the Chinese / Japanese pages, most common
// first. Use it to find wording that isn't translated yet.
//
//   npm run dev        (or serve a build)
//   node scripts/i18n/leftover.mjs http://localhost:5173 /ja/ /ja/armory/armour/ /zh-hans/challenges/meals
//
// Text inside lang="en" blocks (Privacy, Terms) is skipped.
// ─────────────────────────────────────────────────────────────
import { chromium } from '@playwright/test';

const [base, ...paths] = process.argv.slice(2);
if (!base || !paths.length) {
  console.log('Usage: node scripts/i18n/leftover.mjs <site url> <path> [<path> …]');
  process.exit(1);
}
const browser = await chromium.launch();
for (const p of paths) {
  const page = await browser.newPage({ viewport: { width: 1280, height: 900 } });
  await page.goto(base.replace(/\/$/, '') + p, { waitUntil: 'load' });
  await page.waitForTimeout(3000);
  const res = await page.evaluate(() => {
    const out = [];
    let local = 0;
    const w = document.createTreeWalker(document.querySelector('#page-main') ?? document.body, NodeFilter.SHOW_TEXT);
    while (w.nextNode()) {
      const t = w.currentNode.textContent.trim();
      const el = w.currentNode.parentElement;
      if (!t || !el || el.closest('script,style,[lang="en"]')) continue;
      const cs = getComputedStyle(el);
      if (cs.display === 'none' || cs.visibility === 'hidden') continue;
      if (/[\u3040-\u30ff\u4e00-\u9fff]/.test(t)) { local += t.length; continue; }
      if (/[A-Za-z]{3,}/.test(t)) out.push(t.slice(0, 120));
    }
    return { out, local };
  });
  const count = {};
  for (const t of res.out) count[t] = (count[t] ?? 0) + 1;
  console.log(`\n${p}: ${res.local} characters in the language, ${res.out.length} English bits`);
  for (const [t, n] of Object.entries(count).sort((a, b) => b[1] - a[1]).slice(0, 30)) console.log(`  ${n}× ${t}`);
  await page.close();
}
await browser.close();
