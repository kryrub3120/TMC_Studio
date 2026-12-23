/**
 * E2E: the effects of a step on a computer. The caption and the text are typed
 * on the pitch, clouds stand side by side, the bright area has shapes, a shape
 * between players can be clicked and deleted, and print changes the pitch only.
 */

import { test, expect, type Page } from '@playwright/test';
import { boardViewport, expectSingleCloudProject, openBoard, useCloudUser } from './cloud-board';

test.use({ viewport: { width: 1440, height: 860 } });

type Element = { type: string; shape?: string; spotlight?: boolean; noDim?: boolean; bubble?: string; content?: string };
type Step = { name?: string; elements: Element[]; outline?: string[] };
const firstStep = async (page: Page, user: string) =>
  (await expectSingleCloudProject(page, user)).document.steps[0] as unknown as Step;

async function board(page: Page, user: string) {
  await useCloudUser(page, user);
  await openBoard(page);
  await expect(page.getByTestId('focus-effects')).toBeVisible();
}

/** Wholly on the pitch area of the window. */
async function onBoard(page: Page, testId: string) {
  const [field, area] = [(await page.getByTestId(testId).boundingBox())!, (await boardViewport(page).boundingBox())!];
  expect(field.y).toBeGreaterThanOrEqual(area.y);
  expect(field.y + field.height).toBeLessThanOrEqual(area.y + area.height);
  expect(field.x).toBeGreaterThanOrEqual(area.x);
}

test('a caption is typed on the pitch while the steps and effects stay', async ({ page }) => {
  const user = 'dev-e2e-board-caption';
  await board(page, user);
  await page.getByTestId('motion-caption').click();
  await onBoard(page, 'motion-caption-form');
  await expect(page.getByTestId('focus-motion')).toBeVisible();
  await expect(page.getByTestId('focus-effects')).toBeVisible();
  await page.keyboard.type('Pressing');
  await page.keyboard.press('Enter');
  await expect.poll(async () => (await firstStep(page, user)).name, { timeout: 15_000 }).toBe('Pressing');
});

test('a text without a player is typed in the middle of the pitch; a speech asks for one', async ({ page }) => {
  const user = 'dev-e2e-board-text';
  await board(page, user);
  await page.getByTestId('motion-text').click();
  await expect(page.getByTestId('motion-caption-input')).toBeFocused();
  await onBoard(page, 'motion-caption-form');
  await page.keyboard.type('Zejdź niżej');
  await page.getByTestId('bubble-speech').click();
  // The players can be tapped: the layer for it covers the whole pitch.
  const [layer, area] = [(await page.getByTestId('player-picker').boundingBox())!, (await boardViewport(page).boundingBox())!];
  expect(layer.height).toBeGreaterThan(area.height - 4);
  await page.getByTestId('bubble-cancel').click();
  await page.getByTestId('bubble-note').click();
  await page.keyboard.type('Zostań');
  await page.keyboard.press('Enter');
  await expect.poll(async () => (await firstStep(page, user)).elements.find((e) => e.bubble)?.content, { timeout: 15_000 }).toBe('Zostań');
});

test('clouds stand side by side, shapes of the area change and a clicked outline is deleted', async ({ page }) => {
  const user = 'dev-e2e-board-clouds';
  await board(page, user);
  await page.getByTestId('motion-vision').click();
  await page.getByTestId('motion-outline').click();
  await page.getByTestId('motion-area').click();
  await page.getByTestId('motion-text').click();
  await page.keyboard.press('Escape');
  const clouds = [page.getByTestId('cloud-vision'), page.locator('[data-kind=outline]'), page.locator('[data-kind=area]')];
  const boxes = [];
  for (const cloud of clouds) boxes.push((await cloud.boundingBox())!);
  for (const [i, box] of boxes.entries()) {
    expect(box.x).toBeGreaterThanOrEqual(0);
    expect(box.x + box.width).toBeLessThanOrEqual(1440);
    if (i) expect(box.x).toBeGreaterThanOrEqual(boxes[i - 1].x + boxes[i - 1].width);
  }

  await page.getByTestId('area-ellipse').click();
  await page.getByTestId('area-dim').click();
  await expect.poll(async () => (await firstStep(page, user)).elements.filter((e) => e.spotlight).map((e) => [e.shape, !!e.noDim]),
    { timeout: 15_000 }).toEqual([['ellipse', true]]);
  await page.getByTestId('area-free').click();
  const area = (await boardViewport(page).boundingBox())!;
  for (const [x, y] of [[0.3, 0.3], [0.5, 0.3], [0.4, 0.55]]) {
    await page.mouse.click(area.x + area.width * x, area.y + area.height * y);
  }
  await page.getByTestId('area-done').click();
  await expect.poll(async () => (await firstStep(page, user)).elements.filter((e) => e.spotlight).map((e) => e.shape),
    { timeout: 15_000 }).toEqual(['polygon']);
  await page.getByTestId('area-remove').click();

  // A click on the line of the team's outline, then Delete. Vision cones lie over parts of it.
  await page.getByTestId('motion-vision').click();
  await expect.poll(async () => (await firstStep(page, user)).outline?.length, { timeout: 15_000 }).toBeGreaterThan(1);
  // The inspector of the removed area closes and the pitch moves: aim again until the line is hit.
  await expect(async () => {
    const middle = await boardViewport(page).evaluate(() => {
      const stage = (window as unknown as { Konva: { stages: import('konva').default.Stage[] } }).Konva.stages[0];
      const line = stage.findOne('.team-outline') as import('konva').default.Line;
      const [x1, y1, x2, y2] = line.points();
      const at = line.getAbsoluteTransform().point({ x: (x1 + x2) / 2, y: (y1 + y2) / 2 });
      const box = stage.container().getBoundingClientRect();
      return { x: box.left + at.x, y: box.top + at.y };
    });
    await page.mouse.click(middle.x, middle.y);
    await expect(page.getByTestId('outline-picked-remove')).toBeVisible({ timeout: 1_000 });
  }).toPass({ timeout: 15_000 });
  const count = await boardViewport(page).getAttribute('data-element-count');
  await page.keyboard.press('Delete');
  await expect.poll(async () => (await firstStep(page, user)).outline ?? null, { timeout: 15_000 }).toBeNull();
  await expect(boardViewport(page)).toHaveAttribute('data-element-count', count!);
});

