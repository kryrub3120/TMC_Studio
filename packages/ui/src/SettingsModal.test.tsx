import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it, vi } from 'vitest';
import { LanguageProvider, type Language } from './i18n.js';
import { SettingsModal } from './SettingsModal.js';

const user = {
  id: 'u1',
  email: 'test@example.com',
  full_name: 'Test User',
  subscription_tier: 'free' as const,
};

function renderModal(language: Language, signedIn: boolean, withDownload = true) {
  return renderToStaticMarkup(
    <LanguageProvider initialLanguage={language}>
      <SettingsModal
        isOpen
        onClose={() => {}}
        initialTab="profile"
        user={signedIn ? user : null}
        onUpdateProfile={async () => {}}
        onChangePassword={async () => {}}
        onDeleteAccount={async () => {}}
        onDownloadData={withDownload ? async () => {} : undefined}
        onManageBilling={() => {}}
        onUpgrade={() => {}}
        onLogout={vi.fn()}
      />
    </LanguageProvider>,
  );
}

describe('SettingsModal download account data row', () => {
  it.each([
    ['pl', 'Pobierz moje dane', 'Plik JSON z danymi konta i projektami.', 'Wyloguj', 'Usuń konto'],
    ['en', 'Download my data', 'A JSON file with your account data and projects.', 'Log Out', 'Delete Account'],
    ['es', 'Descargar mis datos', 'Un archivo JSON con los datos de tu cuenta y tus proyectos.', 'Cerrar sesión', 'Eliminar cuenta'],
  ] as const)('shows the button and description for a signed-in user in %s', (language, label, hint, logout, deleteAccount) => {
    const html = renderModal(language, true);

    expect(html).toContain('data-testid="settings-download-data-button"');
    expect(html).toContain(label);
    expect(html).toContain(hint);
    expect(html).toContain('min-h-11');
    const downloadIndex = html.indexOf('data-testid="settings-download-data-button"');
    const logoutIndex = html.indexOf(`>${logout}<`);
    const deleteIndex = html.indexOf(`>${deleteAccount}<`);
    expect(downloadIndex).toBeGreaterThan(html.indexOf('data-testid="settings-view-konto"'));
    expect(downloadIndex).toBeLessThan(logoutIndex);
    expect(logoutIndex).toBeLessThan(deleteIndex);
  });

  it('is not shown to a guest', () => {
    const html = renderModal('pl', false);
    expect(html).not.toContain('data-testid="settings-download-data-button"');
    expect(html).not.toContain('Pobierz moje dane');
  });

  it('is not shown when the handler is not provided', () => {
    const html = renderModal('pl', true, false);
    expect(html).not.toContain('data-testid="settings-download-data-button"');
  });
});
