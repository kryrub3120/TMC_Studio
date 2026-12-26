import type { MouseEvent } from 'react';
import { askToLeave } from '@tmc/ui';

/**
 * The door to a content site asks what "back" asks. A click that opens a new tab
 * leaves the board where it is, so it goes through as a plain link.
 */
export function askOnExitClick(event: MouseEvent) {
  if (event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
  if (askToLeave()) event.preventDefault();
}
