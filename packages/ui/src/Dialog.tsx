/** The one window over the board, and the one question ("Delete?"). */

import { useEffect, useId, useRef, useState, type ReactNode, type SyntheticEvent } from 'react';
import { createPortal } from 'react-dom';
import { CloseButton } from './CloseButton.js';
import { BACKDROP, DANGER, ERROR, PRIMARY, QUIET, TEXT, TITLE } from './dialogStyles.js';
import { useTranslation } from './i18n.js';
import { useDialog } from './useDialog.js';

const SIZES = {
  question: 'max-w-[400px]',
  window: 'max-w-[440px]',
  steps: 'max-w-[480px]',
};

export interface DialogProps {
  title: ReactNode;
  description?: ReactNode;
  /** Leave undefined while the window must not be closed. */
  onClose?: () => void;
  size?: keyof typeof SIZES;
  /** On a phone it opens at the top, so that the keyboard does not cover the field. */
  hasInput?: boolean;
  role?: 'dialog' | 'alertdialog';
  /** false for a window that back must not close. */
  history?: boolean;
  busy?: boolean;
  testId?: string;
  closeTestId?: string;
  children: ReactNode;
}

// React sends events through a portal to its parent: the board must not hear them.
const stop = (event: SyntheticEvent) => event.stopPropagation();
const QUIET_EVENTS = {
  onPointerDown: stop, onPointerMove: stop, onPointerUp: stop, onMouseDown: stop, onMouseUp: stop,
  onTouchStart: stop, onTouchEnd: stop, onClick: stop, onDoubleClick: stop, onContextMenu: stop, onWheel: stop, onKeyDown: stop, onKeyUp: stop,
};

/** Mount it to open it. The element marked `data-autofocus` gets the focus. */
export function Dialog({
  title, description, onClose, size = 'window', hasInput = false, role = 'dialog', history = true, busy, testId, closeTestId, children,
}: DialogProps) {
  const id = useId();
  const ref = useDialog(true, onClose, { history });
  useEffect(() => {
    ref.current?.querySelector<HTMLElement>('[data-autofocus]')?.focus({ preventScroll: true });
  }, [ref]);
  const question = size === 'question';

  return createPortal(
    <div
      data-touch-layer=""
      {...QUIET_EVENTS}
      className={`fixed inset-0 z-[500] flex justify-center pb-[max(1rem,env(safe-area-inset-bottom))] pl-[max(1rem,env(safe-area-inset-left))] pr-[max(1rem,env(safe-area-inset-right))] pt-[max(1rem,env(safe-area-inset-top))] print:hidden ${hasInput ? 'items-center max-sm:items-start max-sm:pt-[calc(64px+env(safe-area-inset-top))]' : 'items-center'}`}
    >
      <div className={BACKDROP} onClick={onClose} />
      <div
        ref={ref}
        tabIndex={-1}
        role={role}
        aria-modal="true"
        aria-labelledby={`${id}-title`}
        aria-describedby={description ? `${id}-text` : undefined}
        aria-busy={busy}
        data-testid={testId}
        className={`relative flex max-h-full w-full flex-col gap-5 overflow-y-auto overscroll-contain rounded-[20px] border border-border bg-surface p-7 text-left text-text shadow-2xl outline-none max-sm:px-5 max-sm:py-6 [&>*]:shrink-0 ${SIZES[size]} ${
          // The X lies in the corner of the screen: a tall card must not reach under it.
          !question && onClose && !hasInput ? 'max-sm:max-h-[calc(100%-6rem)]' : ''}`}
      >
        {/* First in the window, so that Tab reaches it. */}
        {!question && onClose && <CloseButton corner data-testid={closeTestId} onClick={onClose} />}
        <div className="space-y-2">
          <h2 id={`${id}-title`} className={`break-words ${question ? 'text-xl font-bold leading-[26px] text-text' : TITLE}`}>{title}</h2>
          {description && <p id={`${id}-text`} className={`break-words ${TEXT}`}>{description}</p>}
        </div>
        {children}
      </div>
    </div>,
    document.body,
  );
}

/** Ticks down a list of what a plan gives. */
export function Benefits({ title, items }: { title?: string; items: string[] }) {
  return (
    <div className="space-y-2.5 rounded-xl border border-border bg-surface2 p-4 text-[15px] leading-[22px] text-text">
      {title && <p className="font-bold">{title}</p>}
      <ul className="space-y-2.5">
        {items.map((item) => (
          <li key={item} className="flex items-start gap-2.5">
            <svg className="mt-px h-5 w-5 shrink-0 text-accent" fill="none" viewBox="0 0 24 24" stroke="currentColor" aria-hidden="true">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.5} d="M5 13l4 4L19 7" />
            </svg>
            <span>{item}</span>
          </li>
        ))}
      </ul>
    </div>
  );
}

export interface QuestionProps {
  title: string;
  description?: string;
  confirmLabel: string;
  cancelLabel: string;
  danger?: boolean;
  busy?: boolean;
  error?: string;
  onConfirm: () => void | Promise<void>;
  onCancel: () => void;
  testId?: string;
  confirmTestId?: string;
  cancelTestId?: string;
}

/** Cancel on the left, the action on the right. Enter confirms; a second click does nothing. */
export function Question({
  title, description, confirmLabel, cancelLabel, danger = false, busy = false, error, onConfirm, onCancel,
  testId, confirmTestId, cancelTestId,
}: QuestionProps) {
  const { t } = useTranslation();
  const [running, setRunning] = useState(false);
  const started = useRef(false);
  const working = busy || running;

  const confirm = async () => {
    if (started.current || busy) return;
    started.current = true;
    setRunning(true);
    try {
      await onConfirm();
    } catch (failure) {
      console.error('[Question] Confirm action failed:', failure);
    } finally {
      started.current = false;
      setRunning(false);
    }
  };

  return (
    <Dialog size="question" role="alertdialog" title={title} description={description} busy={working} testId={testId}
      onClose={working ? undefined : onCancel}>
      {error && <p role="alert" className={ERROR}>{error}</p>}
      <div
        // Two long labels do not fit side by side: then the action comes first.
        className="flex flex-wrap-reverse gap-3 [&>button]:w-auto [&>button]:min-w-fit [&>button]:flex-1"
        onKeyDown={(event) => {
          if (event.key !== 'Enter') return;
          event.preventDefault();
          void confirm();
        }}
      >
        <button type="button" className={QUIET} data-autofocus={danger ? '' : undefined} data-testid={cancelTestId} disabled={working} onClick={onCancel}>
          {cancelLabel}
        </button>
        <button type="button" className={danger ? DANGER : PRIMARY} data-autofocus={danger ? undefined : ''} data-testid={confirmTestId} disabled={working} onClick={() => void confirm()}>
          {working ? t('confirm.processing') : confirmLabel}
        </button>
      </div>
    </Dialog>
  );
}
