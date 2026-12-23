import { describe, expect, it } from 'vitest';
import { autoSessionDate, isAutoSessionDate, newSessionDate } from './sessionDate.js';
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
