import { renderToStaticMarkup } from 'react-dom/server';
import { describe, it, expect } from 'vitest';
import { PlanCounter } from './components/Membership/PlanCounter';

describe('PlanCounter', () => {
  it('should display Free plan with 0/3 plans used', () => {
    const result = renderToStaticMarkup(<PlanCounter limit={3} current={0} />);
    expect(result).toContain('Plan: Free');
    expect(result).toContain('0/3 plans used');
    expect(result).not.toContain('Limit reached!');
  });

  it('should display Free plan with 2/3 plans used', () => {
    const result = renderToStaticMarkup(<PlanCounter limit={3} current={2} />);
    expect(result).toContain('Plan: Free');
    expect(result).toContain('2/3 plans used');
    expect(result).not.toContain('Limit reached!');
  });

  it('should display Free plan with 3/3 plans used and limit reached', () => {
    const result = renderToStaticMarkup(<PlanCounter limit={3} current={3} />);
    expect(result).toContain('Plan: Free');
    expect(result).toContain('3/3 plans used');
    expect(result).toContain('Limit reached!');
  });

  it('should display Premium plan with no limit', () => {
    const result = renderToStaticMarkup(<PlanCounter limit={null} current={5} />);
    expect(result).toContain('Plan: Premium');
    expect(result).not.toContain('plans used');
    expect(result).not.toContain('Limit reached!');
  });
});
