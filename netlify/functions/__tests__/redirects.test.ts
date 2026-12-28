import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';

const read = (path: string) => readFileSync(new URL(`../../../${path}`, import.meta.url), 'utf8');

// Netlify takes _redirects before netlify.toml, so a rule only in the toml loses to the 404 there.
describe('redirects of TMC Studio', () => {
  it('has every rule of netlify.toml in _redirects, ahead of the 404', () => {
    const file = read('apps/web/public/_redirects').split('\n')
      .filter((line) => line && !line.startsWith('#')).map((line) => line.trim().split(/\s+/).join(' '));
    const toml = [...read('netlify.toml').matchAll(/\[\[redirects\]\]\s+from = "([^"]+)"\s+to = "([^"]+)"\s+status = (\d+)/g)]
      .map(([, from, to, status]) => `${from} ${to} ${status}`);
    expect(toml.length).toBeGreaterThan(5);
    expect(file).toEqual(toml);
    expect(file[0]).toBe('/api/* /.netlify/functions/:splat 200');
  });
});
