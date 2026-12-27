// node docs/handoff/makiety/sesja/zrzuty.mjs <folder>; wymaga aplikacji: apps/web, vite --port 3111
import { createRequire } from 'node:module';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
const { chromium } = createRequire(import.meta.url)('playwright');
const root = fileURLToPath(new URL('../../../../', import.meta.url));
const here = fileURLToPath(new URL('.', import.meta.url));
const out = process.argv[2] ?? '/tmp/s';
const only = process.argv[3];
const M = await import('./makieta.mjs');
const css = readFileSync(here + 'sesja.css', 'utf8');
const URL0 = 'http://localhost:3111';
const user = 'dev-makieta-sesja';

/** Runs in the page: four made-up drills and a session with them, in the dev cloud. */
async function seed({ root, user }) {
  const c = await import(`${location.origin}/@fs${root}packages/core/dist/index.js`);
  const P = (team, n, x, y, extra = {}) => c.createPlayer({ position: { x, y }, team, number: n, ...extra });
  const A = (t, x, y, x2, y2) => ({ ...c.createArrow({ x, y }, t), startPoint: { x, y }, endPoint: { x: x2, y: y2 } });
  const Z = (x, y, w, h, fill) => ({ ...c.createZone({ x, y }, 'rect'), width: w, height: h, ...(fill ? { fillColor: fill } : {}) });
  const boards = [
    ['Rozgrzewka z piłką', 12, 'Dwa kontakty, zmiana kierunku po podaniu.', [Z(300, 190, 450, 300, '#ffd60a'), ...[[330, 220], [720, 220], [720, 460], [330, 460], [525, 220], [525, 460]].map(([x, y], i) => P('home', i + 2, x, y)), c.createBall({ x: 360, y: 240 }), A('pass', 350, 230, 500, 230), A('run', 545, 230, 690, 400), A('pass', 700, 460, 550, 460)]],
    ['Rondo 5v2', 14, '', [Z(375, 190, 300, 300, '#2ee6a6'), ...[[525, 190], [675, 300], [610, 480], [440, 480], [375, 300]].map(([x, y], i) => P('home', i + 4, x, y)), P('away', 6, 490, 320), P('away', 8, 570, 370), c.createBall({ x: 545, y: 215 }), A('pass', 540, 205, 655, 290), A('run', 570, 360, 630, 320)]],
    ['Gra 4v4+3 w dwóch strefach', 16, 'Po odbiorze szukamy podania do drugiej strefy.', [Z(210, 150, 310, 380, '#4f7df3'), Z(530, 150, 310, 380, '#ffd60a'), ...[[260, 200], [470, 210], [270, 480], [460, 470]].map(([x, y], i) => P('home', i + 2, x, y)), ...[[340, 280], [420, 330], [330, 400], [620, 340]].map(([x, y], i) => P('away', i + 5, x, y)), P('home', 9, 700, 220, { color: '#8b5cf6' }), P('home', 10, 780, 340, { color: '#8b5cf6' }), P('home', 11, 690, 470, { color: '#8b5cf6' }), c.createBall({ x: 485, y: 235 }), A('pass', 490, 220, 680, 220), A('run', 440, 330, 600, 260), A('run', 470, 460, 610, 430)]],
    ['Atak z bocznego sektora', 14, '', [Z(700, 60, 330, 170, '#ff572c'), P('home', 7, 800, 120), P('home', 2, 660, 150), P('home', 9, 860, 330), P('home', 10, 760, 400), P('home', 11, 850, 500), P('away', 3, 860, 170), P('away', 4, 910, 300), P('away', 5, 910, 400), P('away', 1, 1010, 340, { isGoalkeeper: true }), c.createBall({ x: 820, y: 140 }), A('run', 680, 130, 900, 80), A('pass', 830, 110, 900, 90), A('run', 860, 350, 960, 310), A('run', 850, 490, 960, 390)]],
  ];
  const now = new Date().toISOString();
  const project = (id, name, document) => ({ id, user_id: user, name, description: null, document, thumbnail_url: null, is_public: false, is_template: false, version: 1, created_at: now, updated_at: now, folder_id: null, tags: [], is_favorite: false, is_pinned: false, position: 0 });
  const doc = (name, elements) => { const d = c.createDocument(name); d.steps[0].elements = elements; return d; };
  const made = boards.map(([name, min, , els], i) => project(`cw-${i + 1}`, name, { ...doc(name, els), projectType: 'exercise', exerciseDetails: { ...c.DEFAULT_EXERCISE_DETAILS, durationMinutes: min, ...(i === 2 ? { sourceDrillCode: 'R-000' } : {}) } }));
  const d = new Date(); const date = [d.getFullYear(), d.getMonth() + 1, d.getDate()].map((n) => String(n).padStart(2, '0')).join('-');
  const exercises = made.map((p, i) => ({ id: `i${i}`, projectId: p.id, name: p.name, durationMinutes: boards[i][1], notes: boards[i][2], previewDocument: p.document }));
  const plan = project('sesja', 'Trening', { ...c.createDocument('Trening'), projectType: 'session', sessionPlanDetails: { ...c.DEFAULT_SESSION_PLAN_DETAILS, date, startTime: '18:00', exercises } });
  localStorage.setItem(`tmc-studio-dev-cloud-projects-${user}`, JSON.stringify([...made, plan]));
  return made.map((p, i) => ({ name: p.name, min: boards[i][1], note: boards[i][2], }));
}
const pictures = [];
const settle = (page) => page.waitForTimeout(900);
async function open(browser, viewport, touch, theme = 'dark') {
  const ctx = await browser.newContext({ viewport, hasTouch: touch, isMobile: touch, deviceScaleFactor: 2, locale: 'pl-PL', timezoneId: 'Europe/Warsaw' });
  const page = await ctx.newPage();
  await page.clock.setFixedTime(new Date('2026-12-28T10:00:00+01:00'));
  await page.addInitScript(({ user, theme }) => {
    sessionStorage.setItem('tmc-on-pitch', '1');
    localStorage.setItem('tmc-cookie-consent', JSON.stringify({ analytics: false, ts: 'e2e' }));
    localStorage.setItem('tmc-language', 'pl');
    localStorage.setItem('tmc-studio-dev-cloud-user', user);
    localStorage.setItem('tmc-auth', JSON.stringify({ state: { isInitialized: true, isMockUser: true, isAuthenticated: true, isPro: true, isTeam: false, user: { id: user, email: 'trener@example.com', full_name: 'Jan Trener', subscription_tier: 'pro' } }, version: 0 }));
    localStorage.setItem('tmc-ui-settings', JSON.stringify({ state: { tutorialCompleted: true, clubWelcomeSeen: true, theme }, version: 0 }));
  }, { user, theme });
  await page.goto(URL0 + '/robots.txt');
  const drills = await page.evaluate(seed, { root, user });
  await page.goto(URL0 + '/board');
  await page.getByTestId('board-viewport').waitFor();
  await page.addStyleTag({ content: css });
  await settle(page);
  drills.forEach((d, i) => { d.svg = pictures[i]; d.at = ['18:00', '18:12', '18:26', '18:42'][i]; });
  return { page, drills, ctx };
}
/** Puts a drill on the pitch, as the library does. */
async function drill(page, id) {
  await page.evaluate(async (id) => {
    const { useBoardStore } = await import('/src/store/index.ts');
    const { useUIStore } = await import('/src/store/useUIStore.ts');
    await useBoardStore.getState().loadFromCloud(id);
    // The tools for drawing stay under the pitch; the session is what the left menu shows.
    useUIStore.getState().setBottomStrip(null);
  }, id);
  await page.waitForTimeout(900);
  await page.addStyleTag({ content: `[data-testid="rail-session"]{background:color-mix(in srgb,var(--color-accent) 15%,transparent)!important;color:var(--color-accent)!important}[data-testid="bar-collapse"]{display:none!important}` });
  await page.evaluate(() => [...document.querySelectorAll('button')].filter((b) => b.textContent.trim() === 'Zakończ edycję grafiki').forEach((b) => { b.style.display = 'none'; }));
}
/** The panel goes where the real one goes: beside the pitch, or under it on an upright iPad. */
async function put(page, html, where) {
  await page.evaluate(({ html, where }) => {
    document.querySelectorAll('.ms,.ms-toast').forEach((node) => node.remove());
    const hosts = [...document.querySelectorAll('.board-page div.contents:empty')];
    const viewport = document.querySelector('[data-testid="board-viewport"]');
    const host = where === 'body' ? document.body : hosts.filter((node) => node.compareDocumentPosition(viewport) & Node.DOCUMENT_POSITION_PRECEDING)[where === 'under' ? 1 : 2];
    host.insertAdjacentHTML('beforeend', html);
  }, { html, where });
  await page.waitForTimeout(900);
  // Fit the pitch to the room that is left.
  const fit = page.getByText('Dopasuj', { exact: true });
  if (where !== 'body' && await fit.isEnabled().catch(() => false)) await fit.click().catch(() => {});
  await page.waitForTimeout(400);
}
const shot = (page, name) => page.screenshot({ path: `${out}/${name}.png` });

