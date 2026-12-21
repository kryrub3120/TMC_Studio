import { renderToStaticMarkup } from 'react-dom/server';
import { expect, it } from 'vitest';
import { DefenceCard } from './DefenceCard';
import { site } from './site';

const drill = {
  code: 'D-901', text: { slug: 'test', title: 'Test', tags: [], duration_note: '4 × 3 min / 1 min przerwy' }, slugs: {}, ages: [], extraGoals: [], related: [], thumbnail: null,
  details: { phase: 'box', unit: 'back_line', players: 9 },
  labels: { defence_phase: { box: 'Obrona pola karnego' }, defence_unit: { back_line: 'Linia obrony' } },
};

it('sends a locked drill to the Pass, not to a price list this site does not have', () => {
  const html = renderToStaticMarkup(<DefenceCard site={site} language="pl" data={{ ...drill, access: 'premium' }} />);
  expect(html).toContain('href="https://tacticsmadeclear.store/pl/pass/">Odblokuj z Passem</a>');
  expect(html).not.toContain('/premium/');
  expect(html).not.toContain('tmcstudio.app/import/drill/');
});

it('shows the section, unit and work time of a free drill and opens it in TMC Studio', () => {
  const html = renderToStaticMarkup(<DefenceCard site={site} language="pl" data={{ ...drill, access: 'free' }} />);
  expect(html).toContain('href="/pl/dzialy/obrona-pola-karnego/">Obrona pola karnego</a>');
  expect(html).toContain('Linia obrony');
  expect(html).toContain('4 × 3 min / 1 min przerwy');
  expect(html).toContain('tmcstudio.app/import/drill/d-901?lang=pl&amp;utm_source=defensopedia.com&amp;from=%2Fpl%2Fcwiczenia%2Ftest%2F');
});

it('shows the steps and roles once, and keeps any text the coach added around them', () => {
  const card = (description: string, setup: string) => renderToStaticMarkup(<DefenceCard site={site} language="pl" data={{
    ...drill, access: 'free', text: { ...drill.text, summary: description },
    full: { board: null, body: { description, setup, signal: null, steps: [{ n: 1, body: 'Doskok do piłki' }],
      roles: [{ no: '9', task: 'zasłania podanie' }], coaching_points: [], common_mistakes: [], harder: [], easier: [], cover: null } },
  }} />);
  const count = (html: string, text: string) => html.split(text).length - 1;

  const list = card('1) Doskok do piłki', '9 – zasłania podanie');
  expect(count(list, 'Doskok do piłki')).toBe(1);
  expect(count(list, 'zasłania podanie')).toBe(1);

  const withNotes = card('Zaczyna trener. 1) Doskok do piłki', '9 – zasłania podanie; reszta w bloku');
  expect(withNotes).toContain('Zaczyna trener.');
  expect(withNotes).toContain('reszta w bloku');
});
