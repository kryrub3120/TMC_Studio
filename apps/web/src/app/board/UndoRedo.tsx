/** Undo and redo, for a strip that stands where the bar of the board was. */

import { useTranslation } from '@tmc/ui';
import { useBoardStore } from '../../store';

export function UndoRedo({ className }: { className: string }) {
  const { t } = useTranslation();
  const canUndo = useBoardStore((s) => s.historyIndex > 0);
  const canRedo = useBoardStore((s) => s.historyIndex < s.history.length - 1);
  return (
    <>
      <button type="button" className={className} data-testid="strip-undo" aria-label={t('smartBottom.undo')}
        disabled={!canUndo} onClick={() => useBoardStore.getState().undo()}>↶</button>
      <button type="button" className={className} data-testid="strip-redo" aria-label={t('smartBottom.redo')}
        disabled={!canRedo} onClick={() => useBoardStore.getState().redo()}>↷</button>
    </>
  );
}
