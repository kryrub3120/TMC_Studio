import { readFileSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { describe, expect, it } from 'vitest';
import { textFontStack } from './textFont.js';

const INTER_STACK = "'Inter Variable', Inter, system-ui, -apple-system, sans-serif";

describe('textFontStack', () => {
  it('uses the loaded Inter Variable face for missing or Inter families', () => {
    expect(textFontStack(undefined)).toBe(INTER_STACK);
    expect(textFontStack('')).toBe(INTER_STACK);
    expect(textFontStack('Inter')).toBe(INTER_STACK);
    expect(textFontStack('Inter Variable')).toBe(INTER_STACK);
  });

  it('adds sans-serif fallbacks to another single family', () => {
    expect(textFontStack('Georgia')).toBe('Georgia, system-ui, sans-serif');
  });

  it('leaves a full stack as it is', () => {
    expect(textFontStack("Anton, Impact, sans-serif")).toBe('Anton, Impact, sans-serif');
  });
});

describe('TextNode on the board and in the 2.5D show', () => {
  const here = dirname(fileURLToPath(import.meta.url));
  const source = readFileSync(resolve(here, '../../board/src/TextNode.tsx'), 'utf8');

  it('gives bubbles room around their text', () => {
    expect(source).toMatch(/const CHIP_PAD_X = 12;/);
    expect(source).toMatch(/const CHIP_PAD_Y = 8;/);
  });

  it('draws with the resolved font stack, never the bare family', () => {
    expect(source).not.toContain('fontFamily={text.fontFamily}');
    expect(source.match(/fontFamily=\{textFontStack\(text\.fontFamily\)\}/g)).toHaveLength(2);
  });
});
