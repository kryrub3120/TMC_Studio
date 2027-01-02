/** What the step time controls show and change: the common time and the selected step's own. */

import { stepSeconds } from '@tmc/core';
import { useBoardStore } from '../../store';
import { useUIStore } from '../../store/useUIStore';

export function useStepTime() {
  const value = useUIStore((s) => s.stepDuration);
  const index = useBoardStore((s) => s.currentStepIndex);
  const own = useBoardStore((s) => stepSeconds(s.document.steps[s.currentStepIndex], 0) || undefined);
  return {
    value,
    onChange: (seconds: number) => useUIStore.getState().setStepDuration(seconds),
    step: index > 0 ? {
      number: index + 1,
      own,
      onChange: (seconds: number | undefined) => useBoardStore.getState().setStepMoveSeconds(index, seconds),
    } : undefined,
  };
}
