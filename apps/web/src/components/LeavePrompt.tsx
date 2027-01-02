import { useEffect, useState } from 'react';
import { Dialog, PRIMARY, QUIET, hasPageBehind, setExitPrompt, setExitPromptOpen, useTranslation } from '@tmc/ui';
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
  const stay = () => { setOpen(false); setExitPromptOpen(false); };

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

  // Not a layer of its own (history): back on this question leaves.
  return (
    <Dialog size="question" history={false} testId="leave-prompt" onClose={stay}
      title={name ? t('leavePrompt.siteTitle', { site: name }) : t('leavePrompt.title')}>
      {note && <p role="status" className="text-[15px] leading-6 text-muted">{note}</p>}
      <div className="flex flex-col gap-3">
        <button type="button" data-autofocus="" onClick={stay} className={PRIMARY}>{t('leavePrompt.stay')}</button>
        <button type="button" onClick={leave} disabled={saving && !gaveUp} className={QUIET}>
          {name ? t('leavePrompt.siteLeave', { site: name }) : t('leavePrompt.leave')}
        </button>
      </div>
    </Dialog>
  );
}
