import { expect, test } from '@playwright/test';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';

const store = 'https://tacticsmadeclear.store';
const endpoint = 'https://tmcstudio.app/.netlify/functions/confirm-subscription';
const dist = join(process.cwd(), 'apps/store/dist');

for (const [lang, label, status, message, list] of [
  ['pl', 'Potwierdź zapis', 200, 'Zapis potwierdzony. Napiszemy w dniu premiery.', undefined],
  ['en', 'Confirm subscription', 400, 'This link is invalid or expired.', 'ebook_throwin'],
  ['es', 'Confirmar suscripción', 200, 'Suscripción confirmada. Te escribiremos el día del lanzamiento.', 'ebook_defence'],
] as const) {
  test(`e-book – potwierdzenie dopiero po kliknięciu (${lang})`, async ({ page }, { project }) => {
    test.skip(project.name !== 'store');
    const path = `/${lang}/ebook/confirm`;
    const token = 'a'.repeat(43);
    const calls: string[] = [];
    expect(readFileSync(join(dist, '_redirects'), 'utf8')).toContain(`${path} ${path}.html 200`);
    await page.route('**/*', route => {
      const request = route.request();
      const url = new URL(request.url());
      if (request.url() === endpoint) {
        calls.push(request.method() + ' ' + request.postData());
        return route.fulfill({ status, body: message, headers: { 'Access-Control-Allow-Origin': store } });
      }
      if (url.origin !== store) return route.abort();
      return route.fulfill({ path: join(dist, url.pathname === path ? path + '.html' : url.pathname) });
    });
    await page.goto(store + path + '?token=' + token + (list ? `&list=${list}` : ''));
    await expect(page.locator('meta[name=robots]')).toHaveAttribute('content', 'noindex,nofollow');
    const button = page.getByRole('button', { name: label });
    await expect(button).toBeVisible();
    expect(calls).toEqual([]);
    await button.click();
    await expect(page.getByRole('status')).toHaveText(message);
    await expect(button).toHaveCount(0);
    expect(calls).toEqual([`POST token=${token}&lang=${lang}&list=${list ?? 'ebook_rondo_50'}`]);
    await expect(page).toHaveURL(store + path);
  });
}
