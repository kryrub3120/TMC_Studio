import { renderToStaticMarkup } from 'react-dom/server';
import { expect, it } from 'vitest';
import { StoreHome } from './StoreHome';
import { metadata as site } from './site';

it.each(['en', 'pl', 'es'] as const)('hides the disabled newsletter section and keeps the e-book block in %s', (language) => {
  const html = renderToStaticMarkup(<StoreHome site={site} language={language} />);
  expect(html).not.toContain('store-newsletter');
  expect(html).toContain('id="ebooks"');
});
