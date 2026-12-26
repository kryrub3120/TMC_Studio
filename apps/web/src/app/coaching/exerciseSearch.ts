/** Finding an exercise for the plan: by words, folder and category. */
import type { ProjectItem } from '@tmc/ui';

/** Lower case without Polish and Spanish marks, so "lodz" finds "Łódź". */
export const plain = (text: string) =>
  text.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/ł/g, 'l');

/** The chip for exercises outside the six built-in categories. */
export const OTHER = '*other';

export interface ExerciseFilter {
  query: string;
  folderId: string;
  /** '' for all, OTHER, or the text of a category. */
  category: string;
}

export function matchesExercise(item: ProjectItem, filter: ExerciseFilter, folderName: string, builtIn: string[]): boolean {
  if (filter.folderId && item.folderId !== filter.folderId) return false;
  const category = item.exerciseDetails?.category ?? '';
  if (filter.category === OTHER ? builtIn.includes(category) : filter.category && category !== filter.category) return false;
  const text = plain([
    item.name, category, folderName, item.exerciseDetails?.objective, item.exerciseDetails?.sourceDrillCode,
  ].filter(Boolean).join(' '));
  return plain(filter.query).split(/\s+/).every((word) => text.includes(word));
}

/** The board that is open first, then the ones used last. */
export function byRecentUse(items: ProjectItem[], openId: string): ProjectItem[] {
  const used = (item: ProjectItem) => item.lastOpenedAt ?? item.updatedAt;
  return [...items].sort((a, b) =>
    Number(b.id === openId) - Number(a.id === openId) || used(b).localeCompare(used(a)));
}
