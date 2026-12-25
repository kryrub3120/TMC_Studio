/** The top middle of a board element on the screen, followed while it or the board moves. */

import { useEffect, useState, type RefObject } from 'react';
import type Konva from 'konva';

export function useNodeAnchor(stageRef: RefObject<Konva.Stage | null>, id: string | undefined) {
  const [anchor, setAnchor] = useState<{ left: number; top: number } | null>(null);
  useEffect(() => {
    if (!id) return setAnchor(null);
    let frame = 0;
    // A panel that opens or closes moves the board without rendering this page again.
    const follow = () => {
      frame = requestAnimationFrame(follow);
      const stage = stageRef.current;
      const node = stage?.findOne('#' + id);
      if (!stage || !node) return setAnchor(null);
      const stageBox = stage.container().getBoundingClientRect();
      const box = node.getClientRect({ relativeTo: stage });
      const left = stageBox.left + box.x + box.width / 2;
      const top = stageBox.top + box.y;
      setAnchor((old) => (old && old.left === left && old.top === top ? old : { left, top }));
    };
    follow();
    return () => cancelAnimationFrame(frame);
  }, [stageRef, id]);
  return id ? anchor : null;
}
