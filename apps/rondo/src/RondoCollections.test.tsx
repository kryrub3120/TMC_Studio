import { renderToStaticMarkup } from 'react-dom/server';
import { expect, it } from 'vitest';
import { RondoCollection } from './RondoCollections';
import { rondoCollectionCopy, site } from './site';

const items = [
  { position: 2, drill: { id: 'b&2', code: 'R-002', slug: 'second' } },
  { position: 1, drill: { id: 'a/1', code: 'R-001', slug: 'first' } },
];

function renderCollection(access: 'free' | 'premium', drills = items) {
  const summary = { access, slug: 'test', title: 'Test', ages: [], count: drills.length };
  const data = { summary, slugs: {}, items: drills, ages: {} };
  return renderToStaticMarkup(<RondoCollection site={site} language="pl" data={data} />);
}

it('links a free collection to a new plan in position order', () => {
  expect(renderCollection('free')).toContain(
    `href="/pl/account/plans/new?drills=a%2F1,b%262">${rondoCollectionCopy.pl.plan}</a>`,
  );
});

it('hides the plan action for Premium and empty collections', () => {
  for (const html of [renderCollection('premium'), renderCollection('free', [])]) {
    expect(html).not.toContain(rondoCollectionCopy.pl.plan);
    expect(html).not.toContain('?drills=');
  }
});
