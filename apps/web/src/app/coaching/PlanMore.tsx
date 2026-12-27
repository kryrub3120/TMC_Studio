/** "More about the training": staff and four texts that share the height of the panel. */
import { useState } from 'react';
import { useTranslation } from '@tmc/ui';
import type { SessionPlanDetails, StaffPreset } from '@tmc/core';
import { useFieldLock } from './useFieldLock';

const texts = ['objectives', 'organizationNotes', 'equipmentNotes', 'lineupNotes'] as const;

const names = (staff: string) => staff.split(',').map((name) => name.trim()).filter(Boolean);

export function PlanMore({ plan, staff, save, note }: {
  plan: SessionPlanDetails;
  /** The coach's own people from Settings. */
  staff: StaffPreset[];
  save: (patch: Partial<SessionPlanDetails>) => void;
  note: string;
}) {
  const { t } = useTranslation();
  const chosen = names(plan.staff);
  const known = staff.map((member) => member.name);
  // Typed text is kept as written while the field has it, so a comma can be typed.
  const [typed, setTyped] = useState<string | null>(null);
  const write = (picked: string[], others: string) => save({ staff: [...picked, ...names(others)].join(', ') });
  const picked = chosen.filter((name) => known.includes(name));
  const others = typed ?? chosen.filter((name) => !known.includes(name)).join(', ');
  const lock = useFieldLock(plan.date);

  return (
    <div className="flex min-h-0 flex-1 flex-col gap-2 overflow-y-auto px-3 pb-3 pt-2">
      <div className="shrink-0">
        <span className="mb-1.5 block text-xs font-semibold text-muted">{t('coaching.session.staff')}</span>
        <div className="flex flex-wrap gap-1.5">
          {staff.map((member) => {
            const on = picked.includes(member.name);
            return (
              <button key={member.id} type="button" aria-pressed={on} title={member.role}
                onClick={() => write(on ? picked.filter((name) => name !== member.name) : [...picked, member.name], others)}
                className={`min-h-11 rounded-2xl px-3 text-sm font-semibold ${on ? 'bg-accent text-bg' : 'bg-surface2'}`}>{member.name}</button>
            );
          })}
          <input aria-label={t('boardRail.otherStaff')} placeholder={t('boardRail.otherStaff')} value={others}
            onChange={(event) => { setTyped(event.target.value); write(picked, event.target.value); }} onBlur={() => setTyped(null)}
            className="h-11 min-w-[10rem] flex-1 rounded-2xl border border-border bg-surface2 px-3 text-sm" />
        </div>
      </div>
      {texts.map((key) => (
        <label key={key} className="flex min-h-[84px] flex-1 basis-0 flex-col gap-1">
          <span className="text-xs font-semibold text-muted">
            {t(`coaching.session.${key}`)}
            {lock(key).who && <em className="ml-2 text-accent">{t('club.writing', { name: lock(key).who ?? '' })}</em>}
          </span>
          <textarea value={plan[key]} onChange={(event) => save({ [key]: event.target.value })}
            data-plan-field={lock(key).field} readOnly={Boolean(lock(key).who)}
            className="min-h-0 w-full flex-1 resize-none rounded-2xl border border-border bg-surface2 px-3 py-2 text-sm leading-6" />
        </label>
      ))}
      <p className="shrink-0 text-xs text-muted">{note}</p>
    </div>
  );
}
