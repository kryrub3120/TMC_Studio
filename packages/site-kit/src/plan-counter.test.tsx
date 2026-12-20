import { renderToStaticMarkup } from 'react-dom/server';
import { expect, it } from 'vitest';
import { PlanCounter } from './components/Membership';

it.each([0, 2, 3])('shows the Free quota for %i saved plans', used => {
  const label = used + ' of 3 plans';
  const markup = renderToStaticMarkup(
    <PlanCounter used={used} allowance={{ limit: 3, label, atLimitMessage: 'Limit reached' }} />,
  );
  expect(markup).toContain(label);
  expect(markup).toContain('<meter');
  expect(markup).toContain('value="' + used + '"');
  expect(markup.includes('Limit reached')).toBe(used === 3);
});

it('shows the Premium count without a quota meter', () => {
  const markup = renderToStaticMarkup(<PlanCounter used={5} allowance={{ limit: null, label: '5 plans · Premium' }} />);
  expect(markup).toContain('5 plans · Premium');
  expect(markup).not.toContain('<meter');
});
