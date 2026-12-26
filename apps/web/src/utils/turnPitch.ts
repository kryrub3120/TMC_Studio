/**
 * Turning the pitch with everything on it, without touching where it came from:
 * the board turns its document with it, and a file can show the pitch the other
 * way round while the board stays as it is.
 */

import {
  DEFAULT_PITCH_CONFIG,
  getPitchDimensions,
  hasSetDirection,
  isArrowElement,
  isEquipmentElement,
  type BoardElement,
  type PitchSettings,
  type Position,
} from '@tmc/core';

/** Drawn from the side, so on a turned pitch it keeps standing. */
const standsUpright = (element: BoardElement): boolean =>
  isEquipmentElement(element) && (element.equipmentType === "cone" || element.equipmentType === "pole"
    || (element.equipmentType === "mannequin" && element.variant === "standard"));

/** What changes for a quarter turn clockwise. Four turns give the first view. */
export function quarterTurn({ orientation, view, flipped }: Pick<PitchSettings, 'orientation' | 'view' | 'flipped'>): Partial<PitchSettings> {
  const upright = orientation === 'landscape';
  // A whole pitch looks the same after half a turn; the goal of a smaller one changes ends.
  const changesEnds = upright && (view === 'half' || view === 'penalty-area');
  return { orientation: upright ? 'portrait' : 'landscape', ...(changesEnds ? { flipped: !flipped } : {}) };
}

/** Moves an element from a pitch with `from` settings to one turned as in `to`. */
export function turnElement(from: PitchSettings, to: PitchSettings, turnClockwise?: boolean): (el: BoardElement) => BoardElement {
  const padding = DEFAULT_PITCH_CONFIG.padding;
  // The view decides the size of the board, so it also decides its middle.
  const view = to.view;
  const { width: fromInnerW, height: fromInnerH } = getPitchDimensions(from.orientation, from.view);
  const { width: toInnerW, height: toInnerH } = getPitchDimensions(to.orientation, view);
  // The whole pitch turns clockwise into portrait. Half and penalty boards
  // turn the other way, because their goal goes from the right to the top.
  const isCrop = view === "half" || view === "penalty-area";
  const clockwise = turnClockwise ?? (to.orientation === "portrait") !== isCrop;

  // Transform point: fromCenter → rotate 90° → toCenter
  const transformInnerPoint = (x: number, y: number) => {
    // 1. Move to fromCenter
    const dx = x - fromInnerW / 2;
    const dy = y - fromInnerH / 2;

    // 2. Rotate 90°
    let rx: number, ry: number;
    if (clockwise) {
      rx = -dy;
      ry = dx;
    } else {
      rx = dy;
      ry = -dx;
    }

    // 3. Move to toCenter
    return {
      x: rx + toInnerW / 2,
      y: ry + toInnerH / 2,
    };
  };

  const transformStagePoint = (p: Position): Position => {
    const relX = p.x - padding;
    const relY = p.y - padding;
    const t = transformInnerPoint(relX, relY);
    return { x: t.x + padding, y: t.y + padding };
  };

  // Transform single element
  return (el: BoardElement): BoardElement => {
    // Things turn together with their places (degrees grow clockwise).
    const rotationDelta = clockwise ? 90 : -90;

    // A) Position elements (except zone, arrow, drawing)
    if ("position" in el && el.position && el.type !== "zone") {
      const next: any = {
        ...el,
        position: transformStagePoint(el.position as Position),
      };
      if (el.motionPath) next.motionPath = el.motionPath.map(transformStagePoint);

      // Unified rotation rule: rotate ANY element with numeric 'rotation' property
      // except things drawn standing, which would fall over.
      if ("rotation" in el && typeof (el as any).rotation === "number" && !standsUpright(el)) {
        next.rotation =
          ((el as any).rotation + rotationDelta + 360) % 360;
      }

      // Orientation transform: players always get transformed (even with undefined orientation —
      // createPlayer omits the field, so 'orientation' in el is false, but we must still rotate).
      // Default orientation 0 (north) must be explicitly rotated so cones align after pitch flip.
      if (el.type === "player") {
        const currentOrientation = (el as any).orientation ?? 0;
        next.orientation = (currentOrientation + rotationDelta + 360) % 360;
        // Turning the pitch is not the coach turning the player.
        next.directionSet = hasSetDirection(el);
      } else if (
        "orientation" in el &&
        (el as any).orientation !== undefined
      ) {
        // Other element types with explicit orientation (future extensibility)
        next.orientation =
          ((((el as any).orientation + rotationDelta) % 360) + 360) % 360;
      }

      // Text exception: force rotation to 0 (text must remain readable/upright)
      if (el.type === "text") {
        if ("rotation" in next) {
          next.rotation = 0;
        }
      }

      return next;
    }

    // B) Zone - transform center + swap + recalculate top-left
    if (el.type === "zone") {
      const p = el.position as Position;
      const w = el.width ?? 0;
      const h = el.height ?? 0;

      // B2) Polygon zone - transform every vertex, then recompute bbox.
      if (
        (el as any).shape === "polygon" &&
        Array.isArray((el as any).points)
      ) {
        const pts = (el as any).points as number[];
        const absTransformed: number[] = [];
        for (let i = 0; i < pts.length; i += 2) {
          const t = transformStagePoint({
            x: p.x + pts[i],
            y: p.y + pts[i + 1],
          });
          absTransformed.push(t.x, t.y);
        }
        const xs: number[] = [];
        const ys: number[] = [];
        for (let i = 0; i < absTransformed.length; i += 2) {
          xs.push(absTransformed[i]);
          ys.push(absTransformed[i + 1]);
        }
        const minX = Math.min(...xs);
        const minY = Math.min(...ys);
        const maxX = Math.max(...xs);
        const maxY = Math.max(...ys);
        const rel: number[] = [];
        for (let i = 0; i < absTransformed.length; i += 2) {
          rel.push(
            absTransformed[i] - minX,
            absTransformed[i + 1] - minY,
          );
        }
        return {
          ...el,
          position: { x: minX, y: minY },
          width: Math.max(1, maxX - minX),
          height: Math.max(1, maxY - minY),
          points: rel,
        } as any;
      }

      const center = { x: p.x + w / 2, y: p.y + h / 2 };
      const newCenter = transformStagePoint(center);

      const newW = h;
      const newH = w;

      return {
        ...el,
        position: {
          x: newCenter.x - newW / 2,
          y: newCenter.y - newH / 2,
        },
        width: newW,
        height: newH,
      } as any;
    }

    // C) Arrow - transform both endpoints
    if (isArrowElement(el)) {
      return {
        ...el,
        startPoint: transformStagePoint(el.startPoint),
        endPoint: transformStagePoint(el.endPoint),
        ...(el.curveControl ? { curveControl: transformStagePoint(el.curveControl) } : {}),
      } as any;
    }

    // D) Drawing - transform all points in the flat array [x1, y1, x2, y2, ...]
    if (el.type === "drawing") {
      const transformedPoints: number[] = [];
      for (let i = 0; i < el.points.length; i += 2) {
        const x = el.points[i];
        const y = el.points[i + 1];
        const transformed = transformStagePoint({ x, y });
        transformedPoints.push(transformed.x, transformed.y);
      }
      return {
        ...el,
        points: transformedPoints,
      } as any;
    }

    return el;
  };
}
