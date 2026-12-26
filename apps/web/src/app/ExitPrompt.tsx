/**
 * "Leave the app?" — asked once when back is pressed on the bare board, so a coach
 * never drops out of TMC Studio by accident. A second back leaves.
 */

import { useEffect, useState } from 'react';
import { isDialogOpen, setEscapeGuard, setExitPrompt, setExitPromptOpen, useDialog, useTranslation } from '@tmc/ui';
import { readContentSiteReturn } from '../lib/contentSiteReturn';
import { useAuthStore } from '../store/useAuthStore';
import { useBoardStore } from '../store';
import { useUIStore } from '../store/useUIStore';

/** Longest wait for the last change to reach the account before leaving. */
const SAVE_WAIT = 3000;

export function ExitPrompt() {
  const { t } = useTranslation();
  const [open, setOpen] = useState(false);
  const [leaving, setLeaving] = useState(false);
  const signedIn = useAuthStore((s) => s.isAuthenticated);
  const dirty = useBoardStore((s) => s.isDirty);
  const site = open ? readContentSiteReturn() : null;

  useEffect(() => {
    // Escape drops a selection or a drawing tool on the pitch before it closes anything.
    setEscapeGuard(() => isDialogOpen()
      || Boolean(document.querySelector('[data-menu-backdrop], .player-wheel'))
      || (Boolean(document.querySelector('.board-page'))
        && (useBoardStore.getState().selectedIds.length > 0 || useUIStore.getState().activeTool !== null)));
    // The desktop app has no back button and nowhere else to go.
    if ('__TAURI_INTERNALS__' in window) return;
    setExitPrompt(() => setOpen(true));
    return () => setExitPrompt(null);
  }, []);

  useEffect(() => {
    setExitPromptOpen(open);
  }, [open]);

  const stay = () => setOpen(false);
  const dialogRef = useDialog(open, stay, { history: false });

  if (!open) return null;

  const leave = async () => {
    setLeaving(true);
    if (signedIn && dirty) {
      await Promise.race([
        useBoardStore.getState().manualSave(),
        new Promise((resolve) => setTimeout(resolve, SAVE_WAIT)),
      ]).catch(() => {});
    }
    // Not history.back(): after a payment the page before this one is Stripe.
    window.location.assign(site?.href ?? '/');
  };

  return (
    <div className="fixed inset-0 z-[300] flex items-center justify-center bg-black/60 p-4 print:hidden">
      <div ref={dialogRef} tabIndex={-1} role="dialog" aria-modal="true" aria-labelledby="exit-title" data-testid="exit-prompt"
        className="w-full max-w-sm rounded-2xl border border-border bg-surface p-5 text-text shadow-2xl">
        <h2 id="exit-title" className="text-lg font-bold">{t(site ? `exit.title${site.name}` : 'exit.titleApp')}</h2>
        <p className="mt-2 text-sm text-muted">{t(!signedIn ? 'exit.local' : dirty ? 'exit.saving' : 'exit.saved')}</p>
        <div className="mt-5 flex justify-end gap-2">
          <button type="button" data-testid="exit-leave" disabled={leaving} onClick={() => void leave()}
            className="min-h-12 rounded-xl border border-border px-5 text-sm font-semibold hover:bg-surface2 disabled:opacity-50">
            {t('exit.leave')}
          </button>
          <button type="button" data-testid="exit-stay" onClick={stay}
            className="min-h-12 rounded-xl bg-accent px-5 text-sm font-bold text-bg">
            {t('exit.stay')}
          </button>
        </div>
      </div>
    </div>
  );
}