test('print changes the pitch only, and the name has a pencil', async ({ page }) => {
  await board(page, 'dev-e2e-board-print');
  await page.getByTestId('rail-pitch').click();
  await page.getByTestId('pitch-print').click();
  await expect(page.getByTestId('pitch-print')).toHaveAttribute('aria-pressed', 'true');
  await expect(page.locator('html')).toHaveClass(/\bdark\b/);
  await page.getByTestId('pitch-stripes').click();
  await expect(page.getByTestId('pitch-stripes')).toHaveAttribute('aria-pressed', 'false');
  const tile = (await page.getByTestId('pitch-stripes').boundingBox())!;
  expect(tile.width).toBeGreaterThan(tile.height);

  await page.getByTestId('project-rename-icon').click();
  await page.keyboard.type('Pressing wysoki');
  await page.keyboard.press('Enter');
  await expect(page.getByTestId('project-name')).toHaveText('Pressing wysoki');
});

test('the caption stands at the foot of the pitch, in the middle, and a right click removes it', async ({ page }) => {
  const user = 'dev-e2e-board-caption-place';
  await board(page, user);
  await page.getByTestId('motion-caption').click();
  await page.keyboard.type('Pressing');
  await page.keyboard.press('Enter');
  const title = page.getByTestId('step-title');
  const [at, area] = [(await title.boundingBox())!, (await boardViewport(page).boundingBox())!];
  const pitch = await boardViewport(page).evaluate((node) => ({
    x: parseFloat(node.style.getPropertyValue('--pitch-x')), foot: parseFloat(node.style.getPropertyValue('--pitch-foot')),
  }));
  expect(Math.abs(at.x + at.width / 2 - area.x - pitch.x)).toBeLessThan(3);
  expect(Math.abs(at.y + at.height - (area.y + area.height - pitch.foot))).toBeLessThan(80);
  await title.click();
  await expect(page.getByTestId('motion-caption-input')).toHaveText('Pressing');
  await page.keyboard.press('Escape');
  await title.click({ button: 'right' });
  await page.getByTestId('outline-picked-remove').click();
  await expect(title).toHaveCount(0);
  await page.keyboard.press('Control+z');
  await expect(title).toHaveText('Pressing');
});

test('a right click inside a shape removes it, and Undo brings it back', async ({ page }) => {
  const user = 'dev-e2e-board-outline-right';
  await board(page, user);
  await page.getByTestId('motion-outline').click();
  await expect.poll(async () => (await firstStep(page, user)).outline?.length, { timeout: 15_000 }).toBeGreaterThan(1);
  await page.keyboard.press('Escape');
  const inside = await boardViewport(page).evaluate(() => {
    const stage = (window as unknown as { Konva: { stages: import('konva').default.Stage[] } }).Konva.stages[0];
    const line = stage.findOne('.team-outline') as import('konva').default.Line;
    const points = line.points();
    const corners = points.length / 2;
    // Between the middle of the shape and its first corner, where no line runs.
    const mean = [0, 1].map((axis) => points.filter((_, i) => i % 2 === axis).reduce((a, b) => a + b, 0) / corners);
    const at = line.getAbsoluteTransform().point({ x: mean[0] + 15, y: mean[1] + 15 });
    const box = stage.container().getBoundingClientRect();
    return { x: box.left + at.x, y: box.top + at.y };
  });
  await page.mouse.click(inside.x, inside.y, { button: 'right' });
  await page.getByTestId('outline-picked-remove').click();
  await expect.poll(async () => (await firstStep(page, user)).outline ?? null, { timeout: 15_000 }).toBeNull();
  await page.keyboard.press('Control+z');
  await expect.poll(async () => (await firstStep(page, user)).outline?.length ?? 0, { timeout: 15_000 }).toBeGreaterThan(1);
});
