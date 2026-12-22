// @ts-expect-error vitest is provided by the workspace test runner, not declared in @tmc/board.
import { describe, expect, it, vi } from 'vitest';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { dirname, resolve } from 'node:path';

// TextNode pulls in react-konva, whose Node entry requires the native `canvas`
// package. The function under test is pure, so stub the Konva components.
vi.mock('react-konva', () => ({
  Group: () => null,
  Text: () => null,
  Rect: () => null,
  Shape: () => null,
}));

import { textFontStack } from './TextNode.js';

const INTER_STACK = "'Inter Variable', Inter, system-ui, -apple-system, sans-serif";

function readTextNodeSource(): string {
  const here = dirname(fileURLToPath(import.meta.url));
  return readFileSync(resolve(here, 'TextNode.tsx'), 'utf8');
}

describe('textFontStack', () => {
  it('uses the loaded Inter Variable stack for missing or Inter families', () => {
    expect(textFontStack(undefined)).toBe(INTER_STACK);
    expect(textFontStack('')).toBe(INTER_STACK);
    expect(textFontStack('Inter')).toBe(INTER_STACK);
    expect(textFontStack('Inter Variable')).toBe(INTER_STACK);
  });

  it('appends sans-serif fallbacks to other single family names', () => {
    expect(textFontStack('Georgia')).toBe('Georgia, system-ui, sans-serif');
  });

  it('leaves an existing font stack unchanged', () => {
    const stack = "'Inter Variable', Inter, system-ui, sans-serif";
    expect(textFontStack(stack)).toBe(stack);
  });
});

describe('TextNode chip padding and font wiring', () => {
  const source = readTextNodeSource();

  it('uses roomier chip padding', () => {
    expect(source).toMatch(/const CHIP_PAD_X = 12;/);
    expect(source).toMatch(/const CHIP_PAD_Y = 8;/);
  });

  it('passes the resolved font stack to Konva instead of the raw family', () => {
    expect(source).not.toContain('fontFamily={text.fontFamily}');
    expect(source).toContain('fontFamily={textFontStack(text.fontFamily)}');
  });
});
