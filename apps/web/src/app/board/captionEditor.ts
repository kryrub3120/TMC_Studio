import { flushSync } from 'react-dom';

/**
 * Opens the Caption editor and focuses its text field inside the tap gesture.
 * iOS Safari shows the on-screen keyboard only when focus() runs in the same
 * task as the touch; autoFocus and effects run too late.
 */
export function openCaptionEditor(
  open: () => void,
  input: { current: { focus: () => void } | null },
): void {
  flushSync(open);
  input.current?.focus();
}
