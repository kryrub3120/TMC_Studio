/** The exercise and the session plan beside the pitch. */

import { ProjectPreview, useTranslation, type ProjectItem } from '@tmc/ui';
import type { ExerciseDetails } from '@tmc/core';
import { ExerciseForm } from '../coaching/CoachingWorkspace';

function ProjectList({ kind, projects, onOpen }: {
  kind: 'exercise' | 'session'; projects: ProjectItem[]; onOpen: (id: string) => void;
}) {
  const { t } = useTranslation();
  const items = projects
    .filter((project) => project.projectType === kind)
    .sort((a, b) => Date.parse(b.updatedAt) - Date.parse(a.updatedAt));
  if (!items.length) return <p className="py-3 text-sm text-muted">{t(`workbench.${kind}.none`)}</p>;
  return (
    <ul className="grid gap-2" data-testid={`${kind}-list`}>
      {items.map((project) => (
        <li key={project.id}>
          <button type="button" className="work-row" onClick={() => onOpen(project.id)}>
            <span className="h-12 w-16 shrink-0 overflow-hidden rounded-md bg-surface2"><ProjectPreview project={project} projects={projects} /></span>
            <span className="min-w-0 flex-1 truncate text-sm font-medium text-text">{project.name}</span>
          </button>
        </li>
      ))}
    </ul>
  );
}

function SignIn({ onSignIn }: { onSignIn: () => void }) {
  const { t } = useTranslation();
  return <button type="button" className="work-button justify-center" data-testid="panel-sign-in" onClick={onSignIn}>{t('topbar.signIn')}</button>;
}

interface ExercisePanelProps {
  project: ProjectItem;
  projects: ProjectItem[];
  onUpdate: (details: ExerciseDetails, description?: string) => void;
  onOpen: (id: string) => void;
  /** Makes an exercise that starts with the drawing on the board. */
  onCreate: () => void;
  /** The whole page of the exercise, with its PDF. */
  onOpenPage: () => void;
  /** A guest has one project and no library, so a new one would replace the drawing. */
  isSignedIn: boolean;
  onSignIn: () => void;
}

export function ExercisePanel({ project, projects, onUpdate, onOpen, onCreate, onOpenPage, isSignedIn, onSignIn }: ExercisePanelProps) {
  const { t } = useTranslation();
  if (project.projectType !== 'exercise') {
    return (
      <div className="grid gap-4 p-4">
        <p className="text-sm text-muted">{t('workbench.exercise.hint')}</p>
        {isSignedIn ? (
          <>
            <button type="button" className="work-button justify-center" data-testid="exercise-from-graphic" onClick={onCreate}>
              {t('workbench.exercise.create')}
            </button>
            <h3 className="work-heading mb-0">{t('workbench.exercise.list')}</h3>
            <ProjectList kind="exercise" projects={projects} onOpen={onOpen} />
          </>
        ) : <SignIn onSignIn={onSignIn} />}
      </div>
    );
  }
  return (
    <div className="grid gap-5 p-4" data-testid="exercise-workspace" data-project-id={project.id}>
      <button type="button" className="work-button justify-center" data-testid="exercise-page" onClick={onOpenPage}>
        {t('workbench.exercise.page')}
      </button>
      <ExerciseForm project={project} onUpdate={onUpdate} />
    </div>
  );
}

export function PlanPanel({ projects, onOpen, onCreate, isSignedIn, onSignIn }: {
  projects: ProjectItem[]; onOpen: (id: string) => void; onCreate: () => void; isSignedIn: boolean; onSignIn: () => void;
}) {
  const { t } = useTranslation();
  return (
    <div className="grid gap-4 p-4">
      <p className="text-sm text-muted">{t('workbench.session.hint')}</p>
      {isSignedIn ? (
        <>
          <button type="button" className="work-button justify-center" data-testid="new-session" onClick={onCreate}>{t('workbench.session.create')}</button>
          <h3 className="work-heading mb-0">{t('workbench.session.list')}</h3>
          <ProjectList kind="session" projects={projects} onOpen={onOpen} />
        </>
      ) : <SignIn onSignIn={onSignIn} />}
    </div>
  );
}
