import { expect, test, type Page } from '@playwright/test';

/** Option+1 shortcut label on any OS. */
const OPTION_1 = /^(⌥|Alt\+)1$/;

type Section = 'konto' | 'klub' | 'edytor' | 'trening' | 'pomoc' | 'squad' | 'pitch';

async function openSettings(page: Page, section: Section) {
  const dialog = page.locator('[data-tour="settings-modal"]');
  if (!(await dialog.isVisible())) await page.getByTestId('topbar-user-button').click();
  await expect(dialog).toBeVisible();
  const back = dialog.getByTestId('settings-back');
  if (await back.isVisible()) await back.click();
  await dialog.getByTestId(`settings-section-${section}`).click();
}

/** The accordion remembers what was open, so only open it when it is closed. */
async function openShortcuts(page: Page) {
  const row = page.getByTestId('settings-acc-shortcuts');
  if ((await row.getAttribute('aria-expanded')) !== 'true') await row.click();
}

async function closeSettings(page: Page) {
  await page.getByRole('button', { name: /Zamknij ustawienia|Close settings|Cerrar ajustes/i }).click();
}

async function dragOnBoard(page: Page, startX = 0.35, startY = 0.35) {
  const canvas = page.getByTestId('board-viewport').locator('canvas').last();
  const box = await canvas.boundingBox();
  expect(box).not.toBeNull();
  await page.mouse.move(box!.x + box!.width * startX, box!.y + box!.height * startY);
  await page.mouse.down();
  await page.mouse.move(box!.x + box!.width * (startX + 0.15), box!.y + box!.height * (startY + 0.12), { steps: 8 });
  await page.mouse.up();
}

async function persistedElements(page: Page) {
  await page.keyboard.press('Control+s');
  await page.waitForTimeout(300);
  return page.evaluate(() => {
    const document = JSON.parse(localStorage.getItem('tmc-studio-board') ?? '{}');
    return document.steps?.[0]?.elements ?? [];
  });
}

