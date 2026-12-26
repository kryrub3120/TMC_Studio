/**
 * E2E: one click in the strip previews a project and keeps the strip open; a
 * double click, or Enter on the shown card, opens it and brings the editing bar back.
 */

import { test, expect, type Page } from '@playwright/test';
import { boardViewport, openBoard, readCloudProjects, useCloudUser } from './cloud-board';

const USER_ID = 'dev-e2e-library-open-close';

function project(id: string, name: string, type: 'graphic' | 'exercise' | 'session') {
  const now = new Date().toISOString();
  return {
    id, user_id: USER_ID, name, description: null,
    document: {
      version: '1.0.0', name, projectType: type, createdAt: now, updatedAt: now, currentStepIndex: 0,
      steps: [{ id: `${id}-s1`, name: '', duration: 0.8, elements: [
        { id: `${id}-p`, type: 'player', team: 'home', number: 1, position: { x: 400, y: 300 } },
      ] }],
      pitchConfig: { width: 1050, height: 680, padding: 40, gridSize: 10 },
    },
    thumbnail_url: null, is_public: false, is_template: false, version: 1,
    created_at: now, updated_at: now, folder_id: null, tags: [], is_favorite: false, is_pinned: false, position: 0,
  };
}

async function start(page: Page) {
  await useCloudUser(page, USER_ID);
  await page.addInitScript(({ id, projects }) => {
    const key = `tmc-studio-dev-cloud-projects-${id}`;
    if (!localStorage.getItem(key)) localStorage.setItem(key, JSON.stringify(projects));
  }, { id: USER_ID, projects: [
    project('p-press', 'Pressing wysoki', 'graphic'),
    project('p-warm', 'Rozgrzewka', 'graphic'),
    project('p-rondo', 'Rondo', 'exercise'),
    project('p-plan', 'Trening', 'session'),
  ] });
  await openBoard(page);
  await page.getByRole('button', { name: 'Otwórz projekty' }).click();
  await expect(page.getByTestId('library-strip')).toBeVisible();
}

const card = (page: Page, name: string) => page.getByTestId('library-card').filter({ hasText: name }).getByRole('button').first();
const shown = (page: Page) => page.getByTestId('library-strip').locator('[aria-current="true"]');

for (const viewport of [{ width: 1440, height: 900 }, { width: 1180, height: 820 }, { width: 820, height: 1180 }]) {
  test(`one click previews, a double click opens and hides the strip at ${viewport.width}x${viewport.height}`, async ({ page }) => {
    await page.setViewportSize(viewport);
    await start(page);
    const strip = page.getByTestId('library-strip');

    await card(page, 'Rozgrzewka').click();
    await expect(shown(page)).toContainText('Rozgrzewka');
    await expect(shown(page).getByTestId('library-open-hint')).toContainText('2×');
    await expect(strip).toBeVisible();

    await card(page, 'Pressing wysoki').dblclick();
    await expect(strip).toBeHidden();
    await expect(page.getByTestId('board-bottom')).toBeVisible();
    await expect.poll(() => page.evaluate(() => JSON.parse(localStorage.getItem('tmc-studio-board') ?? '{}').name)).toBe('Pressing wysoki');
  });
}

for (const [name, kind] of [['Rondo', 'exercise'], ['Trening', 'session']] as const) {
  test(`${kind}: one click keeps the strip, a double click brings its bar`, async ({ page }) => {
    await page.setViewportSize({ width: 1440, height: 900 });
    await start(page);
    const strip = page.getByTestId('library-strip');

    await card(page, name).click();
    await expect(shown(page)).toContainText(name);
    await expect(strip).toBeVisible();
    await expect(boardViewport(page)).toBeVisible();

    await card(page, name).dblclick();
    await expect(strip).toBeHidden();
    await expect(page.getByTestId(`rail-form-${kind}`)).toBeInViewport();
  });
}

test('closing the strip after a preview brings the bar of what is on the pitch', async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  await start(page);
  await card(page, 'Rondo').click();
  await expect(shown(page)).toContainText('Rondo');
  await page.getByTestId('library-close').click();
  await expect(page.getByTestId('rail-form-exercise')).toBeInViewport();
});

test('the keyboard shows with Enter and opens with a second Enter', async ({ page }) => {
  await start(page);
  await card(page, 'Rozgrzewka').focus();
  await page.keyboard.press('Enter');
  await expect(shown(page)).toContainText('Rozgrzewka');
  await expect(page.getByTestId('library-strip')).toBeVisible();
  await card(page, 'Rozgrzewka').focus();
  await page.keyboard.press('Enter');
  await expect(page.getByTestId('library-strip')).toBeHidden();
});

test('a new board not saved yet is kept when a project is picked', async ({ page }) => {
  await start(page);
  await page.keyboard.press('b');
  await card(page, 'Rozgrzewka').click();
  await expect(shown(page)).toContainText('Rozgrzewka');
  await expect.poll(async () => (await readCloudProjects(page, USER_ID)).length).toBe(5);
});
