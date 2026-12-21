import { describe, it, expect } from 'vitest';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { dirname, resolve } from 'node:path';
import { en } from './locales/en.js';
import { pl } from './locales/pl.js';
import { es } from './locales/es.js';

function getSavePercent(dict: unknown): unknown {
  const pricing = (dict as Record<string, unknown>).pricing;
  const billing = (pricing as Record<string, unknown>).billing;
  return (billing as Record<string, unknown>).savePercent;
}

describe('pricing.billing.savePercent', () => {
  it('exists in en, pl and es with {{percent}} placeholder', () => {
    for (const dict of [en, pl, es]) {
      const value = getSavePercent(dict);
      expect(typeof value).toBe('string');
      expect(value as string).toContain('{{percent}}');
    }
  });

  it('does not contain the English word "Save" in pl and es', () => {
    expect(getSavePercent(pl) as string).not.toContain('Save');
    expect(getSavePercent(es) as string).not.toContain('Save');
  });

  it('PricingModal.tsx does not hardcode the English badge', () => {
    const here = dirname(fileURLToPath(import.meta.url));
    const source = readFileSync(resolve(here, 'PricingModal.tsx'), 'utf8');
    expect(source).not.toContain('Save {SAVE_PERCENT}');
  });
});
