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
});
