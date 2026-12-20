import { describe, expect, it } from 'vitest';
import { drillStudioUrl, planStudioUrl } from './drill-detail';

describe('drillStudioUrl', () => {
  it('generates correct URL for Polish language', () => {
    const url = drillStudioUrl('abc123', 'pl', 'test');
    expect(url).toBe('https://tmcstudio.app/import/drill/abc123?lang=pl&utm_source=test');
  });

  it('generates correct URL for English language', () => {
    const url = drillStudioUrl('def456', 'en', 'test');
    expect(url).toBe('https://tmcstudio.app/import/drill/def456?lang=en&utm_source=test');
  });

  it('generates correct URL for Spanish language', () => {
    const url = drillStudioUrl('ghi789', 'es', 'test');
    expect(url).toBe('https://tmcstudio.app/import/drill/ghi789?lang=es&utm_source=test');
  });

  it('handles diacritics in query params', () => {
    const url = drillStudioUrl('jkl012', 'pl', 'test', 'testąćę');
    expect(url).toBe('https://tmcstudio.app/import/drill/jkl012?lang=pl&utm_source=test&from=testąćę');
  });

  it('omits from param if not provided', () => {
    const url = drillStudioUrl('mno345', 'en', 'test');
    expect(url).toBe('https://tmcstudio.app/import/drill/mno345?lang=en&utm_source=test');
  });

  it('lowercases the drill code', () => {
    const url = drillStudioUrl('AbC123', 'en', 'test');
    expect(url).toBe('https://tmcstudio.app/import/drill/abc123?lang=en&utm_source=test');
  });
});

describe('planStudioUrl', () => {
  it('generates correct URL for Polish language', () => {
    const url = planStudioUrl('AbC123', 'pl', 'test');
    expect(url).toBe('https://tmcstudio.app/import/plan/AbC123?lang=pl&utm_source=test');
  });

  it('generates correct URL for English language', () => {
    const url = planStudioUrl('DeF456', 'en', 'test');
    expect(url).toBe('https://tmcstudio.app/import/plan/DeF456?lang=en&utm_source=test');
  });

  it('generates correct URL for Spanish language', () => {
    const url = planStudioUrl('GhI789', 'es', 'test');
    expect(url).toBe('https://tmcstudio.app/import/plan/GhI789?lang=es&utm_source=test');
  });

  it('handles diacritics in query params', () => {
    const url = planStudioUrl('JkL012', 'pl', 'testąćę');
    expect(url).toBe('https://tmcstudio.app/import/plan/JkL012?lang=pl&utm_source=testąćę');
  });

  it('preserves case in plan ID', () => {
    const url = planStudioUrl('XyZ789', 'en', 'test');
    expect(url).toBe('https://tmcstudio.app/import/plan/XyZ789?lang=en&utm_source=test');
  });
});