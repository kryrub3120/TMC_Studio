import { test, expect, type Locator, type Page } from "@playwright/test";
import {
  openBoard,
  clearBoard,
  useCloudUser,
  boardViewport,
} from "./cloud-board";

test.use({ hasTouch: true });

const IPAD = {
  portrait: { width: 834, height: 1194 },
  landscape: { width: 1194, height: 834 },
} as const;

type Orientation = keyof typeof IPAD;
type Corner = "top-left" | "top-right" | "bottom-left" | "bottom-right";

// Default pitch (1050 x 680) plus 40 px padding on every side.
const CANVAS_WIDTH = 1130;
const CANVAS_HEIGHT = 760;
const MAX_FIT_UPSCALE = 2.8;
const EDGE_INSET = 60;
// The bottom-right touch stays above the floating zoom widget.
const BOTTOM_RIGHT_INSET_Y = 110;

async function prepareBoard(
  page: Page,
  viewport: { width: number; height: number },
) {
  await page.setViewportSize(viewport);
  // Suppress the one-time keyboard shortcuts hint in the top-right corner.
  await page.addInitScript(() => {
    localStorage.setItem(
      "tmc-ui-settings",
      JSON.stringify({
        state: {
          tutorialCompleted: true,
          clubWelcomeSeen: true,
          hasSeenShortcutsHint: true,
        },
        version: 0,
      }),
    );
  });
  await openBoard(page);
  await clearBoard(page);
}

/** Screen position of a point inside the pitch canvas near one of its corners. */
async function pitchCornerPoint(page: Page, corner: Corner) {
  const board = boardViewport(page);
  const box = (await board.boundingBox())!;
  // An upright iPad shows the pitch turned: width and height change places.
  const turned = (await board.getAttribute("data-view-turn")) !== "0";
  const across = turned ? CANVAS_HEIGHT : CANVAS_WIDTH;
  const down = turned ? CANVAS_WIDTH : CANVAS_HEIGHT;
  const { panX, panY, zoom } = await board.evaluate((el) => ({
    panX: Number(el.dataset.panX),
    panY: Number(el.dataset.panY),
    zoom: Number(el.dataset.userZoom),
  }));
  const padding = box.width < 768 ? 12 : 16;
  const fitZoom = Math.min(
    (box.width - padding) / across,
    (box.height - padding) / down,
    MAX_FIT_UPSCALE,
  );
  const scale = zoom * fitZoom;
  const worldX = corner.endsWith("left")
    ? EDGE_INSET
    : across - EDGE_INSET;
  const worldY = corner.startsWith("top")
    ? EDGE_INSET
    : down -
      (corner === "bottom-right" ? BOTTOM_RIGHT_INSET_Y : EDGE_INSET);
  const x = box.x + panX + worldX * scale;
  const y = box.y + panY + worldY * scale;
  const target = await page.evaluate(
    ([x, y]) => !!document.elementFromPoint(x, y)?.closest(".konvajs-content"),
    [x, y],
  );
  expect(target, `corner ${corner} must be on the canvas`).toBe(true);
  return { x, y };
}

async function doubleTap(page: Page, point: { x: number; y: number }) {
  await page.touchscreen.tap(point.x, point.y);
  await page.touchscreen.tap(point.x, point.y);
}

async function expectMenuInsideViewport(page: Page, tools: Locator) {
  await expect
    .poll(async () => {
      if ((await tools.count()) === 0) return false;
      const menu = await tools.boundingBox();
      const board = await boardViewport(page).boundingBox();
      const viewport = page.viewportSize();
      if (!menu || !board || !viewport) return false;
      return (
        menu.x >= board.x &&
        menu.y >= board.y &&
        menu.x + menu.width <= board.x + board.width &&
        menu.y + menu.height <= board.y + board.height &&
        menu.x >= 0 &&
        menu.y >= 0 &&
        menu.x + menu.width <= viewport.width &&
        menu.y + menu.height <= viewport.height
      );
    })
    .toBe(true);
}

