/**
 * E2E: cloud save integrity (launch stage E2).
 *
 * Guards the E1 fixes: a reload must keep editing the same cloud project
 * (no duplicate INSERT), and a finished autosave must show "saved" instead of
 * staying "unsaved".
 */

import { test, expect } from '@playwright/test';
import {
  boardViewport,
  clearBoard,
  expectSavedAfterEdit,
  expectSingleCloudProject,
  openBoard,
  pressAndExpectCount,
  readCloudProjects,
  readPersistedCloudProjectId,
  saveStatus,
  useCloudUser,
} from './cloud-board';

interface StoredRow {
  id: string;
  deleted_at?: string | null;
  document: {
    createdAt: string;
    projectType?: string;
    steps: Array<{ elements: unknown[] }>;
  };
}

const rows = async (page: Parameters<typeof readCloudProjects>[0], userId: string) =>
  await readCloudProjects(page, userId) as unknown as StoredRow[];

const graphics = (projects: StoredRow[]) =>
  projects.filter((project) => !project.deleted_at && (project.document.projectType ?? 'graphic') === 'graphic');

async function savedGraphic(page: Parameters<typeof openBoard>[0], userId: string) {
  await useCloudUser(page, userId);
  await openBoard(page);
  await clearBoard(page);
  await pressAndExpectCount(page, 'p', 1);
  await page.keyboard.press('Escape');
  await expectSavedAfterEdit(page);
  const [created] = await rows(page, userId);
  return created;
}

async function newSession(page: Parameters<typeof openBoard>[0]) {
  await page.getByTestId('rail-session').click();
  await page.getByTestId('library-new').click();
  await expect(page.getByTestId('new-plan-create')).toBeVisible();
  await page.getByTestId('new-plan-create').click();
}

