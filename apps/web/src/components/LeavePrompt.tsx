import { useEffect, useRef, useState } from 'react';
import { hasPageBehind, setExitPrompt, setExitPromptOpen, useDialog, useTranslation } from '@tmc/ui';
import { readContentSiteReturn } from '../lib/contentSiteReturn';
import { useBoardStore } from '../store';
import { useAuthStore } from '../store/useAuthStore';

const isTauri = typeof window !== 'undefined' && '__TAURI_INTERNALS__' in window;

/** How long "Leave" waits for the last change to reach the cloud. */
const SAVE_WAIT_MS = 8000;

/**
 * Back with nothing left to close asks here instead of dropping the coach on the page
 * they came from (a content site, the landing page). A second back leaves.
 */
export function LeavePrompt() {
  const { t, language } = useTranslation();
  const [open, setOpen] = useState(false);
  const stayRef = useRef<HTMLButtonElement>(null);
  const stay = () => { setOpen(false); setExitPromptOpen(false); };
  // Not a layer of its own: back on this question leaves.
  const dialogRef = useDialog(open, stay, { history: false });

  const inCloud = useAuthStore((s) => s.isAuthenticated);
  const projectId = useBoardStore((s) => s.cloudProjectId);
  const isDirty = useBoardStore((s) => s.isDirty);
  const saving = open && inCloud && Boolean(projectId) && isDirty;
  const [gaveUp, setGaveUp] = useState(false);

  useEffect(() => {
    // The desktop app has no back button.
    if (isTauri) return;
    setExitPrompt(() => { setExitPromptOpen(true); setOpen(true); });
    return () => setExitPrompt(null);
  }, []);

  useEffect(() => { if (open) stayRef.current?.focus(); }, [open]);

  useEffect(() => {
    if (!saving) return;
    setGaveUp(false);
    void useBoardStore.getState().saveToCloud();
    const timer = setTimeout(() => setGaveUp(true), SAVE_WAIT_MS);
    return () => clearTimeout(timer);
  }, [saving]);

  if (!open) return null;

  const site = readContentSiteReturn();
  // Polish declines the names: "do Rondopedii".
  const name = site && (language === 'pl' ? site.name.replace(/pedia$/, 'pedii') : site.name);
  const note = saving
    ? t(gaveUp ? 'leavePrompt.notSaved' : 'leavePrompt.saving')
    : !inCloud ? t('leavePrompt.guest')
    : projectId ? t('leavePrompt.saved') : null;

  const leave = () => {
    setOpen(false);
    if (site) window.location.assign(site.href);
    else if (hasPageBehind()) window.history.back();
    else window.location.assign('/');
  };

  return (
    <div className="fixed inset-0 z-[80] flex items-center justify-center bg-black/60 p-4" onClick={stay}>
      <div ref={dialogRef} role="dialog" aria-modal="true" aria-labelledby="leave-prompt-title" tabIndex={-1}
        data-testid="leave-prompt" onClick={(event) => event.stopPropagation()}
        className="w-full max-w-sm rounded-xl border border-border bg-surface p-5 shadow-2xl">
        <h2 id="leave-prompt-title" className="text-lg font-semibold text-text">
          {name ? t('leavePrompt.siteTitle', { site: name }) : t('leavePrompt.title')}
        </h2>
        {note && <p role="status" className="mt-2 text-sm text-muted">{note}</p>}
        <button ref={stayRef} type="button" onClick={stay}
          className="mt-5 min-h-12 w-full rounded-lg bg-accent px-4 font-semibold text-white">{t('leavePrompt.stay')}</button>
        <button type="button" onClick={leave} disabled={saving && !gaveUp}
          className="mt-3 flex min-h-12 w-full items-center justify-center gap-2 rounded-lg border border-border bg-surface2 px-4 font-semibold text-text disabled:opacity-50">
          <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
            <path d="M14 4H6v16h8M11 12h10M17 8l4 4-4 4" />
          </svg>
          {name ? t('leavePrompt.siteLeave', { site: name }) : t('leavePrompt.leave')}
        </button>
      </div>
    </div>
  );
}
