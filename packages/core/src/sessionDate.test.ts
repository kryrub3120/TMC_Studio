import { describe, expect, it } from 'vitest';
import { autoSessionDate, isAutoSessionDate, newSessionDate, takeDateFromName, planDisplayName, planFileName, nextFreeDay, planNameFromTemplate } from './sessionDate.js';
import type { SessionDefaults } from './types.js';

const defaults = (patch: Partial<SessionDefaults>): SessionDefaults => ({
  dateOffsetDays: 1, nameTemplate: '', venue: '', startTime: '', microcycleDay: '', ...patch,
});
const at = (hour: number, minute = 0) => new Date(2026, 11, 31, hour, minute);

describe('session date', () => {
  it('is today before 15:00 and tomorrow from 15:00', () => {
    expect(autoSessionDate(at(14, 59)).getDate()).toBe(31);
    expect(autoSessionDate(at(15)).getDate()).toBe(1);
  });

  it('treats the old default as Auto and keeps any other saved value', () => {
    expect(isAutoSessionDate(undefined)).toBe(true);
    expect(isAutoSessionDate(defaults({}))).toBe(true);
    expect(isAutoSessionDate(defaults({ dateOffsetDays: 0 }))).toBe(false);
    expect(newSessionDate(defaults({ dateOffsetDays: 7 }), at(10)).getDate()).toBe(7);
  });

  it('lets the coach pin tomorrow', () => {
    expect(newSessionDate(defaults({ dateAuto: false }), at(10)).getDate()).toBe(1);
  });
});

describe('takeDateFromName', () => {
  it('moves a full date out of the name', () => {
    expect(takeDateFromName('Trening 28.12.2026')).toEqual({ name: 'Trening', date: '2026-12-28' });
    expect(takeDateFromName('Pressing - 3.1.2027')).toEqual({ name: 'Pressing', date: '2027-01-03' });
  });

  it('leaves other numbers and impossible dates alone', () => {
    expect(takeDateFromName('Rondo 3+2, cz. 1.2')).toEqual({ name: 'Rondo 3+2, cz. 1.2' });
    expect(takeDateFromName('Trening 31.02.2026')).toEqual({ name: 'Trening 31.02.2026' });
  });
});

describe('the date stays out of the name of a plan', () => {
  it('drops {date} and the dash before it from a template', () => {
    expect(planNameFromTemplate('Trening - {date}', 'Trening')).toBe('Trening');
    expect(planNameFromTemplate('U15 {date}', 'Trening')).toBe('U15');
    expect(planNameFromTemplate('{date} – U15', 'Trening')).toBe('U15');
    expect(planNameFromTemplate('{date}', 'Trening')).toBe('Trening');
    expect(planNameFromTemplate('', 'Trening')).toBe('Trening');
  });

  it('hides the plan date at the end of an older name, and no other date', () => {
    expect(planDisplayName('Trening - 26.12.2026', '2026-12-26')).toBe('Trening');
    expect(planDisplayName('Po meczu 20.12.2026', '2026-12-26')).toBe('Po meczu 20.12.2026');
    expect(planDisplayName('4-3-3', '2026-12-26')).toBe('4-3-3');
    expect(planDisplayName('26.12.2026', '2026-12-26')).toBe('26.12.2026');
  });

  it('names the file with the day', () => {
    expect(planFileName('Trening - 26.12.2026', '2026-12-26')).toBe('Trening, 26.12.2026');
  });
});

describe('nextFreeDay', () => {
  it('starts tomorrow and skips days that have a plan, over a month end', () => {
    const now = new Date(2026, 11, 30, 9);
    expect(nextFreeDay(new Set(), now)).toBe('2026-12-31');
    expect(nextFreeDay(new Set(['2026-12-31', '2027-01-01']), now)).toBe('2027-01-02');
  });
});
