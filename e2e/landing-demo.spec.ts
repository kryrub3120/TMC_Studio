import { expect, test } from '@playwright/test';

const pitch = '[data-testid="hero-demo-pitch"]';

test.describe('landing 4-3-3 demo (S2)', () => {
  test('stays still until asked, steps manually and plays on demand', async ({ page }) => {
    await page.clock.install();
    await page.goto('/pl/');
    const demo = page.locator(pitch);
    await expect(demo).toHaveAttribute('data-step', '0');

    // No autoplay: time passes, the phase does not change.
    await page.clock.runFor(10_000);
    await expect(demo).toHaveAttribute('data-step', '0');

    const steps = page.getByRole('group', { name: 'Fazy akcji' });
    await steps.getByRole('button', { name: 'Krok 3' }).click();
    await expect(demo).toHaveAttribute('data-step', '2');
    await expect(steps.getByRole('button', { name: 'Krok 3' })).toHaveAttribute('aria-pressed', 'true');
    await expect(page.getByText('Wejście w pole karne')).toBeVisible();

    const play = page.getByRole('button', { name: 'Odtwórz' });
    await play.click();
    const pause = page.getByRole('button', { name: 'Pauza' });
    await expect(pause).toHaveAttribute('aria-pressed', 'true');
    await page.clock.runFor(2_700);
    await expect(demo).toHaveAttribute('data-step', '0');
    await page.clock.runFor(2_600);
    await expect(demo).toHaveAttribute('data-step', '1');

    await pause.click();
    await page.clock.runFor(10_000);
    await expect(demo).toHaveAttribute('data-step', '1');

    // Choosing a phase while playing stops playback.
    await page.getByRole('button', { name: 'Odtwórz' }).click();
    await steps.getByRole('button', { name: 'Krok 1' }).click();
    await expect(page.getByRole('button', { name: 'Odtwórz' })).toHaveAttribute('aria-pressed', 'false');
    await page.clock.runFor(10_000);
    await expect(demo).toHaveAttribute('data-step', '0');
  });

  test('watching the demo loads no editor and creates no project', async ({ page }) => {
    const scripts: string[] = [];
    page.on('request', (request) => {
      if (request.resourceType() === 'script') scripts.push(new URL(request.url()).pathname);
    });
    await page.goto('/');
    await page.waitForLoadState('networkidle');
    const before = [...scripts];

    await page.getByRole('button', { name: 'Step 2' }).click();
    await page.getByRole('button', { name: 'Play' }).click();
    await page.waitForTimeout(3_000);
    await page.getByRole('button', { name: 'Pause' }).click();
    await page.waitForLoadState('networkidle');

    expect(scripts).toEqual(before);
    await expect(page).toHaveURL(/\/$/);
    await expect(page.locator('canvas')).toHaveCount(0);
    const keys = await page.evaluate(() => Object.keys(window.localStorage));
    expect(keys.filter((key) => /project|document|board/i.test(key))).toEqual([]);
  });

  test('reduced motion: phases change without the fade', async ({ page }) => {
    await page.emulateMedia({ reducedMotion: 'reduce' });
    await page.goto('/es/');
    await page.getByRole('button', { name: 'Paso 2' }).click();
    const phase = page.locator(`${pitch} .tmc-demo-fade`);
    await expect(phase).toHaveCSS('animation-name', 'none');
    await expect(page.getByText('Salida desde el portero')).toBeVisible();
  });
});
