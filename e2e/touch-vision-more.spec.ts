/**
 * E2E: the player "More" menu toggles the vision cone on and off.
 *
 * Runs against the local devCloud. The test adds a home player from the touch
 * field menu, opens the radial player wheel and goes to "Więcej" to tap the
 * new vision toggle ("Pokaż wizję"). Once the cone is visible a single tap
 * grabs the rotation grip, so the second pass opens the wheel with a double
 * tap and goes to "Więcej" again to tap "Ukryj wizję". Both states are
 * verified in the saved devCloud project.
 */

import { test, expect, type Page } from "@playwright/test";
import { nextFrame, settled } from "./board-touch-helpers";
import {
  openBoard,
  clearBoard,
  useCloudUser,
  boardViewport,
  expectSavedAfterEdit,
  expectSingleCloudProject,
  type StoredProject,
} from "./cloud-board";

test.use({ hasTouch: true, viewport: { width: 1194, height: 834 } });

interface SavedPlayer {
  id: string;
  type: "player";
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

function savedPlayer(project: SavedProject): SavedPlayer {
  return project.document.steps[0].elements[0] as unknown as SavedPlayer;
}

/** Mirror PlayerNode: the cone renders only when all three flags allow it. */
function visionVisible(project: SavedProject): boolean {
  const settings = project.document.playerOrientationSettings;
  return (
    settings?.enabled === true &&
    settings.showVision === true &&
    savedPlayer(project).showVision !== false
  );
}

test("player More menu toggles the vision cone on and off and saves in devCloud", async ({
  page,
}) => {
  const user = "dev-e2e-vision-more";
  await useCloudUser(page, user);
  await openBoard(page);

  // On a tablet the board opens in Focus mode, which hides the top bar and its
  // save status; leave Focus so expectSavedAfterEdit can see the badge.
  const exitFocus = page.getByTestId("touch-exit-focus");
  if (await exitFocus.isVisible()) await exitFocus.tap({ timeout: 3000 });

  const board = boardViewport(page);
  await expect(board).not.toHaveAttribute("data-pan-x", "0.00");
  await clearBoard(page);

  // Two quick taps on the empty pitch open the field menu; add a home player.
  const box = (await board.boundingBox())!;
  const x = Math.round(box.x + box.width * 0.23);
  const y = Math.round(box.y + box.height / 2);
  await page.touchscreen.tap(x, y);
  await page.touchscreen.tap(x, y);
  await page.getByTestId("touch-home").tap({ timeout: 3000 });
  await expect(board).toHaveAttribute("data-element-count", "1");
  await nextFrame(page);
  await expectSavedAfterEdit(page);

  // Vision is still off, so a single tap opens the radial player wheel.
  const tools = page.getByTestId("touch-tools");
  await page.touchscreen.tap(x, y);
  const more = tools.getByTestId("touch-more");
  await expect(more).toHaveAccessibleName("Więcej");
  await more.tap({ timeout: 3000 });
  await settled(page);

  await tools.getByTestId("touch-looks").tap({ timeout: 3000 });
  await settled(page);
  const toggle = tools.getByTestId("touch-vision-toggle");
  await expect(toggle).toBeVisible();
  await expect(toggle).toHaveAccessibleName("Pokaż wizję");
  await toggle.tap({ timeout: 3000 });
  await expectSavedAfterEdit(page);

  const shown = await readProject(page, user);
  expect(shown.document.playerOrientationSettings?.enabled).toBe(true);
  expect(shown.document.playerOrientationSettings?.showVision).toBe(true);
  expect(savedPlayer(shown).showVision).not.toBe(false);
  expect(visionVisible(shown)).toBe(true);

  // With the cone visible a single tap hits the rotation grip, so the wheel
  // opens on a double tap. Go to "Więcej" and hide the cone again.
  await page.touchscreen.tap(x, y);
  await page.touchscreen.tap(x, y);
  const moreAgain = tools.getByTestId("touch-more");
  await expect(moreAgain).toHaveAccessibleName("Więcej");
  await moreAgain.tap({ timeout: 3000 });
  await settled(page);

  await tools.getByTestId("touch-looks").tap({ timeout: 3000 });
  await settled(page);
  const toggleAgain = tools.getByTestId("touch-vision-toggle");
  await expect(toggleAgain).toBeVisible();
  await expect(toggleAgain).toHaveAccessibleName("Ukryj wizję");
  await toggleAgain.tap({ timeout: 3000 });
  await expectSavedAfterEdit(page);

  const hidden = await readProject(page, user);
  expect(visionVisible(hidden)).toBe(false);
});
