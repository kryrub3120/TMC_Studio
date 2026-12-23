import { describe, expect, it } from 'vitest';
import { keyCaps } from './shortcutKeys';

describe('keyCaps', () => {
  it('uses the signs of the platform', () => {
    expect(keyCaps('Shift+⌘Z', true)).toEqual(['⇧', '⌘', 'Z']);
    expect(keyCaps('Shift+⌘Z', false)).toEqual(['Shift', 'Ctrl', 'Z']);
    expect(keyCaps('Cmd+Shift+X', false)).toEqual(['Ctrl', 'Shift', 'X']);
    expect(keyCaps('Alt+↓', true)).toEqual(['⌥', '↓']);
  });

  it('keeps plus and minus as keys', () => {
    expect(keyCaps('+', false)).toEqual(['+']);
    expect(keyCaps('-', true)).toEqual(['-']);
  });
});
