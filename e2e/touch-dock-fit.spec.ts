import { test, expect, type Locator } from "@playwright/test";
import { nextFrame } from "./board-touch-helpers";
import { boardViewport, useCloudUser } from "./cloud-board";

test.use({ hasTouch: true });

type Box = { x: number; y: number; width: number; height: number };
const sizes = [
  { width: 1180, height: 820 },
  { width: 1101, height: 768 },
  { width: 320, height: 650 },
  { width: 1194, height: 834 },
  { width: 834, height: 1194 },
  { width: 1024, height: 768 },
];
const overlaps = (a: Box, b: Box) =>
  a.x < b.x + b.width - 0.5 && b.x < a.x + a.width - 0.5 && a.y < b.y + b.height - 0.5 && b.y < a.y + a.height - 0.5;
const bounds = async (loc: Locator): Promise<Box[]> =>
  Promise.all((await loc.filter({ visible: true }).all()).map(async (el) => (await el.boundingBox())!));

// On a tablet Focus keeps the bar of the editor under the pitch; a phone keeps Focus's own dock.
for (const size of sizes) {
  test(`Focus bar fits ${size.width}x${size.height} in Spanish`, async ({ page }) => {
    await page.setViewportSize(size.width < 700 ? { width: 834, height: 1194 } : size);
    await useCloudUser(page, `dev-e2e-dock-${size.width}x${size.height}`);
    await page.goto("/board?lang=es");
    await expect(page.locator("html")).toHaveAttribute("lang", "es");
    await expect(boardViewport(page)).toBeVisible();
    await expect(page.getByTestId("focus-motion")).toBeVisible();
    if (size.width < 700) await page.setViewportSize(size);
    if (size.width < 768) {
      // A phone keeps one button and the sheet.
      const open = page.getByTestId("focus-open");
      await expect(open).toContainText("Plantilla · Formaciones");
      await open.tap();
      const dialog = page.getByRole("dialog", { name: "Plantilla · Formaciones" });
      await expect(dialog).toBeVisible();
      await dialog.getByRole("button", { name: "Cerrar" }).tap();
      await expect(dialog).toBeHidden();
    } else {
      await expect(page.getByTestId("bar-zoom")).toBeVisible();
    }
    await nextFrame(page);
    const viewport = page.viewportSize()!;
    const buttons = await bounds(page.locator(".coach-bottom .coach-group button"));
    expect(buttons.length).toBeGreaterThan(5);
    for (const [i, a] of buttons.entries()) {
      expect(a.x).toBeGreaterThanOrEqual(0);
      expect(a.y).toBeGreaterThanOrEqual(0);
      expect(a.x + a.width).toBeLessThanOrEqual(viewport.width);
      expect(a.y + a.height).toBeLessThanOrEqual(viewport.height);
      for (const b of buttons.slice(i + 1)) expect(overlaps(a, b)).toBe(false);
    }
  });
}

for (const lang of ["pl", "en", "es"]) {
  test(`Focus keeps its bar in one row on a lying iPad (${lang})`, async ({ page }) => {
    await page.setViewportSize({ width: 1180, height: 820 });
    await useCloudUser(page, `dev-e2e-dock-row-${lang}`);
    await page.goto(`/board?lang=${lang}`);
    await expect(page.locator("html")).toHaveAttribute("lang", lang);
    /** Middles of the buttons of all groups; one row has one height. */
    const rows = async () => new Set((await bounds(page.locator(".coach-bottom .coach-group button")))
      .map((b) => Math.round((b.y + b.height / 2) / 10))).size;
    await expect(page.getByTestId("bar-zoom")).toBeVisible();
    // Three moves: the list of steps is as wide as it gets.
    for (const steps of ["2", "3"]) {
      await page.getByTestId("motion-add").tap();
      await expect(boardViewport(page)).toHaveAttribute("data-step-count", steps);
    }
    for (const width of [1112, 1133, 1180, 1194, 1280]) {
      await page.setViewportSize({ width, height: 834 });
      await nextFrame(page);
      expect(await rows()).toBe(1);
    }
  });
}
