import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { flushSync } from 'react-dom';
import { openCaptionEditor } from './captionEditor';

vi.mock('react-dom', () => ({
  flushSync: vi.fn((run: () => void) => run()),
}));

describe('openCaptionEditor', () => {
  beforeEach(() => {
    vi.mocked(flushSync).mockClear();
  });

  it('commits the editor and focuses the input synchronously in the tap gesture', () => {
    const order: string[] = [];
    vi.mocked(flushSync).mockImplementationOnce((run: () => void) => {
      order.push('flush');
      run();
    });
    const focus = vi.fn(() => order.push('focus'));

    openCaptionEditor(() => order.push('open'), { current: { focus } });

    expect(flushSync).toHaveBeenCalledTimes(1);
    expect(order).toEqual(['flush', 'open', 'focus']);
    expect(focus).toHaveBeenCalledTimes(1);
  });

  it('still opens the editor when the input is not mounted yet', () => {
    const open = vi.fn();
    expect(() => openCaptionEditor(open, { current: null })).not.toThrow();
    expect(open).toHaveBeenCalledTimes(1);
  });

  it('is wired into the MotionBar Caption button instead of autoFocus', () => {
    const source = readFileSync(join(__dirname, 'MotionBar.tsx'), 'utf8');
    expect(source).toContain('openCaptionEditor(() => setDraft(caption), captionInput)');
    expect(source).toContain('ref={captionInput}');
    expect(source).toContain('onClick={stopAnd(editCaption)}');
    expect(source).not.toContain('autoFocus');
  });
});
