import type { useTranslation } from '@tmc/ui';
import { useBoardStore } from '../../store';
import { useUIStore } from '../../store/useUIStore';

/** Ask, then delete a move. A step change clears the undo history, so it cannot be brought back. */
export function confirmRemoveMove(index: number, t: ReturnType<typeof useTranslation>['t']): void {
  const { steps } = useBoardStore.getState().document;
  const id = steps[index]?.id;
  if (!id || steps.length < 2) return;
  const ui = useUIStore.getState();
  ui.showConfirmModal({
    title: t('focusSettings.remove'),
    description: t('focusSettings.warning', { number: index + 1 }),
    confirmLabel: t('focusSettings.remove'),
    danger: true,
    onConfirm: () => {
      ui.closeConfirmModal();
      const board = useBoardStore.getState();
      board.removeStep(board.document.steps.findIndex((step) => step.id === id));
    },
  });
}
