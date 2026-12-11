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
  test(`email sign-in returns safely from next=${next}`, async ({ page, request }) => {
    const email = `site-auth-${randomUUID()}@example.com`;
    await page.goto(`/pl/login?next=${encodeURIComponent(next)}`);
    await page.getByLabel('Adres e-mail').fill(email);
    await page.getByRole('button', { name: 'Wyślij link do logowania' }).click();
    await expect(page.getByRole('status')).toContainText('Sprawdź skrzynkę');

    let link: string | undefined;
    await expect.poll(async () => {
      link = verifyLink(await readEmail(request, email));
      return link;
    }, { timeout: 20_000 }).toBeTruthy();
    await page.goto(link!);

    const destination = next.startsWith('/') ? next : '/pl/account';
    await expect(page).toHaveURL((url) => url.pathname + url.search + url.hash === destination);
    const account = page.locator('header').getByRole('link', { name: 'Moje konto', exact: true });
    await expect(account).toBeVisible();
    await page.reload();
    await expect(account).toBeVisible();
  });
}

test('the pricing trial leads guests back to the same localized pricing page', async ({ page }) => {
  await page.goto('/pl/premium/');
  const trial = page.getByRole('link', { name: 'Wypróbuj 7 dni za darmo', exact: true }).first();
  await trial.click();
  await expect(page).toHaveURL((url) => url.pathname === '/pl/login' && url.searchParams.get('next') === '/pl/premium/');
});
