/** The thin coaching bar under the pitch: the fields of one exercise. The session has its own panel. */

import { CloseButton, useTranslation, type ProjectItem, useLayer, isDialogOpen } from '@tmc/ui';
import { useEffect, useState } from 'react';
import { DEFAULT_EXERCISE_DETAILS, type ExerciseDetails, type SessionPlanDetails } from '@tmc/core';
import { useBoardStore } from '../../store';
import { UndoRedo } from '../board/UndoRedo';
import { useUIStore } from '../../store/useUIStore';
import { downloadExercisePdf } from '../../utils/sessionPdf';
import { pdfFilename, TextArea } from './CoachingWorkspace';
import { SidePanel } from './SidePanel';
import { Stepper, soft, primary, input, chip } from './planUi';
import { currentBoard, usePlan } from './usePlan';

export interface CoachingData {
  project: ProjectItem;
  projects: ProjectItem[];
  update: (patch: { exerciseDetails?: ExerciseDetails; description?: string; sessionPlanDetails?: SessionPlanDetails }) => void;
  /** Renames the open project. */
  rename: (name: string) => void;
  /** A new, empty session plan on the pitch. */
  createPlan: () => void;
  /** Puts an exercise of the open session on the pitch; false where it could not. */
  openBoard: (projectId: string) => Promise<boolean>;
  saveStatus?: string;
  folders: { id: string; name: string }[];
}

type Props = CoachingData & {
  onBrowse: () => void;
  /** The exercise went into the plan: the session opens. */
  onPlan: () => void;
  onClose: () => void;
  onLimit: () => void;
  /** Beside the board, under it (an upright tablet), or the whole screen (a phone). */
  layout: 'wide' | 'portrait' | 'phone';
  /** Where the panel on the right of the pitch goes. */
  panelHost: HTMLElement | null;
  onPanel: (open: boolean) => void;
};

