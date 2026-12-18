import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { describe, expect, it } from 'vitest';

const read = (path: string) => readFileSync(fileURLToPath(new URL(path, import.meta.url)), 'utf8');
const identity = read('./identity.css');

/** Selectors of every rule, without comments, @-rules and declarations. */
function selectors(css: string): string[] {
  const clean = css.replace(/\/\*[\s\S]*?\*\//g, '');
  return [...clean.matchAll(/([^{};]+)\{/g)]
    .map((match) => match[1].trim())
    .filter((selector) => selector && !selector.startsWith('@'));
}

describe('identity.css (Zryw + Razem, opt-in)', () => {
  it('scopes every rule under [data-identity="zryw"]', () => {
    const list = selectors(identity);
    expect(list.length).toBeGreaterThan(0);
    for (const selector of list) {
      for (const part of selector.split(',')) {
        expect(part.trim(), selector).toMatch(/^\[data-identity='zryw'\]/);
      }
    }
  });

  it('never targets ids, :root, .dark or bare elements', () => {
    for (const selector of selectors(identity)) {
      expect(selector).not.toMatch(/#|:root|\.dark\b|(^|[\s>+~])(html|body|button|input|h1|h2|header|main)\b/);
    }
  });

  it('keeps print untouched: no rules outside the scoped tokens apply to print', () => {
    const outsideScreen = identity.replace(/@media screen \{[\s\S]*$/, '');
    expect(outsideScreen).not.toMatch(/font-family|text-transform|border-radius/);
  });

  it('is not pulled in by the shared styles or by the store', () => {
    expect(read('./styles.css')).not.toMatch(/identity\.css/);
    expect(read('../../../apps/store/src/index.css')).not.toMatch(/identity\.css/);
  });
});
