import { readdirSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';

// Netlify deploys every top-level file in netlify/functions as a function (helpers included)
// and rejects a name with anything but letters, digits, "_" and "-".
describe('netlify/functions file names', () => {
  it('are valid Netlify function names', () => {
    const files = readdirSync(join(__dirname, '..'), { withFileTypes: true })
      .filter((entry) => entry.isFile() && /\.(ts|js|mjs|cjs)$/.test(entry.name))
      .map((entry) => entry.name);
    expect(files.length).toBeGreaterThan(0);
    expect(files.filter((name) => !/^[A-Za-z0-9_-]+\.(ts|js|mjs|cjs)$/.test(name))).toEqual([]);
  });
});
