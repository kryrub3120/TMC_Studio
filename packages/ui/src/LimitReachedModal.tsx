/**
 * Limit Reached Modal - Explain limits and guide user to next step
 * TMC Studio - Product-Led Growth UX
 */

import { useMemo } from 'react';
import { useTranslation } from './i18n.js';
import { useDialog } from './useDialog.js';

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
  onUpgrade,
  onClose,
  onSeePlans,
}: LimitReachedModalProps) {
  const { t } = useTranslation();
  const dialogRef = useDialog(isOpen, onClose);
  const content = useMemo(() => {
    const isGuest = type.startsWith('guest');
    const isStep = type.includes('step');
    const resourceName = t(`limits.${isStep ? 'steps' : 'projects'}`);
    const resourceNameSingular = t(`limits.${isStep ? 'step' : 'project'}`);
    
    // Mikro-kontekst: co dokładnie user zrobił
    const context = currentCount === 1 
      ? t('limits.guestOne', { count: currentCount, resource: resourceNameSingular })
      : t('limits.guestMany', { count: currentCount, resource: resourceName });
    
    const freeContext = currentCount === 1
      ? t('limits.freeOne', { count: currentCount, resource: resourceNameSingular, max: maxCount })
      : t('limits.freeMany', { count: currentCount, resource: resourceName });
    
    if (isGuest) {
      return {
        title: t('limits.guestTitle'),
        context,
        description: t('limits.guestDescription'),
        benefits: t('limits.guestBenefits').split('|'),
        primaryCTA: t('limits.continueFree'),
        primaryAction: onSignup,
        progressLabel: t('limits.guestUsage'),
      };
    } else {
      return {
        title: t('limits.freeTitle'),
        context: freeContext,
        description: t('limits.freeDescription'),
        benefits: t('limits.proBenefits').split('|'),
        primaryCTA: t('limits.upgradePro'),
        primaryAction: onUpgrade,
        progressLabel: t('limits.freePlan'),
      };
    }
  }, [type, currentCount, maxCount, onSignup, onUpgrade, t]);

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-modal flex items-center justify-center p-4">
      {/* Backdrop */}
      <div 
        className="absolute inset-0 bg-black/60 backdrop-blur-sm"
        onClick={onClose}
      />
      
      {/* Modal */}
      <div
        ref={dialogRef}
        tabIndex={-1}
        role="dialog"
        aria-modal="true"
        aria-labelledby="limit-modal-title"
        className="relative max-h-full w-full max-w-md overflow-y-auto overscroll-contain rounded-2xl border border-border bg-surface shadow-2xl outline-none"
      >
        {/* Close button */}
        <button
          type="button"
          onClick={onClose}
          aria-label={t('common.close')}
          className="absolute right-2 top-2 flex h-11 w-11 items-center justify-center rounded-lg transition-colors hover:bg-surface2"
        >
          <svg className="w-5 h-5 text-muted" fill="none" viewBox="0 0 24 24" stroke="currentColor">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
          </svg>
        </button>

        {/* Content */}
        <div className="p-6 text-center sm:p-8">
          {/* Title */}
          <h2 id="limit-modal-title" className="mb-3 px-8 text-2xl font-bold text-text">
            {content.title}
          </h2>
          
          {/* Mikro-kontekst: co user zrobił */}
          <p className="text-text text-sm mb-4 font-medium">
            {content.context}
          </p>
          
          {/* Progress indicator */}
          <div className="mb-6 px-4">
            <div className="flex items-center justify-between text-xs text-muted mb-1.5">
              <span>{content.progressLabel}</span>
              <span className="font-mono font-semibold">{currentCount} / {maxCount}</span>
            </div>
            <div className="h-2 bg-surface2 rounded-full overflow-hidden">
              <div 
                className="h-full bg-accent transition-all duration-300 rounded-full"
                style={{ width: `${(currentCount / maxCount) * 100}%` }}
              />
            </div>
          </div>
          
          {/* Description */}
          <p className="text-muted text-sm mb-6 leading-relaxed">
            {content.description}
          </p>
          
          {/* Benefits */}
          <div className="bg-surface2 border border-border rounded-xl p-4 mb-6 text-left">
            <p className="text-xs font-semibold text-muted uppercase tracking-wide mb-3">
              {t('limits.whatYouGet')}
            </p>
            <ul className="space-y-2">
              {content.benefits.map((benefit, index) => (
                <li key={index} className="flex items-center gap-2 text-text text-sm">
                  <svg className="w-5 h-5 text-accent flex-shrink-0" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" />
                  </svg>
                  <span>{benefit}</span>
                </li>
              ))}
            </ul>
          </div>
          
          {/* CTAs */}
          <div className="space-y-3">
            {/* Primary CTA */}
            <button
              onClick={content.primaryAction}
              className="w-full px-6 py-3 bg-accent hover:bg-accent-hover text-[#062016] font-semibold rounded-lg transition-colors"
            >
              {content.primaryCTA}
            </button>
            
            {type === 'guest-project' && onReplaceGuestBoard && (
              <button
                onClick={() => {
                  if (window.confirm(t('limits.replaceConfirm'))) onReplaceGuestBoard();
                }}
                className="w-full px-4 py-3 text-sm text-text border border-border rounded-lg hover:bg-surface2"
              >
                {t('limits.replaceBoard')}
              </button>
            )}
            <button
              onClick={onSeePlans}
              className="w-full min-h-11 px-6 py-2 text-sm text-muted hover:text-text transition-colors"
            >
              {t('limits.comparePlans')}
            </button>
            
            {/* Microcopy - reassuring */}
            <p className="text-xs text-muted text-center pt-1">
              {t('limits.reassurance')}
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}
