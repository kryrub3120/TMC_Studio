import { renderToStaticMarkup } from 'react-dom/server';
import { MemoryRouter } from 'react-router-dom';
import { describe, expect, it } from 'vitest';
import { LanguageProvider, type Language } from '@tmc/ui';
import { en } from '../../../../packages/ui/src/locales/en';
import { pl } from '../../../../packages/ui/src/locales/pl';
import { es } from '../../../../packages/ui/src/locales/es';
import appPackage from '../../package.json';
import { ChangelogPage, RELEASES } from './ChangelogPage';

const dictionaries = { en, pl, es };

function renderChangelog(language: Language): string {
  return renderToStaticMarkup(
    <LanguageProvider initialLanguage={language}>
      <MemoryRouter initialEntries={['/changelog']}>
        <ChangelogPage />
      </MemoryRouter>
    </LanguageProvider>,
  );
}

describe('ChangelogPage', () => {
  it('starts with the version the app reports, so a bump cannot skip the public history', () => {
    expect(RELEASES[0].version).toBe(appPackage.version);
  });

  it('lists releases from the newest', () => {
    const dates = RELEASES.map((release) => release.date);
    expect(dates).toEqual([...dates].sort().reverse());
  });

  it.each(['en', 'pl', 'es'] as const)('has every text in %s', (language) => {
    const texts: Record<string, Record<string, string>> = dictionaries[language].changelog.releases;
    for (const release of RELEASES) {
      const items = Object.values(release.sections).flat();
      expect(Object.keys(texts[release.translationKey] ?? {}).sort(), release.version)
        .toEqual(['title', 'summary', ...items].sort());
    }
  });

  it('shows dates in the page language', () => {
    expect(renderChangelog('pl')).toContain('22 grudnia 2026');
    expect(renderChangelog('es')).toContain('22 de diciembre de 2026');
    expect(renderChangelog('en')).toContain('December 22, 2026');
  });
});
