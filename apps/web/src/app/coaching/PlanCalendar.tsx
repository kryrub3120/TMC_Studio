/** The calendar of the plan list: a day with a plan opens it, an empty one starts it. */
import { useState } from 'react';
import { useTranslation, type ProjectItem } from '@tmc/ui';
import { Calendar } from './RailCoaching';
import { toDateValue } from './useSharedPlan';

export const planDate = (project: ProjectItem) =>
  project.sessionPlanDetails?.date ?? project.document?.sessionPlanDetails?.date ?? '';

export function PlanCalendar({ plans, onOpen, onNew, onDay }: {
  plans: ProjectItem[];
  onOpen: (id: string) => void;
  onNew: (date: string) => void;
  /** Two plans on one day: the list shows both. */
  onDay: (date: string) => void;
}) {
  const { t } = useTranslation();
  const [today] = useState(() => new Date());
  const dated = plans.filter((item) => item.projectType === 'session' && planDate(item));
  const pick = (date: string) => {
    const found = dated.filter((item) => planDate(item) === date);
    if (found.length > 1) onDay(date);
    else if (found[0]) onOpen(found[0].id);
    else onNew(date);
  };
  return (
    <>
      <Calendar value={toDateValue(today)} today={today} planned={new Set(dated.map(planDate))} onPick={pick} />
      <p className="text-xs text-muted">{t('boardRail.calendarHint')}</p>
    </>
  );
}
