import { test, expect, type Page } from "@playwright/test";
import { openBoard, useCloudUser, boardViewport } from "./cloud-board";

// DEFAULT_PITCH_CONFIG is 1050 x 680 with 40 px padding on each side.
const CANVAS_WIDTH = 1130;
const CANVAS_HEIGHT = 760;
const MAX_FIT_UPSCALE = 2.8;

test.use({ hasTouch: true });

/**
 * Screen point for a world coordinate on the pitch. Uses the real board
 * viewport (not the window), the same fitZoom formula as BoardCanvasSection
 * and the current pan so the tap lands on the canvas at any phone size.
 */
async function pitchPoint(page: Page, world: { x: number; y: number }) {
  return boardViewport(page).evaluate(
    (element, { point, canvasWidth, canvasHeight, maxFitUpscale }) => {
      const board = element as HTMLElement;
      const rect = board.getBoundingClientRect();
      const width = board.clientWidth;
      const height = board.clientHeight;
      const padding = width < 768 ? 12 : 16;
      const fitZoom = Math.min(
        (width - padding) / canvasWidth,
        (height - padding) / canvasHeight,
        maxFitUpscale,
      );
      const panX = Number(board.dataset.panX);
      const panY = Number(board.dataset.panY);
      return {
        x: Math.round(rect.left + panX + point.x * fitZoom),
        y: Math.round(rect.top + panY + point.y * fitZoom),
      };
    },
    {
      point: world,
      canvasWidth: CANVAS_WIDTH,
      canvasHeight: CANVAS_HEIGHT,
      maxFitUpscale: MAX_FIT_UPSCALE,
    },
  );
}

async function expectNoHorizontalScroll(page: Page, viewportWidth: number) {
  const layout = await page.evaluate(() => {
    const board = document.querySelector<HTMLElement>(
      '[data-testid="board-viewport"]',
    );
    return {
      windowWidth: window.innerWidth,
      pageOverflow: document.documentElement.scrollWidth - window.innerWidth,
      bodyOverflow: document.body.scrollWidth - window.innerWidth,
      boardOverflow: board
        ? board.scrollWidth - board.clientWidth
        : Number.POSITIVE_INFINITY,
      scrollX: window.scrollX,
    };
  });
  expect(layout.windowWidth).toBe(viewportWidth);
  expect(layout.pageOverflow).toBeLessThanOrEqual(0);
  expect(layout.bodyOverflow).toBeLessThanOrEqual(0);
  expect(layout.boardOverflow).toBeLessThanOrEqual(0);
  expect(layout.scrollX).toBe(0);
}

for (const viewport of [
  { width: 390, height: 844 },
  { width: 844, height: 390 },
]) {
  test(`small phone ${viewport.width}x${viewport.height}: empty pitch menu adds a ball without horizontal scrolling`, async ({
    page,
  }) => {
    await page.setViewportSize(viewport);
    await useCloudUser(page, "dev-e2e-phone");
    await openBoard(page);
    const board = boardViewport(page);
    await expect(board).not.toHaveAttribute("data-pan-x", "0.00");
    await expect(board).not.toHaveAttribute("data-pan-y", "0.00");
    await expect(board).toHaveAttribute("data-pitch-view", "full");
    const before = Number(await board.getAttribute("data-element-count"));
    expect(before).toBeGreaterThan(0);

    // Empty grass on the top half of the full pitch: clear of the demo 4-4-2
    // players and of the empty-state card that covers the untouched board.
    const point = await pitchPoint(page, { x: 565, y: 120 });
    await page.touchscreen.tap(point.x, point.y);
    await page.touchscreen.tap(point.x, point.y);
    const tools = page.getByTestId("touch-tools");
    await expect(tools).toBeVisible();
    const toolsBox = (await tools.boundingBox())!;
    expect(toolsBox.x).toBeGreaterThanOrEqual(0);
    expect(toolsBox.x + toolsBox.width).toBeLessThanOrEqual(viewport.width);
    await expectNoHorizontalScroll(page, viewport.width);

    await tools.getByRole("menuitem", { name: "Piłka", exact: true }).tap();
    await expect(board).toHaveAttribute(
      "data-element-count",
      String(before + 1),
    );
    await expect(tools).toHaveCount(0);
    await expectNoHorizontalScroll(page, viewport.width);
  });
}

test("a phone lying down shows the whole pitch menu at once", async ({ page }) => {
  await page.setViewportSize({ width: 844, height: 390 });
  await useCloudUser(page, "dev-e2e-phone-menu");
  await openBoard(page);
  const point = await pitchPoint(page, { x: 565, y: 120 });
  await page.touchscreen.tap(point.x, point.y);
  await page.touchscreen.tap(point.x, point.y);
  const tools = page.getByTestId("touch-tools");
  await expect(tools).toBeVisible();
  const inside = () => tools.evaluate((node) => {
    const menu = node.getBoundingClientRect();
    return menu.top >= 0 && menu.bottom <= innerHeight && node.scrollHeight <= node.clientHeight + 1 && node.scrollWidth <= node.clientWidth + 1;
  });
  expect(await inside()).toBe(true);
  await page.getByTestId("touch-equipment").tap();
  expect(await inside()).toBe(true);
});
