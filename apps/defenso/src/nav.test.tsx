import { readFileSync } from 'node:fs';
import { renderToStaticMarkup } from 'react-dom/server';
import { expect, it } from 'vitest';
import { SITE_LANGUAGES, pathForRoute } from '@tmc/site-kit';
import { DefencePitch } from './PhaseMap';
import { site } from './config';
import { phaseCopy, phases } from './phases';

it('links sections, collections, training plans, blog and local Premium', () => {
  const links = site.menu!('pl', { name: 'phase', phase: 'low' }, 0);
  expect(links.map(({ label, href }) => [label, href])).toEqual([
    ['Działy', '/pl/#phases'], ['Kolekcje', '/pl/kolekcje/'], ['Plan treningu', '/pl/account/plans/new'], ['Blog', '/pl/blog/'], ['Premium', '/pl/premium/'],
  ]);
  expect(links.filter(({ current }) => current).map(({ label }) => label)).toEqual(['Działy']);
});

it.each(SITE_LANGUAGES)('offers every section as a pitch filter and a separate link on the %s home page', (language) => {
  expect(phases).toHaveLength(10);
  const html = renderToStaticMarkup(<site.home site={site} language={language} />);
  const buttons = [...html.matchAll(/<button\b[^>]*class="defence-zone"[^>]*>/g)].map(([tag]) => tag);
  expect(buttons).toHaveLength(phases.length);
  for (const phase of phases) {
    const button = buttons.find(tag => tag.includes(`data-phase="${phase}"`));
    expect(button).toContain('aria-pressed="false"');
    expect(button).not.toMatch(/\sstyle=/);
    const links = html.split(`href="${pathForRoute(language, { name: 'phase', phase })}"`).length - 1;
    expect(links, phase).toBe(1);
    expect(html).toContain(phaseCopy[language][phase].name);
  }
  expect(html).toContain(pathForRoute(language, { name: 'premium' }));
});

it.each(phases.map((phase, index) => [phase, 901 + index] as const))(
  'shows the starting players and ball from %s (D-%i)', (phase, code) => {
    const file = new URL(`../../../content/samples/boards/D-${code}.json`, import.meta.url);
    const board = JSON.parse(readFileSync(file, 'utf8'));
    const elements: { type: string; isGoalkeeper?: boolean }[] = board.steps[0].elements;
    const html = renderToStaticMarkup(<DefencePitch phase={phase} />);
    const formation = html.split(`data-formation="${phase}"`)[1].split('</g>')[0];
    expect(formation.match(/<circle /g)).toHaveLength(elements.filter(e => e.type === 'player').length + 1);
    expect(formation.match(/fill="#D6FA59"/g) ?? []).toHaveLength(elements.filter(e => e.isGoalkeeper).length);
  },
);
