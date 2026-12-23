/**
 * The name of a player. It is drawn apart from the player, in a row above all
 * of them, so that nobody standing close can cover it.
 */

import { memo, useEffect, useRef } from 'react';
import { Group, Rect, Text } from 'react-konva';
import type Konva from 'konva';
import { labelOffset, type LabelBody, type LabelSide, type PlayerElement, type TeamSettings } from '@tmc/core';
import { playerColors, triangleBottom } from './PlayerNode.js';

const PLAYER_RADIUS = 18;
const FONT_SIZE = 11;
const FONT = 'Inter, system-ui, sans-serif';
const HEIGHT = 18;
const PAD = 7;
const STRIPE = 4;
const MAX_WIDTH = 160;
export const LABEL_GAP = 4;

/** Memoized text measurement using an offscreen canvas. */
const widths = new Map<string, number>();
function textWidth(text: string): number {
  let width = widths.get(text);
  if (width === undefined) {
    const ctx = typeof document === 'undefined' ? null : document.createElement('canvas').getContext('2d');
    if (ctx) ctx.font = `bold ${FONT_SIZE}px ${FONT}`;
    width = Math.ceil(ctx ? ctx.measureText(text).width : text.length * FONT_SIZE * 0.62);
    widths.set(text, width);
  }
  return width;
}

/** The room a player takes on the board, with the size of the name if one is shown. */
export function playerLabelBody(player: PlayerElement, facing: number = player.orientation ?? 0): LabelBody {
  const radius = player.radius ?? PLAYER_RADIUS;
  const label = player.label && player.showLabel === true
    ? { width: Math.min(MAX_WIDTH, textWidth(player.label) + STRIPE + PAD * 2), height: HEIGHT }
    : undefined;
  return {
    id: player.id,
    ...player.position,
    rx: radius,
    ry: player.shape === 'triangle' ? triangleBottom(radius + 2, facing) : radius,
    label,
  };
}

export interface PlayerLabelProps {
  player: PlayerElement;
  teamSettings?: TeamSettings;
  side: LabelSide;
  /** Where the name goes in the next step, and how far the move to it is. */
  nextSide?: LabelSide;
  progress?: number;
  facing?: number;
}

export const PlayerLabel = memo(function PlayerLabel({ player, teamSettings, side, nextSide, progress = 0, facing }: PlayerLabelProps) {
  const ref = useRef<Konva.Group>(null);
  const body = playerLabelBody(player, facing);

  // While the player is dragged, only their node knows where they are.
  useEffect(() => {
    const own = ref.current;
    const node = own?.getStage()?.findOne(`#${player.id}`);
    if (!own || !node) return;
    const events = 'xChange.playerLabel yChange.playerLabel';
    node.on(events, () => own.position(node.position()));
    return () => { node.off(events); };
  }, [player.id]);

  if (!body.label) return null;
  const { width, height } = body.label;
  const from = labelOffset(side, body, body.label, LABEL_GAP);
  const to = nextSide ? labelOffset(nextSide, body, body.label, LABEL_GAP) : from;
  const inner = width - STRIPE - PAD * 2;
  return (
    <Group ref={ref} x={player.position.x} y={player.position.y} opacity={player.opacity ?? 1} listening={false}>
      <Group x={from.x + (to.x - from.x) * progress - width / 2} y={from.y + (to.y - from.y) * progress - height / 2}>
        <Rect width={width} height={height} cornerRadius={5} fill="rgba(8,16,30,0.88)" perfectDrawEnabled={false} />
        <Rect width={STRIPE} height={height} cornerRadius={[5, 0, 0, 5]} fill={playerColors(player, teamSettings).fill} perfectDrawEnabled={false} />
        <Text x={STRIPE + PAD} y={0} width={inner} height={height} text={player.label} fontSize={FONT_SIZE} fontFamily={FONT}
          fontStyle="bold" fill="#ffffff" align="center" verticalAlign="middle" wrap="none" ellipsis perfectDrawEnabled={false} />
      </Group>
    </Group>
  );
});
