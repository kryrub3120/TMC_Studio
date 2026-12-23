/** What a library card is, readable at a glance: a coloured label and one line about its size. */

import type { ProjectItem } from './ProjectsDrawer';
import { useTranslation } from './i18n.js';

export type ProjectKind = 'board' | 'animation' | 'exercise' | 'session';

export function projectKind(project: ProjectItem): ProjectKind {
  if (project.projectType === 'exercise' || project.projectType === 'session') return project.projectType;
  return (project.document?.steps.length ?? 1) > 1 ? 'animation' : 'board';
}

const KINDS: Record<ProjectKind, { color: string; icon: string }> = {
  board: { color: '#f8fafc', icon: 'M3 5h18v14H3zM12 5v14' },
  animation: { color: '#75efd0', icon: 'M3 5h13v14H3zM16 10l5-3v10l-5-3' },
  exercise: { color: '#acfa68', icon: 'M6 4h12v16H6zM9 9h6M9 13h6' },
  session: { color: '#ffd166', icon: 'M4 6h16v14H4zM4 10h16M8 3v5M16 3v5' },
};

export function ProjectBadge({ project, className = '' }: { project: ProjectItem; className?: string }) {
  const { t } = useTranslation();
  const kind = projectKind(project);
  return (
    <span data-testid="project-badge" data-kind={kind}
      className={`pointer-events-none inline-flex items-center gap-1 rounded-lg px-2 py-1 text-xs font-bold text-[#0b1425] ${className}`}
      style={{ backgroundColor: KINDS[kind].color }}>
      <svg className="h-3.5 w-3.5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
        <path d={KINDS[kind].icon} />
      </svg>
      {t(`projects.badge.${kind}`)}
    </span>
  );
}

/** "4 steps", "15 min, 8 + 2" or "5 drills, 90 min"; empty when the card does not know. */
export function useProjectMeta() {
  const { t, language } = useTranslation();
  const count = (name: 'steps' | 'drills', n: number) =>
    t(`projects.meta.${name}.${new Intl.PluralRules(language).select(n)}`, { count: n });
  return (project: ProjectItem): string => {
    if (project.projectType === 'session') {
      const items = project.sessionPlanDetails?.exercises ?? [];
      const minutes = items.reduce((sum, item) => sum + item.durationMinutes, 0);
      return [count('drills', items.length), minutes ? `${minutes} min` : ''].filter(Boolean).join(', ');
    }
    if (project.projectType === 'exercise') {
      const details = project.exerciseDetails;
      return [details?.durationMinutes ? `${details.durationMinutes} min` : '', details?.players?.trim()].filter(Boolean).join(', ');
    }
    const steps = project.document?.steps.length;
    return steps ? count('steps', steps) : '';
  };
}
