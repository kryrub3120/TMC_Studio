/**
 * E2E: two tabs of one browser on the same account. The shared squad record
 * belongs to a club-like team; the other tab still has a private team in its
 * profile. Reloading it must not send the private team to the server, and
 * every squad save stays clean.
 */
import { expect, test, type Page } from '@playwright/test';
import { openBoard, useCloudUser } from './cloud-board';

const USER_ID = 'dev-e2e-club-squad-tabs';
const SQUAD_KEY = `tmc-studio-dev-cloud-squad-${USER_ID}`;
const SAVE_LOG = '__e2e-squad-saves';

const club = {
  id: 'club-1',
  version: 2,
  name: 'Klub Orzeł',
  lineupNames: ['Orzeł A', 'Orzeł B'],
  people: [{ id: 'st-club', name: 'Klubowy Trener', role: 'Trener' }],
  groups: [{ id: 'g-club', label: 'Obrońcy', playerIds: ['c1'] }],
  defaults: { venue: 'Klubowa Hala', startTime: '18:30', microcycleDay: 'D3' },
  players: [
    { id: 'c1', lineup: 1, position: 0, number: 7, name: 'Klub Ala', goalkeeper: false },
    { id: 'c2', lineup: 1, position: 1, number: 9, name: 'Klub Bartek', goalkeeper: false },
  ],
};

const privateProfile = {
  clubName: '',
  staff: [{ id: 'st-p', name: 'Prywatny Trener', role: 'Trener' }],
  squad: [{ id: 'p1', name: 'Prywatny Ala', number: 7, team: 'home' }],
  teamName: 'Prywatna Drużyna',
  lineupNames: ['Prywatna A', 'Prywatna B'],
  positionGroups: [{ id: 'g-p', label: 'Pomocnicy', playerIds: ['p1'] }],
  sessionDefaults: {
    dateOffsetDays: 1, nameTemplate: '', venue: 'Prywatne Boisko', startTime: '20:00', microcycleDay: 'D5',
  },
};

const serverSquad = (page: Page) => page.evaluate((key) => {
  const raw = localStorage.getItem(key);
  return raw ? JSON.parse(raw)[0] : null;
}, SQUAD_KEY);

async function makeItLookLikeAnotherTabHasPrivateTeam(page: Page) {
  await page.evaluate(({ key, userId, club, privateProfile }) => {
    const raw = JSON.parse(localStorage.getItem('tmc-ui-settings') ?? '{"state":{},"version":1}');
    raw.state = { ...(raw.state ?? {}), coachingProfile: privateProfile };
    localStorage.setItem('tmc-ui-settings', JSON.stringify(raw));
    // Card 1 saved the shared record for the club team.
    localStorage.setItem('tmc-studio-squad', JSON.stringify({
      userId, squad: club, shown: [1, 2], club: true,
    }));
  }, { key: SQUAD_KEY, userId: USER_ID, club, privateProfile });
}


async function openSquadSettings(page: Page) {
  await page.getByTestId('topbar-user-button').click();
  const dialog = page.locator('[data-tour="settings-modal"]');
  await expect(dialog).toBeVisible();
  const back = dialog.getByTestId('settings-back');
  if (await back.isVisible()) await back.click();
  await dialog.getByTestId('settings-section-squad').click();
  return dialog;
}

test('D2: two tabs, stale private profile never reaches the club-like team on save', async ({ page, context }) => {
  await context.addInitScript((logKey) => {
    const original = Storage.prototype.setItem;
    Storage.prototype.setItem = function (key: string, value: string) {
      if (key.startsWith('tmc-studio-dev-cloud-squad-')) {
        try {
          const log = JSON.parse(localStorage.getItem(logKey) ?? '[]') as unknown[];
          log.push(JSON.parse(value));
          original.call(this, logKey, JSON.stringify(log));
        } catch { /* ignore malformed */ }
      }
      return original.call(this, key, value);
    };
  }, SAVE_LOG);

  await useCloudUser(page, USER_ID, 'pro');
  await openBoard(page, 'default');
  // The server has the club-like team.
  await page.evaluate(({ key, club }) => localStorage.setItem(key, JSON.stringify([club])), { key: SQUAD_KEY, club });
  await page.reload();
  await openBoard(page, 'default');

  // Add a new player through the real squad strip and wait for the cloud save.
  await page.getByTestId('rail-squad').click();
  await page.getByTestId('strip-edit').click();
  await page.getByTestId('strip-add').click();
  await page.getByTestId('strip-new-name').fill('Klub Nowy');
  await page.getByTestId('strip-new-add').click();
  await page.getByTestId('strip-done').click();
  await expect.poll(async () => {
    const squad = await serverSquad(page);
    return squad?.players?.map((p: { name: string }) => p.name) ?? [];
  }, { timeout: 10_000 }).toContain('Klub Nowy');

  const afterAdd = structuredClone(await serverSquad(page));
  expect(afterAdd.name).toBe('Klub Orzeł');
  expect(afterAdd.people.map((p: { name: string }) => p.name)).toEqual(['Klubowy Trener']);
  expect(afterAdd.groups.map((g: { label: string }) => g.label)).toEqual(['Obrońcy']);

  const second = await context.newPage();
  await openBoard(second, 'default');

  for (let i = 0; i < 3; i += 1) {
    await makeItLookLikeAnotherTabHasPrivateTeam(second);
    await second.reload();
    await openBoard(second, 'default');
    await second.waitForTimeout(1200);
  }

  const saved = await second.evaluate((logKey) => JSON.parse(localStorage.getItem(logKey) ?? '[]'), SAVE_LOG);
  const text = JSON.stringify(saved);
  expect(text).not.toContain('Prywatna');
  expect(text).not.toContain('Prywatny');
  expect(text).not.toContain('Prywatne');

  const final = await serverSquad(second);
  expect(final.name).toBe('Klub Orzeł');
  expect(final.people.map((p: { name: string }) => p.name)).toEqual(['Klubowy Trener']);
  expect(final.groups.map((g: { label: string }) => g.label)).toEqual(['Obrońcy']);
  expect(final.players.map((p: { name: string }) => p.name)).toEqual(['Klub Ala', 'Klub Bartek', 'Klub Nowy']);
});

test('D2 one tab: typing a team name letter by letter saves the full name', async ({ page }) => {
  await useCloudUser(page, 'dev-e2e-squad-typing', 'pro');
  await openBoard(page, 'default');
  const key = 'tmc-studio-dev-cloud-squad-dev-e2e-squad-typing';
  await page.evaluate(({ key, club }) => localStorage.setItem(key, JSON.stringify([club])), { key, club });
  await page.reload();
  await openBoard(page, 'default');

  const dialog = await openSquadSettings(page);
  const name = dialog.getByTestId('my-team-name');
  await expect(name).toHaveValue('Klub Orzeł');
  await name.fill('');
  await name.pressSequentially('Nowa Nazwa Drużyny', { delay: 25 });
  await expect.poll(async () => {
    const raw = await page.evaluate((k) => localStorage.getItem(k), key);
    return raw ? JSON.parse(raw)[0]?.name : '';
  }, { timeout: 10_000 }).toBe('Nowa Nazwa Drużyny');

  await page.reload();
  await openBoard(page, 'default');
  const after = await openSquadSettings(page);
  await expect(after.getByTestId('my-team-name')).toHaveValue('Nowa Nazwa Drużyny');
});
