/** Player groups and who is responsible for what. */
import { useTranslation } from '@tmc/ui';
import { useFieldLock } from './useFieldLock';
import type { CoachingPositionGroup, SessionPlanDetails, SessionSquadGroup, SquadPlayer } from '@tmc/core';

type Save = (patch: Partial<SessionPlanDetails>) => void;

const soft = 'min-h-11 rounded-2xl bg-surface2 px-3 text-sm font-semibold hover:text-accent';
const field = 'h-11 w-full min-w-0 rounded-xl border border-border bg-surface2 px-2 text-sm';

const listed = (squad: SquadPlayer[], ids: string[]) =>
  squad.filter((player) => ids.includes(player.id)).map((player) => `${player.number}. ${player.name}`).join(', ');

export function PlanGroups({ plan, squad, presets, save }: {
  plan: SessionPlanDetails; squad: SquadPlayer[]; presets: CoachingPositionGroup[]; save: Save;
}) {
  const { t } = useTranslation();
  const groups = plan.squadGroups ?? [];
  const change = (id: string, patch: Partial<SessionSquadGroup>) =>
    save({ squadGroups: groups.map((group) => group.id === id ? { ...group, ...patch } : group) });
  return (
    <div className="flex flex-col gap-2 p-3">
      <div className="flex flex-wrap gap-2">
        {presets.length > 0 && <button type="button" className={soft} onClick={() => save({ squadGroups: presets.map((preset) => ({
          id: crypto.randomUUID(), label: preset.label, playerIds: [...preset.playerIds], players: listed(squad, preset.playerIds),
        })) })}>{t('coaching.session.loadPresetGroups')}</button>}
        <button type="button" className={soft} onClick={() => save({ squadGroups: [...groups, { id: crypto.randomUUID(), label: t('coaching.session.newGroup'), players: '' }] })}>
          + {t('coaching.session.addGroup')}
        </button>
      </div>
      <div className="grid gap-2 sm:grid-cols-2">
        {groups.map((group) => (
          <div key={group.id} className="rounded-2xl bg-surface p-2">
            <div className="flex gap-2">
              <input aria-label={t('coaching.session.newGroup')} className={`${field} font-semibold`} value={group.label} onChange={(event) => change(group.id, { label: event.target.value })} />
              <button type="button" className="h-11 w-11 shrink-0 text-red-400" aria-label={t('projects.session.remove')}
                onClick={() => save({ squadGroups: groups.filter((other) => other.id !== group.id) })}>×</button>
            </div>
            <textarea rows={3} className="mt-2 w-full rounded-xl border border-border bg-surface2 px-2 py-1.5 text-sm" placeholder={t('coaching.session.playersPlaceholder')}
              aria-label={t('coaching.session.playersPlaceholder')} value={group.players} onChange={(event) => change(group.id, { players: event.target.value })} />
            {squad.length > 0 && <div className="mt-2 flex flex-wrap gap-1.5">
              {squad.map((player) => {
                const on = group.playerIds?.includes(player.id) ?? false;
                return <button key={player.id} type="button" aria-pressed={on} className={`min-h-11 rounded-2xl px-3 text-xs font-semibold ${on ? 'bg-accent text-bg' : 'bg-surface2'}`}
                  onClick={() => {
                    const playerIds = on ? (group.playerIds ?? []).filter((id) => id !== player.id) : [...(group.playerIds ?? []), player.id];
                    change(group.id, { playerIds, players: listed(squad, playerIds) });
                  }}>{player.number}. {player.name}</button>;
              })}
            </div>}
          </div>
        ))}
      </div>
    </div>
  );
}

export function PlanStaffTable({ plan, save }: { plan: SessionPlanDetails; save: Save }) {
  const { t } = useTranslation();
  const rows = plan.staffAssignments ?? [];
  const change = (id: string, patch: Partial<(typeof rows)[number]>) =>
    save({ staffAssignments: rows.map((row) => row.id === id ? { ...row, ...patch } : row) });
  const headings = [t('coaching.session.coach'), t('coaching.session.beforeTraining'),
    ...plan.exercises.map((_, index) => `${t('coaching.session.exerciseShort')} ${index + 1}`)];
  return (
    <div className="flex flex-col gap-2 p-3">
      <button type="button" className={`${soft} self-start`} onClick={() => save({ staffAssignments: [...rows, {
        id: crypto.randomUUID(), staffName: '', beforeTraining: '', exerciseResponsibilities: plan.exercises.map(() => ''),
      }] })}>+ {t('coaching.session.addStaff')}</button>
      {rows.length > 0 && <div className="overflow-x-auto">
        <table className="w-full min-w-[560px] border-separate border-spacing-1 text-sm">
          <thead><tr>{headings.map((label) => <th key={label} className="px-2 text-left text-xs font-medium text-muted">{label}</th>)}</tr></thead>
          <tbody>
            {rows.map((row) => (
              <tr key={row.id}>
                <td><input aria-label={headings[0]} className={field} value={row.staffName} onChange={(event) => change(row.id, { staffName: event.target.value })} /></td>
                <td><input aria-label={headings[1]} className={field} value={row.beforeTraining} onChange={(event) => change(row.id, { beforeTraining: event.target.value })} /></td>
                {plan.exercises.map((item, index) => (
                  <td key={item.id}><input aria-label={headings[index + 2]} className={field} value={row.exerciseResponsibilities[index] ?? ''}
                    onChange={(event) => {
                      const next = [...row.exerciseResponsibilities];
                      next[index] = event.target.value;
                      change(row.id, { exerciseResponsibilities: next });
                    }} /></td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      </div>}
    </div>
  );
}

const load = [
  ['totalDistance', 'TD'], ['highSpeedDistance', 'HSD'], ['sprintDistance', 'Sprint'],
  ['microcycleDay', 'coaching.session.microcycleDay'], ['microcycle', 'coaching.session.microcycle'],
  ['mesocycle', 'coaching.session.mesocycle'], ['playerCount', 'coaching.session.playerCount'],
] as const;

export function PlanLoad({ plan, save }: { plan: SessionPlanDetails; save: Save }) {
  const { t } = useTranslation();
  const lock = useFieldLock(plan.date);
  return (
    <div className="grid grid-cols-2 gap-3 p-3 sm:grid-cols-4">
      {load.map(([key, label]) => (
        <label key={key} className="block min-w-0">
          <span className="mb-1 block text-xs font-medium text-muted">{label.includes('.') ? t(label) : label}</span>
          <input className={field} value={plan[key]} onChange={(event) => save({ [key]: event.target.value })}
            data-plan-field={lock(key).field} readOnly={Boolean(lock(key).who)} title={lock(key).who && t('club.writing', { name: lock(key).who ?? '' })} />
        </label>
      ))}
    </div>
  );
}
