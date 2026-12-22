import { test, expect, type Page } from "@playwright/test";
import { boardOrigin, boardScale } from "./board-touch-helpers";
import type { CDPSession } from "@playwright/test";
import {
  openBoard,
  clearBoard,
  useCloudUser,
  boardViewport,
  saveStatus,
} from "./cloud-board";

test.use({ hasTouch: true, viewport: { width: 1194, height: 834 } });

type Point = { x: number; y: number; id: number };
type PlayerSnapshot = {
  position: { x: number; y: number } | undefined;
  radius: number | null;
  orientation: number | null;
};
type ViewSnapshot = {
  zoom: string | null;
  panX: string | null;
  panY: string | null;
};

async function nextFrame(page: Page) {
  await page.evaluate(
    () =>
      new Promise<void>((resolve) =>
        requestAnimationFrame(() => requestAnimationFrame(() => resolve())),
      ),
  );
}

async function savedPlayerSnapshot(
  page: Page,
  userId: string,
): Promise<PlayerSnapshot | null> {
  return page.evaluate((id) => {
    const raw = localStorage.getItem(`tmc-studio-dev-cloud-projects-${id}`);
    if (!raw) return null;
    const projects = JSON.parse(raw) as Array<{
      document?: {
        steps?: Array<{ elements?: Array<Record<string, unknown>> }>;
      };
    }>;
    const elements = projects.find(
      (project) => project.document?.steps?.[0]?.elements?.length === 1,
    )?.document?.steps?.[0]?.elements;
    const element = elements?.[0];
    if (!element || element.type !== "player") return null;
    return {
      position: element.position as { x: number; y: number } | undefined,
      radius: (element.radius as number | undefined) ?? null,
      orientation: (element.orientation as number | undefined) ?? null,
    };
  }, userId);
}

async function viewSnapshot(page: Page): Promise<ViewSnapshot> {
  const board = boardViewport(page);
  return {
    zoom: await board.getAttribute("data-user-zoom"),
    panX: await board.getAttribute("data-pan-x"),
    panY: await board.getAttribute("data-pan-y"),
  };
}

async function openTransform(page: Page, userId: string) {
  await useCloudUser(page, userId);
  await openBoard(page);
  const board = boardViewport(page);
  await expect(board).not.toHaveAttribute("data-pan-x", "0.00");
  await clearBoard(page);
  const box = (await board.boundingBox())!;
  const tapX = Math.round(box.x + box.width * 0.23);
  const tapY = Math.round(box.y + box.height / 2);

  // Place a home player and wait until Konva has painted its hit region.
  await page.touchscreen.tap(tapX, tapY);
  await page.touchscreen.tap(tapX, tapY);
  await page.getByTestId("touch-home").tap({ timeout: 3000 });
  await expect(board).toHaveAttribute("data-element-count", "1");
  await expect(board).toHaveAttribute("data-home-player-count", "1");
  await nextFrame(page);

  // Wait for the baseline autosave so the test can compare the stored player.
  await expect
    .poll(async () => (await savedPlayerSnapshot(page, userId)) !== null, {
      timeout: 15_000,
    })
    .toBe(true);
  await expect(saveStatus(page)).toHaveAttribute("data-status", "saved", {
    timeout: 15_000,
  });
  const savedBefore = await savedPlayerSnapshot(page, userId);

  // The canvas can refit during autosave. Tap the saved player in the current viewport.
  if (!savedBefore?.position) throw new Error("Missing saved player position");
  const origin = await boardOrigin(page);
  const scale = await boardScale(page);
  const x = Math.round(origin.x + savedBefore.position.x * scale);
  const y = Math.round(origin.y + savedBefore.position.y * scale);
  await page.touchscreen.tap(x, y);
  await expect(board).toHaveAttribute("data-selected-count", "1");
  await page.getByTestId("touch-scale").tap({ timeout: 3000 });
  const panel = page.getByTestId("touch-transform");
  await expect(panel).toBeVisible();
  await expect(panel.locator("output")).toHaveText("100% · 0°");
  const input = await page.context().newCDPSession(page);

  return {
    board,
    panel,
    input,
    savedBefore,
    viewBefore: await viewSnapshot(page),
    userId,
    x,
    y,
  };
}

const touch = (
  input: CDPSession,
  type: "touchStart" | "touchMove" | "touchEnd" | "touchCancel",
  touchPoints: Point[],
) => input.send("Input.dispatchTouchEvent", { type, touchPoints });

async function expectCancelledPreviewIntact(
  page: Page,
  context: Awaited<ReturnType<typeof openTransform>>,
) {
  const { board, panel, savedBefore, viewBefore, userId } = context;
  await expect(panel).toBeVisible();
  await expect(panel.locator("output")).toHaveText("100% · 0°");
  await expect(board).toHaveAttribute("data-element-count", "1");
  await expect(board).toHaveAttribute("data-home-player-count", "1");
  await expect(board).toHaveAttribute("data-selected-count", "1");
  await expect(board).toHaveAttribute("data-user-zoom", viewBefore.zoom!);
  await expect(board).toHaveAttribute("data-pan-x", viewBefore.panX!);
  await expect(board).toHaveAttribute("data-pan-y", viewBefore.panY!);

  // A cancelled preview must not mark the document dirty or touch the stored player.
  await nextFrame(page);
  await expect(saveStatus(page)).toHaveAttribute("data-status", "saved");
  expect(await savedPlayerSnapshot(page, userId)).toEqual(savedBefore);
}