test.describe('Cloud save integrity', () => {
  test('create → edit → reload keeps one project and shows Saved', async ({ page }) => {
    const userId = 'dev-e2e-save-reload';
    await useCloudUser(page, userId);
    await openBoard(page);

    // First edits of a new document create the cloud project.
    await clearBoard(page);
    await pressAndExpectCount(page, 'p', 1);
    await pressAndExpectCount(page, 'p', 2);
    await expectSavedAfterEdit(page);

    const created = await expectSingleCloudProject(page, userId);
    expect(created.document.steps[0].elements).toHaveLength(2);
    expect(await readPersistedCloudProjectId(page)).toBe(created.id);

    await page.reload();
    await expect(boardViewport(page)).toHaveAttribute('data-element-count', '2');
    await expect(saveStatus(page)).toHaveAttribute('data-status', 'saved');

    // The first autosave after a reload must UPDATE the same row.
    await page.keyboard.press('Escape');
    await pressAndExpectCount(page, 'b', 3);
    await expectSavedAfterEdit(page);

    const updated = await expectSingleCloudProject(page, userId);
    expect(updated.id).toBe(created.id);
    expect(updated.document.steps[0].elements).toHaveLength(3);
  });

  test('edits spread across several autosaves end in one up-to-date project', async ({ page }) => {
    const userId = 'dev-e2e-save-bursts';
    await useCloudUser(page, userId);
    await openBoard(page);
    await clearBoard(page);

    // Each burst lands before, during or after the previous 2 s autosave.
    let count = 0;
    for (const pauseMs of [0, 1900, 2100, 2500]) {
      await page.waitForTimeout(pauseMs);
      count += 1;
      await pressAndExpectCount(page, 'p', count);
    }
    await expect(saveStatus(page)).toHaveAttribute('data-status', 'saved', { timeout: 15_000 });

    const project = await expectSingleCloudProject(page, userId);
    expect(project.document.steps[0].elements).toHaveLength(count);

    await page.reload();
    await expect(boardViewport(page)).toHaveAttribute('data-element-count', String(count));
    expect((await expectSingleCloudProject(page, userId)).id).toBe(project.id);
  });

  test('reload during a new session request restores the previous graphic with one id', async ({ page }) => {
    const userId = 'dev-e2e-new-session-pending';
    const created = await savedGraphic(page, userId);
    await page.getByTestId('rail-session').click();
    await page.getByTestId('library-new').click();
    await expect(page.getByTestId('new-plan-create')).toBeVisible();

    // Hold the second queued cloud write (creating the session) forever, so the
    // reload happens while the create request waits for its answer.
    await page.evaluate(() => {
      const originalThen = Promise.prototype.then;
      let writes = 0;
      Promise.prototype.then = function (onFulfilled, onRejected) {
        if (onFulfilled === onRejected && typeof onFulfilled === 'function') {
          writes += 1;
          if (writes === 2) {
            return originalThen.call(this, () => new Promise(() => {}), () => new Promise(() => {}));
          }
        }
        return originalThen.call(this, onFulfilled, onRejected);
      };
    });
    await page.getByTestId('new-plan-create').click();
    await expect(page.getByTestId('toast')).toContainText('Utworzono nowy projekt');
    await page.reload();

    await expect(boardViewport(page)).toHaveAttribute('data-element-count', '1');
    await expect(saveStatus(page)).toHaveAttribute('data-status', 'saved');
    await page.waitForTimeout(2600);
    const projects = await rows(page, userId);
    expect(projects).toHaveLength(1);
    expect(graphics(projects)).toHaveLength(1);
    expect(graphics(projects)[0].id).toBe(created.id);
    expect(await readPersistedCloudProjectId(page)).toBe(created.id);

    // Opening the graphic again shows the same board, still one card.
    await page.getByTestId('rail-graphics').click();
    await expect(page.getByTestId('library-card')).toHaveCount(1);
    await page.getByTestId('library-card').locator('button').first().dblclick();
    await expect(boardViewport(page)).toHaveAttribute('data-element-count', '1');
  });

  test('reload right after a new session opens that session, not a copy of the graphic', async ({ page }) => {
    const userId = 'dev-e2e-new-session-saved';
    const graphic = await savedGraphic(page, userId);
    await page.getByTestId('rail-session').click();
    await page.getByTestId('library-new').click();
    await page.getByTestId('new-plan-create').click();
    await expect(page.getByTestId('toast')).toContainText('Projekt zapisany w chmurze');
    await expect.poll(async () => (await rows(page, userId)).length).toBe(2);
    const session = (await rows(page, userId)).find((project) => project.document.projectType === 'session')!;

    const local = await page.evaluate(() => JSON.parse(localStorage.getItem('tmc-studio-board')!) as { projectType?: string; createdAt: string });
    const link = await page.evaluate(() => JSON.parse(localStorage.getItem('tmc-studio-cloud-project')!) as { projectId: string; documentCreatedAt: string });
    expect(local.projectType).toBe('session');
    expect(link.projectId).toBe(session.id);
    expect(link.documentCreatedAt).toBe(local.createdAt);
    expect(local.createdAt).toBe(session.document.createdAt);

    await page.reload();
    await expect(boardViewport(page)).toBeVisible();
    await page.waitForTimeout(2600);
    expect(await page.evaluate(() => JSON.parse(localStorage.getItem('tmc-studio-board')!) as { projectType?: string })).toMatchObject({ projectType: 'session' });
    expect(await readPersistedCloudProjectId(page)).toBe(session.id);
    const projects = await rows(page, userId);
    expect(projects).toHaveLength(2);
    expect(graphics(projects)).toHaveLength(1);
    expect(graphics(projects)[0].id).toBe(graphic.id);
    expect(projects.filter((project) => project.document.projectType === 'session')).toHaveLength(1);
  });

  test('a new session that failed offline survives a reload without touching the graphic', async ({ page }) => {
    const userId = 'dev-e2e-new-session-offline';
    const graphic = await savedGraphic(page, userId);
    await page.getByTestId('rail-session').click();
    await page.getByTestId('library-new').click();
    const context = page.context();
    await context.setOffline(true);
    await expect(saveStatus(page)).toHaveAttribute('data-status', 'offline');
    await page.getByTestId('new-plan-create').click();
    await expect.poll(() => page.evaluate(() => {
      const local = JSON.parse(localStorage.getItem('tmc-studio-board') || 'null') as { projectType?: string } | null;
      return { projectType: local?.projectType ?? null, link: localStorage.getItem('tmc-studio-cloud-project') };
    }), { timeout: 5000 }).toEqual({ projectType: 'session', link: null });

    await context.setOffline(false);
    await page.reload();
    await expect(boardViewport(page)).toBeVisible();
    await expect.poll(() => page.evaluate(() => (JSON.parse(localStorage.getItem('tmc-studio-board')!) as { projectType?: string }).projectType)).toBe('session');
    await expect.poll(async () => (await rows(page, userId)).length, { timeout: 15_000 }).toBe(2);
    const projects = await rows(page, userId);
    expect(graphics(projects)).toHaveLength(1);
    expect(graphics(projects)[0].id).toBe(graphic.id);
    const sessions = projects.filter((project) => project.document.projectType === 'session');
    expect(sessions).toHaveLength(1);
    await expect.poll(() => readPersistedCloudProjectId(page)).toBe(sessions[0].id);
  });

  test('offline edits of the graphic survive a blocked new session and reload under the same id', async ({ page }) => {
    const userId = 'dev-e2e-offline-edit-new-session';
    const created = await savedGraphic(page, userId);
    const context = page.context();
    await context.setOffline(true);
    await expect(saveStatus(page)).toHaveAttribute('data-status', 'offline');
    await pressAndExpectCount(page, 'p', 2);

    await newSession(page);
    await expect(page.getByTestId('toast')).toContainText('Nie udało się zapisać w chmurze');
    expect(await page.evaluate(() => {
      const local = JSON.parse(localStorage.getItem('tmc-studio-board')!) as { projectType?: string; steps: Array<{ elements: unknown[] }> };
      return { projectType: local.projectType ?? 'graphic', elements: local.steps[0].elements.length };
    })).toEqual({ projectType: 'graphic', elements: 2 });
    expect(await readPersistedCloudProjectId(page)).toBe(created.id);

    await context.setOffline(false);
    await expect(saveStatus(page)).toHaveAttribute('data-status', 'saved', { timeout: 15_000 });
    expect(await rows(page, userId)).toHaveLength(1);
    const saved = await rows(page, userId);
    expect(graphics(saved)).toHaveLength(1);
    expect(graphics(saved)[0].id).toBe(created.id);
    expect(graphics(saved)[0].document.steps[0].elements).toHaveLength(2);
    expect(saved.some((project) => project.document.projectType === 'session')).toBe(false);

    await page.reload();
    await expect(boardViewport(page)).toHaveAttribute('data-element-count', '2');
    await page.waitForTimeout(2600);
    const projects = await rows(page, userId);
    expect(projects).toHaveLength(1);
    expect(graphics(projects)).toHaveLength(1);
    expect(graphics(projects)[0].id).toBe(created.id);
    expect(graphics(projects)[0].document.steps[0].elements).toHaveLength(2);
    expect(projects.some((project) => project.document.projectType === 'session')).toBe(false);
  });

  test('edits made offline go to the cloud by themselves when the network returns', async ({ page }) => {
    const userId = 'dev-e2e-offline-back';
    const created = await savedGraphic(page, userId);
    await page.context().setOffline(true);
    await expect(saveStatus(page)).toHaveAttribute('data-status', 'offline');
    await pressAndExpectCount(page, 'p', 2);
    // Long enough for the autosave to have tried and given up.
    await page.waitForTimeout(3000);
    await page.context().setOffline(false);
    await expect(saveStatus(page)).toHaveAttribute('data-status', 'saved', { timeout: 15_000 });
    const saved = await rows(page, userId);
    expect(saved.map((row) => [row.id, row.document.steps[0].elements.length])).toEqual([[created.id, 2]]);
  });

  test('edits left unsent by a reload go to the cloud on the next visit, without a copy', async ({ page }) => {
    const userId = 'dev-e2e-unsent-reload';
    const created = await savedGraphic(page, userId);
    await pressAndExpectCount(page, 'p', 2);
    // Within the 2 s before the autosave.
    await page.reload();
    await expect(boardViewport(page)).toHaveAttribute('data-element-count', '2');
    await expect.poll(async () => (await rows(page, userId)).map((row) => [row.id, row.document.steps[0].elements.length]), { timeout: 15_000 })
      .toEqual([[created.id, 2]]);
    await expect(saveStatus(page)).toHaveAttribute('data-status', 'saved');
  });

  test('a session created offline uploads after the network returns and one edit keeps one session and one graphic', async ({ page }) => {
    const userId = 'dev-e2e-offline-session-network-back';
    const graphic = await savedGraphic(page, userId);
    const context = page.context();
    await context.setOffline(true);
    await expect(saveStatus(page)).toHaveAttribute('data-status', 'offline');
    await newSession(page);
    await expect.poll(() => page.evaluate(() => {
      const local = JSON.parse(localStorage.getItem('tmc-studio-board') || 'null') as { projectType?: string } | null;
      return local?.projectType ?? null;
    }), { timeout: 5000 }).toBe('session');
    await expect(page.getByTestId('toast')).toContainText('Nie udało się zapisać w chmurze');

    await context.setOffline(false);
    const before = Number(await boardViewport(page).getAttribute('data-element-count'));
    await page.keyboard.press('Escape');
    await pressAndExpectCount(page, 'p', before + 1);
    await expectSavedAfterEdit(page);
    await expect.poll(async () => (await rows(page, userId)).length, { timeout: 15_000 }).toBe(2);
    await page.waitForTimeout(2600);
    const projects = await rows(page, userId);
    expect(projects).toHaveLength(2);
    expect(graphics(projects)).toHaveLength(1);
    expect(graphics(projects)[0].id).toBe(graphic.id);
    const sessions = projects.filter((project) => project.document.projectType === 'session');
    expect(sessions).toHaveLength(1);
    expect(sessions[0].document.steps[0].elements).toHaveLength(before + 1);
  });

  test('an unsaved local board without a cloud id is saved once before a new session', async ({ page }) => {
    const userId = 'dev-e2e-unsaved-board-new-session';
    await useCloudUser(page, userId);
    const now = new Date().toISOString();
    const board = {
      version: '1.0.0',
      name: 'Lokalna taktyka',
      createdAt: now,
      updatedAt: now,
      currentStepIndex: 0,
      steps: [{
        id: 's1',
        name: '',
        duration: 0.8,
        elements: [
          { id: 'local-p1', type: 'player', team: 'home', number: 1, position: { x: 400, y: 300 } },
          { id: 'local-p2', type: 'player', team: 'home', number: 2, position: { x: 500, y: 300 } },
        ],
      }],
      pitchConfig: { width: 1050, height: 680, padding: 40, gridSize: 10 },
    };
    await page.addInitScript((doc) => {
      if (!localStorage.getItem('tmc-studio-board')) {
        localStorage.setItem('tmc-studio-board', JSON.stringify(doc));
        localStorage.removeItem('tmc-studio-cloud-project');
      }
    }, board);
    await openBoard(page);
    await newSession(page);
    await expect(page.getByTestId('toast')).toContainText('Projekt zapisany w chmurze');
    await expect.poll(async () => (await rows(page, userId)).length, { timeout: 15_000 }).toBe(2);
    await page.waitForTimeout(2600);
    const projects = await rows(page, userId);
    expect(projects).toHaveLength(2);
    expect(graphics(projects)).toHaveLength(1);
    expect(graphics(projects)[0].document.steps[0].elements).toHaveLength(2);
    const sessions = projects.filter((project) => project.document.projectType === 'session');
    expect(sessions).toHaveLength(1);
  });
});
