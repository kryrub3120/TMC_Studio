/** Before a new session plan: which day is it for? The first free day is already picked. */

import { useState } from 'react';
import { Dialog, PRIMARY, useTranslation } from '@tmc/ui';
import { nextFreeDay } from '@tmc/core';
import { useBoardStore } from '../../store';
import { PlanCalendar } from './PlanCalendar';

export function NewPlanDay({ onPick, onClose, confirmLabel }: {
  onPick: (day: string) => void; onClose: () => void; confirmLabel?: string;
}) {
  const { t } = useTranslation();
  const [planned] = useState(() => new Set(useBoardStore.getState().cloudProjects
    .filter((project) => project.document.projectType === 'session')
    .map((project) => project.document.sessionPlanDetails?.date ?? '')));
  const [day, setDay] = useState(() => nextFreeDay(planned));
  return (
    <Dialog title={t('projects.planDay')} testId="new-plan-day" onClose={onClose}>
      <PlanCalendar value={day} today={new Date()} planned={planned} onPick={setDay} />
      <button type="button" data-autofocus="" data-testid="new-plan-create" onClick={() => onPick(day)} className={PRIMARY}>
        {confirmLabel ?? t('projects.planCreate')}
      </button>
    </Dialog>
  );
}
