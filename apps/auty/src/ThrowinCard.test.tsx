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

it.each([
  ['en', 'Edit in TMC Studio', '/throw-ins/test/'],
  ['pl', 'Edytuj w TMC Studio', '/pl/auty/test/'],
  ['es', 'Editar en TMC Studio', '/es/saques/test/'],
] as const)('opens a free drill for editing and remembers its page in %s', (language, label, page) => {
  const data = {
    code: 'A-001', access: 'free', text: { slug: 'test', title: 'Test', tags: [] },
    slugs: {}, details: {}, labels: {}, ages: [], extraGoals: [], related: [], thumbnail: null,
  };
  const html = renderToStaticMarkup(<ThrowinCard site={site} language={language} data={data} />);
  const from = encodeURIComponent(page);
  const target = `https://tmcstudio.app/import/drill/a-001?lang=${language}&amp;utm_source=throwinpedia.com&amp;from=${from}`;
  expect(html).toContain(`href="${target}">${label}</a>`);
  const studioLinks = [...html.matchAll(/href="(https:\/\/tmcstudio\.app\/[^"]*)"/g)].map(match => match[1]);
  expect(studioLinks).toEqual([target, target, target]);
});
