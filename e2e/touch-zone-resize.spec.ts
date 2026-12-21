/**
 * E2E: a finger resizes rectangular and elliptical zones by a corner handle.
 *
 * Runs against the local devCloud. Each test adds a zone from the touch field
 * menu, drags its bottom-right corner with CDP touch input, checks the saved
 * bounds in devCloud, then drags the opposite (top-left) corner and verifies
 * the bottom-right corner stays anchored. Undo restores the bounds from before
 * the second drag.
 */

import { test, expect, type Page } from "@playwright/test";
import type { CDPSession } from "@playwright/test";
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

// Default pitch (1050 x 680) plus 40 px padding on every side.
const CANVAS_WIDTH = 1130;
const CANVAS_HEIGHT = 760;
const MAX_FIT_UPSCALE = 2.8;

interface SavedZone {
  id: string;
  type: "zone";
  shape: string;
  position: StoredPosition;
  width: number;
  height: number;
}

async function nextFrame(page: Page) {
  await page.evaluate(
    () =>
      new Promise<void>((resolve) =>
        requestAnimationFrame(() => requestAnimationFrame(() => resolve())),
      ),
  );
}

/** Effective screen scale (user zoom * fit zoom) of the board viewport. */
async function boardScale(page: Page): Promise<number> {
  return boardViewport(page).evaluate(
    (element, { canvasWidth, canvasHeight, maxFitUpscale }) => {
      const board = element as HTMLElement;
      const width = board.clientWidth;
      const height = board.clientHeight;
      const padding = width < 768 ? 12 : 16;
      const fitZoom = Math.min(
        (width - padding) / canvasWidth,
        (height - padding) / canvasHeight,
        maxFitUpscale,
      );
      return Number(board.dataset.userZoom) * fitZoom;
    },
    {
      canvasWidth: CANVAS_WIDTH,
      canvasHeight: CANVAS_HEIGHT,
      maxFitUpscale: MAX_FIT_UPSCALE,
    },
  );
}

/** Screen position of a zone bounding-box corner, following pan and zoom. */
async function zoneCorner(
  page: Page,
  zone: Pick<SavedZone, "position" | "width" | "height">,
  corner: "nw" | "ne" | "se" | "sw",
) {
  const scale = await boardScale(page);
  const origin = await boardViewport(page).evaluate((board) => {
    const rect = board.querySelector(".konvajs-content")!.getBoundingClientRect();
    return {
      x: rect.left + Number(board.dataset.panX),
      y: rect.top + Number(board.dataset.panY),
    };
  });
  return {
    x: Math.round(origin.x + (zone.position.x + (corner.endsWith("e") ? zone.width : 0)) * scale),
    y: Math.round(origin.y + (zone.position.y + (corner.startsWith("s") ? zone.height : 0)) * scale),
  };
}

/** Drag one finger from `from` to `from + (dx, dy)`, mirroring a finger path. */
async function fingerDrag(
  input: CDPSession,
  from: { x: number; y: number },
  dx: number,
  dy: number,
  cancel = false,
) {
  await input.send("Input.dispatchTouchEvent", {
    type: "touchStart",
    touchPoints: [{ x: from.x, y: from.y, id: 1 }],
  });
  for (let step = 1; step <= 4; step++) {
    await input.send("Input.dispatchTouchEvent", {
      type: "touchMove",
      touchPoints: [
        {
          x: from.x + (dx * step) / 4,
          y: from.y + (dy * step) / 4,
          id: 1,
        },
      ],
    });
  }
  await input.send("Input.dispatchTouchEvent", {
    type: cancel ? "touchCancel" : "touchEnd",
    touchPoints: [],
  });
}

async function readZone(page: Page, userId: string): Promise<SavedZone> {
  const project = await expectSingleCloudProject(page, userId);
  expect(project.document.steps[0].elements).toHaveLength(1);
  return project.document.steps[0].elements[0] as unknown as SavedZone;
}

const zones = [
  { shape: "rect", label: "Strefa" },
  { shape: "ellipse", label: "Elipsa" },
] as const;

