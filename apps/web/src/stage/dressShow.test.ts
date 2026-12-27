import { describe, expect, it } from 'vitest';
import { DEFAULT_PITCH_SETTINGS, DEFAULT_TEAM_SETTINGS, type BoardElement } from '@tmc/core';
import { dressShow } from './buildShow';
import type { Show } from './ShowRenderer';

const elements = [
  { id: 'h', type: 'player', team: 'home', number: 7, position: { x: 0, y: 0 }, color: '#e63946', textColor: '#ffffff' },
  { id: 'a', type: 'arrow', arrowType: 'run', startPoint: { x: 0, y: 0 }, endPoint: { x: 10, y: 0 } },
  { id: 'z1', type: 'zone', fillColor: '#eab308', borderColor: '#eab308', opacity: 0.3 },
  { id: 'z2', type: 'zone', fillColor: '#3b82f6', opacity: 0.3 },
  { id: 'd', type: 'drawing', color: '#FFFFFF' },
] as unknown as BoardElement[];

const show = {
  steps: [{ elements }],
  pitchSettings: DEFAULT_PITCH_SETTINGS,
  teamSettings: { ...DEFAULT_TEAM_SETTINGS, away: { ...DEFAULT_TEAM_SETTINGS.away, primaryColor: '#ffffff' } },
} as unknown as Show;

const byId = (dressed: Show) => Object.fromEntries(dressed.steps[0].elements.map((e) => [e.id, e])) as Record<string, any>;

describe('the look of a file', () => {
  it('leaves a colour file as the board is', () => {
    expect(dressShow(show, 'color')).toBe(show);
  });

  it('paints a file for print black on white and keeps the team colours', () => {
    const dressed = dressShow(show, 'print');
    expect(dressed.pitchSettings).toMatchObject({ primaryColor: '#ffffff', lineColor: '#000000', showStripes: false });
    expect(dressed.teamSettings!.home.primaryColor).toBe(DEFAULT_TEAM_SETTINGS.home.primaryColor);
    expect(dressed.teamSettings!.away.primaryColor).toBe('#000000');
    const found = byId(dressed);
    expect(found.h.color).toBe('#e63946');
    expect(found.a.color).toBe('#000000');
    expect(found.z1.borderColor).toBe('#a16207');
    expect(found.d.color).toBe('#000000');
    // The document's own objects are never changed.
    expect((elements[1] as { color?: string }).color).toBeUndefined();
    expect(show.pitchSettings).toBe(DEFAULT_PITCH_SETTINGS);
  });

  it('tells teams and zones apart without colour', () => {
    const dressed = dressShow(show, 'bw');
    expect(dressed.teamSettings!.home).toMatchObject({ primaryColor: '#000000', secondaryColor: '#ffffff' });
    expect(dressed.teamSettings!.away).toMatchObject({ primaryColor: '#ffffff', secondaryColor: '#000000' });
    const found = byId(dressed);
    expect(dressed.mono).toBe(true);
    // Only the mark of an own colour is left of it.
    expect(found.h.color).toBe('#ffffff');
    expect(found.h.textColor).toBeUndefined();
    expect([found.z1.borderStyle, found.z2.borderStyle]).toEqual(['solid', 'dashed']);
    expect(found.z2.fillColor).toBe('#000000');
  });
});
