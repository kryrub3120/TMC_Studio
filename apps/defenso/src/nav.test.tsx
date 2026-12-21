import { renderToStaticMarkup } from 'react-dom/server';
import { expect, it } from 'vitest';
import { SITE_LANGUAGES, pathForRoute } from '@tmc/site-kit';
import { site } from './config';
import { phaseCopy, phases } from './phases';

it('has the menu of a library without its own price list', () => {
  const links = site.menu!('pl', { name: 'phase', phase: 'low' }, 0);
  expect(links.map(({ label, href }) => [label, href])).toEqual([
    ['Działy', '/pl/#phases'], ['Ćwiczenia', '/pl/#results'], ['Plan treningu', '/pl/account/plans/new'], ['Blog', '/pl/blog/'],
  ]);
  expect(links.filter(({ current }) => current).map(({ label }) => label)).toEqual(['Działy']);
});

it.each(SITE_LANGUAGES)('links every section from the map and from the list on the %s home page', (language) => {
  expect(phases).toHaveLength(10);
  const html = renderToStaticMarkup(<site.home site={site} language={language} />);
  const markers = [...html.matchAll(/<a\b[^>]*class="defence-marker"[^>]*>/g)].map(([tag]) => tag);
  expect(markers).toHaveLength(phases.length);
  phases.forEach((phase, index) => {
    expect(markers[index]).toContain(`href="${pathForRoute(language, { name: 'phase', phase })}"`);
    expect(markers[index]).toContain(`data-phase="${phase}"`);
    expect(markers[index]).not.toMatch(/\sstyle=/);
  });
  for (const phase of phases) {
    const links = html.split(`href="${pathForRoute(language, { name: 'phase', phase })}"`).length - 1;
    expect(links, phase).toBe(2);
    expect(html).toContain(phaseCopy[language][phase].name);
  }
  expect(html).not.toContain('/premium/');
});
