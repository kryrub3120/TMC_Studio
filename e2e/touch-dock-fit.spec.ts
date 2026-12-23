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
    if (size.width < 768) {
      // A phone keeps one button and the sheet.
      await expect(open).toContainText("Plantilla · Formaciones");
      await open.tap();
      const dialog = page.getByRole("dialog", { name: "Plantilla · Formaciones" });
      await expect(dialog).toBeVisible();
      await dialog.getByRole("button", { name: "Cerrar" }).tap();
      await expect(dialog).toBeHidden();
    } else {
      await expect(open).toContainText("Plantilla");
      for (const [button, mode] of [[open, "squad"], [page.getByTestId("focus-open-formations"), "forms"]] as const) {
        await button.tap();
        const strip = page.getByTestId("squad-strip");
        await expect(strip).toHaveAttribute("data-mode", mode);
        const close = strip.getByTestId("strip-close");
        const box = (await close.boundingBox())!;
        expect(box.x + box.width).toBeLessThanOrEqual(size.width);
        await close.tap();
        await expect(strip).toBeHidden();
      }
    }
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

for (const lang of ["pl", "en", "es"]) {
  test(`Focus keeps its bar in one row on a lying iPad (${lang})`, async ({ page }) => {
    await page.setViewportSize({ width: 1180, height: 820 });
    await useCloudUser(page, `dev-e2e-dock-row-${lang}`);
    await page.goto(`/board?lang=${lang}`);
    await expect(page.locator("html")).toHaveAttribute("lang", lang);
    const bars = ["focus-dock", "focus-motion", "focus-effects", "focus-zoom"].map((id) => page.getByTestId(id));
    /** Middles of the buttons of all groups; one row has one height. */
    const rows = async () => {
      const boxes = (await Promise.all(bars.map((bar) => bounds(bar.locator("button"))))).flat();
      return new Set(boxes.map((b) => Math.round((b.y + b.height / 2) / 10))).size;
    };
    await expect(page.getByTestId("focus-zoom")).toBeVisible();
    // Three moves: the list of steps is as wide as it gets.
    for (const steps of ["2", "3"]) {
      await page.getByTestId("motion-add").tap();
      await expect(boardViewport(page)).toHaveAttribute("data-step-count", steps);
    }
    for (const width of [1112, 1133, 1180, 1194, 1366]) {
      await page.setViewportSize({ width, height: 834 });
      await nextFrame(page);
      expect(await rows()).toBe(1);
    }
  });
}