test.describe('Settings persistence', () => {
  test.beforeEach(async ({ page }) => {
    await page.addInitScript(() => {
      localStorage.setItem('tmc-cookie-consent', JSON.stringify({ analytics: false, ts: 'e2e' }));
      if (!localStorage.getItem('tmc-auth')) {
        localStorage.setItem('tmc-studio-dev-cloud-user', 'dev-pro-user');
        localStorage.setItem('tmc-auth', JSON.stringify({
          state: {
            isInitialized: true,
            isMockUser: true,
            isAuthenticated: true,
            isPro: true,
            isTeam: false,
            user: {
              id: 'dev-pro-user',
              email: 'dev-pro@tmcstudio.test',
              full_name: 'Settings Test',
              subscription_tier: 'pro',
            },
          },
          version: 0,
        }));
      }
      if (!localStorage.getItem('tmc-ui-settings')) {
        localStorage.setItem('tmc-ui-settings', JSON.stringify({
          state: { tutorialCompleted: true, clubWelcomeSeen: true },
          version: 0,
        }));
      }
    });
    await page.goto('/app');
    await page.waitForLoadState('networkidle');
  });

  test('team name and palette color survive reload', async ({ page }) => {
    await openSettings(page, 'squad');
    const name = page.getByTestId('team-home-name');
    await name.fill('TMC Academy');
    await page.getByTestId('team-home-primary-toggle').click();
    const palette = page.getByTestId('team-home-primary-palette');
    await expect(palette).toBeVisible();
    await palette.getByRole('button', { name: /#00ff00/i }).click();
    await closeSettings(page);
    await page.waitForTimeout(2300);

    await page.reload();
    await page.waitForLoadState('networkidle');
    await openSettings(page, 'squad');
    await expect(page.getByTestId('team-home-name')).toHaveValue('TMC Academy');
    await expect(page.getByTestId('team-home-primary-toggle')).toHaveAttribute('aria-label', /#00ff00/i);
  });

  test('club identity and staff presets survive reload', async ({ page }) => {
    await openSettings(page, 'klub');
    await page.getByTestId('coaching-club-name').fill('TMC Academy Wrocław');
    await page.getByTestId('coaching-club-logo-input').setInputFiles({
      name: 'club.png',
      mimeType: 'image/png',
      buffer: Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mNk+A8AAQUBAScY42YAAAAASUVORK5CYII=', 'base64'),
    });
    await expect(page.getByTestId('coaching-club-logo-preview')).toBeVisible();
    await page.getByTestId('coaching-staff-name').fill('Marek Nowak');
    await page.getByTestId('coaching-staff-role').fill('Asystent');
    await page.getByTestId('coaching-staff-add').click();
    await expect(page.getByText('Marek Nowak', { exact: true })).toBeVisible();
    await closeSettings(page);
    await page.waitForTimeout(2300);

    await page.reload();
    await page.waitForLoadState('networkidle');
    await openSettings(page, 'klub');
    await expect(page.getByTestId('coaching-club-name')).toHaveValue('TMC Academy Wrocław');
    await expect(page.getByTestId('coaching-club-logo-preview')).toBeVisible();
    await expect(page.getByText('Marek Nowak', { exact: true })).toBeVisible();
    await expect(page.getByText('Asystent', { exact: true })).toBeVisible();
  });

  test('single and bulk squad edits survive reload', async ({ page }) => {
    await openSettings(page, 'squad');
    await page.getByTestId('squad-name-input').fill('Jan Kowalski');
    await page.getByTestId('squad-number-input').fill('1');
    await page.getByTestId('squad-add-player').click();
    await page.getByRole('button', { name: /Dodaj wielu|Add many|Añadir varios/i }).click();
    await page.getByTestId('squad-bulk-input').fill('7 Piotr Nowak\n7 Pawel Kowalczyk\nAdam Zielinski');
    await page.getByTestId('squad-bulk-add').click();
    await expect(page.getByLabel(/Zmień nazwę zawodnika Jan Kowalski|Edit Jan Kowalski name/i)).toBeVisible();
    await expect(page.getByLabel(/Zmień nazwę zawodnika Piotr Nowak|Edit Piotr Nowak name/i)).toBeVisible();
    await expect(page.getByLabel(/Zmień nazwę zawodnika Pawel Kowalczyk|Edit Pawel Kowalczyk name/i)).toBeVisible();
    await closeSettings(page);
    await page.waitForTimeout(2300);

    await page.reload();
    await page.waitForLoadState('networkidle');
    await openSettings(page, 'squad');
    await expect(page.getByLabel(/Zmień nazwę zawodnika Jan Kowalski|Edit Jan Kowalski name/i)).toHaveValue('Jan Kowalski');
    await expect(page.getByLabel(/Zmień nazwę zawodnika Piotr Nowak|Edit Piotr Nowak name/i)).toHaveValue('Piotr Nowak');
    await expect(page.getByLabel(/Zmień nazwę zawodnika Pawel Kowalczyk|Edit Pawel Kowalczyk name/i)).toHaveValue('Pawel Kowalczyk');
    await expect(page.getByLabel(/Zmień nazwę zawodnika Adam Zielinski|Edit Adam Zielinski name/i)).toHaveValue('Adam Zielinski');
  });

  test('editor preferences survive reload', async ({ page }) => {
    await page.getByTestId('topbar-user-button').click();
    await page.getByRole('radio', { name: /Jasny|Light|Claro/i }).click();
    await openSettings(page, 'edytor');
    await page.getByTestId('settings-acc-grid').click();
    const gridToggle = page.getByRole('switch', { name: /Pokaż siatkę|Show grid|Mostrar cuadrícula/i });
    const snapToggle = page.getByRole('switch', { name: /Przyciągaj do siatki|Snap to grid|Ajustar a la cuadrícula/i });
    await gridToggle.click();
    await snapToggle.click();
    await expect(gridToggle).toBeChecked();
    await expect(snapToggle).not.toBeChecked();
    await closeSettings(page);
    await page.reload();
    await page.waitForLoadState('networkidle');
    await page.getByTestId('topbar-user-button').click();
    await expect(page.getByRole('radio', { name: /Jasny|Light|Claro/i })).toHaveAttribute('aria-checked', 'true');
    await openSettings(page, 'edytor');
    await page.getByTestId('settings-acc-grid').click();
    await expect(page.getByRole('switch', { name: /Pokaż siatkę|Show grid|Mostrar cuadrícula/i })).toBeChecked();
    await expect(page.getByRole('switch', { name: /Przyciągaj do siatki|Snap to grid|Ajustar a la cuadrícula/i })).not.toBeChecked();
  });

  test('arrow and zone defaults affect newly created board elements', async ({ page }) => {
    await page.keyboard.press('Control+a');
    await page.keyboard.press('Delete');
    await expect(page.getByTestId('board-viewport')).toHaveAttribute('data-element-count', '0');
    await openSettings(page, 'edytor');
    const arrows = page.getByRole('radiogroup', { name: /Strzałki|Arrows|Flechas/i });
    await arrows.getByRole('radio', { name: /Bieg|Run|Carrera/i }).click();
    const width = page.getByTestId('arrow-default-width');
    await width.focus();
    await width.press('Home');
    for (let index = 0; index < 8; index += 1) await width.press('ArrowRight');
    const arrowColor = page.getByTestId('arrow-default-color-palette').getByRole('button', { name: /#00ff00/i });
    await arrowColor.click();
    await expect(width).toHaveValue('9');
    await expect(arrowColor).toHaveAttribute('aria-pressed', 'true');
    await page.getByTestId('settings-acc-zones').click();
    await page.getByRole('radio', { name: /Przerywana|Dashed|Discontinua/i }).click();
    const zoneColor = page.getByTestId('zone-default-color-palette').getByRole('button', { name: /#ff6b6b/i });
    await zoneColor.click();
    await expect(zoneColor).toHaveAttribute('aria-pressed', 'true');
    await closeSettings(page);

    // Remove the empty-board overlay before testing pointer drawing.
    await page.keyboard.press('p');
    await expect(page.getByTestId('board-viewport')).toHaveAttribute('data-element-count', '1');
    await page.keyboard.press('r');
    await dragOnBoard(page);
    await expect(page.getByTestId('board-viewport')).toHaveAttribute('data-element-count', '2');
    await page.keyboard.press('z');
    await dragOnBoard(page, 0.55, 0.55);
    await expect(page.getByTestId('board-viewport')).toHaveAttribute('data-element-count', '3');

    const elements = await persistedElements(page);
    const arrow = elements.find((element: { type: string; arrowType?: string }) => element.type === 'arrow' && element.arrowType === 'run');
    const zone = elements.find((element: { type: string }) => element.type === 'zone');
    expect(arrow).toMatchObject({ strokeWidth: 9, color: '#00ff00' });
    expect(zone).toMatchObject({ borderStyle: 'dashed', fillColor: '#ff6b6b', borderColor: '#ff6b6b' });
  });

  test('saved lineup restores named players with Alt+1', async ({ page }) => {
    const viewport = page.getByTestId('board-viewport');
    await page.keyboard.press('Control+a');
    await page.keyboard.press('Delete');
    await page.keyboard.press('p');
    await page.keyboard.press('p');
    await expect(viewport).toHaveAttribute('data-element-count', '2');

    await openSettings(page, 'squad');
    await page.getByTestId('lineup-name-input').fill('Low block');
    await page.getByTestId('lineup-save-new').click();
    await expect(page.getByTestId('lineup-preset-0')).toContainText('Low block');
    // The label follows the OS (⌥1 on macOS, Alt+1 elsewhere). Check the <kbd>
    // badge only: the row also lists Alt+1…Alt+9 in the shortcut picker.
    await expect(page.getByTestId('lineup-preset-0').locator('kbd')).toHaveText(OPTION_1);
    await closeSettings(page);
    await page.keyboard.press('Control+a');
    await page.keyboard.press('Delete');
    await expect(viewport).toHaveAttribute('data-element-count', '0');
    await page.keyboard.press('Alt+1');
    await expect(viewport).toHaveAttribute('data-element-count', '2');

    await openSettings(page, 'squad');
    await page.getByTestId('lineup-preset-0').getByRole('button', { name: /Edytuj na boisku|Edit on pitch|Editar en el campo/i }).click();
    const editBar = page.getByTestId('lineup-edit-bar');
    await expect(editBar).toContainText('Low block');
    await editBar.getByRole('button', { name: /Zapisz zmiany|Save changes|Guardar cambios/i }).click();
    await expect(editBar).toBeHidden();
    const settingsAfterSave = page.locator('[data-tour="settings-modal"]');
    await expect(settingsAfterSave).toBeVisible();
    await expect(settingsAfterSave.getByTestId('lineup-preset-0')).toContainText('Low block');
    await closeSettings(page);

    await openSettings(page, 'squad');
    await page.getByTestId('lineup-preset-0').getByRole('button', { name: /Edytuj na boisku|Edit on pitch|Editar en el campo/i }).click();
    await expect(editBar).toBeVisible();
    await editBar.getByRole('button', { name: /Anuluj|Cancel|Cancelar/i }).click();
    await expect(editBar).toBeHidden();
    await expect(viewport).toHaveAttribute('data-element-count', '2');
    await closeSettings(page);

    await page.getByRole('button', { name: /Pokaż ławkę składu|Show squad bench/i }).click();
    await page.getByTestId('squad-lineup-select').selectOption('0');
    await expect(page.getByTestId('squad-lineup-select')).toHaveValue('0');
    await page.getByTestId('squad-lineup-edit').click();
    await expect(page.getByTestId('squad-lineup-actions')).toContainText('Low block');
    await page.getByTestId('squad-lineup-actions').getByRole('button', { name: /Edytuj na boisku|Edit on pitch|Editar en el campo/i }).click();
    await expect(editBar).toContainText('Low block');
    await editBar.getByRole('button', { name: /Zapisz zmiany|Save changes|Guardar cambios/i }).click();
    await expect(editBar).toBeHidden();
    await expect(page.locator('[data-tour="settings-modal"]')).toBeHidden();
    await page.getByTestId('squad-team-switcher').getByRole('button').first().click();
    await expect(page.getByTestId('squad-team-menu')).toContainText('Low block');
    await expect(page.getByTestId('squad-team-menu').locator('kbd')).toHaveText(OPTION_1);
    await page.getByTestId('squad-team-menu').getByRole('button', { name: /Low block/i }).click();
  });

  test('plus and minus resize selected equipment on the board', async ({ page }) => {
    await page.keyboard.press('Control+a');
    await page.keyboard.press('Delete');
    await expect(page.getByTestId('board-viewport')).toHaveAttribute('data-element-count', '0');
    await page.keyboard.press('m');
    await expect(page.getByTestId('board-viewport')).toHaveAttribute('data-element-count', '1');
    await page.keyboard.press('Control+a');
    await expect(page.getByTestId('board-viewport')).toHaveAttribute('data-selected-count', '1');

    await page.keyboard.press('=');
    let elements = await persistedElements(page);
    let equipment = elements.find((element: { type: string }) => element.type === 'equipment');
    expect(equipment).toMatchObject({ type: 'equipment' });
    expect(equipment.scale).toBeCloseTo(1.1);

    await page.keyboard.press('Shift+-');
    elements = await persistedElements(page);
    equipment = elements.find((element: { type: string }) => element.type === 'equipment');
    expect(equipment.scale).toBeCloseTo(0.99);
  });

  test('custom keyboard shortcut executes and factory reset removes it', async ({ page }) => {
    await page.keyboard.press('Control+a');
    await page.keyboard.press('Delete');
    await openSettings(page, 'edytor');
    await openShortcuts(page);
    await expect(page.getByText(/Increase selected elements|Powiększ zaznaczone elementy|Aumentar elementos seleccionados/i)).toBeVisible();
    const coneShortcut = page.getByRole('button', { name: /Edit shortcut: Cone|Edytuj skrót: Pachołek|Editar atajo: Cono/i });
    await coneShortcut.click();
    await coneShortcut.press('x');
    await expect(coneShortcut).toHaveText('X');
    await closeSettings(page);

    await page.keyboard.press('x');
    await expect(page.getByTestId('board-viewport')).toHaveAttribute('data-element-count', '1');
    await page.keyboard.press('Control+a');
    await page.keyboard.press('Delete');

    await openSettings(page, 'edytor');
    await openShortcuts(page);
    await page.getByRole('button', { name: /Reset to factory|Reset do fabrycznych|Restablecer fábrica/i }).click();
    await closeSettings(page);
    await page.keyboard.press('x');
    await expect(page.getByTestId('board-viewport')).toHaveAttribute('data-element-count', '0');
  });

  test('FAQ actions are translated and manual save executes', async ({ page }) => {
    await openSettings(page, 'pomoc');
    const search = page.getByRole('textbox', { name: /Search help|Szukaj w pomocy|Buscar ayuda/i });
    await search.fill('manage-subscription');
    await expect(page.getByRole('button', { name: /How do I manage my subscription|Jak zarządzać subskrypcją|Cómo gestiono mi suscripción/i })).toBeVisible();
    await search.fill('');
    await page.getByRole('button', { name: /How do I manage my subscription|Jak zarządzać subskrypcją|Cómo gestiono mi suscripción/i }).click();
    const billingCta = page.getByRole('button', { name: /Open billing|Otwórz płatności|Abrir facturación/i });
    await expect(billingCta).toBeVisible();
    await expect(page.getByText('faq.items.manageSubscription.cta')).toHaveCount(0);
    await billingCta.click();
    await expect(page.getByTestId('settings-view-konto')).toBeVisible();

    await openSettings(page, 'pomoc');
    await page.getByRole('button', { name: /Troubleshooting|Rozwiązywanie problemów|Solución de problemas/i }).click();
    await page.getByRole('button', { name: /My project didn't save|Projekt się nie zapisał|Mi proyecto no se guardó/i }).click();
    await page.getByRole('button', { name: /Manual save|Zapisz ręcznie|Guardado manual/i }).click();
    await expect(page.getByText(/Project saved|Projekt zapisany|Proyecto guardado/i)).toBeVisible();
  });

  test('pitch appearance survives reload', async ({ page }) => {
    await openSettings(page, 'pitch');
    await page.locator('[data-pitch-theme="indoor"]').click();
    await page.getByRole('switch', { name: /Bez linii|Without lines|Sin líneas/i }).click();
    await closeSettings(page);
    await page.waitForTimeout(2300);

    await page.reload();
    await page.waitForLoadState('networkidle');
    await openSettings(page, 'pitch');
    await expect(page.locator('[data-pitch-theme="indoor"]')).toHaveAttribute('aria-pressed', 'true');
    await expect(page.getByRole('switch', { name: /Bez linii|Without lines|Sin líneas/i })).toBeChecked();
  });

  test('Free users can manage five players and recover a slot', async ({ page }) => {
    await page.evaluate(() => {
      localStorage.removeItem('tmc-studio-board');
      localStorage.setItem('tmc-studio-dev-cloud-user', 'dev-free-user');
      localStorage.setItem('tmc-auth', JSON.stringify({
        state: {
          isInitialized: true,
          isMockUser: true,
          isAuthenticated: true,
          isPro: false,
          isTeam: false,
          user: {
            id: 'dev-free-user',
            email: 'dev-free@tmcstudio.test',
            full_name: 'Free Settings Test',
            subscription_tier: 'free',
          },
        },
        version: 0,
      }));
    });
    await page.reload();
    await page.waitForLoadState('networkidle');
    await openSettings(page, 'squad');

    for (let number = 1; number <= 5; number += 1) {
      await page.getByTestId('squad-name-input').fill(`Free Player ${number}`);
      await page.getByTestId('squad-number-input').fill(String(number));
      await page.getByTestId('squad-add-player').click();
    }
    await expect(page.getByTestId('squad-name-input')).toBeHidden();
    await expect(page.getByLabel(/Edit Free Player 1 name|Zmień nazwę zawodnika Free Player 1/i)).toBeVisible();
    await page.getByRole('button', { name: /Remove Free Player 1|Usuń Free Player 1/i }).click({ force: true });
    await expect(page.getByTestId('squad-name-input')).toBeVisible();
  });

  test('panel leaves the whole pitch visible and Escape closes it', async ({ page }) => {
    await page.getByTestId('topbar-user-button').click();
    const panel = page.locator('[data-tour="settings-modal"]');
    await expect(panel).toBeVisible();
    await expect.poll(async () => {
      const canvas = await page.getByTestId('board-viewport').locator('canvas').last().boundingBox();
      const side = await panel.boundingBox();
      return canvas!.x + canvas!.width <= side!.x;
    }).toBe(true);
    await page.keyboard.press('Escape');
    await expect(panel).toBeHidden();
  });

  test('opening a left panel closes the account panel', async ({ page }) => {
    await page.getByTestId('topbar-user-button').click();
    const panel = page.locator('[data-tour="settings-modal"]');
    await expect(panel).toBeVisible();
    await page.getByTestId('rail-squad').click();
    await expect(panel).toBeHidden();
  });

  test('pitch shortcut opens the pitch, not the profile', async ({ page }) => {
    await openSettings(page, 'pitch');
    await expect(page.getByTestId('settings-view-pitch').locator('[data-pitch-theme="indoor"]')).toBeVisible();
  });

  test('uploaded profile photo shows on the avatar button and in the panel', async ({ page }) => {
    await page.evaluate(() => {
      const auth = JSON.parse(localStorage.getItem('tmc-auth')!);
      auth.state.user.avatar_url = 'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mNk+A8AAQUBAScY42YAAAAASUVORK5CYII=';
      localStorage.setItem('tmc-auth', JSON.stringify(auth));
    });
    await page.reload();
    await page.waitForLoadState('networkidle');
    const button = page.getByTestId('topbar-user-button');
    await expect(button.getByTestId('avatar-image')).toBeVisible();
    await button.click();
    await expect(page.getByTestId('settings-account-card').getByTestId('avatar-image')).toBeVisible();
  });

  test('session defaults start on Auto and keep a saved number of days', async ({ page }) => {
    await openSettings(page, 'trening');
    const dates = page.getByRole('radiogroup', { name: /Data nowego treningu|Date of a new session|Fecha del nuevo/i });
    await expect(dates.getByRole('radio', { name: 'Auto' })).toHaveAttribute('aria-checked', 'true');
    await dates.getByRole('radio', { name: /Pojutrze|In 2 days|Pasado/i }).click();
    await closeSettings(page);
    await page.waitForTimeout(2300);
    await page.reload();
    await page.waitForLoadState('networkidle');
    await openSettings(page, 'trening');
    await expect(dates.getByRole('radio', { name: /Pojutrze|In 2 days|Pasado/i })).toHaveAttribute('aria-checked', 'true');
  });

  test('panel stays out of the printout', async ({ page }) => {
    await page.getByTestId('topbar-user-button').click();
    await page.emulateMedia({ media: 'print' });
    await expect(page.locator('[data-tour="settings-modal"]')).toBeHidden();
  });
});
