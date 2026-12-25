import { describe, expect, it } from 'vitest';
import { sessionNameForDate } from './sessionName';

describe('sessionNameForDate', () => {
  it('moves the date of an automatic name with the date of the plan', () => {
    expect(sessionNameForDate('Trening - 26.12.2026', 'Trening - {date}', '2026-12-26', '2026-12-22'))
      .toBe('Trening - 22.12.2026');
  });

  it('leaves a name the coach wrote', () => {
    expect(sessionNameForDate('Pressing 26.12.2026', 'Trening - {date}', '2026-12-26', '2026-12-22'))
      .toBe('Pressing 26.12.2026');
  });
});
