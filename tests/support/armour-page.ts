// ─────────────────────────────────────────────────────────────
// armour-page.ts — Open a build on the armour page and read the
// "Example build" panel.
//
// Builds are opened with the page's own share link
// (/armory/armour?p=helm.chest.arms.coil.greaves&o=…&r=…), the same link
// the "Share link" button copies. The panel is read from the page as a
// visitor sees it: pieces, rarity, defence, every skill with its level,
// set bonuses, the next skill change, locked pieces and (optionally) the
// "Show your skills at every rarity" table.
// ─────────────────────────────────────────────────────────────
import { expect, type Page } from '@playwright/test';
import type { ArmourBuild, ArmourExpected } from './armour-builds';

export function buildLink(build: Pick<ArmourBuild, 'pieces' | 'overrides' | 'rarity'>): string {
  const o = build.overrides.some((x) => x != null) ? `&o=${build.overrides.map((x) => x ?? '').join('.')}` : '';
  return `/armory/armour?p=${build.pieces.join('.')}${o}&r=${build.rarity}`;
}

export interface ArmourReading {
  pieces: number | null;
  rarity: number | null;
  defence: number | null;
  skills: [string, number, number][];
  setBonuses: string[];
  next: string | null;
  locked: string[];
  ready: boolean;
}

/** The build panel (the desktop sidebar; needs a window at least 1280px wide). */
const panel = (page: Page) => page.locator('aside').filter({ hasText: 'Example build' });

export async function readBuild(page: Page): Promise<ArmourReading> {
  return panel(page).evaluate((aside) => {
    const text = aside.textContent ?? '';
    const head = text.match(/(\d)\/5 pieces at R(\d+)/);
    const def = aside.querySelector('[title="Total defence"]')?.textContent?.trim();

    // "Skills (N)" heading, then one row per skill: name, "+N wasted" (if any), pips, "LvN"
    const h3 = [...aside.querySelectorAll('h3')].find((h) => /^Skills \(\d+\)$/.test(h.textContent?.trim() ?? ''));
    const skills = h3?.nextElementSibling
      ? [...h3.nextElementSibling.children].map((row) => {
          const t = row.querySelector('button')?.textContent?.trim() ?? '';
          const m = t.match(/^(.*?)(?:\+(\d+) wasted)?Lv(\d+)$/);
          return (m ? [m[1], Number(m[3]), m[2] ? Number(m[2]) : 0] : [t, -1, -1]) as [string, number, number];
        })
      : [];

    // Set bonus lines: "<set> (have/needed)" + "+1 Skill" or "N more for +1 Skill"
    const setBonuses = [...aside.querySelectorAll('p')]
      .filter((p) => p.querySelector(':scope > span.min-w-0') && /\(\d+\/\d+\)/.test(p.textContent ?? ''))
      .map((p) => {
        const parts = p.querySelectorAll(':scope > span');
        return `${parts[0]?.textContent?.trim()} ${parts[1]?.textContent?.trim()}`;
      });

    const next =
      [...aside.querySelectorAll('p')]
        .map((p) => p.textContent?.trim() ?? '')
        .find((t) => /^(At R\d+|Next skill change at R\d+|You're at the highest rarity\.|No more skill changes)/.test(t)) ?? null;

    const alert = aside.querySelector('[role=alert]');
    const locked = alert ? [...alert.querySelectorAll('p')].slice(1, -1).map((p) => p.textContent?.trim() ?? '') : [];

    return {
      pieces: head ? Number(head[1]) : null,
      rarity: head ? Number(head[2]) : null,
      defence: def != null ? Number(def) : null,
      skills,
      setBonuses,
      next,
      locked,
      ready: Boolean(h3),
    };
  });
}

/** Open a build from its share link and wait until the panel shows it. */
export async function openBuild(page: Page, build: ArmourBuild): Promise<void> {
  await page.goto(buildLink(build));
  await expect(panel(page)).toBeVisible({ timeout: 30_000 });
  await expect
    .poll(async () => {
      const r = await readBuild(page);
      return r.ready ? `${r.pieces}/5 at R${r.rarity}` : 'loading';
    }, { message: 'Build panel', timeout: 30_000 })
    .toBe(`${build.expected.pieces}/5 at R${build.rarity}`);
}

/** Check every part of the build panel. Soft checks: the report lists every difference. */
export async function expectBuild(page: Page, rarity: number, want: ArmourExpected): Promise<ArmourReading> {
  const got = await readBuild(page);
  expect.soft(got.pieces, 'Pieces in the build').toBe(want.pieces);
  expect.soft(got.rarity, 'My rarity').toBe(rarity);
  expect.soft(got.defence, 'Total defence').toBe(want.defence);
  expect.soft(got.skills, 'Skills [name, level, wasted levels] in page order').toEqual(want.skills);
  expect.soft(got.setBonuses, 'Set bonuses').toEqual(want.setBonuses);
  expect.soft(got.next, 'Upgrading from this rarity').toBe(want.next);
  expect.soft(got.locked, 'Pieces above my rarity').toEqual(want.locked);
  return got;
}

/** Open "Show your skills at every rarity" and read the table. */
export async function readRarityTable(page: Page): Promise<{ from: number; to: number; rows: [string, number[]][] }> {
  await panel(page).getByRole('button', { name: /your skills at every rarity/ }).click();
  const table = panel(page).locator('table');
  await expect(table).toBeVisible();
  return table.evaluate((t) => {
    const cols = [...t.querySelectorAll('thead th button')].map((b) => Number(b.textContent?.trim()));
    const rows = [...t.querySelectorAll('tbody tr')].map((tr) => {
      const cells = [...tr.children];
      return [
        cells[0].textContent?.trim() ?? '',
        cells.slice(1).map((c) => (c.textContent?.trim() === '·' ? 0 : Number(c.textContent?.trim()))),
      ] as [string, number[]];
    });
    return { from: cols[0], to: cols[cols.length - 1], rows };
  });
}

/** Pick my rarity with the page's rarity picker. */
export async function pickRarity(page: Page, rarity: number): Promise<void> {
  // Wait for the page to load first: on a first visit the picker opens by itself,
  // and clicking "My rarity" then would close it again.
  const opener = page.locator('button[title="Change the rarity your armour is at"]');
  await expect(opener).toBeVisible({ timeout: 30_000 });
  if ((await opener.getAttribute('aria-expanded')) !== 'true') await opener.click();
  const group = page.getByRole('radiogroup', { name: 'Armour rarity' });
  await group.getByRole('radio', { name: String(rarity), exact: true }).click();
}

/** "What you get" tiles: stat id → { always, upTo } (needs the skill_effects table). */
export async function readStats(page: Page): Promise<Record<string, { always: number; upTo: number }>> {
  const section = panel(page).getByTestId('build-stats');
  await expect(section, '"What you get" section (is the skill_effects table imported?)').toBeVisible({ timeout: 30_000 });
  return section.evaluate((el) =>
    Object.fromEntries(
      [...el.querySelectorAll<HTMLElement>('[data-stat]')].map((b) => [
        b.dataset.stat!,
        { always: Number(b.dataset.always), upTo: Number(b.dataset.upto) },
      ]),
    ),
  );
}

/** Add a wanted skill with the skill search (top result). */
export async function addSkill(page: Page, name: string): Promise<void> {
  const box = page.getByRole('combobox').first();
  await box.fill(name);
  await page.getByRole('listbox').getByRole('button', { name: new RegExp(`^${name}`) }).first().click();
}
