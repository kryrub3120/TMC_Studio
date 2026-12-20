import { pl } from './pl';
import { es } from './es';

describe('Locale files', () => {
  it('should not contain "Guest" in pl.limits', () => {
    const limits = pl.limits;
    Object.values(limits).forEach(value => {
      if (typeof value === 'string') {
        expect(value).not.toContain('Guest');
      }
    });
  });

  it('should not contain "Guest" in es.limits', () => {
    const limits = es.limits;
    Object.values(limits).forEach(value => {
      if (typeof value === 'string') {
        expect(value).not.toContain('Guest');
      }
    });
  });
});