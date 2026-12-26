import { useEffect, useRef } from 'react';
import { useLayer } from './backStack.js';

/** Open dialogs, the newest last. Only the last one answers the keyboard. */
const openDialogs: object[] = [];

/** True while a dialog is open: the board's own shortcuts must stay quiet. */
export function isDialogOpen(): boolean {
  return openDialogs.length > 0;
}

const FOCUSABLE =
  'a[href], button:not([disabled]), input:not([disabled]), select:not([disabled]), textarea:not([disabled])';

/**
 * Keyboard and focus for a modal dialog: Escape closes only the top one and
 * never reaches the board, Tab stays inside, focus goes back when it closes.
 * Put the returned ref on the element with role="dialog" and tabIndex={-1}.
 *
 * @param onClose leave undefined while the dialog must not be closed
 * @param history false for a window that back must not close (the "leave?" question)
 */
export function useDialog(isOpen: boolean, onClose?: () => void, { history = true } = {}) {
  const dialogRef = useRef<HTMLDivElement>(null);
  const onCloseRef = useRef(onClose);
  onCloseRef.current = onClose;
  useLayer(isOpen && history, onClose);

  useEffect(() => {
    if (!isOpen) return;
    const token = {};
    openDialogs.push(token);
    const previous = document.activeElement as HTMLElement | null;
    dialogRef.current?.focus({ preventScroll: true });

    const onKeyDown = (e: KeyboardEvent) => {
      if (openDialogs[openDialogs.length - 1] !== token) return;
      if (e.key === 'Escape') {
        e.preventDefault();
        e.stopImmediatePropagation();
        onCloseRef.current?.();
        return;
      }
      const dialog = dialogRef.current;
      if (e.key !== 'Tab' || !dialog) return;
      const items = dialog.querySelectorAll<HTMLElement>(FOCUSABLE);
      const first = items[0];
      const last = items[items.length - 1];
      const active = document.activeElement;
      if (!first || !last) {
        e.preventDefault();
      } else if (e.shiftKey ? active === first || active === dialog : active === last) {
        e.preventDefault();
        (e.shiftKey ? last : first).focus();
      } else if (!dialog.contains(active)) {
        e.preventDefault();
        first.focus();
      }
    };
    // Capture, so that menus and panels under the dialog do not answer Escape too.
    window.addEventListener('keydown', onKeyDown, true);
    return () => {
      window.removeEventListener('keydown', onKeyDown, true);
      openDialogs.splice(openDialogs.indexOf(token), 1);
      if (previous?.isConnected) previous.focus({ preventScroll: true });
    };
  }, [isOpen]);

  return dialogRef;
}
