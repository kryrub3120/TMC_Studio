import { readFile } from 'node:fs/promises';
import { createDocument } from '@tmc/core';

// Shared by prerender and browser tests so both exercise the same free cards.
export async function drillFixture(code, library) {
  const repo = new URL('../../../', import.meta.url);
  const fixture = JSON.parse(await readFile(new URL(`packages/content/src/__fixtures__/${code}.json`, repo), 'utf8'));
  const free = {
    id: 'free', code, access: 'free', level: 'intermediate', age_groups: ['u12_u13'],
    main_goal: 'possession', extra_goals: [], sort_weight: 1, updated_at: '2026-12-10T00:00:00Z',
    throwin_details: { zone: 'high', players_in_action: Number(fixture['Zawodnicy w akcji']), solution_type: 'long' },
    rondo_details: { format: fixture.Format, players: Number(fixture['Liczba graczy']), rondo_type: 'classic' },
    defence_details: { phase: 'goal_kick', unit: 'team', format: fixture.Format, players: Number(fixture['Liczba graczy']) },
    drill_translations: [
      { locale: 'pl', slug: 'dziadek-4v2', title: fixture['Nazwa PL'], summary: 'Publiczny opis', tags: [] },
      { locale: 'en', slug: 'classic-4v2', title: fixture['Name EN'], summary: 'Public summary', tags: [] },
    ],
  };
  const body = {
    description: fixture['Opis i zasady (PL)'] ?? fixture['Ustawienie wyjściowe'],
    setup: fixture['Ustawienie wyjściowe'], signal: fixture['Sygnał (kod)'],
    steps: library === 'rondo' ? [] : [{ n: 1, body: fixture['Przebieg krok po kroku (PL)'].split(' 2)')[0].slice(3) }],
    roles: [], easier: [], harder: [], variants: [],
    coaching_points: (fixture['Punkty coachingowe'] ?? '').split('; ').filter(Boolean),
    mistakes: (fixture['Typowe błędy'] ?? '').split('; ').filter(Boolean),
  };
  const board = createDocument(code);
  const full = {
    ...free,
    drill_translations: free.drill_translations.map((text) => ({ ...text, drill_contents: body })),
    drill_assets: { board_document: board },
  };
  return { free, full, body, board };
}
