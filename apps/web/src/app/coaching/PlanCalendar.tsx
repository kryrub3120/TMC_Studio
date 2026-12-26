/** One month of days, with a dot on the days that already have a session plan. */

import { useState } from 'react';
import { useTranslation } from '@tmc/ui';
import { toDateValue } from './useSharedPlan';
import { gridKeys } from './planKeys';

const round = 'h-11 w-11 shrink-0 rounded-full bg-surface2 text-xl hover:text-accent';

export function PlanCalendar({ value, today, planned, onPick }: { value: string; today: Date; planned: Set<string>; onPick: (value: string) => void }) {
  const { t, language } = useTranslation();
  const [month, setMonth] = useState(() => {
    const [year, m] = value.split('-').map(Number);
    return new Date(year, m - 1, 1);
  });
  const lead = (month.getDay() + 6) % 7;
  const length = new Date(month.getFullYear(), month.getMonth() + 1, 0).getDate();
  const days = Array.from({ length: Math.ceil((lead + length) / 7) * 7 }, (_, i) =>
    new Date(month.getFullYear(), month.getMonth(), 1 - lead + i));
  const shift = (by: number) => setMonth(new Date(month.getFullYear(), month.getMonth() + by, 1));
  return (
    <div data-testid="plan-calendar">
      <div className="flex items-center">
        <button type="button" className={round} aria-label={t('boardRail.prevMonth')} onClick={() => shift(-1)}>‹</button>
        <span className="flex-1 text-center text-sm font-bold capitalize">{month.toLocaleDateString(language, { month: 'long', year: 'numeric' })}</span>
        <button type="button" className={round} aria-label={t('boardRail.nextMonth')} onClick={() => shift(1)}>›</button>
      </div>
      <div className="mt-1 grid grid-cols-7 gap-0.5 text-center" onKeyDown={event => gridKeys(event, 7)}>
        {days.slice(0, 7).map(day => <span key={day.getDay()} className="text-xs text-muted">{day.toLocaleDateString(language, { weekday: 'short' })}</span>)}
        {days.map(day => {
          const key = toDateValue(day);
          const on = key === value;
          return (
            <button key={key} type="button" data-date={key} aria-pressed={on} onClick={() => onPick(key)}
              aria-label={day.toLocaleDateString(language, { weekday: 'long', day: 'numeric', month: 'long' })}
              className={`flex h-11 flex-col items-center justify-center rounded-xl text-sm ${on ? 'bg-accent font-bold text-bg' : 'hover:bg-surface2'} ${key === toDateValue(today) && !on ? 'ring-2 ring-inset ring-accent' : ''} ${day.getMonth() === month.getMonth() || on ? '' : 'text-muted/60'}`}>
              {day.getDate()}
              <span className={`h-1 w-1 rounded-full ${planned.has(key) ? (on ? 'bg-bg' : 'bg-accent') : ''}`} />
            </button>
          );
        })}
      </div>
    </div>
  );
}
