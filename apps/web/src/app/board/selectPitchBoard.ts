import { DEFAULT_PITCH_SETTINGS, getPitchBoardId, type PitchBoardPreset } from '@tmc/core';
import type { useTranslation } from '@tmc/ui';
import { useBoardStore } from '../../store';
import { useUIStore } from '../../store/useUIStore';

export function selectPitchBoard(board: PitchBoardPreset, t: ReturnType<typeof useTranslation>['t']) {
  const store = useBoardStore.getState();
  if (getPitchBoardId(store.document.pitchSettings ?? DEFAULT_PITCH_SETTINGS) === board.id) return;
  const apply = () => store.applyPitchBoard({
    view: board.view,
    projection: board.projection,
    lines: board.lines,
  });
  if (store.elements.length || store.document.steps.some((step, i) => i !== store.currentStepIndex && step.elements.length)) {
    useUIStore.getState().showConfirmModal({
      title: t('pitchPanel.boardResetTitle'),
      description: t('pitchPanel.boardResetDesc'),
      confirmLabel: t('pitchPanel.boardResetConfirm'),
      danger: true,
      onConfirm: () => { apply(); useUIStore.getState().closeConfirmModal(); },
    });
  } else {
    apply();
  }
}
