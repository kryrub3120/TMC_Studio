/** The question as the stores ask it: see `Question` in Dialog.tsx. */

import { Question } from './Dialog.js';
import { useTranslation } from './i18n.js';

export interface ConfirmModalProps {
  isOpen: boolean;
  title: string;
  description?: string;
  confirmLabel?: string;
  cancelLabel?: string;
  danger?: boolean;
  onConfirm: () => void;
  onCancel: () => void;
}

export function ConfirmModal({ isOpen, title, description, confirmLabel, cancelLabel, danger, onConfirm, onCancel }: ConfirmModalProps) {
  const { t } = useTranslation();
  if (!isOpen) return null;
  return (
    <Question title={title} description={description} danger={danger} onConfirm={onConfirm} onCancel={onCancel}
      confirmLabel={confirmLabel ?? t('confirm.confirm')} cancelLabel={cancelLabel ?? t('confirm.cancel')} />
  );
}
