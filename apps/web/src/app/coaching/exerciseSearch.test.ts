import { describe, expect, it } from 'vitest';
import type { ProjectItem } from '@tmc/ui';
import { byRecentUse, matchesExercise, OTHER } from './exerciseSearch';

const item = (id: string, name: string, category = '', extra: Partial<ProjectItem> = {}): ProjectItem => ({
  id, name, updatedAt: '2026-12-01', isCloud: true,
  exerciseDetails: { durationMinutes: 15, players: '', category, objective: '', organization: '', coachingPoints: '', progression: '', equipment: '', sourceDrillCode: id === 'a' ? 'R-014' : undefined },
  ...extra,
});
const all = { query: '', folderId: '', category: '' };
const builtIn = ['Rondo', 'Pressing'];

describe('finding an exercise for the plan', () => {
  it('searches name, category, folder and drill number without Polish marks', () => {
    const rondo = item('a', 'Łódź 4 na 2', 'Rondo');
    for (const query of ['lodz', 'rondo', 'mikrocykl', 'r-014', 'lodz rondo']) {
      expect(matchesExercise(rondo, { ...all, query }, 'Mikrocykl zima', builtIn)).toBe(true);
    }
    expect(matchesExercise(rondo, { ...all, query: 'pressing' }, '', builtIn)).toBe(false);
  });

  it('keeps an imported category visible under All and Other', () => {
    const imported = item('b', 'Aut', 'Throw-in');
    expect(matchesExercise(imported, all, '', builtIn)).toBe(true);
    expect(matchesExercise(imported, { ...all, category: OTHER }, '', builtIn)).toBe(true);
    expect(matchesExercise(imported, { ...all, category: 'Rondo' }, '', builtIn)).toBe(false);
  });

  it('filters by folder', () => {
    const inFolder = item('c', 'A', '', { folderId: 'f1' });
    expect(matchesExercise(inFolder, { ...all, folderId: 'f1' }, '', builtIn)).toBe(true);
    expect(matchesExercise(inFolder, { ...all, folderId: 'f2' }, '', builtIn)).toBe(false);
  });

  it('puts the open board first, then the last used', () => {
    const list = [item('a', 'A'), item('b', 'B', '', { lastOpenedAt: '2026-12-20' }), item('c', 'C')];
    expect(byRecentUse(list, 'c').map((entry) => entry.id)).toEqual(['c', 'b', 'a']);
  });
});
