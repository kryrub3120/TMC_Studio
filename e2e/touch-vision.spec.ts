import { test, expect, type Page } from "@playwright/test";
import { boardScale, boardOrigin, nextFrame, fingerDrag } from "./board-touch-helpers";
import {
  openBoard,
  clearBoard,
  useCloudUser,
  boardViewport,
  expectSavedAfterEdit,
  expectSingleCloudProject,
  type StoredProject,
  type StoredPosition,
} from "./cloud-board";

test.use({ hasTouch: true, viewport: { width: 1194, height: 834 } });

interface SavedPlayer {
  id: string;
  type: "player";
  position: StoredPosition;
  radius?: number;
  orientation?: number;
  showVision?: boolean;
}

interface SavedProject extends StoredProject {
  document: StoredProject["document"] & {
    playerOrientationSettings?: { enabled?: boolean; showVision?: boolean };
  };
}

async function readProject(page: Page, userId: string): Promise<SavedProject> {
  const project = await expectSingleCloudProject(page, userId);
  expect(project.document.steps[0].elements).toHaveLength(1);
  return project as SavedProject;
}

test("dragging the tip of a player vision cone rotates without moving and undoes once", async ({ page, browserName }) => {
  test.skip(browserName !== "chromium", "Touch input via CDP");
  const user = "dev-e2e-vision-tip";
  await useCloudUser(page, user);
  await openBoard(page);
  const board = boardViewport(page);
  await expect(board).not.toHaveAttribute("data-pan-x", "0.00");
  await clearBoard(page);
  const box = (await board.boundingBox())!;
  const tapX = Math.round(box.x + box.width * 0.23);
  const tapY = Math.round(box.y + box.height / 2);
  await page.touchscreen.tap(tapX, tapY);
  await page.touchscreen.tap(tapX, tapY);
  await page.getByTestId("touch-home").tap({ timeout: 3000 });
  await expect(board).toHaveAttribute("data-element-count", "1");
  await nextFrame(page);
  await expectSavedAfterEdit(page);
  const before = (await readProject(page, user)).document.steps[0].elements[0] as unknown as SavedPlayer;
  await page.touchscreen.tap(tapX, tapY);
  await expect(board).toHaveAttribute("data-selected-count", "1");
  await page.keyboard.press("v");
  await nextFrame(page);
  await expectSavedAfterEdit(page);
  const project = await readProject(page, user);
  expect(project.document.playerOrientationSettings?.showVision).toBe(true);
  const enabled = project.document.steps[0].elements[0] as unknown as SavedPlayer;
  const scale = await boardScale(page);
  const origin = await boardOrigin(page);
  const radius = (before.radius ?? 18) * 6 * scale;
  const tip = {
    x: origin.x + before.position.x * scale,
    y: origin.y + before.position.y * scale - radius,
  };
  // The wheel of the tapped player stays open: it leaves the cone and its grip free.
  await page.keyboard.press("Escape");
  await page.touchscreen.tap(tapX, tapY);
  await expect(page.getByTestId("touch-tools")).toHaveAttribute("data-gap", /-?\d+/);
  await expect(board).toHaveAttribute("data-selected-count", "1");
  const input = await page.context().newCDPSession(page);
  await fingerDrag(input, tip, radius, radius, true);
  await nextFrame(page);
  await fingerDrag(input, tip, radius, radius);
  await expectSavedAfterEdit(page);
  const rotated = (await readProject(page, user)).document.steps[0].elements[0] as unknown as SavedPlayer;
  expect(rotated.position).toEqual(enabled.position);
  expect(Math.abs(rotated.orientation! - 90)).toBeLessThan(2);
  await page.keyboard.press("Control+z");
  await expectSavedAfterEdit(page);
  expect((await readProject(page, user)).document.steps[0].elements[0]).toEqual(enabled);
  await page.touchscreen.tap(tapX, tapY);
  await page.touchscreen.tap(tapX, tapY);
  await expect(page.getByTestId("touch-pass")).toBeVisible();
  await expect(page.locator('input[inputmode="numeric"]')).toHaveCount(0);
});
