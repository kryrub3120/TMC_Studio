import { readFileSync } from 'fs';
import { describe, expect, it } from 'vitest';

describe('security.txt', () => {
  it('should have correct contact info', () => {
    const file = readFileSync(
      '/home/runner/work/TMC_Studio/TMC_Studio/apps/web/public/.well-known/security.txt',
      'utf8'
    );
    const contactLines = file
      .split('\n')
      .filter((line) => line.startsWith('Contact:'));
    expect(contactLines).toHaveLength(1);
    expect(contactLines[0]).toMatch(
      'Contact: mailto:privacy@tacticsmadeclear.store'
    );
    expect(file).not.toContain('gmail.com');
  });

  it('should have valid expiration date', () => {
    const file = readFileSync(
      '/home/runner/work/TMC_Studio/TMC_Studio/apps/web/public/.well-known/security.txt',
      'utf8'
    );
    const expiresLine = file
      .split('\n')
      .find((line) => line.startsWith('Expires:'));
    expect(expiresLine).toBeDefined();
    const expiresDate = new Date(
      expiresLine!.replace('Expires:', '').trim()
    );
    expect(expiresDate.getTime()).toBeGreaterThan(
      new Date('2026-12-20').getTime()
    );
    expect(expiresDate.getTime()).toBeLessThan(
      new Date('2027-12-20').getTime()
    );
  });

  it('should have correct canonical link', () => {
    const file = readFileSync(
      '/home/runner/work/TMC_Studio/TMC_Studio/apps/web/public/.well-known/security.txt',
      'utf8'
    );
    const canonicalLine = file
      .split('\n')
      .find((line) => line.startsWith('Canonical:'));
    expect(canonicalLine).toBe('Canonical: https://tmcstudio.app/.well-known/security.txt');
  });
});
