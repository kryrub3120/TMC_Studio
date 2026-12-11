import { randomUUID } from 'node:crypto';
import { expect, test, type APIRequestContext } from '@playwright/test';

const mailboxUrl = process.env.E2E_MAILBOX_URL ?? 'http://127.0.0.1:54324';
const supabaseOrigin = new URL(process.env.VITE_SUPABASE_URL!).origin;

async function readEmail(request: APIRequestContext, email: string): Promise<string> {
  const mailpit = await request.get(`${mailboxUrl}/api/v1/search`, { params: { query: `to:${email}` } });
  if (mailpit.ok()) {
    const { messages } = await mailpit.json();
    const id = messages?.[0]?.ID;
    if (!id) return '';
    const message = await request.get(`${mailboxUrl}/api/v1/message/${id}`);
    const { HTML, Text } = await message.json();
    return HTML || Text || '';
  }

  const inbox = `${mailboxUrl}/api/v1/mailbox/${email.split('@')[0]}`;
  const result = await request.get(inbox);
  if (!result.ok()) return '';
  const [last] = (await result.json()).slice(-1);
  if (!last) return '';
  const message = await request.get(`${inbox}/${last.id}`);
  const { body } = await message.json();
  return body.html ?? body.text ?? '';
}

function verifyLink(message: string) {
  const links = message.replaceAll('&amp;', '&').match(/https?:\/\/[^\s"<>]+/g) ?? [];
  return links.find((href) => {
    const url = new URL(href);
    return url.origin === supabaseOrigin && url.pathname === '/auth/v1/verify';
  });
}

for (const next of ['/pl/premium/?source=email#plans', 'https://zla-strona.com']) {
  test(`email sign-in returns safely from next=${next}`, async ({ page, request }, worker) => {
    const email = `site-auth-${randomUUID()}@example.com`;
    const returnTo = worker.project.name === 'store' && next.startsWith('/') ? '/pl/account#billing' : next;
    await page.goto(`/pl/login?next=${encodeURIComponent(returnTo)}`);
    await page.getByLabel('Adres e-mail').fill(email);
    await page.getByRole('button', { name: 'Wyślij link do logowania' }).click();
    await expect(page.getByRole('status')).toContainText('Sprawdź skrzynkę');

    let link: string | undefined;
    await expect.poll(async () => {
      link = verifyLink(await readEmail(request, email));
      return link;
    }, { timeout: 20_000 }).toBeTruthy();
    await page.goto(link!);

    const destination = returnTo.startsWith('/') ? returnTo : '/pl/account';
    await expect(page).toHaveURL((url) => url.pathname + url.search + url.hash === destination);
    const account = page.locator('header').getByRole('link', { name: 'Moje konto', exact: true });
    await expect(account).toBeVisible();
    await page.reload();
    await expect(account).toBeVisible();

    if (worker.project.name === 'store' && returnTo.startsWith('/')) {
      await page.getByRole('link', { name: 'Dane i prywatność' }).click();
      let deleteRequests = 0;
      await page.route('https://tmcstudio.app/.netlify/functions/delete-account', async (route) => {
        deleteRequests += 1;
        expect(route.request().headers().authorization).toMatch(/^Bearer /);
        expect(route.request().postDataJSON()).toEqual({ confirm: 'DELETE' });
        await route.fulfill({ json: { deleted: true } });
      });
      const open = page.getByRole('button', { name: 'Usuń moje konto' });
      await open.click();
      const confirmation = page.getByRole('dialog');
      await confirmation.getByRole('button', { name: 'Anuluj' }).click();
      await expect(confirmation).toBeHidden();
      expect(deleteRequests).toBe(0);
      await open.click();
      await confirmation.getByRole('button', { name: 'Usuń konto na stałe' }).click();
      await expect(page).toHaveURL((url) => url.pathname === '/pl/');
      expect(deleteRequests).toBe(1);
    }
  });
}

test('the pricing trial leads guests back to the same localized pricing page', async ({ page }, worker) => {
  test.skip(worker.project.name === 'store', 'The store has a separate Pass page.');
  await page.goto('/pl/premium/');
  const trial = page.getByRole('link', { name: 'Wypróbuj 7 dni za darmo', exact: true }).first();
  await trial.click();
  await expect(page).toHaveURL((url) => url.pathname === '/pl/login' && url.searchParams.get('next') === '/pl/premium/');
});
