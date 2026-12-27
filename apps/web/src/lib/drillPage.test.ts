import { describe, expect, it } from 'vitest';
import { drillPageOf } from './drillPage';

const translations = [{ locale: 'en', slug: 'four-v-two' }, { locale: 'pl', slug: 'cztery-na-dwa' }];

describe('drillPageOf', () => {
  it('links to the page in the language of the coach', () => {
    expect(drillPageOf('rondo', translations, 'pl')).toEqual({ url: 'https://rondopedia.com/pl/ronda/cztery-na-dwa/', site: 'Rondopedia' });
  });
  it('falls back to English, with the English address', () => {
    expect(drillPageOf('rondo', translations, 'es')?.url).toBe('https://rondopedia.com/rondos/four-v-two/');
  });
  it('gives nothing without a page', () => {
    expect(drillPageOf('rondo', [], 'pl')).toBeNull();
    expect(drillPageOf('other', translations, 'pl')).toBeNull();
  });
});
