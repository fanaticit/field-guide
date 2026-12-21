// ─────────────────────────────────────────────────────────────
// monster-page.ts — Drives the Monster page (/challenges/monsters) as
// the signed-in test user: open a monster, tick study tasks, send them
// to Hunter's Challenges, log Free Hunt studies, read the journey.
// ─────────────────────────────────────────────────────────────
import { expect, type Locator, type Page } from '@playwright/test';
import { testClient } from './test-data';
import { expectInDatabase, userRows } from './test-user';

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

/** A study task's checkbox (the button on the left of the row, named by the task). */
export function taskToggle(modal: Locator, task: StudyTask): Locator {
  return taskRow(modal, task).getByRole('button', { name: new RegExp(`^${escapeRegExp(TASK_LABEL[task])}`) });
}

/** Click a study task's checkbox. */
export async function toggleTask(modal: Locator, task: StudyTask): Promise<void> {
  await taskToggle(modal, task).click();
}

/**
 * The tick in the task's checkbox (count 1 = ticked, 0 = not). Only inside the checkbox:
 * the Unlocked row can also show a green ✓ in its "5/5 studies" journey note.
 */
export function taskTick(modal: Locator, task: StudyTask): Locator {
  return taskToggle(modal, task).locator('svg.lucide-check');
}

export interface StudyRow {
  monster_id: string;
  unlocked: boolean;
  first_field_hunt: boolean;
  photo_taken: boolean;
  witnessed_behavior: boolean;
  hunted_10_plus: boolean;
  miniature_crown: boolean;
  giant_crown: boolean;
  finished: boolean;
  free_hunt_studies: number;
}

/** The test user's saved study of one monster (undefined = nothing saved). */
export async function readStudy(monsterId: string): Promise<StudyRow | undefined> {
  return (await userRows<StudyRow>('user_monster_study', { monster_id: monsterId }))[0];
}

/**
 * Do something that saves a study, and wait until the save has reached the database
 * AND the page has read it back (its refetch after the save). Until then the page can
 * show an older saved copy, and a click built on that would lose the change.
 */
export async function settledSave(page: Page, action: () => Promise<void>): Promise<void> {
  const isStudy = (url: string) => url.includes('/rest/v1/user_monster_study');
  const saved = page.waitForResponse((r) => isStudy(r.url()) && r.request().method() === 'POST');
  await action();
  await saved;
  await page.waitForResponse((r) => isStudy(r.url()) && r.request().method() === 'GET');
}

/**
 * Tick or untick a study task and wait until the page AND the database show it,
 * the way a hunter waits to see the tick before clicking the next one.
 * (Clicking the next task before the save comes back can lose a tick — see README.)
 */
export async function setTask(modal: Locator, monsterId: string, task: StudyTask, ticked: boolean): Promise<void> {
  const tick = taskTick(modal, task);
  if (((await tick.count()) > 0) !== ticked) await settledSave(modal.page(), () => toggleTask(modal, task));
  await expect(tick, `${TASK_LABEL[task]} ${ticked ? 'ticked' : 'not ticked'}`).toHaveCount(ticked ? 1 : 0);
  await expectInDatabase(async () => Boolean((await readStudy(monsterId))?.[task]), ticked, `${TASK_LABEL[task]} saved`);
}

/** The row's "Send to Challenges" / "In Challenges ✓" button. */
export function sendButton(modal: Locator, task: StudyTask): Locator {
  return taskRow(modal, task).getByRole('button', { name: /Send to Challenges|In Challenges/ });
}

/** The small "Send to Challenges" pop-up (opened from a row). */
export function sendPopup(page: Page): Locator {
  return page.getByRole('dialog', { name: 'Send to Challenges' });
}

/**
 * Add one Free Hunt Study (the + on the counter), wait for it to save and be read back,
 * and check the page shows it — only then is the next click safe.
 */
export async function addFreeHuntStudy(modal: Locator, monsterId: string, expectedCount: number): Promise<void> {
  const plus = modal.getByTitle('One more study finished');
  await settledSave(modal.page(), () => plus.click());
  // The count sits between − and +
  await expect(plus.locator('xpath=preceding-sibling::span[1]'), 'Free Hunt Study count').toHaveText(String(expectedCount));
  await expectInDatabase(async () => (await readStudy(monsterId))?.free_hunt_studies ?? 0, expectedCount, 'Free Hunt Study saved');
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
  journey: number;
  /**
   * Unlocked by hand (ticking "Unlocked"): a journey's starting monster, or a step that
   * needs no studies of another monster (e.g. it opens on a server day). Otherwise
   * the page unlocks it when the previous monster has enough studies.
   */
  manualUnlock: boolean;
  /** Studies of this monster the journey needs (to unlock the next one / the grand prize) */
  studiesNeeded: number;
}

/**
 * The journey as the page draws it (same rules as buildJourneyPath in the app):
 * each journey's starting monster, then every monster a step unlocks, in order.
 * Spoiler steps are left out when the hunter's spoilers are off, as on the page.
 */
export async function loadJourney(showSpoilers: boolean): Promise<JourneyStop[]> {
  const client = await testClient();
  const { data, error } = await client
    .from('investigation_journey_steps')
    .select('journey, step, unlocks_monster_id, unlocks_name, is_grand_prize, is_spoiler, monster_studies, studies_monster_id, studies_monster_name')
    .order('journey')
    .order('step');
  if (error) throw new Error(`Reading investigation_journey_steps failed: ${error.message}`);
  const steps = (data ?? []).filter((s) => showSpoilers || !s.is_spoiler);
  const stops: JourneyStop[] = [];
  const has = (id: string) => stops.some((s) => s.monsterId === id);
  for (const s of steps) {
    if (s.step === 1 && s.studies_monster_id && !has(s.studies_monster_id)) {
      stops.push({ monsterId: s.studies_monster_id, name: s.studies_monster_name ?? '', journey: s.journey, manualUnlock: true, studiesNeeded: 0 });
    }
    if (!s.is_grand_prize && s.unlocks_monster_id && !has(s.unlocks_monster_id)) {
      stops.push({
        monsterId: s.unlocks_monster_id,
        name: s.unlocks_name,
        journey: s.journey,
        manualUnlock: !s.studies_monster_id || !s.monster_studies,
        studiesNeeded: 0,
      });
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

/** Monsters on spoiler journey steps (hidden from the page while spoilers are off). */
export async function spoilerJourneyMonsters(): Promise<string[]> {
  const client = await testClient();
  const { data } = await client.from('investigation_journey_steps').select('unlocks_monster_id').eq('is_spoiler', true);
  return (data ?? []).map((r) => r.unlocks_monster_id).filter((id): id is string => Boolean(id));
}

function escapeRegExp(text: string): string {
  return text.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}
