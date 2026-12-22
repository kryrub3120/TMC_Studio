/** The open document as a show: steps with the current edits, titles and visible elements. */

import {
  DEFAULT_PITCH_SETTINGS,
  isArrowElement,
  isBallElement,
  isDefaultStepName,
  isPlayerElement,
  isTextElement,
  isZoneElement,
  type BoardDocument,
  type BoardElement,
} from '@tmc/core';
import { withCurrentStepElements } from '../store/slices/documentSlice';
import { hasAutoFacing } from '../utils/autoFacing';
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
  return {
    steps: withCurrentStepElements(document.steps, currentStepIndex, elements).map((step) => ({
      elements: step.elements.filter((e) => !hiddenIds.has(e.id) && isVisible(e, layers)),
      title: isDefaultStepName(step.name) ? undefined : step.name.trim(),
      outline: step.outline,
    })),
    pitchConfig: document.pitchConfig,
    pitchSettings: document.pitchSettings ?? DEFAULT_PITCH_SETTINGS,
    teamSettings: document.teamSettings,
    orientation: document.playerOrientationSettings,
    autoFacing: hasAutoFacing(document),
    stepDuration,
    mark,
  };
}
