/**
 * Off-screen drawing of the board for the show. The pitch, arrows, drawings,
 * texts and equipment come from the same components as on the board, so they
 * always look the same; the show only puts them in perspective.
 */

import { forwardRef, useImperativeHandle, useMemo, useRef } from 'react';
import { Group, Layer, Stage } from 'react-konva';
import type Konva from 'konva';
import { ArrowNode, BallNode, DrawingNode, EquipmentNode, Pitch, TextNode, useBoardFont } from '@tmc/board';
import {
  colorOnPitch,
  isArrowElement,
  isBallElement,
  isDrawingElement,
  isEquipmentElement,
  isLightPitch,
  isTextElement,
  type BallElement,
  type BoardElement,
  type CaptionStyle,
  type EquipmentElement,
  type PitchConfig,
  type PitchSettings,
  type TextElement,
} from '@tmc/core';
import type { Frame } from './camera';

export interface Sprite {
  image: HTMLCanvasElement;
  /** Place of the image around the element, in board pixels. */
  x: number;
  y: number;
  width: number;
  height: number;
}

export interface StageAssets {
  pitch: (region: Frame, ratio: number) => HTMLCanvasElement;
  /** Everything that lies on the grass in a step, on a transparent background; in 2.5D the arrows are drawn apart. */
  markings: (step: number, region: Frame, ratio: number, arrows: boolean) => HTMLCanvasElement;
  sprite: (element: BoardElement) => Sprite | undefined;
}

type SpriteElement = TextElement | EquipmentElement | BallElement;

const isSprite = (element: BoardElement): element is SpriteElement =>
  isTextElement(element) || isEquipmentElement(element) || (isBallElement(element) && element.variant === 'cluster');

/** Elements that look the same share one picture. */
function spriteKey(element: BoardElement): string {
  const { id: _id, position: _position, motionPath: _path, zIndex: _z, locked: _locked, rotation: _rotation, ...look } =
    element as EquipmentElement;
  return JSON.stringify(look);
}

const noop = () => {};
const SPRITE_RATIO = 4;

function picture(node: Konva.Node | null, region: Frame, ratio: number): HTMLCanvasElement {
  const width = region.x1 - region.x0;
  const height = region.y1 - region.y0;
  if (!node) return document.createElement('canvas');
  node.visible(true);
  const canvas = node.toCanvas({ x: region.x0, y: region.y0, width, height, pixelRatio: ratio });
  node.visible(false);
  return canvas;
}

interface StageSourceProps {
  steps: readonly { elements: readonly BoardElement[] }[];
  pitchConfig: PitchConfig;
  pitchSettings: PitchSettings;
  /** What the coach chose for the project's words. Required, so that no page can forget it. */
  captionStyle: CaptionStyle | undefined;
}

export const StageSource = forwardRef<StageAssets, StageSourceProps>(function StageSource(
  { steps, pitchConfig, pitchSettings, captionStyle },
  ref,
) {
  const pitch = useRef<Konva.Group>(null);
  const markings = useRef<(Konva.Group | null)[]>([]);
  const arrows = useRef<(Konva.Group | null)[]>([]);
  const nodes = useRef(new Map<string, Konva.Group>());
  const pictures = useRef(new Map<string, Sprite>());
  const flatSettings = useMemo(
    // The goals are drawn standing up instead.
    () => ({ ...pitchSettings, lines: { ...pitchSettings.lines, showGoals: false } }),
    [pitchSettings],
  );
  // A picture made before the face loaded, or with another marker, is made again.
  const family = useBoardFont();
  const printed = isLightPitch(pitchSettings.primaryColor);
  const look = `${family}|${JSON.stringify(captionStyle)}|${printed}`;
  const sprites = useMemo(() => {
    const found = new Map<string, SpriteElement>();
    for (const step of steps) for (const element of step.elements) if (isSprite(element)) found.set(spriteKey(element), element);
    return [...found];
  }, [steps]);

  useImperativeHandle(ref, () => ({
    pitch: (region, ratio) => picture(pitch.current, region, ratio),
    markings: (step, region, ratio, withArrows) => {
      arrows.current[step]?.visible(withArrows);
      return picture(markings.current[step] ?? null, region, ratio);
    },
    sprite: (element) => {
      const key = spriteKey(element);
      const made = `${key}|${look}`;
      const ready = pictures.current.get(made);
      if (ready) return ready;
      const node = nodes.current.get(key);
      if (!node) return undefined;
      node.visible(true);
      const box = node.getClientRect({ skipTransform: true });
      node.visible(false);
      const region = { x0: box.x - 2, y0: box.y - 2, x1: box.x + box.width + 2, y1: box.y + box.height + 2 };
      if (!(box.width > 0) || !(box.height > 0)) return undefined;
      const sprite = { image: picture(node, region, SPRITE_RATIO), x: region.x0, y: region.y0, width: box.width + 4, height: box.height + 4 };
      pictures.current.set(made, sprite);
      return sprite;
    },
  }), [look]);

  const still = { isSelected: false, onSelect: noop, onDragEnd: noop };
  return (
    <div style={{ display: 'none' }} aria-hidden="true">
      <Stage width={1} height={1} listening={false}>
        <Layer listening={false}>
          <Group ref={pitch} visible={false}>
            <Pitch config={pitchConfig} pitchSettings={flatSettings} />
          </Group>
          {steps.map((step, i) => (
            <Group key={i} visible={false} ref={(node) => { markings.current[i] = node; }}>
              <Group ref={(node) => { arrows.current[i] = node; }}>
                {step.elements.filter(isArrowElement).map((arrow) => (
                  <ArrowNode key={arrow.id} arrow={arrow} pitchConfig={pitchConfig} {...still} />
                ))}
              </Group>
              {step.elements.filter(isDrawingElement).map((drawing) => (
                <DrawingNode key={drawing.id} drawing={drawing} />
              ))}
            </Group>
          ))}
          {sprites.map(([key, element]) => (
            <Group key={key} visible={false} ref={(node) => { if (node) nodes.current.set(key, node); else nodes.current.delete(key); }}>
              {isTextElement(element) ? (
                <TextNode text={{ ...element, position: { x: 0, y: 0 } }} captionStyle={captionStyle} isPrintMode={printed} pitchConfig={pitchConfig} {...still} />
              ) : isBallElement(element) ? (
                <BallNode ball={{ ...element, position: { x: 0, y: 0 } }} pitchConfig={pitchConfig} {...still} />
              ) : (
                <EquipmentNode element={{ ...element, color: colorOnPitch(element.color, pitchSettings.primaryColor), position: { x: 0, y: 0 }, rotation: 0 }} {...still} />
              )}
            </Group>
          ))}
        </Layer>
      </Stage>
    </div>
  );
});
