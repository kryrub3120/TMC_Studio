import { describe, it, expect } from 'vitest';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { dirname, resolve } from 'node:path';

const here = dirname(fileURLToPath(import.meta.url));
const read = (file: string) => readFileSync(resolve(here, file), 'utf8');

// Minimum touch targets for coarse pointers in BottomSheet (audit #251, P2).
describe('BottomSheet touch targets (@media(pointer:coarse))', () => {
  it('close button grows to 44 px on coarse pointers and centers its icon', () => {
    const source = read('BottomSheet.tsx');
    const buttonMatch = source.match(/<button[\s\S]*?<\/button>/);
    expect(buttonMatch).not.toBeNull();
    const button = buttonMatch?.[0] ?? '';
    expect(button).toContain('bottomSheet.closeInspector');
    expect(button).toContain('[@media(pointer:coarse)]:min-h-11');
    expect(button).toContain('[@media(pointer:coarse)]:min-w-11');
    expect(button).toContain('flex items-center justify-center');
  });

  it('drag handle is at least 44 px tall on coarse pointers', () => {
    const source = read('BottomSheet.tsx');
    const handle = source.match(/<div[^>]*onTouchStart=\{handleDragStart\}[^>]*>/);
    expect(handle).not.toBeNull();
    const handleTag = handle?.[0] ?? '';
    expect(handleTag).toContain('[@media(pointer:coarse)]:min-h-11');
    expect(handleTag).toContain('items-center');
  });
});
