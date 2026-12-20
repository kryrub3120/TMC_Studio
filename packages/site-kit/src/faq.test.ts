import { expect, it } from 'vitest';
import { faqLink } from './faq';
import type { SiteConfig } from './types';

const site = {
  copy: {
    en: { faq: { navLabel: 'FAQ' } },
    pl: { faq: { navLabel: 'Pytania' } },
    es: { faq: { navLabel: 'Preguntas frecuentes' } },
  },
} as SiteConfig;

it.each([
  ['en', 'FAQ', '/faq/'],
  ['pl', 'Pytania', '/pl/faq/'],
  ['es', 'Preguntas frecuentes', '/es/preguntas-frecuentes/'],
] as const)('links the %s footer to the localized FAQ', (language, label, href) => {
  expect(faqLink(site, language)).toEqual([{ label, href }]);
});

it('omits the link if the selected language has no FAQ', () => {
  const withoutPolishFaq = { ...site, copy: { ...site.copy, pl: { ...site.copy.pl, faq: undefined } } };
  expect(faqLink(withoutPolishFaq, 'pl')).toEqual([]);
});
