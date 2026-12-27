/**
 * RebounderShape - a small tilted frame with a net that throws the ball back
 */
import React from 'react';
import { Group, Line } from 'react-konva';
import { REBOUNDER } from '@tmc/core';
import type { EquipmentShapeProps } from './types';

export const RebounderShape: React.FC<EquipmentShapeProps> = ({ color, scale }) => {
  const s = (points: readonly number[]) => points.map((value) => value * scale);
  const ink = color === '#000000';
  return (
    <Group listening={false}>
      {REBOUNDER.stand.map((points, i) => (
        <Line key={i} points={s(points)} stroke={ink ? color : '#64748b'} strokeWidth={2.5 * scale} lineCap="round" lineJoin="round" listening={false} />
      ))}
      <Line points={s(REBOUNDER.frame)} closed fill={color} opacity={0.22} listening={false} />
      {REBOUNDER.net.map((points, i) => (
        <Line key={i} points={s(points)} stroke={ink ? color : '#e2e8f0'} strokeWidth={0.8 * scale} opacity={0.85} listening={false} />
      ))}
      <Line points={s(REBOUNDER.frame)} closed stroke={color} strokeWidth={3 * scale} lineJoin="round" listening={false} />
    </Group>
  );
};