async function closePanelAndCheckHistory(
  page: Page,
  context: Awaited<ReturnType<typeof openTransform>>,
  reopen = false,
) {
  const { board, panel, viewBefore, x, y } = context;
  await panel.getByRole("button").tap({ timeout: 3000 });
  await expect(page.getByTestId("touch-transform")).toHaveCount(0);

  if (reopen) {
    // Reopening confirms the player keeps its original size and angle.
    await nextFrame(page);
    await page.touchscreen.tap(x, y);
    await page.getByTestId("touch-scale").tap({ timeout: 3000 });
    const reopened = page.getByTestId("touch-transform");
    await expect(reopened.locator("output")).toHaveText("100% · 0°");
    await reopened.getByRole("button").tap({ timeout: 3000 });
    await expect(page.getByTestId("touch-transform")).toHaveCount(0);
  }

  // Undo must remove the player added before the test, proving that the
  // cancelled gesture did not add a history entry of its own.
  await page.keyboard.press("Control+z");
  await expect(board).toHaveAttribute("data-element-count", "0");
  await page.keyboard.press("Control+Shift+z");
  await expect(board).toHaveAttribute("data-element-count", "1");
  await expect(board).toHaveAttribute("data-user-zoom", viewBefore.zoom!);
  await expect(board).toHaveAttribute("data-pan-x", viewBefore.panX!);
  await expect(board).toHaveAttribute("data-pan-y", viewBefore.panY!);
}

test("third finger cancels a scale and rotation preview without changing radius, position, zoom or history", async ({
  page,
  browserName,
}) => {
  test.skip(browserName !== "chromium", "Multi-touch input via CDP");
  const context = await openTransform(page, "dev-e2e-touch-cancel-scale");
  const { board, panel, input, viewBefore, x, y } = context;

  // Two fingers spread and rotate: preview changes to 150% and 90 degrees.
  await touch(input, "touchStart", [
    { x: x - 50, y, id: 1 },
    { x: x + 50, y, id: 2 },
  ]);
  await touch(input, "touchMove", [
    { x, y: y - 75, id: 1 },
    { x, y: y + 75, id: 2 },
  ]);
  await expect(panel.locator("output")).toHaveText("150% · 90°");
  await expect(board).toHaveAttribute("data-user-zoom", viewBefore.zoom!);
  await expect(board).toHaveAttribute("data-pan-x", viewBefore.panX!);
  await expect(board).toHaveAttribute("data-pan-y", viewBefore.panY!);

  // A third finger cancels the preview and blocks any further transform.
  await touch(input, "touchStart", [
    { x, y: y - 75, id: 1 },
    { x, y: y + 75, id: 2 },
    { x: x + 130, y: y + 40, id: 3 },
  ]);
  await expect(panel.locator("output")).toHaveText("100% · 0°");
  await touch(input, "touchMove", [
    { x: x - 20, y: y - 120, id: 1 },
    { x: x + 20, y: y + 120, id: 2 },
    { x: x + 160, y: y + 60, id: 3 },
  ]);
  await expect(panel.locator("output")).toHaveText("100% · 0°");

  // Lifting all fingers must not commit the cancelled preview nor close the panel.
  await touch(input, "touchEnd", []);
  await expect(panel).toBeVisible();
  await expectCancelledPreviewIntact(page, context);
  await closePanelAndCheckHistory(page, context, true);
});

test("third finger cancels a rotation-only preview and blocks further movement until all fingers lift", async ({
  page,
  browserName,
}) => {
  test.skip(browserName !== "chromium", "Multi-touch input via CDP");
  const context = await openTransform(page, "dev-e2e-touch-cancel-rotate");
  const { panel, input, x, y } = context;

  // Two fingers keep their distance and rotate around the same center.
  await touch(input, "touchStart", [
    { x: x - 50, y, id: 1 },
    { x: x + 50, y, id: 2 },
  ]);
  await touch(input, "touchMove", [
    { x, y: y - 50, id: 1 },
    { x, y: y + 50, id: 2 },
  ]);
  await expect(panel.locator("output")).toHaveText("100% · 90°");

  // The third finger resets the angle preview and blocks any further move.
  await touch(input, "touchStart", [
    { x, y: y - 50, id: 1 },
    { x, y: y + 50, id: 2 },
    { x: x + 140, y, id: 3 },
  ]);
  await expect(panel.locator("output")).toHaveText("100% · 0°");
  await touch(input, "touchMove", [
    { x: x - 70, y: y - 70, id: 1 },
    { x: x + 70, y: y + 70, id: 2 },
    { x: x + 180, y: y + 20, id: 3 },
  ]);
  await expect(panel.locator("output")).toHaveText("100% · 0°");
  await touch(input, "touchEnd", []);
  await expect(panel).toBeVisible();
  await expectCancelledPreviewIntact(page, context);
  await closePanelAndCheckHistory(page, context);
});
