import { test } from '@playwright/test';

// Preview branch only (never merged): says which changes the live site really serves.
const MARKERS: Record<string, string> = {
  '344 squad': 'squad-strip', '342 plan': 'plan-copy-board', '350 pro': 'show-check-again',
  '340 view': 'view-strip', '341 account': 'topbar-user-button', '346 help': 'focus-help-panel',
  '362 name': 'max-sm:top-[93px]', '351 share': 'topbar-share', '365 radial': 'radial', '364 dock': 'board-dock',
};

test('what is live', async ({ page, request }) => {
  test.setTimeout(120_000);
  const code = new Set<string>();
  page.on('response', async (response) => {
    if (/\/assets\/.*\.js/.test(response.url())) code.add(response.url());
  });
  const answer = await page.goto('/board?lang=pl');
  console.log('PROBE headers', JSON.stringify(Object.fromEntries(Object.entries(answer!.headers()).filter(([k]) => /cache|age|etag|date|nf-/.test(k)))));
  await page.waitForTimeout(6000);
  let all = '';
  for (const url of [...code]) all += await (await request.get(url)).text();
  // Chunks loaded later are named inside the first ones.
  const base = new URL(page.url()).origin;
  for (const name of new Set(all.match(/assets\/[\w.-]+\.js/g) ?? [])) {
    if (!code.has(`${base}/${name}`)) all += await (await request.get(`${base}/${name}`)).text();
  }
  for (const [label, text] of Object.entries(MARKERS)) console.log('PROBE', label, all.includes(text));
  console.log('PROBE workers', await page.evaluate(async () => (await navigator.serviceWorker?.getRegistrations())?.length));
  console.log('PROBE testids', await page.evaluate(() => [...document.querySelectorAll('header [data-testid], footer')].map((e) => e.getAttribute('data-testid') ?? e.textContent).join(' | ')));
  await page.setViewportSize({ width: 1440, height: 900 });
  if (await page.getByTestId('topbar-help').isVisible()) {
    await page.getByTestId('topbar-help').click();
    await page.waitForTimeout(1500);
    console.log('PROBE help', (await page.locator('body').innerText()).replace(/\s+/g, ' ').slice(0, 1200));
  } else console.log('PROBE no help button');
});
