import { expect, it } from 'vitest';
import { storeCopy, tools } from './site';

// DS-27: the store hero must not advertise drills that do not exist in the libraries.
it.each(Object.keys(storeCopy) as (keyof typeof storeCopy)[])('%s hero samples are neutral labels', (language) => {
  const { samples } = storeCopy[language];
  // One card per library, so a new library cannot be left out of the hero.
  expect(samples).toHaveLength(tools.length - 1);
  for (const sample of samples) {
    expect(sample).not.toMatch(/\b[RA]-\d{3}\b/);
    expect(sample.toLowerCase()).not.toContain('4v2');
  }
});
