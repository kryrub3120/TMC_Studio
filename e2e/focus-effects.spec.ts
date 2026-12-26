/**
 * E2E: what the coach shows in one step: a bright area, outlines between
 * chosen players, texts of players, and a picture of any moment.
 */

import { test, expect, type Page } from '@playwright/test';
import { boardOrigin, boardScale, nextFrame, settled } from './board-touch-helpers';
import { boardViewport, clearBoard, expectSingleCloudProject, openBoard, useCloudUser, type StoredPosition } from './cloud-board';

test.use({ hasTouch: true, viewport: { width: 1194, height: 834 } });

type Element = {
  id: string; type: string; number?: number; position: StoredPosition;
  spotlight?: boolean; bubble?: string; anchorId?: string; content?: string;
};
type Step = { elements: Element[]; outline?: string[]; outlines?: { players: string[]; color: string }[] };
const steps = async (page: Page, user: string) => (await expectSingleCloudProject(page, user)).document.steps as unknown as Step[];

async function team(page: Page, user: string) {
  await useCloudUser(page, user);
  await openBoard(page);
  await clearBoard(page);
  if (await page.getByTestId('touch-exit-focus').isHidden()) await page.keyboard.press('f');
  await page.getByTestId('focus-open-formations').tap();
  await page.getByTestId('focus-formation-4-3-3').tap();
  await page.getByTestId('strip-close').tap();
  await expect(boardViewport(page)).toHaveAttribute('data-element-count', '11');
  await expect.poll(async () => (await steps(page, user))[0].elements.length, { timeout: 15_000 }).toBe(11);
  const players = (await steps(page, user))[0].elements;
  const [scale, origin] = [await boardScale(page), await boardOrigin(page)];
  return (number: number) => {
    const { id, position } = players.find((p) => p.number === number)!;
    return { id, tap: () => page.touchscreen.tap(origin.x + position.x * scale, origin.y + position.y * scale) };
  };
}

test('several outlines in chosen colours, next to the outline of the team', async ({ page }) => {
  const user = 'dev-e2e-effects-outline';
  const player = await team(page, user);
  await page.getByTestId('motion-outline').tap();
  await page.getByTestId('outline-add').tap();
  for (const number of [4, 5, 6]) await player(number).tap();
  await page.getByTestId('outline-done').tap();
  await page.getByTestId('outline-add').tap();
  for (const number of [7, 9, 8]) await player(number).tap();
  // A second tap takes the player out again.
  await player(8).tap();
  await page.getByTestId('outline-color-2').tap();
  await page.getByTestId('outline-done').tap();
  // One player is not a shape.
  await page.getByTestId('outline-add').tap();
  await player(2).tap();
  await page.getByTestId('outline-done').tap();
  await settled(page);
  await page.getByTestId('effects-done').tap();
  await expect(page.getByTestId('effect-panel')).toHaveCount(0);
  await expect(boardViewport(page)).toHaveAttribute('data-element-count', '11');
  const ids = (...numbers: number[]) => numbers.map((n) => player(n).id);
  await expect.poll(async () => (await steps(page, user))[0].outlines?.map((o) => o.players), { timeout: 15_000 })
    .toEqual([ids(4, 5, 6), ids(7, 9)]);
  const [step] = await steps(page, user);
  expect(new Set(step.outlines!.map((o) => o.color)).size).toBe(2);
  expect(step.outline).toHaveLength(10);
});

test('a bright area and the words of a player belong to one step', async ({ page }) => {
  const user = 'dev-e2e-effects-text';
  const player = await team(page, user);
  await page.getByTestId('motion-area').tap();
  await expect(page.getByTestId('motion-area')).toHaveAttribute('aria-pressed', 'true');
  await page.getByTestId('motion-text').tap();
  await page.getByTestId('bubble-detail').tap();
  await player(3).tap();
  await expect(page.getByTestId('motion-caption-input')).toBeFocused();
  await page.keyboard.type('Pozycja ciała boczna');
  await page.keyboard.press('Enter');
  await expect(boardViewport(page)).toHaveAttribute('data-element-count', '13');
  await page.getByTestId('motion-text').tap();
  await page.getByTestId('bubble-edit').tap();
  await page.getByTestId('motion-caption-input').fill('Bokiem');
  await page.keyboard.press('Enter');
  await page.getByTestId('motion-add').tap();
  await expect(boardViewport(page)).toHaveAttribute('data-element-count', '11');
  await expect(page.getByTestId('motion-area')).toHaveAttribute('aria-pressed', 'false');
  await expect.poll(async () => (await steps(page, user)).length, { timeout: 15_000 }).toBe(2);
  const [first] = await steps(page, user);
  expect(first.elements.find((e) => e.bubble)).toMatchObject({ bubble: 'detail', content: 'Bokiem', anchorId: player(3).id });
  expect(first.elements.filter((e) => e.spotlight)).toHaveLength(1);
});

test('saves a picture of the step, flat or in 2.5D', async ({ page }) => {
  await team(page, 'dev-e2e-effects-picture');
  await page.getByTestId('focus-picture').tap();
  await expect(page.getByTestId('show')).toHaveAttribute('data-state', 'paused');
  await expect(page.getByTestId('show-flat')).toHaveAttribute('aria-pressed', 'true');
  const save = async () => {
    const file = page.waitForEvent('download', { timeout: 30_000 });
    await page.getByTestId('show-do-save').tap();
    const picture = await file;
    expect(picture.suggestedFilename()).toMatch(/\.png$/);
    const chunks: Buffer[] = [];
    for await (const chunk of await picture.createReadStream()) chunks.push(chunk as Buffer);
    return Buffer.concat(chunks);
  };
  await expect(page.getByTestId('show-format-image')).toHaveAttribute('aria-pressed', 'true');
  const flat = await save();
  expect([flat.readUInt32BE(16), flat.readUInt32BE(20)]).toEqual([1920, 1080]);
  await page.getByTestId('show-sheet-close').tap();
  // Opened from the board, so closing led back there; the show opens tilted.
  await page.getByTestId('view-tilted').filter({ visible: true }).first().tap();
  await settled(page);
  await page.getByTestId('show-save').tap();
  await nextFrame(page);
  expect((await save()).equals(flat)).toBe(false);
  await expect(page.getByRole('alert')).toHaveCount(0);
});

test.describe('on a computer', () => {
  test.use({ hasTouch: false, viewport: { width: 1440, height: 900 } });
  test('the effects stand in the bottom bar and work with a mouse', async ({ page }) => {
    const user = 'dev-e2e-effects-mouse';
    await useCloudUser(page, user);
    await openBoard(page);
    await clearBoard(page);
    // The effects stand in the bar of the editor, the same as in Focus.
    await expect(page.getByTestId('focus-effects')).toBeVisible();
    await page.getByTestId('motion-area').click();
    await page.getByTestId('motion-text').click();
    await page.getByTestId('bubble-note').click();
    await page.keyboard.type('Pressing');
    await page.keyboard.press('Enter');
    await expect(boardViewport(page)).toHaveAttribute('data-element-count', '2');
    await expect.poll(async () => (await steps(page, user))[0].elements.map((e) => e.bubble ?? e.spotlight), { timeout: 15_000 })
      .toEqual([true, 'note']);
  });
});
