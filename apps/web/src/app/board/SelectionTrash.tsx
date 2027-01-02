import { useLayoutEffect, useRef, type RefObject } from 'react';
import type Konva from 'konva';
import { useUIStore } from '../../store/useUIStore';
import { TouchCopy, TouchDelete, TouchFaceBall, TouchFollow, TouchStraighten } from './TouchActions';
import { trashPlacement } from './trashPlacement';

/** What can be done with the selection besides moving it. */
type Props = {
  stageRef: RefObject<Konva.Stage | null>;
  ids: string[];
  count: number;
  /** The selection is one ball that the players can look at. */
  ballId?: string;
  /** The selection is one element whose run is not straight. */
  bentId?: string;
  /** The selection is one player, on a board where players follow the ball. */
  follower?: { id: string; follows: boolean };
  touch?: { x: number; y: number };
  close: () => void;
};

export function SelectionTrash({ stageRef, ids, count, ballId, bentId, follower, touch, close }: Props) {
  const ref = useRef<HTMLDivElement>(null);
  // Remeasure when a toast appears, even if the selection did not change.
  useUIStore((s) => s.activeToast);
  useLayoutEffect(() => {
    const button = ref.current;
    const board = button?.parentElement;
    const stage = stageRef.current;
    if (!board || !button || !stage) return;
    // Konva commits independently from React DOM. Read final screen bounds
    // after that commit, including rotation, zoom, labels and resize handles.
    const place = () => {
      const viewport = board.getBoundingClientRect();
      const canvas = stage.container().getBoundingClientRect();
      const keys = new Set(ids.flatMap((id) => [id, 'drawing-' + id]));
      const boxes = stage.find((node: Konva.Node) => keys.has(node.id()))
        .map((node) => node.getClientRect({ relativeTo: stage, skipShadow: true }));
      const bounds = boxes.length ? {
        left: canvas.left + Math.min(...boxes.map((r) => r.x)),
        top: canvas.top + Math.min(...boxes.map((r) => r.y)),
        right: canvas.left + Math.max(...boxes.map((r) => r.x + r.width)),
        bottom: canvas.top + Math.max(...boxes.map((r) => r.y + r.height)),
      } : viewport;
      const obstacles = Array.from(document.querySelectorAll(
        '.z-toast, .coach-pill, [data-testid="selection-options"], [data-testid="focus-settings"], [data-testid="focus-zoom"], [data-testid="zoom-widget"], [data-testid="touch-exit-focus"], [data-testid="shortcut-trigger"], .board-page .z-floating'
      ), (node) => node.getBoundingClientRect()).filter((r) => r.width && r.height);
      for (const node of stage.find('.run-handle')) {
        const at = node.getAbsolutePosition();
        const x = canvas.left + at.x;
        const y = canvas.top + at.y;
        obstacles.push(new DOMRect(x - 4, y - 4, 8, 8));
      }
      const point = trashPlacement(viewport, bounds, obstacles, touch, button.offsetWidth / 2);
      button.style.left = (point.x - viewport.left - board.clientLeft) + 'px';
      button.style.top = (point.y - viewport.top - board.clientTop) + 'px';
      button.style.visibility = 'visible';
    };
    place();
    const frame = requestAnimationFrame(place);
    return () => cancelAnimationFrame(frame);
  });
  return (
    <div ref={ref} data-touch-layer="" style={{ visibility: 'hidden' }}
      className="absolute z-30 flex w-max items-center gap-3 -translate-x-1/2 -translate-y-1/2"
      onPointerDown={(e) => e.stopPropagation()} onPointerUp={(e) => e.stopPropagation()}>
      {bentId && <TouchStraighten id={bentId} />}
      {follower && <TouchFollow {...follower} />}
      {ballId && <TouchFaceBall id={ballId} />}
      <TouchCopy count={count} />
      <TouchDelete count={count} close={close} />
    </div>
  );
}
