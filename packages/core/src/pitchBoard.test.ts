import { describe, expect, it } from 'vitest';
import {
  DEFAULT_LINE_SETTINGS,
  DEFAULT_PITCH_SETTINGS,
  PITCH_BOARDS,
  PLAIN_PITCH_LINES,
  getPitchBoardId,
  isPlainPitchLines,
} from './types.js';

describe('PITCH_BOARDS', () => {
  it('includes the fourth Blank Pitch preset that hides all lines', () => {
    const plain = PITCH_BOARDS.find((board) => board.id === 'plain');
    expect(PITCH_BOARDS).toHaveLength(4);
    expect(plain).toMatchObject({
      id: 'plain',
      labelKey: 'pitchPanel.boardPlain',
      view: 'plain',
      projection: 'flat',
      lines: PLAIN_PITCH_LINES,
    });
  });

  it('resolves the plain board id from view or hidden lines', () => {
    expect(getPitchBoardId({ ...DEFAULT_PITCH_SETTINGS, view: 'plain' })).toBe('plain');
    expect(getPitchBoardId({ ...DEFAULT_PITCH_SETTINGS, lines: PLAIN_PITCH_LINES })).toBe('plain');
    expect(getPitchBoardId({ ...DEFAULT_PITCH_SETTINGS, view: 'half' })).toBe('half-2d');
    expect(getPitchBoardId(DEFAULT_PITCH_SETTINGS)).toBe('full');
  });

  it('detects when every marking is hidden', () => {
    expect(isPlainPitchLines(PLAIN_PITCH_LINES)).toBe(true);
    expect(isPlainPitchLines(DEFAULT_LINE_SETTINGS)).toBe(false);
  });
});
