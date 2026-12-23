import { describe, expect, it } from 'vitest';
import { autoSessionDate } from './sessionDate.js';

const toDateValue = (date: Date) => [date.getFullYear(), date.getMonth() + 1, date.getDate()]
  .map(n => String(n).padStart(2, '0')).join('-');

describe('autoSessionDate', () => {
  it('is today before 15:00 and tomorrow from 15:00', () => {
    expect(toDateValue(autoSessionDate(new Date(2026, 11, 23, 14, 59)))).toBe('2026-12-23');
    expect(toDateValue(autoSessionDate(new Date(2026, 11, 23, 15, 0)))).toBe('2026-12-24');
  });

  it('rolls over the year', () => {
    expect(toDateValue(autoSessionDate(new Date(2026, 11, 31, 20, 0)))).toBe('2027-01-01');
  });
});
