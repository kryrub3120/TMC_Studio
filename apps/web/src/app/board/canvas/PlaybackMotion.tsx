/**
 * Moving things during playback without rendering the board again.
 *
 * Progress changes on every frame. Only these components listen to it: most
 * elements are moved directly in Konva, and only an element that changes its
 * shape or size is rendered.
 */

import { useLayoutEffect, useRef, type ReactNode } from 'react';
import { Group } from 'react-konva';
import type Konva from 'konva';
import { isPlayerElement, type BoardElement } from '@tmc/core';
import { FACING_NODE } from '@tmc/board';
import { elementMotion, facingMotion } from '../../../hooks/useAnimationInterpolation';
import { usePlaybackStore } from '../../../store/usePlaybackStore';

interface MovingGroupProps {
  element: BoardElement;
  current: BoardElement[];
  next: BoardElement[] | null;
  /** Players without a direction watch the ball and face their run. */
  autoFacing: boolean;
  children: ReactNode;
}

/** Carries its children to their place in the next step, turning players and fading if needed. */
export function MovingGroup({ element, current, next, autoFacing, children }: MovingGroupProps) {
  const ref = useRef<Konva.Group>(null);
  useLayoutEffect(() => {
    const motion = elementMotion(element, current, next);
    const facing = isPlayerElement(element) ? facingMotion(element, current, next, autoFacing) : undefined;
    const apply = (progress: number) => {
      ref.current?.setAttrs(motion(progress));
      if (!facing) return;
      const turning = ref.current?.find(`.${FACING_NODE}`) ?? [];
      if (turning.length === 0) return;
      const rotation = facing(progress) - 90; // Konva: 0 = right
      turning.forEach((node) => node.rotation(rotation));
    };
    apply(usePlaybackStore.getState().animationProgress);
    return usePlaybackStore.subscribe((state) => apply(state.animationProgress));
  }, [element, current, next, autoFacing]);
  return (
    <Group ref={ref} listening={false}>
      {children}
    </Group>
  );
}

/** Renders its content on every frame while `active`; otherwise once, at 0. */
export function WithProgress({ active, children }: { active: boolean; children: (progress: number) => JSX.Element }) {
  const progress = usePlaybackStore((state) => (active ? state.animationProgress : 0));
  return children(progress);
}
