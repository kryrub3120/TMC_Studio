import { expect, test } from './fixtures';

test('a sent bug report thanks the coach, a failed one keeps the text', async ({ page }) => {
  let status = 502;
  const sent: Array<Record<string, string>> = [];
  await page.route('**/api/report-bug', async (route) => {
    sent.push(route.request().postDataJSON());
    await route.fulfill({ status, json: status === 200 ? { ok: true } : { error: 'Could not send report' } });
  });
  await page.addInitScript(() => localStorage.setItem('tmc-language', 'pl'));
  await page.goto('/pl/report-bug/');
  const form = page.getByTestId('bug-report-form');
  await form.locator('[name=title]').fill('Tytuł zgłoszenia');
  await form.locator('[name=description]').fill('Opis dłuższy niż piętnaście znaków.');
  await form.locator('button').click();
  await expect(form.getByRole('alert')).toBeVisible();
  await expect(form.locator('[name=title]')).toHaveValue('Tytuł zgłoszenia');

  status = 200;
  await form.locator('button').click();
  await expect(page.getByRole('heading', { name: 'Dziękujemy za zgłoszenie' })).toBeVisible();
  await expect(form).toHaveCount(0);
  expect(sent).toHaveLength(2);
  expect(sent[1].title).toBe('Tytuł zgłoszenia');
});
