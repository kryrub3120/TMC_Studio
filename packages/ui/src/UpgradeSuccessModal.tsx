/**
 * Upgrade Success Modal - shown after returning from a successful checkout,
 * first while the subscription activates, then with what the plan includes.
 */

import { useTranslation } from './i18n.js';
import { useDialog } from './useDialog.js';
import { CloseButton } from './CloseButton.js';

interface UpgradeSuccessModalProps {
  isOpen: boolean;
  onClose: () => void;
  /** A Team just bought and not yet set up: the main button goes there. */
  onCreateTeam?: () => void;
  plan: 'pro' | 'team';
  mode?: 'activating' | 'success'; // activating = loading, success = celebration
}

export function UpgradeSuccessModal({
  isOpen,
  onClose,
  onCreateTeam,
  plan,
  mode = 'success',
}: UpgradeSuccessModalProps) {
  const { t } = useTranslation();
  const isActivating = mode === 'activating';
  const dialogRef = useDialog(isOpen, isActivating ? undefined : onClose);

  if (!isOpen) return null;

  // The same list the price list shows, so the two never promise different things.
  const features = t(`pricing.plans.${plan}.features`).split('|');

  return (
    <div className="fixed inset-0 z-modal flex items-center justify-center p-4">
      {/* Backdrop */}
      <div
        className="absolute inset-0 bg-black/60 backdrop-blur-sm"
        onClick={isActivating ? undefined : onClose}
      />

      {/* Modal */}
      <div
        ref={dialogRef}
        tabIndex={-1}
        role="dialog"
        aria-modal="true"
        aria-labelledby="upgrade-success-title"
        aria-busy={isActivating}
        className="relative max-h-full w-full max-w-md overflow-y-auto overscroll-contain rounded-2xl border border-border bg-surface p-6 text-center shadow-2xl outline-none sm:p-8"
      >
        {!isActivating && <CloseButton corner data-testid="upgrade-close" onClick={onClose} />}

        {/* Icon */}
        <div className="mx-auto mb-5 flex h-14 w-14 items-center justify-center rounded-full bg-accent/15">
          {isActivating ? (
            <span className="h-7 w-7 animate-spin rounded-full border-2 border-accent/30 border-t-accent motion-reduce:animate-none" />
          ) : (
            <svg className="h-7 w-7 text-accent" fill="none" viewBox="0 0 24 24" stroke="currentColor" aria-hidden="true">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.5} d="M5 13l4 4L19 7" />
            </svg>
          )}
        </div>

        <h2 id="upgrade-success-title" className="text-2xl font-bold text-text">
          {isActivating
            ? t('upgradeSuccess.activatingTitle')
            : t('upgradeSuccess.title', { plan: t(`pricing.plans.${plan}.name`) })}
        </h2>
        <p className="mt-2 text-sm text-muted">
          {t(isActivating ? 'upgradeSuccess.activatingDescription' : 'upgradeSuccess.description')}
        </p>

        {!isActivating && (
          <>
            <ul className="my-6 space-y-2.5 rounded-xl border border-border bg-surface2 p-4 text-left">
              {features.map((feature) => (
                <li key={feature} className="flex items-start gap-2 text-sm text-text">
                  <svg className="h-5 w-5 shrink-0 text-accent" fill="none" viewBox="0 0 24 24" stroke="currentColor" aria-hidden="true">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" />
                  </svg>
                  <span>{feature}</span>
                </li>
              ))}
            </ul>
            <button
              type="button"
              onClick={onCreateTeam ?? onClose}
              className="min-h-11 w-full rounded-lg bg-accent px-4 py-3 font-semibold text-[#062016] transition-colors hover:bg-accent-hover"
            >
              {t(onCreateTeam ? 'upgradeSuccess.createTeam' : 'upgradeSuccess.cta')}
            </button>
          </>
        )}
      </div>
    </div>
  );
}
