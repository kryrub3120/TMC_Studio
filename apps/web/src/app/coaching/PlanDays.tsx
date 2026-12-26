/** The next two weeks in one row: a dot marks a day with a plan; a tap opens it or makes one. */
import { useState } from 'react';
import { useTranslation } from '@tmc/ui';
import { toDateValue } from './useSharedPlan';

const DAYS = 14;

export function PlanDays({ planned, onPick }: { planned: ReadonlySet<string>; onPick: (day: string) => void }) {
  const { language } = useTranslation();
  const [today] = useState(() => new Date());
  return (
    <div data-testid="plan-days" className="flex shrink-0 gap-1 overflow-x-auto p-0.5 [scrollbar-width:none]">
      {Array.from({ length: DAYS }, (_, i) => {
        const date = new Date(today.getFullYear(), today.getMonth(), today.getDate() + i);
        const value = toDateValue(date);
        return (
          <button key={value} type="button" data-testid="plan-days-day" data-day={value} data-planned={planned.has(value) || undefined}
            aria-label={date.toLocaleDateString(language, { weekday: 'long', day: 'numeric', month: 'long' })}
            onClick={() => onPick(value)}
            className={`flex h-12 min-w-11 flex-1 flex-col items-center justify-center rounded-xl bg-surface2 text-sm font-bold leading-4 hover:text-accent ${i ? '' : 'ring-1 ring-inset ring-accent'}`}>
            <small className="text-[10px] font-medium text-muted">{date.toLocaleDateString(language, { weekday: 'short' })}</small>
            {date.getDate()}
            <span aria-hidden="true" className={`h-1.5 w-1.5 rounded-full ${planned.has(value) ? 'bg-amber-400' : 'bg-transparent'}`} />
          </button>
        );
      })}
    </div>
  );
}
