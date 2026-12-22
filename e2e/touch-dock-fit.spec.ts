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
  a.x < b.x + b.width && b.x < a.x + a.width && a.y < b.y + b.height && b.y < a.y + a.height;
const bounds = async (loc: Locator): Promise<Box[]> =>
  Promise.all((await loc.all()).map(async (el) => (await el.boundingBox())!));
const group = async (loc: Locator) => [
  ...(await bounds(loc)),
  ...(await bounds(loc.locator("button"))),
];

for (const size of sizes) {
  test(`Focus dock fits iPad ${size.width}x${size.height} in Spanish`, async ({ page }) => {
    await page.setViewportSize(size.width < 700 ? { width: 834, height: 1194 } : size);
    await useCloudUser(page, `dev-e2e-dock-${size.width}x${size.height}`);
    await page.goto("/board?lang=es");
    await expect(page.locator("html")).toHaveAttribute("lang", "es");
    await expect(boardViewport(page)).toBeVisible();
    const dock = page.getByTestId("focus-dock");
    const zoom = page.getByTestId("focus-zoom");
    const motion = page.getByTestId("focus-motion");
    const open = page.getByTestId("focus-open");
    await expect(dock).toBeVisible();
    await expect(zoom).toBeVisible();
    if (size.width < 700) await page.setViewportSize(size);
    await expect(open).toBeVisible();
    await expect(open).toBeEnabled();
    await expect(open).toContainText("Plantilla · Formaciones");
    await open.tap();
    const dialog = page.getByRole("dialog", { name: "Plantilla · Formaciones" });
    await expect(dialog).toBeVisible();
    await dialog.getByRole("button", { name: "Cerrar" }).tap();
    await expect(dialog).toBeHidden();
    await nextFrame(page);
    const buttons = await bounds(dock.locator("button"));
    expect(buttons.length).toBeGreaterThan(1);
    for (const [i, a] of buttons.entries())
      for (const b of buttons.slice(i + 1)) expect(overlaps(a, b)).toBe(false);
    const groups = [await group(dock), await group(zoom)];
    if (await motion.isVisible()) groups.push(await group(motion));
    for (const [i, a] of groups.entries())
      for (const b of groups.slice(i + 1))
        for (const p of a) for (const q of b) expect(overlaps(p, q)).toBe(false);
    const viewport = page.viewportSize()!;
    for (const b of groups.flat()) {
      expect(b.x).toBeGreaterThanOrEqual(0);
      expect(b.y).toBeGreaterThanOrEqual(0);
      expect(b.x + b.width).toBeLessThanOrEqual(viewport.width);
      expect(b.y + b.height).toBeLessThanOrEqual(viewport.height);
    }
  });
}
