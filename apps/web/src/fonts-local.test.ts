/**
 * Inter must load from the bundle, not Google Fonts: requesting
 * fonts.googleapis.com sends the user's IP to Google without consent (RODO).
 */
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';

const repoRoot = join(__dirname, '../../..');

describe('local Inter font', () => {
  it.each(['apps/web/index.html', 'netlify.toml'])(
    '%s does not reference Google Fonts',
    (file) => {
      const content = readFileSync(join(repoRoot, file), 'utf8');
      expect(content).not.toContain('fonts.googleapis.com');
      expect(content).not.toContain('fonts.gstatic.com');
    },
  );
});