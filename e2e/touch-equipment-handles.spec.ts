/**
 * E2E: a finger resizes the selected goal by a corner handle.
 *
 * Runs against the local devCloud. The test adds a goal from the touch field
 * menu (new equipment is selected, so its corner handles are visible), drags
 * the bottom-right corner with CDP touch input, checks the saved scale in
 * devCloud, then drags the opposite (top-left) corner and verifies the resize
 * is saved. Undo restores the scale from before the second drag and then the
 * original goal.
 */

import { test, expect, type Page } from "@playwright/test";
import { boardScale, boardOrigin, nextFrame, fingerDrag } from "./board-touch-helpers";
import {
  openBoard,
  clearBoard,
  useCloudUser,
  boardViewport,
  expectSavedAfterEdit,
  expectSingleCloudProject,
  type StoredPosition,
} from "./cloud-board";

test.use({ hasTouch: true, viewport: { width: 1194, height: 834 } });

const MIN_SCALE = 0.25;
const MAX_SCALE = 3;
// EquipmentNode pushes corner handles 5 px outside the hit bounding box.
const HANDLE_OUT = 5;

interface SavedEquipment {
  id: string;
  type: "equipment";
  equipmentType: string;
  variant: string;
  rotation: number;
  color: string;
  scale: number;
  position: StoredPosition;
}

/** Hit bounds of a goal, mirroring getEquipmentHitBounds in @tmc/board. */
function goalHitBounds(goal: Pick<SavedEquipment, "variant" | "scale">) {
  const baseW = goal.variant === "mini" ? 54 : 110;
  const baseH = goal.variant === "mini" ? 30 : 44;
  const baseD = goal.variant === "mini" ? 16 : 26;

  const width = baseW * goal.scale;
  const height = baseH * goal.scale;
  const depth = baseD * goal.scale;
  const dx = depth * 0.3;
  const dy = -depth * 0.6;

  const margin = 8;
  const minX = -width / 2 - margin;
  const maxX = width / 2 + dx + margin;
  const minY = -height / 2 + dy - margin;
  const maxY = height / 2 + margin;
  return { x: minX, y: minY, width: maxX - minX, height: maxY - minY };
}

/** Local handle centre and bounding-box centre of a corner handle. */
function goalHandle(goal: SavedEquipment, corner: "nw" | "se") {
  const bounds = goalHitBounds(goal);
  const x = corner.endsWith("e")
    ? bounds.x + bounds.width + HANDLE_OUT
    : bounds.x - HANDLE_OUT;
  const y = corner.startsWith("s")
    ? bounds.y + bounds.height + HANDLE_OUT
    : bounds.y - HANDLE_OUT;
  return {
    x,
    y,
    centerX: bounds.x + bounds.width / 2,
    centerY: bounds.y + bounds.height / 2,
  };
}

/** Screen position of a goal corner handle, following pan, zoom and rotation. */
async function goalCorner(
  page: Page,
  goal: SavedEquipment,
  corner: "nw" | "se",
) {
  const handle = goalHandle(goal, corner);
  const scale = await boardScale(page);
  const origin = await boardOrigin(page);
  const radians = (goal.rotation * Math.PI) / 180;
  const localX = handle.x * Math.cos(radians) - handle.y * Math.sin(radians);
  const localY = handle.x * Math.sin(radians) + handle.y * Math.cos(radians);
  return {
    x: Math.round(origin.x + (goal.position.x + localX) * scale),
    y: Math.round(origin.y + (goal.position.y + localY) * scale),
  };
}

/**
 * Scale the existing corner drag produces for a screen drag (dx, dy):
 * the handle scales uniformly by the distance ratio from the fixed bbox centre.
 */
function projectedScale(
  goal: SavedEquipment,
  corner: "nw" | "se",
  dx: number,
  dy: number,
  screenScale: number,
) {
  const handle = goalHandle(goal, corner);
  const startX = handle.x - handle.centerX;
  const startY = handle.y - handle.centerY;
  const startDist = Math.hypot(startX, startY);
  const dist = Math.hypot(
    startX + dx / screenScale,
    startY + dy / screenScale,
  );
  return Math.max(MIN_SCALE, Math.min(MAX_SCALE, goal.scale * (dist / startDist)));
}

async function readGoal(page: Page, userId: string): Promise<SavedEquipment> {
  const project = await expectSingleCloudProject(page, userId);
  expect(project.document.steps[0].elements).toHaveLength(1);
  return project.document.steps[0].elements[0] as unknown as SavedEquipment;
}

