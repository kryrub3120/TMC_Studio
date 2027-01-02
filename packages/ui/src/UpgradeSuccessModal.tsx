/**
 * Upgrade Success Modal - shown after returning from a successful checkout,
 * first while the subscription activates, then with what the plan includes.
 */

import { useTranslation } from './i18n.js';
import { Benefits, Dialog } from './Dialog.js';
import { PRIMARY } from './dialogStyles.js';

interface UpgradeSuccessModalProps {
  isOpen: boolean;
  onClose: () => void;
  /** A Team just bought and not yet set up: the main button goes there. */
  onCreateTeam?: () => void;
  plan: 'pro' | 'team';
  mode?: 'activating' | 'success'; // activating = loading, success = celebration
}

export function UpgradeSuccessModal({ isOpen, onClose, onCreateTeam, plan, mode = 'success' }: UpgradeSuccessModalProps) {
  const { t } = useTranslation();
  if (!isOpen) return null;

  if (mode === 'activating') {
    return (
      <Dialog busy title={t('upgradeSuccess.activatingTitle')} description={t('upgradeSuccess.activatingDescription')}>
        <span className="h-7 w-7 animate-spin rounded-full border-2 border-accent/30 border-t-accent motion-reduce:animate-none" />
      </Dialog>
    );
  }
  return (
    <Dialog onClose={onClose} closeTestId="upgrade-close" description={t('upgradeSuccess.description')}
      title={t('upgradeSuccess.title', { plan: t(`pricing.plans.${plan}.name`) })}>
      {/* The same list the price list shows, so the two never promise different things. */}
      <Benefits items={t(`pricing.plans.${plan}.features`).split('|')} />
      <button type="button" onClick={onCreateTeam ?? onClose} className={PRIMARY}>
        {t(onCreateTeam ? 'upgradeSuccess.createTeam' : 'upgradeSuccess.cta')}
      </button>
    </Dialog>
  );
}
