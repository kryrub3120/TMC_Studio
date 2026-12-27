import type { SessionExerciseItem, SessionStaffAssignment } from '@tmc/core';

/** Tasks are stored by the number of the exercise: after a change of order or a removal they move with it. */
export function keepStaffTasks(
  rows: SessionStaffAssignment[], before: SessionExerciseItem[], after: SessionExerciseItem[],
): SessionStaffAssignment[] {
  return rows.map((row) => ({
    ...row,
    exerciseResponsibilities: after.map((item) => row.exerciseResponsibilities[before.findIndex((old) => old.id === item.id)] ?? ''),
  }));
}