for (const { shape, label } of zones) {
  test(`finger resizes the ${shape} zone by a corner, saves in devCloud, keeps the opposite corner and undoes`, async ({
    page,
    browserName,
  }) => {
    test.skip(browserName !== "chromium", "Touch input via CDP");
    const user = `dev-e2e-zone-${shape}`;
    await useCloudUser(page, user);
    await openBoard(page);
    const board = boardViewport(page);
    await expect(board).not.toHaveAttribute("data-pan-x", "0.00");
    await clearBoard(page);

    // Two quick taps on empty pitch open the field menu with zone shapes.
    const box = (await board.boundingBox())!;
    const x = Math.round(box.x + box.width * 0.23);
    const y = Math.round(box.y + box.height / 2);
    await page.touchscreen.tap(x, y);
    await page.touchscreen.tap(x, y);
    const tools = page.getByTestId("touch-tools");
    await expect(tools).toBeVisible();
    await tools
      .getByRole("button", { name: label, exact: true })
      .tap({ timeout: 3000 });
    await expect(tools).toHaveCount(0);
    await expect(board).toHaveAttribute("data-element-count", "1");
    await expect(board).toHaveAttribute("data-selected-count", "1");
    await expectSavedAfterEdit(page);
    await nextFrame(page);

    if (shape === "ellipse") {
      const initial = await board.getAttribute("data-user-zoom");
      await page.getByTestId("zoom-widget").getByRole("button", { name: "Przybliż", exact: true }).tap();
      await expect(board).not.toHaveAttribute("data-user-zoom", initial!);
      await nextFrame(page);
    }
    const scale = await boardScale(page);
    const before = await readZone(page, user);
    expect(before.type).toBe("zone");
    expect(before.shape).toBe(shape);

    const input = await page.context().newCDPSession(page);

    // Stretch the bottom-right corner: the top-left origin must not move.
    const se = await zoneCorner(page, before, "se");
    // A cancelled stroke must leave no geometry or undo step behind.
    await fingerDrag(input, se, -24, -20, true);
    await nextFrame(page);
    await fingerDrag(input, { x: se.x + 12, y: se.y + 6 }, 80, 50);
    await expectSavedAfterEdit(page);
    const stretched = await readZone(page, user);
    expect(stretched.shape).toBe(shape);
    expect(stretched.position).toEqual(before.position);
    expect((stretched.width - before.width) * scale).toBeCloseTo(80, 0);
    expect((stretched.height - before.height) * scale).toBeCloseTo(50, 0);

    // Stretch the opposite (top-left) corner: the bottom-right stays anchored.
    const nw = await zoneCorner(page, stretched, "nw");
    await fingerDrag(input, nw, -60, -40);
    await expectSavedAfterEdit(page);
    const grown = await readZone(page, user);
    expect(grown.shape).toBe(shape);
    expect((grown.width - stretched.width) * scale).toBeCloseTo(60, 0);
    expect((grown.height - stretched.height) * scale).toBeCloseTo(40, 0);
    expect((stretched.position.x - grown.position.x) * scale).toBeCloseTo(60, 0);
    expect((stretched.position.y - grown.position.y) * scale).toBeCloseTo(40, 0);
    expect(grown.position.x + grown.width).toBeCloseTo(
      stretched.position.x + stretched.width,
      1,
    );
    expect(grown.position.y + grown.height).toBeCloseTo(
      stretched.position.y + stretched.height,
      1,
    );

    // One gesture is one history step: undo returns to the first resize.
    await page.keyboard.press("Control+z");
    await expectSavedAfterEdit(page);
    const undone = await readZone(page, user);
    expect(undone).toEqual(stretched);
    await page.keyboard.press("Control+z");
    await expectSavedAfterEdit(page);
    expect(await readZone(page, user)).toEqual(before);

    // Check an inward drag as well, including a mouse on a hybrid tablet.
    const ne = await zoneCorner(page, before, "ne");
    if (shape === "rect") {
      await page.mouse.move(ne.x, ne.y);
      await page.mouse.down();
      await page.mouse.move(ne.x - 20, ne.y + 16, { steps: 4 });
      await page.mouse.up();
    } else {
      await fingerDrag(input, ne, -20, 16);
    }
    await expectSavedAfterEdit(page);
    const smaller = await readZone(page, user);
    expect((before.width - smaller.width) * scale).toBeCloseTo(20, 0);
    expect((before.height - smaller.height) * scale).toBeCloseTo(16, 0);
    expect(smaller.position.x).toBeCloseTo(before.position.x, 1);
    expect(smaller.position.y + smaller.height).toBeCloseTo(
      before.position.y + before.height, 1,
    );
  });
}
