// ─────────────────────────────────────────────────────────────
// monster-page.ts — Drives the Monster page (/challenges/monsters) as
// the signed-in test user: open a monster, tick study tasks, send them
// to Hunter's Challenges, log Free Hunt studies, read the journey.
// ─────────────────────────────────────────────────────────────
import { expect, type Locator, type Page } from '@playwright/test';
import { testClient } from './test-data';

export const MONSTER_PAGE = '/challenges/monsters';

/** Study task keys, as on the monster pop-up (data-study-task). */
export type StudyTask =
  | 'unlocked'
  | 'first_field_hunt'
  | 'photo_taken'
  | 'witnessed_behavior'
  | 'hunted_10_plus'
  | 'miniature_crown'
  | 'giant_crown'
  | 'finished';

/** Their labels — also the "notes" of the challenge each one sends to Hunter's Challenges. */
export const TASK_LABEL: Record<StudyTask, string> = {
  unlocked: 'Unlocked',
  first_field_hunt: 'Hunt in field for the first time',
  photo_taken: 'Photo Taken',
  witnessed_behavior: 'Witness ecological behavior',
  hunted_10_plus: 'Hunted 10+',
  miniature_crown: 'Miniature Gold Crown',
  giant_crown: 'Giant Gold Crown',
  finished: 'Finished',
};

/** Open the Monster page signed in, optionally with the Investigation Journey shown. */
export async function openMonsterPage(page: Page, opts: { journey?: boolean } = {}): Promise<void> {
  await page.goto(opts.journey ? `${MONSTER_PAGE}?journey=1` : MONSTER_PAGE);
  // The spoilers note says "Change in profile" only once the test user's profile has loaded
  await expect(page.getByRole('link', { name: 'Change in profile' }), 'Signed in as the test user').toBeVisible();
  await expect(page.locator('[data-monster-id]').first(), 'Monster grid').toBeVisible();
}

/** The monster's card in the grid. */
export function monsterCard(page: Page, monsterId: string): Locator {
  return page.locator(`[data-monster-id="${monsterId}"]`);
}

/** The monster pop-up (not the small "Send to Challenges" pop-up). */
export function monsterModal(page: Page): Locator {
  return page.locator('[role="dialog"][aria-modal="true"]');
}

/** Click a monster's card and wait for its pop-up. */
export async function openMonster(page: Page, monsterId: string): Promise<Locator> {
  const card = monsterCard(page, monsterId);
  await card.scrollIntoViewIfNeeded();
  // Click the icon (top of the card), not the study buttons under it
  const box = await card.boundingBox();
  await card.click({ position: { x: (box?.width ?? 40) / 2, y: 14 } });
  const modal = monsterModal(page);
  await expect(modal.locator('[data-study-task="unlocked"]'), 'Monster pop-up with Study Progress').toBeVisible();
  return modal;
}

export async function closeMonster(page: Page): Promise<void> {
  await page.keyboard.press('Escape');
  await expect(monsterModal(page)).toBeHidden();
}

/** One study task row in the open pop-up. */
export function taskRow(modal: Locator, task: StudyTask): Locator {
  return modal.locator(`[data-study-task="${task}"]`);
}

/** Tick / untick a study task (the checkbox button on the left of the row). */
export async function toggleTask(modal: Locator, task: StudyTask): Promise<void> {
  await taskRow(modal, task).getByRole('button', { name: new RegExp(`^${escapeRegExp(TASK_LABEL[task])}`) }).click();
}

/** The row's "Send to Challenges" / "In Challenges ✓" button. */
export function sendButton(modal: Locator, task: StudyTask): Locator {
  return taskRow(modal, task).getByRole('button', { name: /Send to Challenges|In Challenges/ });
}

/** The small "Send to Challenges" pop-up (opened from a row). */
export function sendPopup(page: Page): Locator {
  return page.getByRole('dialog', { name: 'Send to Challenges' });
}

/** Add one Free Hunt Study (the + on the counter) and wait until the page shows it. */
export async function addFreeHuntStudy(modal: Locator, expectedCount: number): Promise<void> {
  const plus = modal.getByTitle('One more study finished');
  await plus.click();
  // The count sits between − and +; wait for it before the next click so no click is lost
  await expect(plus.locator('xpath=preceding-sibling::span[1]'), 'Free Hunt Study count').toHaveText(String(expectedCount));
}

/** The "Investigation Journey  n/total" toggle. */
export function journeyButton(page: Page): Locator {
  return page.getByRole('button', { name: /Investigation Journey/ });
}

/** The "In Challenges" count in the page header. */
export function inChallengesCount(page: Page): Locator {
  return page.locator('span', { hasText: /^In Challenges$/ }).locator('xpath=following-sibling::span[1]');
}

// ── Investigation Journey (from the live investigation_journey_steps table) ──

export interface JourneyStop {
  monsterId: string;
  name: string;
  /** Studies of this monster that the journey needs (to unlock the next one / grand prize) */
  studiesNeeded: number;
}

/**
 * The journey as the page draws it: each journey's starting monster, then every
 * monster a step unlocks, in order (same rules as buildJourneyPath in the app).
 */
export async function loadJourney(): Promise<JourneyStop[]> {
  const client = await testClient();
  const { data, error } = await client
    .from('investigation_journey_steps')
    .select('journey, step, unlocks_monster_id, unlocks_name, is_grand_prize, monster_studies, studies_monster_id, studies_monster_name')
    .order('journey')
    .order('step');
  if (error) throw new Error(`Reading investigation_journey_steps failed: ${error.message}`);
  const steps = data ?? [];
  const stops: JourneyStop[] = [];
  const has = (id: string) => stops.some((s) => s.monsterId === id);
  for (const s of steps) {
    if (s.step === 1 && s.studies_monster_id && !has(s.studies_monster_id)) {
      stops.push({ monsterId: s.studies_monster_id, name: s.studies_monster_name ?? '', studiesNeeded: 0 });
    }
    if (!s.is_grand_prize && s.unlocks_monster_id && !has(s.unlocks_monster_id)) {
      stops.push({ monsterId: s.unlocks_monster_id, name: s.unlocks_name, studiesNeeded: 0 });
    }
  }
  for (const stop of stops) {
    stop.studiesNeeded = Math.max(
      0,
      ...steps.filter((s) => s.studies_monster_id === stop.monsterId).map((s) => s.monster_studies ?? 0),
    );
  }
  return stops;
}

function escapeRegExp(text: string): string {
  return text.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}
