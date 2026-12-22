import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it } from 'vitest';
import { renderBoardSvg } from '@tmc/board-svg';
import { DEFAULT_TEAM_SETTINGS, createDocument, createInitialBoard, type BoardElement, type PlayerElement, type TeamSettings } from '@tmc/core';
import { SquadBench, TeamsPanel } from '@tmc/ui';
import { runToFormation } from '../elementDrag';

const player = (id: string, x: number, y: number, extra: Partial<PlayerElement> = {}): PlayerElement => ({
  id,
  type: 'player',
  team: 'home',
  number: 1,
  position: { x, y },
  ...extra,
});
const at = (list: BoardElement[], id: string) => (list.find((e) => e.id === id) as PlayerElement | undefined)?.position;
const free = () => false;

const legacyAwayTeamSettings: TeamSettings = {
  home: { ...DEFAULT_TEAM_SETTINGS.home },
  away: { ...DEFAULT_TEAM_SETTINGS.away, goalkeeperColor: undefined },
};

describe('formation squads', () => {
  it('marks the initial goalkeeper so the away XI keeps its goalkeeper colour', () => {
    const players = createInitialBoard().filter((element): element is PlayerElement => element.type === 'player');
    const away = players.filter((element) => element.team === 'away');
    expect(away[0]).toMatchObject({ number: 1, isGoalkeeper: true });
    expect(players.filter((element) => element.team === 'home')[0]).toMatchObject({ number: 1, isGoalkeeper: true });
  });

  it('keeps the legacy number-one goalkeeper in goal when the team runs to a formation', () => {
    const elements = [
      player('gk', 0, 300, { isGoalkeeper: undefined, number: 1 }),
      player('a', 100, 100, { number: 2 }),
      player('b', 100, 500, { number: 3 }),
    ];
    const formation = [
      player('n0', 20, 300, { isGoalkeeper: true, number: 1 }),
      player('n1', 300, 120, { isGoalkeeper: false, number: 2 }),
      player('n2', 300, 480, { isGoalkeeper: false, number: 3 }),
    ];

    const result = runToFormation(elements, elements, 'home', formation, free);

    expect(result.map((element) => element.id)).toEqual(['gk', 'a', 'b']);
    expect(at(result, 'gk')).toEqual({ x: 20, y: 300 });
    expect(at(result, 'a')).toEqual({ x: 300, y: 120 });
    expect(at(result, 'b')).toEqual({ x: 300, y: 480 });
  });

  it('treats a legacy squad number one as the goalkeeper when colouring the bench', () => {
    const html = renderToStaticMarkup(createElement(SquadBench, {
      squad: [{ id: 's-1', name: 'Home keeper', number: 1, team: 'home' }],
      visible: true,
      canAccess: true,
      onToggle: () => {},
      onOpenSettings: () => {},
      onDragStart: () => {},
      teamSettings: {
        home: { ...DEFAULT_TEAM_SETTINGS.home, goalkeeperColor: undefined },
        away: { ...DEFAULT_TEAM_SETTINGS.away },
      },
    }));

    expect(html).toContain('fill="#fbbf24"');
    expect(html).not.toContain('fill="#ef4444"');
  });

  it('falls back to the away goalkeeper default in document-coloured previews', () => {
    const board = createDocument('Preview');
    board.teamSettings = legacyAwayTeamSettings;
    board.steps[0].elements = [
      { id: 'gk', type: 'player', team: 'away', number: 1, isGoalkeeper: true, position: { x: 100, y: 100 } },
    ];
    const svg = renderBoardSvg(board, { teamColors: 'document' });

    expect(svg).toContain('<g fill="#f97316"');
  });

  it('shows the away goalkeeper default in the team colour editor', () => {
    const html = renderToStaticMarkup(createElement(TeamsPanel, {
      teamSettings: legacyAwayTeamSettings,
      onUpdateTeam: () => {},
    }));

    expect(html).toContain('value="#F97316"');
  });
});
