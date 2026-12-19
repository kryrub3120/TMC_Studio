import { renderToStaticMarkup } from 'react-dom/server';
import { expect, it } from 'vitest';
import { ThrowinCard } from './ThrowinCard';
import { site } from './site';

it.each([
  ['en', '/premium/', 'Unlock with Premium'],
  ['pl', '/pl/premium/', 'Odblokuj w Premium'],
  ['es', '/es/premium/', 'Desbloquear con Premium'],
] as const)('links a locked drill to Premium in %s', (language, href, label) => {
  const data = {
    code: 'A-001', access: 'premium', text: { slug: 'test', title: 'Test', tags: [] },
    slugs: {}, details: {}, labels: {}, ages: [], extraGoals: [], related: [],
  };
  for (const thumbnail of [null, '/test.svg']) {
    const html = renderToStaticMarkup(<ThrowinCard site={site} language={language} data={{ ...data, thumbnail }} />);
    expect(html).toContain(`href="${href}">${label}</a>`);
    expect(html).not.toContain('tmcstudio.app/import/drill/');
  }
});