const PC = { width: 1440, height: 820 }, IPAD = { width: 820, height: 1180 }, TEL = { width: 390, height: 844 };
const browser = await chromium.launch(process.env.CHROMIUM ? { executablePath: process.env.CHROMIUM } : {});
/** Pictures of the drills exactly as the board draws them. */
{
  const { page, ctx } = await open(browser, PC, false);
  await page.addStyleTag({ content: '[data-testid="zoom-widget"],[data-testid="bar-collapse"],[data-testid="board-viewport"] ~ *{visibility:hidden!important}' });
  for (const id of ['cw-1', 'cw-2', 'cw-3', 'cw-4']) {
    await drill(page, id);
    const png = await page.screenshot({ clip: { x: 294, y: 92, width: 932, height: 603 }, type: 'jpeg', quality: 88 });
    pictures.push(`<img alt="" src="data:image/jpeg;base64,${png.toString('base64')}">`);
  }
  await ctx.close();
}
const jobs = {
  async pc() {
    const { page, drills } = await open(browser, PC, false);
    await page.keyboard.press('Shift+T');
    await settle(page);
    await page.getByTestId('plan-item').nth(2).click();
    await settle(page);
    await shot(page, 'sesja-pc');
    await page.keyboard.press('Escape'); await page.keyboard.press('Escape');
    await drill(page, 'cw-3');
    await put(page, M.panel(drills, 2, 'pc'), 'side');
    await shot(page, 'c-sesja-pc');
    await put(page, M.folded(drills, 2), 'side');
    await shot(page, 'c-sesja-zwin-pc');
    await put(page, M.linkPanel(), 'side');
    await shot(page, 'c-link-sesja-pc');
    await drill(page, 'cw-4');
    const left = drills.filter((_, i) => i !== 2).map((d, i) => (i === 2 ? { ...d, at: '18:26' } : d));
    await put(page, M.panel(left, 2, 'pc', 'Dziś, pon. 28.12, 18:00–18:40, 40 min'), 'side');
    await page.evaluate((html) => document.body.insertAdjacentHTML('beforeend', html), M.toast('Gra 4v4+3 w dwóch strefach', 'bottom:112px;left:560px'));
    await shot(page, 'c-sesja-usun-pc');
  },
  async zawodnik() {
    const { page } = await open(browser, PC, false);
    await drill(page, 'cw-3');
    await page.evaluate(async () => {
      const { useBoardStore } = await import('/src/store/index.ts');
      const { useUIStore } = await import('/src/store/useUIStore.ts');
      useUIStore.getState().setInspectorOpen(true);
      useUIStore.getState().setInspectorWidth(400);
      useBoardStore.getState().selectElement(useBoardStore.getState().elements.find((item) => item.type === 'player').id);
    });
    await page.waitForTimeout(700);
    // The real properties of a player, in the frame of the session panel.
    await page.evaluate((html) => {
      let box = document.querySelector('[data-testid="set-player-default"]');
      while (box.parentElement.getBoundingClientRect().width < 500) box = box.parentElement;
      box.style.cssText += ';width:400px;margin:8px 8px 8px 0;border:1px solid var(--color-border);border-radius:24px;overflow:hidden';
      // The name of the player moves to the head of the panel.
      const gear = [...box.querySelectorAll('*')].find((node) => node.children.length === 0 && node.textContent.startsWith('Zawodnik ·'));
      let bar = gear;
      while (bar.getBoundingClientRect().width < 380) bar = bar.parentElement;
      bar.insertAdjacentHTML('beforebegin', html);
      bar.style.display = 'none';
    }, M.elementHead());
    await page.waitForTimeout(400);
    await shot(page, 'c-sesja-zawodnik-pc');
  },
  async jasny() {
    const { page, drills } = await open(browser, PC, false, 'light');
    await drill(page, 'cw-3');
    await put(page, M.panel(drills, 2, 'pc'), 'side');
    await shot(page, 'c-sesja-jasny-pc');
  },
  async stany() {
    const { page, drills } = await open(browser, PC, false);
    await put(page, M.states(drills), 'body');
    await shot(page, 'c-sesja-stany-pc');
  },
  async ipadpoziom() {
    const { page, drills } = await open(browser, { width: 1180, height: 820 }, true);
    await drill(page, 'cw-3');
    await put(page, M.panel(drills, 2, 'pc', 'Pon. 28.12, 18:00, 56 min').replace('ms pc', 'ms pc" style="width:360px'), 'side');
    await shot(page, 'c-sesja-poziom-ipad');
  },
  async telpoziom() {
    const { page, drills } = await open(browser, { width: 844, height: 390 }, true);
    await put(page, M.phoneWide(drills, 2), 'body');
    await shot(page, 'c-sesja-poziom-tel');
  },
  async telrysunek() {
    const { page } = await open(browser, TEL, true);
    await drill(page, 'cw-3');
    await put(page, M.backPill(), 'body');
    await shot(page, 'c-sesja-rysunek-tel');
  },
  async ipad() {
    const { page, drills } = await open(browser, IPAD, true);
    await drill(page, 'cw-3');
    await put(page, M.panel(drills, 2, 'ipad'), 'under');
    await shot(page, 'c-sesja-ipad');
  },
  async tel() {
    const { page, drills } = await open(browser, TEL, true);
    await put(page, M.phoneList(drills), 'body');
    await shot(page, 'c-sesja-tel');
    await put(page, M.phoneDrill(drills, 2), 'body');
    await shot(page, 'c-sesja-cwiczenie-tel');
    drills[2].lib = true;
    await page.setViewportSize({ width: 390, height: 1240 });
    await put(page, M.publicPage(drills), 'body');
    await shot(page, 'c-strona-sesji-tel');
  },
  async udostepnij() {
    const { page } = await open(browser, PC, false);
    await drill(page, 'cw-3');
    await page.getByTestId('topbar-share').click();
    await page.getByTestId('share-tab-link').click();
    await page.getByTestId('share-card').waitFor();
    await page.waitForTimeout(1200);
    await page.evaluate((html) => { const card = document.querySelector('[data-testid="share-card"]'); card.insertAdjacentHTML('beforebegin', html); card.remove(); }, M.drillLink(true));
    await shot(page, 'c-link-cwiczenie-pc');
  },
};
await Promise.all(Object.entries(jobs).filter(([name]) => !only || only === name).map(([, job]) => job()));
await browser.close();
