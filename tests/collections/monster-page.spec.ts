// ─────────────────────────────────────────────────────────────
// Collections › Monster Page (/challenges/monsters)
//
// Signs in as the dedicated TEST USER and uses the page like a hunter:
//   • unlocks a monster and ticks study tasks (saved to user_monster_study)
//   • sends study tasks to Hunter's Challenges — with no project, into a new
//     project and into an existing one — and checks /challenges shows them
//   • ticking a tracked task completes its challenge
//   • takes them out of projects, removes them, and cancels a send
//   • walks the whole Investigation Journey to the end
//
// This WRITES to the live database, but only the test user's own rows.
// Every row is wiped before each test and again after it, passed or failed
// (support/test-user.ts → ownUserTables). Collections tests run one at a
// time (the "collections" project in playwright.config.ts) because they
// share the one test account.
// ─────────────────────────────────────────────────────────────
import { expect, test } from '../support/fixtures';
import { testClient } from '../support/test-data';
import { COLLECTION_TABLES, expectInDatabase, ownUserTables, signInBrowser, testUserId, userRows } from '../support/test-user';
import {
  MONSTER_PAGE,
  TASK_LABEL,
  addFreeHuntStudy,
  closeMonster,
  inChallengesCount,
  journeyButton,
  loadJourney,
  monsterCard,
  openMonster,
  openMonsterPage,
  sendButton,
  sendPopup,
  taskRow,
  toggleTask,
  type StudyTask,
} from '../support/monster-page';

/** A plain large monster that is not on the Investigation Journey. */
const MONSTER_ID = '110101'; // Great Jagras

interface StudyRow {
  unlocked: boolean;
  photo_taken: boolean;
  witnessed_behavior: boolean;
  hunted_10_plus: boolean;
  miniature_crown: boolean;
  giant_crown: boolean;
  finished: boolean;
  free_hunt_studies: number;
}
interface ChallengeRow { id: string; notes: string | null; status: string }
interface ItemRow { project_id: string; challenge_id: string }

const study = async (monsterId: string) => (await userRows<StudyRow>('user_monster_study', { monster_id: monsterId }))[0];
const monsterChallenges = () =>
  userRows<ChallengeRow>('hunter_challenges', { challenge_type: 'monster', monster_id: MONSTER_ID });
const trackedTasks = async () => (await monsterChallenges()).map((c) => c.notes).sort();

async function monsterName(id: string): Promise<string> {
  const { data } = await (await testClient()).from('monsters').select('name').eq('id', id).single();
  return (data as { name: string }).name;
}

