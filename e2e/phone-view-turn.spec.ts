import { test, expect, type Page } from '@playwright/test';
import { boardViewport, clearBoard, expectSavedAfterEdit, expectSingleCloudProject, openBoard, playerPositions, useCloudUser } from './cloud-board';
import { boardOrigin, boardScale, fingerDrag, nextFrame, settled, viewPoint } from './board-touch-helpers';

test.use({ hasTouch: true, isMobile: true, viewport: { width: 393, height: 663 } });

const turnOf = (page: Page) => boardViewport(page).getAttribute('data-view-turn');
const upright = { width: 393, height: 663 };
const lying = { width: 715, height: 328 };

async function savedPlayer(page: Page, userId: string) {
  const project = await expectSingleCloudProject(page, userId);
  return playerPositions(project.document.steps[0].elements)[0];
}

async function onePlayer(page: Page, userId: string) {
  await useCloudUser(page, userId);
  await openBoard(page);
  await clearBoard(page);
  await page.keyboard.press('p');
  await expectSavedAfterEdit(page);
  return savedPlayer(page, userId);
}

test('the pitch turns with the phone, the button turns it, and the project stays as it was', async ({ page }) => {
  const userId = 'dev-e2e-turn';
  const before = await onePlayer(page, userId);
  await expect(boardViewport(page)).toHaveAttribute('data-view-turn', '90');
  await page.setViewportSize(lying);
  await expect(boardViewport(page)).toHaveAttribute('data-view-turn', '0');
  await page.getByTestId('view-turn-rotate').tap();
  await expect(boardViewport(page)).toHaveAttribute('data-view-turn', '90');
  // Padlock open: turning the phone fits the pitch to the screen again.
  await page.setViewportSize(upright);
  await nextFrame(page);
  await page.setViewportSize(lying);
  await expect(boardViewport(page)).toHaveAttribute('data-view-turn', '0');
  expect(await savedPlayer(page, userId)).toEqual(before);
});

test('a closed padlock holds the pitch, also after a reload', async ({ page }) => {
  await useCloudUser(page, 'dev-e2e-lock');
  await openBoard(page);
  await page.getByTestId('view-turn-lock').tap();
  await page.setViewportSize(lying);
  expect(await turnOf(page)).toBe('90');
  await page.reload();
  await expect(boardViewport(page)).toHaveAttribute('data-view-turn', '90');
  await expect(page.getByTestId('view-turn-lock')).toHaveAttribute('aria-pressed', 'true');
  await page.getByTestId('view-turn-lock').tap();
  await expect(boardViewport(page)).toHaveAttribute('data-view-turn', '0');
});

for (const viewport of [upright, lying]) {
  test(`a finger drags a player where it goes, 14 px off the middle (${viewport.width}x${viewport.height})`, async ({ page }) => {
    const userId = `dev-e2e-drag-${viewport.width}`;
    await page.setViewportSize(viewport);
    const at = await onePlayer(page, userId);
    await settled(page);
    const scale = await boardScale(page);
    const from = await viewPoint(page, at);
    const session = await page.context().newCDPSession(page);
    await fingerDrag(session, { x: from.x + 14, y: from.y }, 0, 60);
    await expect.poll(async () => (await savedPlayer(page, userId)).x + (await savedPlayer(page, userId)).y).not.toBe(at.x + at.y);
    const after = await viewPoint(page, await savedPlayer(page, userId));
    expect(Math.abs(after.x - from.x)).toBeLessThan(12 + 20 * scale);
    expect(Math.abs(after.y - (from.y + 60))).toBeLessThan(12 + 20 * scale);
  });
}
