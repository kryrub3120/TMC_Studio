/** The whole plan, in place of the pitch. The bar and the panel stay as they are. */
import { createPortal } from 'react-dom';
import { CloseButton, useTranslation } from '@tmc/ui';
import type { SessionPlanDetails, SquadPlayer, CoachingPositionGroup } from '@tmc/core';
import { itemKey, type ItemActions } from './planKeys';
import { PlanGroups, PlanLoad, PlanStaffTable } from './PlanSections';
import { Thumb } from './PlanThumb';

const soft = 'rounded-2xl bg-surface2 text-sm font-semibold hover:text-accent disabled:opacity-30';
const field = 'h-11 w-full min-w-0 rounded-2xl border border-border bg-surface2 px-3 text-sm';
const summary = 'flex min-h-12 cursor-pointer items-center justify-between rounded-2xl bg-surface px-4 text-sm font-extrabold';
export function PlanSheet({ host, name, subtitle, plan, squad, presets, times, save, actions, note, onPrint, onBack }: {
  host: HTMLElement;
  name: string;
  subtitle: string;
  plan: SessionPlanDetails;
  squad: SquadPlayer[];
  presets: CoachingPositionGroup[];
  /** Clock time of each exercise, empty without a start time. */
  times: string[];
  save: (patch: Partial<SessionPlanDetails>) => void;
  actions: ItemActions;
  /** The note of one exercise. */
  note: (index: number, text: string) => void;
  onPrint: () => void;
  onBack: () => void;
}) {
  const { t } = useTranslation();
  const items = plan.exercises;
  return (
    <>
      {createPortal(<CloseButton back={t('common.board')} onClick={onBack} data-testid="plan-back" className="!fixed right-2 top-0.5 z-[210]" />, document.body)}
      {createPortal(
        <section data-testid="plan-sheet" aria-label={name} className="absolute inset-0 z-40 overflow-y-auto bg-bg px-4 py-4 text-text">
          <div className="mx-auto flex max-w-[960px] flex-col gap-2">
            <div className="mb-2 flex items-start gap-3">
              <div className="min-w-0 flex-1">
                <h1 className="truncate text-2xl font-extrabold">{name}</h1>
                <p className="text-sm text-muted first-letter:uppercase">{subtitle}</p>
              </div>
              <button type="button" data-testid="plan-print" className={`${soft} min-h-11 px-4`} onClick={onPrint}>{t('boardRail.print')}</button>
            </div>
            <ol data-plan-list className="flex flex-col gap-2">
              {items.map((item, index) => (
                <li key={item.id} data-testid="plan-row" data-plan-entry tabIndex={0}
                  aria-label={`${index + 1}. ${item.name}, ${item.durationMinutes} min`}
                  onKeyDown={(event) => itemKey(event, index, items.length, actions, true)}
                  className="flex flex-wrap items-center gap-3 rounded-2xl bg-surface p-2.5 focus-visible:outline focus-visible:outline-2 focus-visible:outline-accent">
                  <span className="w-11 shrink-0 text-sm font-bold text-accent">{times[index] || index + 1}</span>
                  <Thumb item={item} large />
                  <div className="flex min-w-[140px] flex-1 flex-col sm:min-w-[180px] gap-1">
                    <span className="truncate text-sm font-bold">{item.name}</span>
                    <input aria-label={t('projects.session.notes')} placeholder={t('projects.session.notes')} className={field}
                      value={item.notes ?? ''} onChange={(event) => note(index, event.target.value)} />
                  </div>
                  <div className={`${soft} flex h-11 shrink-0 items-center`}>
                    <button type="button" className="h-11 w-11 text-xl" aria-label={t('boardRail.less', { name: item.name })} onClick={() => actions.minutes(index, -5)}>−</button>
                    <span className="min-w-14 text-center text-sm font-bold">{item.durationMinutes} min</span>
                    <button type="button" className="h-11 w-11 text-xl" aria-label={t('boardRail.plus', { name: item.name })} onClick={() => actions.minutes(index, 5)}>+</button>
                  </div>
                  <button type="button" className={`${soft} h-11 w-11`} disabled={!index} aria-label={t('boardRail.earlier')} onClick={() => actions.move(index, -1)}>↑</button>
                  <button type="button" className={`${soft} h-11 w-11`} disabled={index === items.length - 1} aria-label={t('boardRail.later')} onClick={() => actions.move(index, 1)}>↓</button>
                  <button type="button" className={`${soft} flex h-11 w-11 items-center justify-center !text-red-400`} aria-label={t('session.remove')} title={t('session.remove')} onClick={() => actions.remove(index)}>
                    <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                      <path d="M4 7h16M9 7V4h6v3M6 7l1 13h10l1-13M10 11v5M14 11v5" />
                    </svg>
                  </button>
                </li>
              ))}
            </ol>
            {items.length === 0 && <p className="py-6 text-center text-sm text-muted">{t('projects.session.empty')}</p>}
            <details>
              <summary className={summary}>{t('coaching.session.squad')}<span aria-hidden="true">⌄</span></summary>
              <PlanGroups plan={plan} squad={squad} presets={presets} save={save} />
            </details>
            <details>
              <summary className={summary}>{t('coaching.session.workOrganization')}<span aria-hidden="true">⌄</span></summary>
              <PlanStaffTable plan={plan} save={save} />
            </details>
            <details>
              <summary className={summary}>{t('boardRail.load')}<span aria-hidden="true">⌄</span></summary>
              <PlanLoad plan={plan} save={save} />
            </details>
          </div>
        </section>,
        host,
      )}
    </>
  );
}
