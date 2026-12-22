import { describe, expect, it } from 'vitest';
import { createDocument } from '@tmc/core';
import { defenceCsv, defenceOptions } from './defence';
import { createEmptyDraft, duplicateDraft } from './site';

describe('Defensopedia', () => {
  const draft = {
    ...createEmptyDraft('test', 'defence'),
    title: 'Pressing, "wysoki"', description: 'Odbierz piłkę.',
    players: '8', phase: 'high', goal: 'win_ball', unit: 'team',
    age: 'senior', level: 'advanced', steps: ['Doskok', 'Odbiór'],
    board: createDocument('Pressing'),
  };

  it('keeps the dictionary and diagram when copied', () => {
    expect(Object.keys(defenceOptions.phase)).toHaveLength(10);
    const copy = duplicateDraft(draft, 'new', ' (2)', '');
    expect(copy).toMatchObject({ phase: 'high', unit: 'team', goal: 'win_ball', board: draft.board });
    expect(copy.board).not.toBe(draft.board);
  });

  it('exports the Polish import columns with quoted fields and numbered steps', () => {
    const csv = defenceCsv(draft, 'D-123');
    expect(csv).toContain('"Pressing, ""wysoki"""');
    expect(csv).toContain('"Obrona wysoka","Cały zespół","8","Odbiór piłki"');
    expect(csv).toContain('1) Doskok\n2) Odbiór');
    expect(csv).toContain('content/admin-boards/D-123.json');
    expect(defenceCsv({ ...draft, title: '=1+2' }, 'D-123')).toContain("'=1+2");
    expect(() => defenceCsv(draft, 'A-001')).toThrow();
    expect(() => defenceCsv({ ...draft, board: null }, 'D-123')).toThrow();
  });
});
