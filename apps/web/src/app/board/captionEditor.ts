import { flushSync } from 'react-dom';

/** Lets other parts of Focus open the caption of the current step; set by the MotionBar. */
export const stepCaption: { edit: (() => void) | null } = { edit: null };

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
