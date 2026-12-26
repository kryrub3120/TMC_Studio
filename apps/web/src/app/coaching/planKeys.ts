/** Keys of one exercise of the plan, on the bar and in the whole plan. */
import type { KeyboardEvent } from 'react';

export interface ItemActions {
  move: (index: number, by: number) => void;
  minutes: (index: number, by: number) => void;
  remove: (index: number) => void;
}

/**
 * Arrows walk between exercises, Alt+arrows move one, − and + change 5 minutes,
 * Delete removes. Handled keys stop here, or they would reach the board.
 */
export function itemKey(event: KeyboardEvent<HTMLElement>, index: number, count: number, actions: ItemActions, vertical = false) {
  // A field inside the row keeps its own keys.
  if ((event.target as HTMLElement).closest('input, textarea, select')) return;
  const [back, forward] = vertical ? ['ArrowUp', 'ArrowDown'] : ['ArrowLeft', 'ArrowRight'];
  const by = event.key === back ? -1 : event.key === forward ? 1 : 0;
  if (by) {
    const to = index + by;
    if (event.altKey) {
      if (to >= 0 && to < count) actions.move(index, by);
    } else {
      const list = event.currentTarget.closest('[data-plan-list]');
      list?.querySelectorAll<HTMLElement>('[data-plan-entry]')[to]?.focus();
    }
  } else if (event.code === 'Minus' || event.code === 'NumpadSubtract') actions.minutes(index, -5);
  else if (event.code === 'Equal' || event.code === 'NumpadAdd') actions.minutes(index, 5);
  else if (event.key === 'Delete' || event.key === 'Backspace') actions.remove(index);
  else return;
  event.preventDefault();
  event.stopPropagation();
}
