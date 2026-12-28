/** Controls shared by the exercise bar and the session panel. */
import { useTranslation } from '@tmc/ui';

export const soft = 'shrink-0 rounded-2xl bg-surface2 text-sm font-semibold hover:text-accent disabled:opacity-40';
export const primary = 'h-11 shrink-0 rounded-2xl bg-accent px-4 text-sm font-bold text-bg disabled:opacity-60';
export const input = 'h-11 min-w-0 rounded-2xl border border-border bg-surface2 px-3 text-sm';
export const chip = (on: boolean) => `min-h-11 rounded-2xl px-3 text-sm font-semibold ${on ? 'bg-accent text-bg' : 'bg-surface2 hover:text-accent'}`;

export function Stepper({ name, value, placeholder, onLess, onMore, onType, type = 'number', suffix, className = '' }: {
  name: string; value: string | number; onLess: () => void; onMore: () => void;
  onType: (value: string) => void; type?: 'number' | 'text'; placeholder?: string; suffix?: string; className?: string;
}) {
  const { t } = useTranslation();
  return (
    <div className={`flex h-11 shrink-0 items-center rounded-2xl bg-surface2 ${className}`}>
      <button type="button" className="h-11 w-11 text-xl" aria-label={t('boardRail.less', { name })} onClick={onLess}>−</button>
      <input type={type} aria-label={name} value={value} placeholder={placeholder} onChange={event => onType(event.target.value)}
        className={`h-11 ${suffix ? 'w-9' : 'w-14'} bg-transparent text-center text-base font-bold [appearance:textfield] [&::-webkit-inner-spin-button]:appearance-none`} />
      {suffix && <span className="pr-1 text-sm font-bold">{suffix}</span>}
      <button type="button" className="h-11 w-11 text-xl" aria-label={t('boardRail.plus', { name })} onClick={onMore}>+</button>
    </div>
  );
}
