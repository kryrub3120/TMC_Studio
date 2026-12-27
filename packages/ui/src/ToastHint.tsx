/**
 * ToastHint - a small message at the bottom of the screen, one at a time.
 * An error stays until it is closed; only that one takes touches.
 */

import React from 'react';

export interface ToastHintProps {
  toast: { id: string; message: string; kind: 'done' | 'info' | 'error'; action?: { label: string; run: () => void } } | null;
  onClose: () => void;
  closeLabel: string;
}

/** ToastHint Component */
export const ToastHint: React.FC<ToastHintProps> = ({ toast, onClose, closeLabel }) => {
  // The list of projects and the options of an effect stand at the bottom: the note goes above them.
  const strip = toast ? document.querySelector('[data-testid="library-strip"], .coach-above .coach-group') : null;
  const bottom = strip ? window.innerHeight - strip.getBoundingClientRect().top + 8 : undefined;
  const error = toast?.kind === 'error';
  // The status region stays in the page, so that a screen reader notices what appears in it.
  // An alert is announced when it appears, so it is there only with an error.
  return (
    <div className="fixed bottom-24 left-1/2 -translate-x-1/2 z-toast pointer-events-none w-max max-w-[calc(100vw-2rem)]"
      // Above an open window, such as the presentation with its "Save PDF".
      style={{ zIndex: 'calc(var(--z-palette) + 1)', bottom }}>
      <div role="status">{toast && !error && <Card key={toast.id} tick={toast.kind === 'done'} message={toast.message}>
        {toast.action && (
          <button type="button" data-testid="toast-action" onClick={() => { onClose(); toast.action!.run(); }}
            className="pointer-events-auto -my-2 -mr-2 h-11 shrink-0 rounded-lg px-3 text-sm font-bold text-accent hover:underline">
            {toast.action.label}
          </button>
        )}
      </Card>}</div>
      {toast && error && (
        <div role="alert">
          <Card key={toast.id} error message={toast.message}>
            <button type="button" data-testid="toast-close" aria-label={closeLabel} onClick={onClose}
              className="pointer-events-auto -my-2 -mr-3 flex h-11 w-11 shrink-0 items-center justify-center rounded-lg text-muted hover:text-text">
              <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.6" strokeLinecap="round" aria-hidden="true">
                <path d="M5 5l14 14M19 5L5 19" />
              </svg>
            </button>
          </Card>
        </div>
      )}
    </div>
  );
};

function Card({ tick, error, message, children }: { tick?: boolean; error?: boolean; message: string; children?: React.ReactNode }) {
  return (
    <div data-testid="toast" className={`motion-safe:animate-toast flex items-center gap-2 rounded-lg border bg-surface/95 px-4 py-2 shadow-lg backdrop-blur-sm ${error ? 'border-red-500' : 'border-border'}`}>
      {tick && <span aria-hidden="true" className="font-bold text-accent">✓</span>}
      <p className="text-sm text-text">{message}</p>
      {children}
    </div>
  );
}

export default ToastHint;
