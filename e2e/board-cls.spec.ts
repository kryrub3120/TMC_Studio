import { expect, test } from '@playwright/test';

for (const width of [390, 1440]) {
  test(`first visit to /board stays below 0.1 CLS at ${width}px`, async ({ page }) => {
    await page.setViewportSize({ width, height: 844 });
    await page.addInitScript(() => {
      let maximum = 0;
      let sum = 0;
      let start = 0;
      let last = 0;
      const observer = new PerformanceObserver((list) => {
        for (const entry of list.getEntries()) {
          const shift = entry as PerformanceEntry & { hadRecentInput: boolean; value: number };
          if (shift.hadRecentInput) continue;
          if (shift.startTime - last >= 1000 || shift.startTime - start >= 5000) {
            start = shift.startTime;
            sum = 0;
          }
          last = shift.startTime;
          sum += shift.value;
          maximum = Math.max(maximum, sum);
        }
      });
      observer.observe({ type: 'layout-shift', buffered: true });
      Object.assign(window, { readBoardCLS: () => maximum });
    });

    await page.goto('/board');
    await expect(page.locator('[role="dialog"]:has(.tour-card)')).toBeVisible();
    await expect(page.locator('[data-tour="players-menu"]')).toBeVisible();
    await page.evaluate(() => document.fonts.ready.then(() => undefined));
    // Include the tour's delayed measurements and a full quiet window.
    await page.waitForTimeout(1600);
    const cls = await page.evaluate(() =>
      (window as Window & { readBoardCLS: () => number }).readBoardCLS()
    );
    expect(cls).toBeLessThan(0.1);
  });
}
