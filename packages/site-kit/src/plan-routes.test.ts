import { describe, expect, test } from 'vitest';
import { pathForRoute } from './routes';

const trainingPlan = { name: 'trainingPlan', params: { id: '123' } };
const matchPlan = { name: 'matchPlan', params: { id: '456' } };
const printPlan = { name: 'printPlan', params: { id: '789' } };

describe('pathForRoute with plans', () => {
  test('pl: trainingPlan with Polish chars', () => {
    expect(
      pathForRoute('pl', {
        ...trainingPlan,
        params: { id: 'zażółć-123' }
      })
    ).toBe('/pl/account/plans/zażółć-123');
  });

  test('es: matchPlan with special chars', () => {
    expect(
      pathForRoute('es', {
        ...matchPlan,
        params: { id: 'match#id?param=1' }
      })
    ).toBe('/es/account/match-plans/match%23id%3Fparam%3D1');
  });

  test('en: printPlan', () => {
    expect(
      pathForRoute('en', printPlan)
    ).toBe('/print/plan/789');
  });

  test('rejects invalid paths', () => {
    expect(() =>
      pathForRoute('en', {
        name: 'login',
        params: { id: '../login' }
      })
    ).toThrow();
  });
});
