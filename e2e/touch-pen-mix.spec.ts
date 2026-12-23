/**
 * E2E: a finger placed and lifted during a pen stroke leaves no trace.
 *
 * Runs against the local devCloud. Opens touch ink from the field menu, draws
 * one continuous stroke with a CDP pen pointer and, in the middle of it, puts
 * a finger down and lifts it again. The saved project must contain exactly one
 * freehand drawing with points from before and after the finger, none of them
 * coming from the finger.
 */

import { test, expect, type Page } from "@playwright/test";
import type { CDPSession } from "@playwright/test";
import {
  boardViewport,
  clearBoard,
  expectSavedAfterEdit,
  expectSingleCloudProject,
  openBoard,
  useCloudUser,
} from "./cloud-board";

test.use({ hasTouch: true, viewport: { width: 1194, height: 834 } });

interface SavedDrawing {
  type: string;
  drawingType: string;
  points: number[];
}

async function openInk(page: Page) {
  const board = boardViewport(page);
  // The whole width for the pitch, which the scale below assumes.
  const close = page.getByTestId("panel-close");
  if (await close.isVisible()) await close.click();
  await clearBoard(page);
  const box = (await board.boundingBox())!;
  const x = Math.round(box.x + box.width * 0.23);
  const y = Math.round(box.y + box.height / 2);
  // Two quick taps on empty pitch open the field menu; "Rysuj" opens touch ink.
  await page.touchscreen.tap(x, y);
  await page.touchscreen.tap(x, y);
  await page.getByTestId("touch-ink-start").tap({ timeout: 3000 });
  const ink = page.getByTestId("touch-ink");
  await expect(ink).toBeVisible();
  return { board, ink, x, y };
}

async function pen(
  input: CDPSession,
  type: "mousePressed" | "mouseMoved" | "mouseReleased",
  x: number,
  y: number,
) {
  await input.send("Input.dispatchMouseEvent", {
    type,
    pointerType: "pen",
    button: "left",
    buttons: type === "mouseReleased" ? 0 : 1,
    x,
    y,
  });
}

async function finger(
  input: CDPSession,
  type: "touchStart" | "touchMove" | "touchEnd",
  x = 0,
  y = 0,
) {
  await input.send("Input.dispatchTouchEvent", {
    type,
    touchPoints: type === "touchEnd" ? [] : [{ x, y, id: 2 }],
  });
}

test("finger placed and lifted during a pen stroke saves one full pen stroke in devCloud", async ({
  page,
  browserName,
}) => {
  test.skip(browserName !== "chromium", "CDP pointer input");
  const userId = "dev-e2e-pen-mix";
  await useCloudUser(page, userId);
  await openBoard(page);
  await expect(boardViewport(page)).not.toHaveAttribute("data-pan-x", "0.00");
  const { board, ink, x, y } = await openInk(page);
  const input = await page.context().newCDPSession(page);

  // Pen starts left of the finger area and draws two segments before the finger lands.
  await pen(input, "mousePressed", x - 80, y - 40);
  await pen(input, "mouseMoved", x - 40, y - 10);
  await pen(input, "mouseMoved", x, y + 10);

  // A finger lands on the canvas well below the stroke, slides and lifts.
  await finger(input, "touchStart", x + 60, y + 90);
  await finger(input, "touchMove", x + 100, y + 130);
  await finger(input, "touchEnd");

  // The pen keeps drawing and finishes the stroke after the finger is gone.
  await pen(input, "mouseMoved", x + 40, y - 10);
  await pen(input, "mouseMoved", x + 80, y - 40);
  await pen(input, "mouseReleased", x + 80, y - 40);

  // The finger must not cut the pen stroke short nor add a drawing of its own.
  await expect(board).toHaveAttribute("data-element-count", "1");
  await page.getByRole("button", { name: "Gotowe", exact: true }).tap();
  await expect(ink).toHaveCount(0);
  await expectSavedAfterEdit(page);

  const saved = await expectSingleCloudProject(page, userId);
  const elements = saved.document.steps[0]
    .elements as unknown as SavedDrawing[];
  expect(elements).toHaveLength(1);
  expect(elements[0]).toMatchObject({
    type: "drawing",
    drawingType: "freehand",
  });

  // 1 point from pointerdown + 2 before the finger + 2 after it.
  const points = elements[0].points;
  expect(points).toHaveLength(10);
  expect(points.every(Number.isFinite)).toBe(true);

  // The stroke spans 160 x 50 canvas px; finger points would stretch it downwards.
  const xs = points.filter((_, index) => index % 2 === 0);
  const ys = points.filter((_, index) => index % 2 === 1);
  const width = Math.max(...xs) - Math.min(...xs);
  const height = Math.max(...ys) - Math.min(...ys);
  expect(width / height).toBeCloseTo(160 / 50, 1);
});

test("long pen stroke keeps its endpoints across undo, redo and reload", async ({
  page,
  browserName,
}) => {
  test.skip(browserName !== "chromium", "CDP pointer input");
  const userId = "dev-e2e-long-pen";
  await useCloudUser(page, userId);
  await openBoard(page);
  await expect(boardViewport(page)).not.toHaveAttribute("data-pan-x", "0.00");
  const { board, x, y } = await openInk(page);
  const input = await page.context().newCDPSession(page);
  await pen(input, "mousePressed", x, y);
  for (let i = 1; i <= 100; i++) await pen(input, "mouseMoved", x + 2 * i, y);
  await pen(input, "mouseReleased", x + 200, y);
  await expectSavedAfterEdit(page);
  const read = async () =>
    (await expectSingleCloudProject(page, userId)).document.steps[0]
      .elements[0] as unknown as SavedDrawing;
  const stroke = await read();
  expect(stroke.points).toHaveLength(51 * 2);
  // Use the ink canvas size, excluding the viewport border.
  const scale = await page
    .getByTestId("touch-ink")
    .evaluate((canvas: HTMLCanvasElement) =>
      Math.min((canvas.width - 16) / 1130, (canvas.height - 16) / 760),
    );
  expect((stroke.points[100] - stroke.points[0]) * scale).toBeCloseTo(200, 0);
  await page.getByRole("button", { name: "Cofnij", exact: true }).tap();
  await expect(board).toHaveAttribute("data-element-count", "0");
  await page.getByRole("button", { name: "Ponów", exact: true }).tap();
  await expect(board).toHaveAttribute("data-element-count", "1");
  await expectSavedAfterEdit(page);
  await page.reload();
  await expect(board).toHaveAttribute("data-element-count", "1");
  expect(await read()).toEqual(stroke);
});
