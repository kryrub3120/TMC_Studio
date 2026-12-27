/**
 * HurdleShape - speed hurdle with a red-and-white bar
 */
import React from 'react';
import { Group, Rect } from 'react-konva';
import { hurdleStripe } from '@tmc/core';
import type { EquipmentShapeProps } from './types';

export const HurdleShape: React.FC<EquipmentShapeProps> = ({ color, scale }) => {
  const stripe = hurdleStripe(color);
  // Black is how a board for print draws every piece of equipment.
  const legs = stripe === '#000000' ? stripe : '#cbd5e1';
  return (
    <Group listening={false}>
      {[-21, 17].map((x) => (
        <Group key={x} listening={false}>
          <Rect x={x * scale} y={-12 * scale} width={4 * scale} height={17 * scale} fill={legs} listening={false} />
          <Rect x={(x - 3) * scale} y={4 * scale} width={10 * scale} height={3 * scale} fill={legs} cornerRadius={1.5 * scale} listening={false} />
        </Group>
      ))}
      <Rect x={-25 * scale} y={-15 * scale} width={50 * scale} height={6 * scale} fill="#ffffff" listening={false} />
      {[0, 1, 2].map((i) => (
        <Rect key={i} x={(-25 + i * 20) * scale} y={-15 * scale} width={10 * scale} height={6 * scale} fill={stripe} listening={false} />
      ))}
    </Group>
  );
};
