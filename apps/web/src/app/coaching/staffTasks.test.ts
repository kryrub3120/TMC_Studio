import { describe, expect, it } from 'vitest';
import { keepStaffTasks } from './staffTasks';

const item = (id: string) => ({ id, projectId: id, name: id, durationMinutes: 10, notes: '' });
const rows = [{ id: 's', staffName: 'Lis', beforeTraining: '', exerciseResponsibilities: ['A', 'B', 'C'] }];
const before = ['a', 'b', 'c'].map(item);
const tasks = (after: string[]) => keepStaffTasks(rows, before, after.map(item))[0].exerciseResponsibilities;

describe('tasks of the staff', () => {
  it('follow their exercise through a new order, a removal and an addition', () => {
    expect(tasks(['b', 'a', 'c'])).toEqual(['B', 'A', 'C']);
    expect(tasks(['a', 'c'])).toEqual(['A', 'C']);
    expect(tasks(['a', 'b', 'c', 'd'])).toEqual(['A', 'B', 'C', '']);
  });
});
