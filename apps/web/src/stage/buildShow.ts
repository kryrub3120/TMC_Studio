/** The open document as a show: steps with the current edits, titles and visible elements. */

import {
  DEFAULT_PITCH_SETTINGS,
  getPitchDimensions,
  keepInWorkZone,
  isArrowElement,
  isBallElement,
  isDefaultStepName,
  isPlayerElement,
  isTextElement,
  isZoneElement,
  DEFAULT_TEAM_SETTINGS,
  type BoardDocument,
  type BoardElement,
  type PitchSettings,
  type TeamSettings,
  type ZoneElement,
} from '@tmc/core';
import { withCurrentStepElements } from '../store/slices/documentSlice';
import { hasAutoFacing } from '../utils/autoFacing';
import { PRINT_COLORS } from '../utils/printView';
import { pitchTurn } from '../utils/turnPitch';
import type { Show } from './ShowRenderer';

export interface LayerVisibility {
  homePlayers: boolean;
  awayPlayers: boolean;
  ball: boolean;
  arrows: boolean;
  zones: boolean;
  labels: boolean;
  drawings?: boolean;
  equipment?: boolean;
}

function isVisible(element: BoardElement, layers: LayerVisibility): boolean {
  if (isPlayerElement(element)) {
    if (element.team === 'home') return layers.homePlayers;
    if (element.team === 'away') return layers.awayPlayers;
    return layers.homePlayers || layers.awayPlayers;
  }
  if (element.type === 'drawing') return layers.drawings !== false;
  if (element.type === 'equipment') return layers.equipment !== false;
  if (isBallElement(element)) return layers.ball;
  if (isArrowElement(element)) return layers.arrows;
  if (isZoneElement(element)) return layers.zones;
  if (isTextElement(element)) return layers.labels;
  return true;
}

export interface ShowSource {
  document: BoardDocument;
  currentStepIndex: number;
  /** Elements on the canvas, which may be newer than those in the document. */
  elements: BoardElement[];
  layers: LayerVisibility;
  hiddenIds: ReadonlySet<string>;
  stepDuration: number;
  mark: boolean;
}

export function buildShow({ document, currentStepIndex, elements, layers, hiddenIds, stepDuration, mark }: ShowSource): Show {
  const pitchSettings = document.pitchSettings ?? DEFAULT_PITCH_SETTINGS;
  return {
    captionStyle: document.captionStyle,
    steps: withCurrentStepElements(document.steps, currentStepIndex, elements).map((step) => ({
      elements: step.elements.filter((e) => !hiddenIds.has(e.id) && isVisible(e, layers))
        // An older board may have someone far outside: files show them at the edge.
        .map((e) => keepInWorkZone(e, getPitchDimensions(pitchSettings.orientation, pitchSettings.view))),
      title: isDefaultStepName(step.name) ? undefined : step.name.trim(),
      outline: step.outline,
      outlines: step.outlines,
      titleLook: step.titleLook,
      moveSeconds: step.moveSeconds,
    })),
    // The board on the screen follows the chosen view; the stored size is always the full pitch.
    pitchConfig: getPitchDimensions(pitchSettings.orientation, pitchSettings.view),
    pitchSettings,
    teamSettings: document.teamSettings,
    orientation: document.playerOrientationSettings,
    autoFacing: hasAutoFacing(document),
    stepDuration,
    mark,
  };
}

/** The same show on the pitch turned the other way, for a file; the board stays as it is. */
export function turnShow(show: Show, orientation: PitchSettings['orientation']): Show {
  const from = show.pitchSettings;
  if (from.orientation === orientation) return show;
  // As on the board: the goal of a smaller pitch changes ends when it goes to the top.
  const changesEnds = orientation === 'portrait' && (from.view === 'half' || from.view === 'penalty-area');
  const to = { ...from, orientation, ...(changesEnds ? { flipped: !from.flipped } : {}) };
  const turn = pitchTurn(from, to, true);
  return {
    ...show,
    steps: show.steps.map((step) => ({ ...step, elements: step.elements.map(turn) })),
    pitchConfig: getPitchDimensions(to.orientation, to.view),
    pitchSettings: to,
  };
}

