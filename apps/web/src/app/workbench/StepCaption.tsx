/** The name of this step, which the show writes over the pitch. */

import { useState } from 'react';
import { isDefaultStepName } from '@tmc/core';
import { useTranslation } from '@tmc/ui';
import { useBoardStore } from '../../store';

export function StepCaption() {
  const { t } = useTranslation();
  const index = useBoardStore((s) => s.currentStepIndex);
  const name = useBoardStore((s) => s.document.steps[s.currentStepIndex]?.name);
  const caption = !name || isDefaultStepName(name) ? '' : name;
  const [draft, setDraft] = useState<{ step: number; text: string } | null>(null);
  return (
    <input className="work-input mr-1 w-44 max-[1439px]:w-28" data-testid="step-caption" maxLength={80}
      value={draft?.text ?? caption} placeholder={t('workbench.caption')} aria-label={t('motionBar.nameStep')} title={t('motionBar.nameStep')}
      onFocus={() => setDraft({ step: index, text: caption })}
      onChange={(event) => setDraft({ step: draft?.step ?? index, text: event.target.value })}
      onKeyDown={(event) => { if (event.key === 'Enter') event.currentTarget.blur(); }}
      onBlur={() => {
        // The step may have changed meanwhile; the text belongs to the one it was written for.
        if (draft && (draft.step !== index || draft.text.trim() !== caption)) useBoardStore.getState().renameStep(draft.step, draft.text.trim());
        setDraft(null);
      }} />
  );
}
