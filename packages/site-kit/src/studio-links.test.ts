import { describe, expect, it } from 'vitest';
import { drillStudioUrl, planStudioUrl } from './drill-detail';

describe.each([
  ['rondopedia.com', 'R-901', '/ronda/'],
  ['throwinpedia.com', 'A-901', '/auty/'],
] as const)('Studio links from %s', (source, code, library) => {
  it.each(['en', 'pl', 'es'] as const)('keeps the %s locale and source on import', lang => {
    const from = library + 'przykład/?strefa=środek&grupa=U12';
    const drill = new URL(drillStudioUrl(code, lang, source, from));
    expect(drill.origin).toBe('https://tmcstudio.app');
    expect(drill.pathname).toBe('/import/drill/' + code.toLowerCase());
    expect(Object.fromEntries(drill.searchParams)).toEqual({ lang, utm_source: source, from });
    expect(new URL(drillStudioUrl(code, lang, source)).searchParams.has('from')).toBe(false);

    const plan = new URL(planStudioUrl('Plan-AbC', lang, source));
    expect(plan.origin).toBe('https://tmcstudio.app');
    expect(plan.pathname).toBe('/import/plan/Plan-AbC');
    expect(Object.fromEntries(plan.searchParams)).toEqual({ lang, utm_source: source });
  });
});
