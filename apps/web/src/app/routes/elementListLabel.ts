import type { BoardElement } from '@tmc/core';

const TEAM_KEYS: Record<string, string> = {
  home: 'inspector.team.home',
  away: 'inspector.team.away',
  team3: 'inspector.team.team3',
  team4: 'inspector.team.team4',
};

const TEXT_PREVIEW_LENGTH = 20;

export function elementListLabel(el: BoardElement, t: (key: string) => string): string {
  if (el.type === 'player') {
    const teamKey = TEAM_KEYS[el.team] ?? 'inspector.team.away';
    const number = el.number != null ? ` #${el.number}` : '';
    return `${t(teamKey)}${number}`;
  }

  const base = t(`inspector.elementType.${el.type}`);

  if (el.type === 'text') {
    const content = el.content.trim();
    if (content.length > 0) {
      return `${base}: ${content.slice(0, TEXT_PREVIEW_LENGTH)}`;
    }
  }

  return base;
}