export function RailCoaching({ project, update, onBrowse, onPlan, onClose, onLimit, panelHost, onPanel, layout }: Props) {
  const { t } = useTranslation();
  const { add } = usePlan(project, update, onLimit);
  const details = { ...DEFAULT_EXERCISE_DETAILS, ...project.exerciseDetails };
  const boardPlayers = useBoardStore(s => s.elements.filter(element => element.type === 'player').length);
  const [pdfError, setPdfError] = useState(false);
  const [busy, setBusy] = useState(false);
  const [pop, setPop] = useState<'more' | null>(null);
  useLayer(pop !== null, () => setPop(null));
  const [opened, setOpened] = useState<string[]>([]);
  const panelOpen = pop === 'more';
  useEffect(() => {
    onPanel(panelOpen);
    return () => onPanel(false);
  }, [panelOpen, onPanel]);
  // Shift+I "more". The code, so that the layout does not matter.
  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      if (event.code !== 'KeyI' || !event.shiftKey || event.ctrlKey || event.metaKey || event.altKey || isDialogOpen()) return;
      if ((event.target as HTMLElement).closest?.('input, textarea, select, [contenteditable="true"]')) return;
      event.preventDefault();
      event.stopImmediatePropagation();
      setPop(open => open ? null : 'more');
    };
    window.addEventListener('keydown', onKey, true);
    return () => window.removeEventListener('keydown', onKey, true);
  }, []);
  const phone = layout === 'phone';
  const exportPdf = async () => {
    if (busy) return;
    setPdfError(false);
    setBusy(true);
    try {
      await downloadExercisePdf(
        { name: project.name, details, description: project.description ?? '', board: currentBoard(),
          profile: useUIStore.getState().coachingProfile, t },
        { filename: pdfFilename(project.name + ' - ' + t('boardRail.exercise'), 'exercise'), forPrint: useUIStore.getState().isPrintMode },
      );
    } catch {
      setPdfError(true);
    } finally {
      setBusy(false);
    }
  };

  const setExercise = (patch: Partial<ExerciseDetails>, description = project.description) =>
    update({ exerciseDetails: { ...details, ...patch }, description });
  const series = (details.intervalSets ?? 0) > 0;
  const setSeries = (sets: number, work: number, rest: number) => setExercise({
    intervalSets: sets, intervalWorkMinutes: work, intervalRestMinutes: rest,
    durationMinutes: sets * work + Math.max(0, sets - 1) * rest,
  });
  const duration = (value: number) => setExercise({
    durationMinutes: Math.max(1, value || 1), intervalSets: undefined, intervalWorkMinutes: undefined, intervalRestMinutes: undefined,
  });
    const playerStep = (by: number) => setExercise({ players: String(Math.max(1, (parseInt(details.players, 10) || boardPlayers) + by)) });
  const categories = t('boardRail.categories').split('|');
  const textFields = ['objective', 'description', 'organization', 'coachingPoints', 'progression', 'equipment'] as const;
  const fieldValue = (key: typeof textFields[number]) => key === 'description' ? project.description ?? '' : details[key];
  const shown = textFields.filter(key => fieldValue(key) || opened.includes(key));
  const pdfButton = (
    <button type="button" className={primary} data-testid="rail-pdf" disabled={busy} onClick={() => void exportPdf()}
      aria-label={t('coaching.exercise.downloadPdf')}>
      {busy ? '…' : 'PDF'}
    </button>
  );
  const browse = <button type="button" className={`${soft} min-h-11 px-3`} data-testid="rail-browse" onClick={onBrowse}>{t('boardRail.library')}</button>;

  return (
    <section data-testid="rail-form-exercise" aria-label={t('boardRail.exercise')}
      onKeyDown={event => { if (event.key === 'Escape' && pop) { event.stopPropagation(); setPop(null); } }}
      className={`relative flex w-full shrink-0 items-center gap-2 border-t border-border bg-surface px-3 text-text ${phone ? 'min-h-[72px] pb-[env(safe-area-inset-bottom)]' : 'h-20'} ${pop ? 'z-[200]' : 'z-30'}`}>
      {pdfError && <p role="alert" className="absolute bottom-full right-3 mb-2 rounded-xl bg-surface px-3 py-2 text-sm text-red-400">{t('coaching.exercise.pdfError')}</p>}

        <span className="min-w-0 flex-1 truncate text-sm font-bold" title={project.name}>{project.name}</span>
        <Stepper name={t('coaching.exercise.duration')} value={details.durationMinutes}
          onLess={() => duration(details.durationMinutes - 5)} onMore={() => duration(details.durationMinutes + 5)}
          onType={value => duration(Number(value))} />
        <span className="hidden shrink-0 text-xs text-muted xl:block">{t('coaching.exercise.players')}</span>
        <Stepper name={t('coaching.exercise.players')} type="text" value={details.players} placeholder={String(boardPlayers)}
          onLess={() => playerStep(-1)} onMore={() => playerStep(1)} onType={players => setExercise({ players })} />
      <button type="button" data-testid="coaching-more" aria-expanded={pop === 'more'} data-tip={t('boardRail.more')} onClick={() => setPop(pop ? null : 'more')}
        className={`${soft} h-11 px-3 ${pop === 'more' ? 'ring-2 ring-inset ring-accent' : ''}`}>{t('boardRail.more')}</button>
      <button type="button" data-testid="rail-add-plan" className={primary} onClick={() => add(project, onPlan)}>+ {t('boardRail.addToPlan')}</button>
      {pdfButton}
      <UndoRedo className={`${soft} h-11 min-w-11 shrink-0 text-lg disabled:opacity-40`} />
      <CloseButton aria-label={t('boardRail.close')} onClick={onClose} />

      {pop === 'more' && panelHost && <SidePanel host={panelHost} title={t('boardRail.more')} keys="⇧ I" layout={layout} onClose={() => setPop(null)}>
        <div className="flex min-h-0 flex-1 flex-col gap-2 overflow-y-auto p-3">
        {series ? <>
          <div className="flex flex-col gap-2">
            {([
              ['sets', details.intervalSets ?? 1, 1],
              ['workMinutes', details.intervalWorkMinutes ?? details.durationMinutes, 1],
              ['restMinutes', details.intervalRestMinutes ?? 0, 0],
            ] as const).map(([key, value, min], index) => {
              const set = (next: number) => {
                const values: [number, number, number] = [details.intervalSets ?? 1, details.intervalWorkMinutes ?? details.durationMinutes, details.intervalRestMinutes ?? 0];
                values[index] = Math.max(min, next || 0);
                setSeries(...values);
              };
              return <div key={key} className="flex items-center justify-between gap-2 text-sm">
                {t(`coaching.exercise.${key}`)}
                <Stepper name={t(`coaching.exercise.${key}`)} value={value} onLess={() => set(value - 1)} onMore={() => set(value + 1)} onType={next => set(Number(next))} />
              </div>;
            })}
          </div>
          <button type="button" className={`${soft} min-h-11`} onClick={() => duration(details.durationMinutes)}>{t('boardRail.noSeries')}</button>
        </> : <button type="button" className={`${soft} min-h-11`} onClick={() => setSeries(3, 5, 1)}>+ {t('boardRail.addSeries')}</button>}
        <div className="flex flex-wrap gap-1.5">
          {categories.map(category => <button key={category} type="button" className={chip(details.category === category)}
            aria-pressed={details.category === category} onClick={() => setExercise({ category: details.category === category ? '' : category })}>{category}</button>)}
          <input aria-label={t('boardRail.ownCategory')} placeholder={t('boardRail.ownCategory')} className={input + ' w-40'}
            value={categories.includes(details.category) ? '' : details.category} onChange={event => setExercise({ category: event.target.value })} />
        </div>
        {shown.map(key => <TextArea key={key} label={t(`coaching.exercise.${key}`)} rows={2} value={fieldValue(key)}
          onChange={value => {
            // Keep the field open while it is being cleared and retyped.
            if (!opened.includes(key)) setOpened([...opened, key]);
            if (key === 'description') setExercise({}, value);
            else setExercise({ [key]: value });
          }} />)}
        <div className="flex flex-wrap gap-1.5">
          {textFields.filter(key => !shown.includes(key)).map(key => <button key={key} type="button" className={chip(false)}
            onClick={() => setOpened([...opened, key])}>+ {t(`coaching.exercise.${key}`)}</button>)}
        </div>
        {browse}
        </div>
      </SidePanel>}
    </section>
  );
}