/** How a file is painted; the board and the document keep their colours. */
export type FileLook = 'color' | 'print' | 'bw';

const INK = '#000000';
const PAPER = '#ffffff';
/** The default fill of a zone; its yellow line hardly shows on white. */
const YELLOW = '#eab308';
const DARK_YELLOW = '#a16207';
const TEAMS = ['home', 'away', 'team3', 'team4'] as const;
/** Without colour the teams differ by how dark they are. Players add their own marks (see monoLook). */
const GREYS: Record<(typeof TEAMS)[number], [fill: string, number: string]> = {
  home: [INK, PAPER], away: [PAPER, INK], team3: ['#5f5f5f', PAPER], team4: ['#bdbdbd', INK],
};

/** White would vanish on paper. */
const onPaper = (color: string): string => (color.trim().toLowerCase() === PAPER ? INK : color);

export function paintTeams(settings: TeamSettings | undefined, look: 'print' | 'bw'): TeamSettings {
  const own = settings ?? DEFAULT_TEAM_SETTINGS;
  const teams = TEAMS.map((team) => {
    const kit = own[team] ?? DEFAULT_TEAM_SETTINGS[team]!;
    if (look === 'bw') {
      const [fill, number] = GREYS[team];
      return [team, { ...kit, primaryColor: fill, secondaryColor: number, goalkeeperColor: fill }];
    }
    const keeper = kit.goalkeeperColor;
    return [team, { ...kit, primaryColor: onPaper(kit.primaryColor), ...(keeper ? { goalkeeperColor: onPaper(keeper) } : {}) }];
  });
  return Object.fromEntries(teams) as unknown as TeamSettings;
}

function paintZone(zone: ZoneElement, look: 'print' | 'bw', fills: string[]): ZoneElement {
  if (zone.spotlight) return { ...zone, fillColor: INK, opacity: 0.06, borderColor: INK };
  if (look === 'print') return zone.borderColor === YELLOW ? { ...zone, borderColor: DARK_YELLOW } : zone;
  // Zones of different colours are told apart by their line.
  const colour = zone.fillColor.toLowerCase();
  if (!fills.includes(colour)) fills.push(colour);
  const dashed = zone.borderStyle === 'dashed' || fills.indexOf(colour) % 2 === 1;
  return {
    ...zone, fillColor: INK, borderColor: INK, opacity: Math.min(zone.opacity, 0.12),
    borderStyle: zone.borderStyle === 'none' ? 'none' : dashed ? 'dashed' : 'solid',
  };
}

function paint(element: BoardElement, look: 'print' | 'bw', fills: string[]): BoardElement {
  if (isZoneElement(element)) return paintZone(element, look, fills);
  if (isArrowElement(element) || element.type === 'equipment') return { ...element, color: INK };
  if (element.type === 'drawing') return { ...element, color: look === 'bw' ? INK : onPaper(element.color) };
  if (isPlayerElement(element)) {
    // An own colour stays marked: such a player is drawn with a dashed edge.
    if (look === 'bw') return { ...element, color: element.color && PAPER, textColor: undefined };
    return element.color ? { ...element, color: onPaper(element.color) } : element;
  }
  return element;
}

/** The show for a file "for print" or in black and white. */
export function dressShow(show: Show, look: FileLook): Show {
  if (look === 'color') return show;
  /** Zone colours met so far, the same for every step. */
  const fills: string[] = [];
  return {
    ...show,
    mono: look === 'bw',
    steps: show.steps.map((step) => ({
      ...step,
      elements: step.elements.map((element) => paint(element, look, fills)),
      outlines: step.outlines?.map((outline) => ({ ...outline, color: INK })),
    })),
    pitchSettings: { ...show.pitchSettings, ...PRINT_COLORS },
    teamSettings: paintTeams(show.teamSettings, look),
  };
}
