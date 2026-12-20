import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { describe, expect, it } from 'vitest';

// Kontakt bezpieczeństwa w publicznym pliku: bez prywatnego adresu właściciela (DS-7, #183).
const file = readFileSync(
  fileURLToPath(new URL('../../public/.well-known/security.txt', import.meta.url)),
  'utf8',
);
const field = (name: string) =>
  file.split('\n').filter((line) => line.startsWith(`${name}:`)).map((line) => line.slice(name.length + 1).trim());

describe('security.txt', () => {
  it('has one contact in the tacticsmadeclear.store domain and no Gmail', () => {
    expect(field('Contact')).toEqual(['mailto:privacy@tacticsmadeclear.store']);
    expect(file).not.toMatch(/gmail\.com/i);
  });

  it('expires in the future, at most a year ahead (RFC 9116)', () => {
    const [expires] = field('Expires');
    const time = new Date(expires).getTime();
    expect(Number.isNaN(time)).toBe(false);
    expect(time).toBeGreaterThan(Date.now());
    expect(time - Date.now()).toBeLessThanOrEqual(366 * 24 * 60 * 60 * 1000);
  });

  it('points Canonical at tmcstudio.app', () => {
    expect(field('Canonical')).toEqual(['https://tmcstudio.app/.well-known/security.txt']);
  });
});
