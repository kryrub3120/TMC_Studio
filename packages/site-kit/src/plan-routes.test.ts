import { expect, it } from 'vitest';
import { pathForRoute } from './routes';

it.each([
  ['trainingPlan', 'account/plans'],
  ['matchPlan', 'account/match-plans'],
  ['printPlan', 'print/plan'],
] as const)('keeps the %s ID in a single localized URL segment', (name, path) => {
  for (const language of ['en', 'pl', 'es'] as const) {
    const prefix = language === 'en' ? '' : '/' + language;
    expect(pathForRoute(language, { name, id: 'mecz-Łódź?#' }))
      .toBe(prefix + '/' + path + '/mecz-%C5%81%C3%B3d%C5%BA%3F%23');
    expect(() => pathForRoute(language, { name, id: '../login' })).toThrow(/Invalid route segment/);
  }
});
