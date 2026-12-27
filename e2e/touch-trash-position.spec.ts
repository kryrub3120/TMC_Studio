import { test, expect } from "@playwright/test";
import { boardScale, nextFrame, viewPoint } from "./board-touch-helpers";
import { clearBoard, useCloudUser, openBoard, boardViewport } from "./cloud-board";

test.use({ hasTouch: true, viewport: { width: 1194, height: 834 } });

for (const item of [
  { type: "zone", x: 970, y: 600, width: 120, height: 80 },
  { type: "goal", x: 1040, y: 640, width: 110, height: 44 },
]) {
  test(`focus trash stays near a new ${item.type} after rotation and clears zoom controls`, async ({ page }) => {
    await useCloudUser(page, "dev-e2e-trash-" + item.type);
    await openBoard(page);
    await clearBoard(page);
    await page.getByTestId("touch-enter-focus").tap();
    const board = boardViewport(page);
    await expect(board).toHaveAttribute("data-view-locked", "true");
    await nextFrame(page);
    // The middle of the item and its size on screen; an upright screen shows the pitch turned.
    const half = item.type === "zone" ? { x: item.width / 2, y: item.height / 2 } : { x: 0, y: 0 };
    const anchor = async () => {
      const scale = await boardScale(page);
      const turned = (await board.getAttribute("data-view-turn")) !== "0";
      return {
        ...await viewPoint(page, { x: item.x + half.x, y: item.y + half.y }),
        width: (turned ? item.height : item.width) * scale,
        height: (turned ? item.width : item.height) * scale,
      };
    };
    const point = await viewPoint(page, item);
    await page.touchscreen.tap(point.x, point.y);
    await page.touchscreen.tap(point.x, point.y);
    if (item.type === "zone") {
      await page.getByTestId("touch-zones").tap();
      await page.getByTestId("touch-zone").tap();
    } else {
      await page.getByTestId("touch-equipment").tap();
      await page.getByTestId("touch-equipment-goal").tap();
    }
    const trash = page.getByTestId("touch-delete");
    for (const portrait of [false, true]) {
      if (portrait) await page.setViewportSize({ width: 834, height: 1194 });
      await nextFrame(page);
      await expect(trash).toBeInViewport({ ratio: 1 });
      await expect(async () => {
        const { x, y, width, height } = await anchor();
        const box = (await trash.boundingBox())!;
        const zoom = (await page.getByTestId("bar-zoom").boundingBox())!;
        const dx = Math.abs(box.x + box.width / 2 - x);
        const dy = box.y + box.height / 2 - y;
        expect(dx > width / 2 + 26 || dy > height / 2 + 26).toBe(true);
        // "Copy" stands between the item and the trash: it is the pair that has to stay near.
        const pair = await trash.evaluate((node) => node.closest('.absolute[data-touch-layer]')!.getBoundingClientRect().toJSON() as DOMRect);
        const gapX = Math.max(0, pair.x - (x + width / 2), x - width / 2 - (pair.x + pair.width));
        const gapY = Math.max(0, pair.y - (y + height / 2), y - height / 2 - (pair.y + pair.height));
        expect(Math.hypot(gapX, gapY)).toBeLessThan(110);
        expect(box.x + box.width <= zoom.x || box.y + box.height <= zoom.y).toBe(true);
      }).toPass({ timeout: 2500 });
    }
    await trash.tap();
    await expect(board).toHaveAttribute("data-element-count", "0");
    await expect(trash).toHaveCount(0);
  });
}