async function expectMenuButtonsAccessible(page: Page, tools: Locator) {
  const buttons = tools.getByRole("menuitem");
  await expect(buttons).toHaveCount(8);
  for (let index = 0; index < 8; index++) {
    const button = buttons.nth(index);
    await expect(button).toBeVisible();
    const box = (await button.boundingBox())!;
    expect(box.width).toBeGreaterThanOrEqual(44);
    expect(box.height).toBeGreaterThanOrEqual(44);
    await button.tap({ trial: true, timeout: 3000 });
  }
  const viewport = page.viewportSize()!;
  const boxes = await tools
    .getByRole("menuitem")
    .evaluateAll((elements) =>
      elements.map((element) => element.getBoundingClientRect().toJSON()),
    );
  for (const box of boxes) {
    expect(box.left).toBeGreaterThanOrEqual(0);
    expect(box.top).toBeGreaterThanOrEqual(0);
    expect(box.right).toBeLessThanOrEqual(viewport.width);
    expect(box.bottom).toBeLessThanOrEqual(viewport.height);
  }
}

async function closeFieldMenu(page: Page, tools: Locator) {
  const box = (await boardViewport(page).boundingBox())!;
  await page.touchscreen.tap(box.x + box.width / 2, box.y + box.height / 2);
  await expect(tools).toHaveCount(0);
}

async function expectNoHorizontalScroll(page: Page) {
  const metrics = await page.evaluate(() => ({
    documentScrollWidth: document.documentElement.scrollWidth,
    documentClientWidth: document.documentElement.clientWidth,
    bodyScrollWidth: document.body.scrollWidth,
    scrollX: window.scrollX,
  }));
  expect(metrics.documentScrollWidth).toBeLessThanOrEqual(
    metrics.documentClientWidth,
  );
  expect(metrics.bodyScrollWidth).toBeLessThanOrEqual(
    metrics.documentClientWidth,
  );
  expect(metrics.scrollX).toBe(0);
  await page.evaluate(() => window.scrollTo(10000, 0));
  expect(await page.evaluate(() => window.scrollX)).toBe(0);
}

for (const [orientation, viewport] of Object.entries(IPAD) as [
  Orientation,
  { width: number; height: number },
][]) {
  test(`field menu stays inside the ${orientation} iPad viewport at edge positions`, async ({
    page,
  }) => {
    await useCloudUser(page, "dev-e2e-touch-edge");
    await prepareBoard(page, viewport);
    const tools = page.getByTestId("touch-tools");
    for (const corner of [
      "top-left",
      "top-right",
      "bottom-left",
      "bottom-right",
    ] as Corner[]) {
      const point = await pitchCornerPoint(page, corner);
      await doubleTap(page, point);
      await expect(tools).toBeVisible();
      await expectMenuInsideViewport(page, tools);
      await expectMenuButtonsAccessible(page, tools);
      await expectNoHorizontalScroll(page);
      await closeFieldMenu(page, tools);
    }
  });
}

test("field menu buttons stay reachable after rotating the iPad", async ({
  page,
}) => {
  await useCloudUser(page, "dev-e2e-touch-edge");
  await prepareBoard(page, IPAD.portrait);
  const tools = page.getByTestId("touch-tools");
  await doubleTap(page, await pitchCornerPoint(page, "top-left"));
  await expect(tools).toBeVisible();
  await expectMenuInsideViewport(page, tools);
  await expectMenuButtonsAccessible(page, tools);

  await page.setViewportSize(IPAD.landscape);
  await expect(tools).toBeVisible();
  await expectMenuInsideViewport(page, tools);
  await expectMenuButtonsAccessible(page, tools);
  await expectNoHorizontalScroll(page);

  await page.setViewportSize(IPAD.portrait);
  await expect(tools).toBeVisible();
  await expectMenuInsideViewport(page, tools);
  await expectMenuButtonsAccessible(page, tools);
  await expectNoHorizontalScroll(page);
});
