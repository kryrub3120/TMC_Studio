import { test, expect } from "@playwright/test";
import { boardOrigin, boardScale, nextFrame } from "./board-touch-helpers";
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
    const anchor = async () => {
      const scale = await boardScale(page);
      const origin = await boardOrigin(page);
      return { x: origin.x + item.x * scale, y: origin.y + item.y * scale, scale };
    };
    const point = await anchor();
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
        const { x, y, scale } = await anchor();
        const box = (await trash.boundingBox())!;
        const zoom = (await page.getByTestId("focus-zoom").boundingBox())!;
        const width = item.width * scale, height = item.height * scale;
        const dx = Math.abs(box.x + box.width / 2 - x - (item.type === "zone" ? width / 2 : 0));
        const dy = box.y + box.height / 2 - y - (item.type === "zone" ? height / 2 : 0);
        expect(dx > width / 2 + 26 || dy > height / 2 + 26).toBe(true);
        expect(Math.hypot(Math.max(0, dx - width / 2), Math.max(0, Math.abs(dy) - height / 2))).toBeLessThan(110);
        expect(box.x + box.width <= zoom.x || box.y + box.height <= zoom.y).toBe(true);
      }).toPass({ timeout: 2500 });
    }
    await trash.tap();
    await expect(board).toHaveAttribute("data-element-count", "0");
    await expect(trash).toHaveCount(0);
  });
}
