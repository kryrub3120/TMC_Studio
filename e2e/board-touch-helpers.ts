import type { CDPSession, Page } from "@playwright/test";
import { boardViewport } from "./cloud-board";

const CANVAS_WIDTH = 1130;
const CANVAS_HEIGHT = 760;
const MAX_FIT_UPSCALE = 2.8;

export async function nextFrame(page: Page) {
  await page.evaluate(
    () =>
      new Promise<void>((resolve) =>
        requestAnimationFrame(() => requestAnimationFrame(() => resolve())),
      ),
  );
}

export async function boardScale(page: Page): Promise<number> {
  return boardViewport(page).evaluate(
    (element, size) => {
      const board = element as HTMLElement;
      const turned = Number(board.dataset.viewTurn) !== 0;
      const canvasWidth = turned ? size.canvasHeight : size.canvasWidth;
      const canvasHeight = turned ? size.canvasWidth : size.canvasHeight;
      const maxFitUpscale = size.maxFitUpscale;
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
    { canvasWidth: CANVAS_WIDTH, canvasHeight: CANVAS_HEIGHT, maxFitUpscale: MAX_FIT_UPSCALE },
  );
}

export async function boardOrigin(page: Page) {
  return boardViewport(page).evaluate((board) => {
    const rect = board.querySelector(".konvajs-content")!.getBoundingClientRect();
    return {
      x: rect.left + Number(board.dataset.panX),
      y: rect.top + Number(board.dataset.panY),
    };
  });
}

/** Where a place of the board is on screen, also when the pitch is turned (see utils/boardView). */
export async function viewPoint(page: Page, world: { x: number; y: number }) {
  const scale = await boardScale(page);
  const origin = await boardOrigin(page);
  const turn = Number(await boardViewport(page).getAttribute("data-view-turn"));
  const seen = turn === 90 ? { x: CANVAS_HEIGHT - world.y, y: world.x }
    : turn === -90 ? { x: world.y, y: CANVAS_WIDTH - world.x }
    : world;
  return { x: origin.x + seen.x * scale, y: origin.y + seen.y * scale };
}

/** Drag one finger from `from` to `from + (dx, dy)`, mirroring a finger path. */
export async function fingerDrag(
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

/** Waits as a person does before touching what has just opened: sooner is taken for a slip. */
export const settled = (page: Page) => page.waitForTimeout(400);

/** The panel on the right opens only by its own handle. */
export const openInspector = async (page: Page) => {
  await page.getByRole('button', { name: /Otwórz panel inspektora|Open inspector panel/ }).click();
  // The keys that follow are for the board, not for the handle.
  await page.evaluate(() => (document.activeElement as HTMLElement | null)?.blur());
};

/** A tablet's Focus hides the left menu: step out, do the work in one of its panels and come back. */
export async function fromRail(page: Page, panel: 'squad' | 'formations', work: () => Promise<void>) {
  const focused = await page.getByTestId('focus-menu').isVisible();
  if (focused) await page.getByTestId('focus-menu').tap();
  await page.getByTestId(`rail-${panel}`).tap();
  await work();
  await page.getByTestId('strip-close').tap();
  if (focused) await page.getByTestId('touch-enter-focus').tap();
}