function esc(text: string): string {
  return text.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

test.use({ allowDatabaseWrites: true, viewport: { width: 1440, height: 900 } });

test.describe('Collections', () => {
  test.describe('Monster Page', () => {
    test.beforeEach(async ({ page, testData }) => {
      await ownUserTables(testData, COLLECTION_TABLES.monsters);
      await signInBrowser(page);
    });

    test('Unlocking a monster and ticking studies saves them to my collection', async ({ page }) => {
      await openMonsterPage(page);
      let modal = await openMonster(page, MONSTER_ID);

      await test.step('Tick Unlocked and Photo Taken', async () => {
        await toggleTask(modal, 'unlocked');
        await toggleTask(modal, 'photo_taken');
        await expectInDatabase(
          async () => {
            const s = await study(MONSTER_ID);
            return s && { unlocked: s.unlocked, photo_taken: s.photo_taken, witnessed_behavior: s.witnessed_behavior, finished: s.finished };
          },
          { unlocked: true, photo_taken: true, witnessed_behavior: false, finished: false },
          'Saved study for the monster',
        );
      });

      await test.step('Still ticked after a reload (read back from the database)', async () => {
        await closeMonster(page);
        // Drop the browser's own copy so the page has to load it from Supabase
        await page.evaluate(() => localStorage.removeItem('field-guide-user-monster-study-v1'));
        await openMonsterPage(page);
        modal = await openMonster(page, MONSTER_ID);
        for (const task of ['unlocked', 'photo_taken'] as StudyTask[]) {
          await expect(taskRow(modal, task).locator('svg.lucide-check'), `${TASK_LABEL[task]} ticked`).toBeVisible();
        }
        await expect(taskRow(modal, 'witnessed_behavior').locator('svg.lucide-check')).toHaveCount(0);
      });

      await test.step('Untick them again', async () => {
        await toggleTask(modal, 'photo_taken');
        await toggleTask(modal, 'unlocked');
        await expectInDatabase(
          async () => {
            const s = await study(MONSTER_ID);
            return s && { unlocked: s.unlocked, photo_taken: s.photo_taken };
          },
          { unlocked: false, photo_taken: false },
          'Study after unticking',
        );
      });
    });

    test('Tracking studies in Hunter’s Challenges — no project, new and existing projects — then removing and cancelling', async ({
      page,
      testData,
    }) => {
      test.setTimeout(150_000);
      const name = await monsterName(MONSTER_ID);
      const userId = await testUserId();
      const existingProject = await testData.insert<{ id: string; name: string }>('challenge_projects', {
        user_id: userId,
        name: testData.label('Monster Page – existing project'),
        sort_order: 0,
      });
      const newProjectName = testData.label('Monster Page – new project');

      await openMonsterPage(page);
      const modal = await openMonster(page, MONSTER_ID);
      await toggleTask(modal, 'unlocked');

      await test.step('“Witness ecological behavior” → Challenges, no project', async () => {
        await sendButton(modal, 'witnessed_behavior').click();
        await sendPopup(page).getByRole('button', { name: 'Just add to Challenges' }).click();
        await expect(sendPopup(page)).toContainText('Added to Challenges');
        await sendPopup(page).getByTitle('Close').click();
        await expect(sendButton(modal, 'witnessed_behavior')).toHaveText(/In Challenges ✓/);
      });

      await test.step('“Hunted 10+” → Challenges, in a new project', async () => {
        await sendButton(modal, 'hunted_10_plus').click();
        await sendPopup(page).getByRole('button', { name: 'New project with this' }).click();
        await sendPopup(page).getByPlaceholder('New project name').fill(newProjectName);
        await sendPopup(page).getByTitle('Create project').click();
        await expect(sendPopup(page)).toContainText(`Added to Challenges and new project “${newProjectName}”`);
        await sendPopup(page).getByTitle('Close').click();
        await expect(sendButton(modal, 'hunted_10_plus')).toHaveText(/In Challenges ✓/);
      });

      await test.step('“Miniature Gold Crown” → Challenges, in an existing project', async () => {
        await sendButton(modal, 'miniature_crown').click();
        await sendPopup(page).getByRole('button', { name: new RegExp(esc(existingProject.name)) }).click();
        await expect(sendPopup(page)).toContainText(`Added to Challenges and “${existingProject.name}”`);
        await sendPopup(page).getByTitle('Close').click();
        await expect(sendButton(modal, 'miniature_crown')).toHaveText(/In Challenges ✓/);
      });

      await test.step('Cancelling a send adds nothing', async () => {
        await sendButton(modal, 'giant_crown').click();
        await sendPopup(page).getByRole('button', { name: 'Cancel' }).click();
        await expect(sendPopup(page)).toBeHidden();
        // Longer than the pop-up's 4 s auto-add, so a cancel that didn't stop it would show up
        await page.waitForTimeout(5_000);
        await expect(sendButton(modal, 'giant_crown')).toHaveText('Send to Challenges');
      });

      await test.step('Saved: three study challenges, in the right projects', async () => {
        await expectInDatabase(
          trackedTasks,
          [TASK_LABEL.hunted_10_plus, TASK_LABEL.miniature_crown, TASK_LABEL.witnessed_behavior].sort(),
          'Monster study challenges',
        );
        const byNote = new Map((await monsterChallenges()).map((c) => [c.notes, c.id]));
        const items = await userRows<ItemRow>('challenge_project_items');
        const projects = await userRows<{ id: string; name: string }>('challenge_projects');
        const newProject = projects.find((p) => p.name === newProjectName);
        expect(newProject, 'New project saved').toBeTruthy();
        const inProject = (note: string) =>
          items.filter((i) => i.challenge_id === byNote.get(note)).map((i) => i.project_id);
        expect(inProject(TASK_LABEL.witnessed_behavior), 'Witness ecological behavior: no project').toEqual([]);
        expect(inProject(TASK_LABEL.hunted_10_plus), 'Hunted 10+: new project').toEqual([newProject!.id]);
        expect(inProject(TASK_LABEL.miniature_crown), 'Miniature Gold Crown: existing project').toEqual([existingProject.id]);
      });

      await closeMonster(page);
      await expect(inChallengesCount(page), 'In Challenges count on the Monster page').toHaveText('3');

      await test.step('Hunter’s Challenges shows them — all, and per project', async () => {
        await page.goto('/challenges?all=1');
        const card = (task: StudyTask) => page.getByText(`Monster Study · ${TASK_LABEL[task]}`).filter({ visible: true });
        for (const task of ['witnessed_behavior', 'hunted_10_plus', 'miniature_crown'] as StudyTask[]) {
          await expect(card(task).first(), `All challenges: ${TASK_LABEL[task]}`).toBeVisible();
        }
        await expect(card('giant_crown'), 'The cancelled task is not there').toHaveCount(0);
        await expect(page.getByText(name).filter({ visible: true }).first(), 'Monster name shown').toBeVisible();

        await page.getByRole('button', { name: new RegExp(esc(newProjectName)) }).first().click();
        await expect(card('hunted_10_plus').first(), 'New project: Hunted 10+').toBeVisible();
        await expect(card('witnessed_behavior'), 'New project: not the no-project task').toHaveCount(0);
        await expect(card('miniature_crown'), 'New project: not the other project’s task').toHaveCount(0);

        await page.getByRole('button', { name: new RegExp(esc(existingProject.name)) }).first().click();
        await expect(card('miniature_crown').first(), 'Existing project: Miniature Gold Crown').toBeVisible();
        await expect(card('hunted_10_plus'), 'Existing project: not the new project’s task').toHaveCount(0);
      });

      await page.goto(MONSTER_PAGE);
      const again = await openMonster(page, MONSTER_ID);

      await test.step('Ticking a tracked task completes its challenge', async () => {
        await toggleTask(again, 'hunted_10_plus');
        await expectInDatabase(
          async () => (await monsterChallenges()).find((c) => c.notes === TASK_LABEL.hunted_10_plus)?.status,
          'completed',
          'Hunted 10+ challenge status',
        );
      });

      await test.step('Take “Miniature Gold Crown” out of its project (it stays in Challenges)', async () => {
        await sendButton(again, 'miniature_crown').click();
        await expect(sendPopup(page)).toContainText('In your Challenges');
        await sendPopup(page).getByRole('button', { name: new RegExp(esc(existingProject.name)) }).click();
        await expectInDatabase(
          async () => (await userRows<ItemRow>('challenge_project_items', { project_id: existingProject.id })).length,
          0,
          'Items in the existing project',
        );
        await sendPopup(page).getByTitle('Close').click();
        expect(await trackedTasks()).toContain(TASK_LABEL.miniature_crown);
      });

      await test.step('Remove every tracked task from Challenges', async () => {
        for (const task of ['witnessed_behavior', 'hunted_10_plus', 'miniature_crown'] as StudyTask[]) {
          await sendButton(again, task).click();
          await sendPopup(page).getByRole('button', { name: 'Remove from Challenges' }).click();
          await expect(sendPopup(page)).toBeHidden();
          await expect(sendButton(again, task), `${TASK_LABEL[task]} no longer tracked`).toHaveText('Send to Challenges');
        }
        await expectInDatabase(trackedTasks, [], 'Monster study challenges after removing');
        await expectInDatabase(
          async () => (await userRows('challenge_project_items')).length,
          0,
          'Project items after removing',
        );
      });

      await closeMonster(page);
      await expect(inChallengesCount(page), 'In Challenges count after removing').toHaveText('0');

      await test.step('Hunter’s Challenges no longer shows them', async () => {
        await page.goto('/challenges?all=1');
        await expect(page.getByRole('button', { name: /All challenges/ })).toBeVisible();
        await expect(page.getByText(/Monster Study · /).filter({ visible: true })).toHaveCount(0);
      });
    });

    test('Investigation Journey — every monster in order, to the end', async ({ page }) => {
      test.setTimeout(300_000);
      const stops = await loadJourney();
      const total = stops.length;
      expect(total, 'Monsters on the Investigation Journey').toBeGreaterThan(1);
      const count = (n: number) => expect(journeyButton(page), `Journey count ${n}/${total}`).toHaveText(new RegExp(`(^|\\D)${n}/${total}(\\D|$)`));

      await openMonsterPage(page, { journey: true });
      await count(0);

      await test.step(`Unlock the starting monster (${stops[0].name})`, async () => {
        const modal = await openMonster(page, stops[0].monsterId);
        await toggleTask(modal, 'unlocked');
        await closeMonster(page);
        await count(1);
        await expect(monsterCard(page, stops[0].monsterId)).toHaveAttribute('data-journey-state', 'current');
      });

      for (let i = 0; i < total; i += 1) {
        const stop = stops[i];
        const next = stops[i + 1];
        const label = next ? `${stop.studiesNeeded} studies of ${stop.name} unlock ${next.name}` : `${stop.studiesNeeded} studies of ${stop.name} finish the journey`;
        await test.step(label, async () => {
          const modal = await openMonster(page, stop.monsterId);
          for (let k = 1; k <= stop.studiesNeeded; k += 1) await addFreeHuntStudy(modal, k);
          await closeMonster(page);
          await expect(monsterCard(page, stop.monsterId), `${stop.name} on the journey`).toHaveAttribute('data-journey-state', 'unlocked');
          if (next) {
            await count(i + 2);
            await expect(monsterCard(page, next.monsterId), `${next.name} unlocked (current)`).toHaveAttribute('data-journey-state', 'current');
          }
        });
      }

      await test.step('The end of the journey', async () => {
        await count(total);
        await expect(page.getByText('Every journey monster is unlocked')).toBeVisible();
        for (const stop of stops) {
          await expect.soft(monsterCard(page, stop.monsterId), `${stop.name}: unlocked, not still in progress`).toHaveAttribute('data-journey-state', 'unlocked');
        }
        await expect(page.locator('[data-journey-state="current"], [data-journey-state="next"], [data-journey-state="locked"]')).toHaveCount(0);
      });

      await test.step('Saved: every journey monster unlocked with its studies', async () => {
        await expectInDatabase(
          async () => {
            const rows = await userRows<StudyRow & { monster_id: string }>('user_monster_study');
            return stops.map((s) => {
              const r = rows.find((x) => x.monster_id === s.monsterId);
              return [s.name, Boolean(r?.unlocked), r?.free_hunt_studies ?? 0];
            });
          },
          stops.map((s) => [s.name, true, s.studiesNeeded]),
          'Journey monsters in user_monster_study',
        );
      });

      await test.step('Still at the end after a reload', async () => {
        await page.evaluate(() => localStorage.removeItem('field-guide-user-monster-study-v1'));
        await openMonsterPage(page, { journey: true });
        await count(total);
        await expect(page.getByText('Every journey monster is unlocked')).toBeVisible();
        await expect(monsterCard(page, stops[total - 1].monsterId)).toHaveAttribute('data-journey-state', 'unlocked');
      });
    });
  });
});
