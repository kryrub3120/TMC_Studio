import { DEFAULT_SESSION_PLAN_DETAILS, type ExerciseDetails, type SessionPlanDetails } from '@tmc/core';
import { ProjectPreview, useTranslation, type ProjectItem } from '@tmc/ui';
import { useBoardStore } from '../../store';
import { withCurrentStepElements } from '../../store/slices/documentSlice';
import { ExerciseFields, Field, TextArea } from './CoachingWorkspace';

export interface CoachingData {
  project: ProjectItem;
  projects: ProjectItem[];
  update: (patch: { exerciseDetails?: ExerciseDetails; description?: string; sessionPlanDetails?: SessionPlanDetails }) => void;
}

type Props = CoachingData & {
  kind: 'exercise' | 'session';
  onBrowse: () => void;
  onPlan: () => void;
};

const button = 'min-h-10 rounded-lg bg-surface2 px-3 text-xs font-medium hover:text-accent disabled:opacity-40';

export function RailCoaching({ project, projects, update, kind, onBrowse, onPlan }: Props) {
  const { t } = useTranslation();
  const plan = { ...DEFAULT_SESSION_PLAN_DETAILS, ...project.sessionPlanDetails };
  const items = plan.exercises ?? [];
  const save = (patch: Partial<SessionPlanDetails>) => update({ sessionPlanDetails: { ...plan, ...patch } });
  const add = (source: ProjectItem) => {
    const details = source.exerciseDetails;
    const { document, elements, currentStepIndex } = useBoardStore.getState();
    const board = source.id === project.id
      ? { ...document, steps: withCurrentStepElements(document.steps, currentStepIndex, elements) }
      : source.document;
    // A snapshot must never include its parent plan or any nested exercise previews.
    const previewDocument = board ? structuredClone({ ...board, sessionPlanDetails: undefined }) : undefined;
    save({ exercises: [...items, {
      id: crypto.randomUUID(), projectId: source.id, name: source.name,
      durationMinutes: details?.durationMinutes ?? 15,
      intervalSets: details?.intervalSets, intervalWorkMinutes: details?.intervalWorkMinutes,
      intervalRestMinutes: details?.intervalRestMinutes, notes: '', previewDocument,
    }] });
    if (kind === 'exercise') onPlan();
  };
  const editItem = (index: number, patch: Partial<SessionPlanDetails['exercises'][number]>) =>
    save({ exercises: items.map((item, i) => i === index ? { ...item, ...patch } : item) });
  const move = (index: number, by: number) => {
    const next = [...items];
    next.splice(index + by, 0, ...next.splice(index, 1));
    save({ exercises: next });
  };
  const saved = projects.filter(item => item.id !== project.id && (item.projectType === 'exercise' || item.exerciseDetails));
  return (
    <div data-testid={'rail-form-' + kind} className="space-y-4 p-3 [&_section]:p-0">
      <div className="flex items-center justify-between gap-2">
        <div className="min-w-0">
          <div className="truncate text-sm font-semibold">{project.name}</div>
          <div className="text-xs text-muted">{t('boardRail.projectNote')}</div>
        </div>
        <button type="button" className={button} data-testid="rail-browse" onClick={onBrowse}>{t('boardRail.library')}</button>
      </div>
      {kind === 'exercise' ? <>
        <button type="button" data-testid="rail-add-plan" className="min-h-11 w-full rounded-lg bg-accent text-sm font-semibold text-bg" onClick={() => add(project)}>
          + {t('boardRail.addToPlan')}
        </button>
        <ExerciseFields project={project} onUpdate={(exerciseDetails, description) => update({ exerciseDetails, description })} />
      </> : <>
        <div className="flex justify-between gap-2 text-sm font-semibold">
          {t('projects.session.agenda')}
          <span data-testid="plan-total" className="text-accent">{items.reduce((sum, item) => sum + item.durationMinutes, 0)} min</span>
        </div>
        {items.length === 0 && <p className="text-xs text-muted">{t('projects.session.empty')}</p>}
        {items.map((item, index) => (
          <div key={item.id} data-testid="plan-item" className="rounded-lg border border-border p-2">
            <div className="flex items-center gap-2 text-sm font-medium">
              {index + 1}.
              {item.previewDocument && <div className="h-12 w-20 shrink-0 overflow-hidden rounded">
                <ProjectPreview project={{ id: item.id, name: item.name, updatedAt: item.previewDocument.updatedAt,
                  document: item.previewDocument, isCloud: false }} />
              </div>}
              <input aria-label={t('coaching.exercise.nameLabel')} className="h-10 min-w-0 flex-1 rounded-lg bg-surface2 px-2"
                value={item.name} onChange={event => editItem(index, { name: event.target.value })} />
            </div>
            <div className="mt-1 flex items-center gap-1">
              <input type="number" min={1} aria-label={t('projects.session.itemDuration')} className="h-10 w-16 rounded-lg bg-surface2 px-2 text-sm"
                value={item.durationMinutes} onChange={event => editItem(index, { durationMinutes: Math.max(1, Number(event.target.value) || 1) })} />
              <span className="mr-auto text-xs">min</span>
              <button type="button" className={button} disabled={!index} aria-label={t('projects.session.moveUp')} onClick={() => move(index, -1)}>↑</button>
              <button type="button" className={button} disabled={index === items.length - 1} aria-label={t('projects.session.moveDown')} onClick={() => move(index, 1)}>↓</button>
              <button type="button" className={button} aria-label={t('projects.session.remove')} onClick={() => save({ exercises: items.filter(row => row !== item) })}>×</button>
            </div>
          </div>
        ))}
        <button type="button" className={button} onClick={() => add(project)}>+ {project.name}</button>
        {saved.length > 0 && <select className="h-11 w-full rounded-lg bg-surface2 px-2 text-sm" aria-label={t('coaching.session.exerciseLibrary')}
          value="" onChange={event => { const source = saved.find(row => row.id === event.target.value); if (source) add(source); }}>
          <option value="" disabled>{t('coaching.session.exerciseLibrary')}</option>
          {saved.map(row => <option key={row.id} value={row.id}>{row.name}</option>)}
        </select>}
        <div className="grid grid-cols-2 gap-3">
          {(['date', 'startTime', 'microcycleDay', 'venue'] as const).map(key =>
            <Field key={key} type={key === 'date' ? 'date' : key === 'startTime' ? 'time' : 'text'}
              label={t(`coaching.session.${key}`)} value={plan[key]} onChange={value => save({ [key]: value })} />)}
        </div>
        {(['staff', 'objectives', 'organizationNotes', 'equipmentNotes', 'lineupNotes'] as const).map(key =>
          <TextArea key={key} label={t(`coaching.session.${key}`)} rows={2} value={plan[key]} onChange={value => save({ [key]: value })} />)}
      </>}
    </div>
  );
}
