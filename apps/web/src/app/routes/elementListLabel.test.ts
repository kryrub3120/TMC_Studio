import { describe, expect, it } from 'vitest';
import type { BoardElement } from '@tmc/core';
import { elementListLabel } from './elementListLabel';

const dict: Record<string, string> = {
  'inspector.team.home': 'Gospodarze',
  'inspector.team.away': 'Goście',
  'inspector.team.team3': 'Drużyna 3',
  'inspector.team.team4': 'Drużyna 4',
  'inspector.elementType.player': 'Zawodnik',
  'inspector.elementType.ball': 'Piłka',
  'inspector.elementType.arrow': 'Strzałka',
  'inspector.elementType.zone': 'Strefa',
  'inspector.elementType.text': 'Tekst',
  'inspector.elementType.equipment': 'Sprzęt',
  'inspector.elementType.drawing': 'Rysunek',
};

const t = (key: string) => dict[key] ?? key;

const player = (team: 'home' | 'away', number: number): BoardElement => ({
  id: `player-${team}-${number}`,
  type: 'player',
  team,
  number,
  position: { x: 0, y: 0 },
});

describe('elementListLabel', () => {
  it('labels home and away players in Polish', () => {
    expect(elementListLabel(player('home', 7), t)).toBe('Gospodarze #7');
    expect(elementListLabel(player('away', 10), t)).toBe('Goście #10');
  });

  it('labels ball, arrow, text and equipment without "Ball"', () => {
    const ball: BoardElement = { id: 'b', type: 'ball', position: { x: 0, y: 0 } };
    const arrow: BoardElement = {
      id: 'a',
      type: 'arrow',
      arrowType: 'pass',
      startPoint: { x: 0, y: 0 },
      endPoint: { x: 10, y: 10 },
    };
    const text: BoardElement = {
      id: 'txt',
      type: 'text',
      content: 'Pressing',
      fontSize: 14,
      fontFamily: 'Inter',
      color: '#000',
      bold: false,
      italic: false,
      position: { x: 0, y: 0 },
    };
    const equipment: BoardElement = {
      id: 'eq',
      type: 'equipment',
      equipmentType: 'cone',
      variant: 'standard',
      rotation: 0,
      color: '#000',
      scale: 1,
      position: { x: 0, y: 0 },
    };

    expect(elementListLabel(ball, t)).toBe('Piłka');
    expect(elementListLabel(arrow, t)).toBe('Strzałka');
    expect(elementListLabel(text, t)).toBe('Tekst: Pressing');
    expect(elementListLabel(equipment, t)).toBe('Sprzęt');
  });

  it('truncates text content to 20 characters', () => {
    const text: BoardElement = {
      id: 'txt',
      type: 'text',
      content: 'Press with the front three',
      fontSize: 14,
      fontFamily: 'Inter',
      color: '#000',
      bold: false,
      italic: false,
      position: { x: 0, y: 0 },
    };

    expect(elementListLabel(text, t)).toBe('Tekst: Press with the front');
  });
});
