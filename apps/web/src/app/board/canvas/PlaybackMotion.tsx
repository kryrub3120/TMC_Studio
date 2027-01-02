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
import { ballSpin, isBallElement, isPlayerElement, type BoardElement, type PlayerOrientationSettings } from '@tmc/core';
import { BALL_ART_NODE, FACING_NODE, VISION_NODE } from '@tmc/board';
import { elementMotion, facingMotion, gazeMotion } from '../../../hooks/useAnimationInterpolation';
import { usePlaybackStore } from '../../../store/usePlaybackStore';

interface MovingGroupProps {
  element: BoardElement;
  current: BoardElement[];
  next: BoardElement[] | null;
  /** Players without a direction watch the ball and face their run. */
  autoFacing: boolean;
  orientation?: PlayerOrientationSettings;
  children: ReactNode;
}

/** Carries its children to their place in the next step, turning players, rolling the ball and fading if needed. */
export function MovingGroup({ element, current, next, autoFacing, orientation, children }: MovingGroupProps) {
  const ref = useRef<Konva.Group>(null);
  useLayoutEffect(() => {
    const motion = elementMotion(element, current, next);
    const facing = isPlayerElement(element) ? facingMotion(element, current, next, autoFacing) : undefined;
    const gaze = isPlayerElement(element) ? gazeMotion(element, next, orientation) : undefined;
    const arrival = next?.find((e) => e.id === element.id);
    const rolling = isBallElement(element) && element.variant !== 'cluster' && arrival && isBallElement(arrival) ? arrival : null;
    const apply = (progress: number) => {
      const moved = motion(progress);
      ref.current?.setAttrs(moved);
      if (rolling && isBallElement(element)) {
        const { x, y } = element.position;
        const spin = ballSpin(element.position, rolling.position, { x: x + moved.x, y: y + moved.y });
        ref.current?.find(`.${BALL_ART_NODE}`).forEach((node) => node.setAttr('spin', spin));
      }
      if (!facing) return;
      const body = ref.current?.find(`.${FACING_NODE}`) ?? [];
      const vision = ref.current?.find(`.${VISION_NODE}`) ?? [];
      if (body.length + vision.length === 0) return;
      const rotation = facing(progress) - 90; // Konva: 0 = right
      body.forEach((node) => node.rotation(rotation));
      vision.forEach((node) => node.rotation(rotation + (gaze?.(progress) ?? 0)));
    };
    apply(usePlaybackStore.getState().animationProgress);
    return usePlaybackStore.subscribe((state) => apply(state.animationProgress));
  }, [element, current, next, autoFacing, orientation]);
  return (
    <Group ref={ref} listening={false}>
      {children}
    </Group>
  );
}

/** Renders its content on every frame while `active`; otherwise once, at 0. */
export function WithProgress({ active, children }: { active: boolean; children: (progress: number) => React.JSX.Element }) {
  const progress = usePlaybackStore((state) => (active ? state.animationProgress : 0));
  return children(progress);
}