test("finger resizes the goal by a corner after selection, saves in devCloud and undoes", async ({
  page,
  browserName,
}) => {
  test.skip(browserName !== "chromium", "Touch input via CDP");
  const user = "dev-e2e-equipment-handles";
  await useCloudUser(page, user);
  await openBoard(page);
  const board = boardViewport(page);
  await expect(board).not.toHaveAttribute("data-pan-x", "0.00");
  await clearBoard(page);

  // Two quick taps on empty pitch open the field menu with the equipment list.
  const box = (await board.boundingBox())!;
  const x = Math.round(box.x + box.width * 0.23);
  const y = Math.round(box.y + box.height / 2);
  await page.touchscreen.tap(x, y);
  await page.touchscreen.tap(x, y);
  const tools = page.getByTestId("touch-tools");
  await expect(tools).toBeVisible();
  await tools.getByTestId("touch-equipment").tap({ timeout: 3000 });
  await tools.getByTestId("touch-equipment-goal").tap({ timeout: 3000 });
  await expect(tools).toHaveCount(0);
  await expect(board).toHaveAttribute("data-element-count", "1");
  await expect(board).toHaveAttribute("data-selected-count", "1");
  await expectSavedAfterEdit(page);
  await nextFrame(page);

  const scale = await boardScale(page);
  const before = await readGoal(page, user);
  expect(before.type).toBe("equipment");
  expect(before.equipmentType).toBe("goal");
  expect(before.variant).toBe("standard");
  expect(before.rotation).toBe(0);
  expect(before.scale).toBe(1);

  const input = await page.context().newCDPSession(page);

  // A cancelled stroke must leave the scale and undo history untouched.
  const nwBefore = await goalCorner(page, before, "nw");
  await fingerDrag(input, nwBefore, -24, -16, true);
  await nextFrame(page);
  expect(await readGoal(page, user)).toEqual(before);

  // Stretch the bottom-right corner: uniform scale grows, position stays put.
  const se = await goalCorner(page, before, "se");
  await fingerDrag(input, se, 40, 24);
  await expectSavedAfterEdit(page);
  const stretched = await readGoal(page, user);
  expect(stretched.equipmentType).toBe("goal");
  expect(stretched.position).toEqual(before.position);
  expect(stretched.scale).toBeCloseTo(
    projectedScale(before, "se", 40, 24, scale),
    1,
  );
  expect(stretched.scale).toBeGreaterThan(before.scale * 1.15);

  // The opposite (top-left) corner grows it further.
  const nw = await goalCorner(page, stretched, "nw");
  await fingerDrag(input, nw, -24, -16);
  await expectSavedAfterEdit(page);
  const grown = await readGoal(page, user);
  expect(grown.position).toEqual(before.position);
  expect(grown.scale).toBeCloseTo(
    projectedScale(stretched, "nw", -24, -16, scale),
    1,
  );
  expect(grown.scale).toBeGreaterThan(stretched.scale);

  // One gesture is one history step: undo returns to the first resize,
  // the second undo returns to the original goal.
  await page.keyboard.press("Control+z");
  await expectSavedAfterEdit(page);
  expect(await readGoal(page, user)).toEqual(stretched);
  await page.keyboard.press("Control+z");
  await expectSavedAfterEdit(page);
  expect(await readGoal(page, user)).toEqual(before);

  const origin = await boardOrigin(page);
  const bounds = goalHitBounds(before);
  const offsetX = (bounds.x + bounds.width / 2) * scale;
  const offsetY = (bounds.y - HANDLE_OUT - 38) * scale;
  const knob = {
    x: origin.x + before.position.x * scale + offsetX,
    y: origin.y + before.position.y * scale + offsetY,
  };
  await fingerDrag(input, knob, -offsetY - offsetX, offsetX - offsetY);
  await expectSavedAfterEdit(page);
  const rotated = await readGoal(page, user);
  expect(Math.abs(rotated.rotation - 90)).toBeLessThan(2);
  expect(rotated.position).toEqual(before.position);
  expect(rotated.scale).toEqual(before.scale);
  await page.keyboard.press("Control+z");
  await expectSavedAfterEdit(page);
  expect(await readGoal(page, user)).toEqual(before);

  // An inward drag shrinks it again, still without moving the goal.
  const seAgain = await goalCorner(page, before, "se");
  await fingerDrag(input, seAgain, -32, -20);
  await expectSavedAfterEdit(page);
  const smaller = await readGoal(page, user);
  expect(smaller.position).toEqual(before.position);
  expect(smaller.scale).toBeCloseTo(
    projectedScale(before, "se", -32, -20, scale),
    1,
  );
  expect(smaller.scale).toBeLessThan(before.scale);
});
