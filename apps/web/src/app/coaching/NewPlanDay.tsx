/** Before a new session plan: which day is it for? The first free day is already picked. */

import { useState } from 'react';
import { CloseButton, useLayer, useTranslation } from '@tmc/ui';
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
  useLayer(true, onClose, { escape: true });
  return (
    <div className="fixed inset-0 z-[80] flex items-center justify-center bg-black/60 p-3" onClick={onClose}>
      <div role="dialog" aria-modal="true" aria-label={t('projects.planDay')} data-testid="new-plan-day"
        className="max-h-full w-[360px] max-w-full overflow-y-auto rounded-3xl border border-border bg-surface p-3 text-text shadow-2xl"
        onClick={(event) => event.stopPropagation()}>
        <div className="mb-1 flex items-center justify-between gap-2">
          <h2 className="px-1 text-base font-extrabold">{t('projects.planDay')}</h2>
          <CloseButton onClick={onClose} aria-label={t('projects.close')} />
        </div>
        <PlanCalendar value={day} today={new Date()} planned={planned} onPick={setDay} />
        <button type="button" autoFocus data-testid="new-plan-create" onClick={() => onPick(day)}
          className="mt-2 h-12 w-full rounded-full bg-accent text-sm font-bold text-bg">
          {confirmLabel ?? t('projects.planCreate')}
        </button>
      </div>
    </div>
  );
}
