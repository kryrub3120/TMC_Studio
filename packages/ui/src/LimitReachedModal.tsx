/**
 * Limit Reached Modal - Explain limits and guide user to next step
 * TMC Studio - Product-Led Growth UX
 */

import { useState } from 'react';
import { useTranslation } from './i18n.js';
import { Benefits, Dialog, Question } from './Dialog.js';
import { LINK, PRIMARY, QUIET } from './dialogStyles.js';

type LimitType =
  | 'guest-step'
  | 'guest-project'
  | 'free-step'
  | 'free-project';

interface LimitReachedModalProps {
  isOpen: boolean;
  type: LimitType;
  currentCount: number;
  maxCount: number;
  onReplaceGuestBoard?: () => void;
  onSignup: () => void;
  /** Guest with a board: create an account and keep it next to the new one. */
  onKeepBoth: () => void;
  onUpgrade: () => void;
  onClose: () => void;
  onSeePlans: () => void;
}

export function LimitReachedModal({
  isOpen,
  type,
  currentCount,
  maxCount,
  onReplaceGuestBoard,
  onSignup,
  onKeepBoth,
  onUpgrade,
  onClose,
  onSeePlans,
}: LimitReachedModalProps) {
  const { t } = useTranslation();
  const [replacing, setReplacing] = useState(false);
  if (!isOpen) return null;

  // A guest only meets this about projects: the step limit opens the Pro window.
  const guest = type === 'guest-project';
  const isStep = type === 'free-step';
  const used = currentCount === 1
    ? t('limits.freeOne', { count: currentCount, resource: t(`limits.${isStep ? 'step' : 'project'}`), max: maxCount })
    : t('limits.freeMany', { count: currentCount, resource: t(`limits.${isStep ? 'steps' : 'projects'}`) });

  return (
    <>
      <Dialog title={t(guest ? 'limits.guestTitle' : 'limits.freeTitle')}
        description={guest ? t('limits.guestDescription') : used} onClose={onClose}>
        {!guest && (
          <div className="flex items-center gap-3 text-sm text-text">
            <div className="h-2 flex-1 overflow-hidden rounded-full bg-surface2">
              <div className="h-full rounded-full bg-accent" style={{ width: `${Math.min(100, (currentCount / maxCount) * 100)}%` }} />
            </div>
            <span className="font-semibold">{currentCount} / {maxCount}</span>
          </div>
        )}
        <Benefits title={t('limits.whatYouGet')} items={t(guest ? 'limits.guestBenefits' : 'limits.proBenefits').split('|')} />
        <div className="flex flex-col gap-3">
          <button type="button" className={PRIMARY} onClick={guest ? () => { onKeepBoth(); onSignup(); } : onUpgrade}>
            {t(guest ? 'limits.keepBoth' : 'limits.upgradePro')}
          </button>
          {guest && onReplaceGuestBoard && (
            <button type="button" className={QUIET} onClick={() => setReplacing(true)}>{t('limits.replaceBoard')}</button>
          )}
          <button type="button" className={`${LINK} self-center`} onClick={onSeePlans}>{t('limits.comparePlans')}</button>
        </div>
        <p className="text-sm text-muted">{t('limits.reassurance')}</p>
      </Dialog>
      {replacing && onReplaceGuestBoard && (
        <Question danger title={t('limits.replaceTitle')} description={t('limits.replaceText')}
          confirmLabel={t('limits.replace')} cancelLabel={t('confirm.cancel')}
          onCancel={() => setReplacing(false)}
          onConfirm={() => { setReplacing(false); onReplaceGuestBoard(); }} />
      )}
    </>
  );
}
