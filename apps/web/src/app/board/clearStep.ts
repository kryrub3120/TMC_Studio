import type { useTranslation } from '@tmc/ui';
import { useBoardStore } from '../../store';
import { useUIStore } from '../../store/useUIStore';

/** Ask, then empty the current step, for a clean pitch. Undo brings everything back. */
export function confirmClearStep(t: ReturnType<typeof useTranslation>['t']): void {
  const ui = useUIStore.getState();
  ui.pause();
  ui.showConfirmModal({
    title: t('commands.confirm.clearAllTitle'),
    description: t('commands.confirm.clearAllDescription'),
    confirmLabel: t('commands.confirm.clearAllConfirm'),
    danger: true,
    onConfirm: () => {
      useBoardStore.getState().setElements([]);
      useBoardStore.getState().clearSelection();
      ui.showToast(t('commands.toast.allElementsCleared'));
      ui.closeConfirmModal();
    },
  });
}
