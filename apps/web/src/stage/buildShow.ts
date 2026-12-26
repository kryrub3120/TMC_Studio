/** The open document as a show: steps with the current edits, titles and visible elements. */

import {
  DEFAULT_PITCH_SETTINGS,
  getPitchDimensions,
  isArrowElement,
  isBallElement,
  isDefaultStepName,
  isPlayerElement,
  isTextElement,
  isZoneElement,
  type BoardDocument,
  type BoardElement,
  type PitchSettings,
} from '@tmc/core';
import { withCurrentStepElements } from '../store/slices/documentSlice';
import { hasAutoFacing } from '../utils/autoFacing';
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
      elements: step.elements.filter((e) => !hiddenIds.has(e.id) && isVisible(e, layers)),
      title: isDefaultStepName(step.name) ? undefined : step.name.trim(),
      outline: step.outline,
      outlines: step.outlines,
      titleLook: step.titleLook,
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
