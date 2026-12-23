/**
 * E2E: ink drawn from the field menu is saved to the cloud and survives reload.
 *
 * Runs against the local devCloud. Opens the field menu on an empty pitch,
 * starts "Rysuj", draws two consecutive strokes, waits for the autosave and
 * checks after a reload that the cloud project and the board still hold two
 * elements of type "drawing".
 */

import { test, expect, type Page } from "@playwright/test";
import {
  boardViewport,
  clearBoard,
  expectSavedAfterEdit,
  expectSingleCloudProject,
  openBoard,
  saveStatus,
  useCloudUser,
} from "./cloud-board";

test.use({ hasTouch: true, viewport: { width: 1194, height: 834 } });

async function openInkFromFieldMenu(page: Page) {
  const board = boardViewport(page);
  await clearBoard(page);
  const box = (await board.boundingBox())!;
  const x = Math.round(box.x + box.width * 0.23);
  const y = Math.round(box.y + box.height / 2);
  // Two quick taps on empty pitch open the field menu; "Rysuj" opens touch ink.
  await page.touchscreen.tap(x, y);
  await page.touchscreen.tap(x, y);
  await page.getByTestId("touch-field-more").tap();
  await page.getByTestId("touch-ink-start").tap({ timeout: 3000 });
  await expect(page.getByTestId("touch-ink")).toBeVisible();
  return { board, x, y };
}

async function stroke(
  page: Page,
  fromX: number,
  fromY: number,
  toX: number,
  toY: number,
) {
  await page.mouse.move(fromX, fromY);
  await page.mouse.down();
  await page.mouse.move(toX, toY, { steps: 8 });
  await page.mouse.up();
}

test("two ink strokes from the field menu persist after save and reload", async ({
  page,
}) => {
  const userId = "dev-e2e-ink-persist";
  await useCloudUser(page, userId);
  await openBoard(page);
  const { board, x, y } = await openInkFromFieldMenu(page);

  // Two consecutive strokes without leaving the ink layer.
  await stroke(page, x - 40, y - 60, x + 80, y - 20);
  await stroke(page, x - 40, y + 20, x + 80, y + 60);
  await expect(board).toHaveAttribute("data-element-count", "2");

  await page.getByRole("button", { name: "Gotowe", exact: true }).tap();
  await expect(page.getByTestId("touch-ink")).toHaveCount(0);
  await expectSavedAfterEdit(page);

  const saved = await expectSingleCloudProject(page, userId);
  const savedElements = saved.document.steps[0].elements;
  expect(savedElements).toHaveLength(2);
  expect(savedElements.map((element) => element.type)).toEqual([
    "drawing",
    "drawing",
  ]);

  await page.reload();
  await expect(boardViewport(page)).toHaveAttribute(
    "data-element-count",
    "2",
  );
  // openBoard explicitly left Focus. The editor remembers this after reload.
  await expect(page.getByTestId("touch-enter-focus")).toBeVisible();
  await expect(saveStatus(page)).toHaveAttribute("data-status", "saved");

  const reloaded = await expectSingleCloudProject(page, userId);
  expect(reloaded.id).toBe(saved.id);
  expect(reloaded.document.steps[0].elements).toHaveLength(2);
  expect(
    reloaded.document.steps[0].elements.every(
      (element) => element.type === "drawing",
    ),
  ).toBe(true);
});
