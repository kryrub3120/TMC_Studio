import { expect, test } from '@playwright/test';

// AV-10: na telefonie baner zgody nie może zasłaniać więcej niż ćwierć ekranu.
test('cookie banner takes under a fifth of a 390 px phone screen', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.addInitScript(() => localStorage.removeItem('tmc-cookie-consent'));
  await page.goto('/pl');
  const banner = page.getByRole('region', { name: 'Zgoda na cookies' });
  await expect(banner).toBeVisible();
  const box = await banner.boundingBox();
  expect(box).not.toBeNull();
  // Przed AV-10: 183 px (22%), po: ok. 131 px. Próg 18% łapie powrót do starego układu.
  expect(box!.height).toBeLessThanOrEqual(844 * 0.18);
});
