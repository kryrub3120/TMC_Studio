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

  it('opts the store into Zryw without changing the shared stylesheet', () => {
    expect(read('./styles.css')).not.toMatch(/identity\.css/);
    expect(read('../../../apps/store/src/index.css')).toContain('@tmc/site-kit/identity.css');
    expect(read('../../../apps/store/index.html')).toContain('<body data-identity="zryw" data-product="store">');
  });
});

function luminance(hex: string) {
  const [r, g, b] = [1, 3, 5].map(offset => {
    const channel = parseInt(hex.slice(offset, offset + 2), 16) / 255;
    return channel <= 0.04045 ? channel / 12.92 : ((channel + 0.055) / 1.055) ** 2.4;
  });
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}

it.each(['light', 'dark'])('keeps Studio buttons at AA contrast on %s surfaces', surface => {
  const token = (name: string) => {
    const value = identity.match(new RegExp(`--studio-${surface}-${name}: (#[0-9a-f]{6});`, 'i'))?.[1];
    expect(value).toBeDefined();
    return luminance(value!);
  };
  const text = token('text');
  for (const background of [token('bg'), token('hover')]) {
    expect((Math.max(background, text) + 0.05) / (Math.min(background, text) + 0.05)).toBeGreaterThanOrEqual(4.5);
  }
});
