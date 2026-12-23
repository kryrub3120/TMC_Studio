import { describe, it, expect } from 'vitest';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { dirname, resolve } from 'node:path';

const COARSE_MIN_HEIGHT = '[@media(pointer:coarse)]:min-h-11';

function readSource(file: string): string {
  const here = dirname(fileURLToPath(import.meta.url));
  return readFileSync(resolve(here, file), 'utf8');
}

function countOccurrences(source: string, needle: string): number {
  return source.split(needle).length - 1;
}

describe('touch targets on coarse pointers', () => {
  it('TopBar.tsx enlarges the bar actions, ToolMenuButton, inspector toggle and account buttons', () => {
    const source = readSource('TopBar.tsx');
    // The shared shape of search, export, share and help; ToolMenuButton, inspector toggle,
    // account sign-in button and account avatar button.
    const fixedButtons = 5;
    expect(countOccurrences(source, COARSE_MIN_HEIGHT)).toBeGreaterThanOrEqual(fixedButtons);
  });

  it('SmartBottomBar.tsx enlarges playback controls, duration select, add step and collapse toggle', () => {
    const source = readSource('SmartBottomBar.tsx');
    // Previous, play/pause, next, loop, duration select, add step, collapse toggle.
    const fixedControls = 7;
    expect(countOccurrences(source, COARSE_MIN_HEIGHT)).toBeGreaterThanOrEqual(fixedControls);
  });
});