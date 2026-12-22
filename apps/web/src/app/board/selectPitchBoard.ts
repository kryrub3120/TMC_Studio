import { DEFAULT_PITCH_SETTINGS, getPitchBoardId, type PitchBoardPreset } from '@tmc/core';
import type { useTranslation } from '@tmc/ui';
import { useBoardStore } from '../../store';
import { withCurrentStepElements } from '../../store/slices/documentSlice';
import { shiftForView } from '../../utils/pitchView';
import { useUIStore } from '../../store/useUIStore';

export function selectPitchBoard(board: PitchBoardPreset, t: ReturnType<typeof useTranslation>['t']) {
  const store = useBoardStore.getState();
  if (getPitchBoardId(store.document.pitchSettings ?? DEFAULT_PITCH_SETTINGS) === board.id) return;
  const settings = store.document.pitchSettings ?? DEFAULT_PITCH_SETTINGS;
  const steps = withCurrentStepElements(store.document.steps, store.currentStepIndex, store.elements);
  const shift = shiftForView(steps, settings.orientation, settings.view, board.view, settings.flipped);
  const apply = () => store.applyPitchBoard({
    view: board.view,
    projection: board.projection,
    lines: board.lines,
  }, shift);
  // Only a drawing that is too big for the new view has to go.
  if (!shift) {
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
