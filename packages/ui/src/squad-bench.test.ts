import { describe, it, expect } from 'vitest';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { dirname, resolve } from 'node:path';

const here = dirname(fileURLToPath(import.meta.url));
const read = (file: string) => readFileSync(resolve(here, file), 'utf8');
const count = (source: string, needle: string) => source.split(needle).length - 1;

const COARSE_MIN_HEIGHT = '[@media(pointer:coarse)]:min-h-11';
const COARSE_MIN_WIDTH = '[@media(pointer:coarse)]:min-w-11';

function buttonClassNames(source: string): string[] {
  const result: string[] = [];
  const buttonTag = /<button\b/g;
  let match: RegExpExecArray | null;
  while ((match = buttonTag.exec(source)) !== null) {
    const chunk = source.slice(match.index, match.index + 900);
    const className = chunk.match(/className=(?:"([^"]*)"|\{`([^`]*)`\})/);
    if (className) result.push(className[1] ?? className[2] ?? '');
  }
  return result;
}

describe('SquadBench readability and touch targets', () => {
  const source = read('SquadBench.tsx');

  it('keeps every text size at 11 px or larger', () => {
    const textSizes = [...source.matchAll(/text-\[(\d+)px\]/g)].map((m) => Number(m[1]));
    expect(textSizes.length).toBeGreaterThan(0);
    for (const size of textSizes) expect(size).toBeGreaterThanOrEqual(11);

    const svgSizes = [...source.matchAll(/fontSize=\{?\s*(\d+)/g)].map((m) => Number(m[1]));
    for (const size of svgSizes) expect(size).toBeGreaterThanOrEqual(11);
  });

  it('does not use translucent text or icon colors', () => {
    const translucent = source.match(/\btext-[a-z0-9-]+\/\d+\b/g) ?? [];
    expect(translucent).toEqual([]);
  });

  it('uses full colors for add/empty labels and plus icons', () => {
    expect(source).toContain('<span className="text-[11px] text-text">{t(\'squadBench.empty\')}</span>');
    expect(source).toContain('<span className="text-[11px] text-accent">{t(\'squadBench.add\')}</span>');

    const plusIcons = [
      ...source.matchAll(
        /<svg className="([^"]*)"[^>]*>\s*<line x1="12" y1="5" x2="12" y2="19"[\s\S]*?<\/svg>/g,
      ),
    ].map((m) => m[1]);
    expect(plusIcons.length).toBe(3);
    for (const iconClass of plusIcons) {
      expect(iconClass).toMatch(/\btext-(?:accent|text)\b/);
    }
  });

  it('gives every bench button a 44 px touch target on coarse pointers', () => {
    const buttons = buttonClassNames(source);
    expect(buttons.length).toBeGreaterThanOrEqual(18);
    for (const cls of buttons) {
      // Team dots are hidden on coarse pointers — the same choice is in the team menu.
      if (cls.includes('w-2.5 h-2.5')) continue;
      expect(cls).toContain(COARSE_MIN_HEIGHT);
      expect(cls).toContain(COARSE_MIN_WIDTH);
    }
    expect(count(source, COARSE_MIN_HEIGHT)).toBeGreaterThanOrEqual(18);
    expect(count(source, COARSE_MIN_WIDTH)).toBeGreaterThanOrEqual(18);
  });

  it('hides team dots on coarse pointers', () => {
    expect(source).toContain('flex flex-col gap-1 [@media(pointer:coarse)]:hidden');
  });

  it('reveals the remove button on touch via group-focus-within, not hover', () => {
    const removeButton = source.match(/className="([^"]*rounded-full bg-red-500[^"]*)"/);
    expect(removeButton).not.toBeNull();
    const cls = removeButton?.[1] ?? '';
    expect(cls).toContain('opacity-0');
    expect(cls).toContain('[@media(pointer:fine)]:group-hover:opacity-100');
    expect(cls).toContain('[@media(pointer:coarse)]:group-focus-within:opacity-100');
    expect(cls).toContain(COARSE_MIN_HEIGHT);
    expect(cls).toContain(COARSE_MIN_WIDTH);
  });
});
