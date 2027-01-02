/**
 * Player node component for the tactical board
 * Performance optimized with React.memo
 */

import { pressPoint } from './groupPress';
import { useBoardFont } from './boardFont.js';
import React, { Fragment, useRef, useState, memo, useEffect } from 'react';
import { Group, Circle, Rect, Line, Text, Wedge, Arc, Shape } from 'react-konva';
import type Konva from 'konva';
import { rotationFromTouch, roundHandleHit, useHandleTouch } from './useHandleTouch';
import { cursorGrab, cursorDefault, applyGrabbing, applyGrab } from './cursorUtils';
import type { PlayerElement, TurnRecorder, Position, PitchConfig, TeamSettings, PlayerOrientationSettings, Team } from '@tmc/core';
import {
  armShape,
  drawMonoBody,
  gazeOf,
  KEEPER_RING,
  mixColor,
  MONO_INK,
  monoLook,
  NUMBER_PLATE,
  playerOutline,
  MAX_GAZE,
  recordTurn,
  snapToGrid,
  clampToBounds,
  DEFAULT_TEAM_SETTINGS,
  DEFAULT_PLAYER_ORIENTATION_SETTINGS,
  resolveReadableTextColor,
} from '@tmc/core';

/** Names of the Konva nodes that turn with the body and with the gaze. 0 degrees = facing right. */
export const FACING_NODE = 'facing';
export const VISION_NODE = 'vision';

const norm360 = (a: number) => ((a % 360) + 360) % 360;

/** Compute shortest angular delta (wrap-safe) - CORRECTION #1 */
const deltaDeg = (from: number, to: number) => {
  let d = norm360(to) - norm360(from);
  if (d > 180) d -= 360;
  if (d < -180) d += 360;
  return d;
};

/** Team color configuration */
export interface TeamColors {
  fill: string;
  stroke: string;
  text: string;
}

export interface PlayerNodeProps {
  player: PlayerElement;
  pitchConfig: PitchConfig;
  isSelected: boolean;
  isLocked?: boolean;
  onSelect: (id: string, addToSelection: boolean) => void;
  onDragEnd: (id: string, position: Position) => void;
  onDragStart?: (id: string, mouseX: number, mouseY: number) => boolean;
  teamSettings?: TeamSettings;
  onQuickEditNumber?: (id: string, currentNumber: number | null | undefined) => void;
  isPrintMode?: boolean;
  /** A black-and-white file: the teams are told apart by fill and edge, not by colour. */
  mono?: boolean;
  snapEnabled?: boolean;
  playerOrientationSettings?: PlayerOrientationSettings;
  /** zoom in PERCENT, e.g. 100 */
  zoom?: number;
  /** ALT+drag rotation callbacks */
  onOrientationPreview?: (id: string, orientation: number) => void;
  /** `gesture`: how the turn was made, in degrees from its start. */
  onOrientationCommit?: (id: string, orientation: number, gesture: number[]) => void;
  /** The coach turned only the vision (see separateVision). */
  onGazeCommit?: (id: string, gesture: number[]) => void;
  /** The only selected element, so it gets a grip to turn the player with the mouse. */
  isAlone?: boolean;
  /**
   * On touch screens: how far a finger reaches (board units) and where the pieces close by are,
   * relative to this player. A finger takes the nearest of them.
   */
  touchReach?: number;
  touchRivals?: Position[];
  /** How far the board is turned on screen; the number stays upright. */
  viewTurn?: number;
}

/** Default goalkeeper color (yellow) */
const DEFAULT_GK_COLOR = '#fbbf24';

/** Sanitize white to black in print mode (inline, avoids cross-package import) */
function sanitizeForPrint(color: string, isPrintMode: boolean): string {
  if (isPrintMode && color.trim().toLowerCase() === '#ffffff') return '#000000';
  return color;
}

/** Darken hex color by percentage */
function darkenColor(hex: string, percent: number): string {
  const num = parseInt(hex.replace('#', ''), 16);
  const amt = Math.round(2.55 * percent);
  const R = Math.max(0, (num >> 16) - amt);
  const G = Math.max(0, ((num >> 8) & 0x00ff) - amt);
  const B = Math.max(0, (num & 0x0000ff) - amt);
  return `#${((1 << 24) | (R << 16) | (G << 8) | B).toString(16).slice(1)}`;
}

/** Resolve goalkeeper status with backward-compatible priority:
 * 1. Explicit isGoalkeeper flag (if set) — new behavior
 * 2. number === 1 fallback — legacy behavior for old documents
 */
function resolveIsGoalkeeper(
  playerIsGoalkeeper: boolean | undefined,
  playerNumber: number | null | undefined
): boolean {
  return playerIsGoalkeeper !== undefined ? playerIsGoalkeeper : playerNumber === 1;
}

/** Convert team settings to render colors */
function getTeamColors(
  team: Team,
  teamSettings?: TeamSettings,
  isGoalkeeper?: boolean,
  playerColorOverride?: string,
  isPrintMode?: boolean
): TeamColors {
  const settings = teamSettings ?? DEFAULT_TEAM_SETTINGS;
  // Fallback chain for documents whose teamSettings predate team3/team4 or
  // whose stored team entry is missing one of the newer color fields.
  const fallback = DEFAULT_TEAM_SETTINGS[team] ?? DEFAULT_TEAM_SETTINGS.home;
  const teamSetting = settings[team] ?? fallback;
  const goalkeeperColor = teamSetting.goalkeeperColor ?? fallback.goalkeeperColor ?? DEFAULT_GK_COLOR;
  const primaryColor = teamSetting.primaryColor ?? fallback.primaryColor;
  const secondaryColor = teamSetting.secondaryColor ?? fallback.secondaryColor;

  // Priority: GK > player.color > team primary
  let primaryHex = isGoalkeeper
    ? goalkeeperColor
    : (playerColorOverride ?? primaryColor);

  primaryHex = sanitizeForPrint(primaryHex, isPrintMode ?? false);

  return {
    fill: primaryHex,
    stroke: darkenColor(primaryHex, 20),
    // Prefer the team's chosen secondary color, but fall back to auto
    // black/white when it wouldn't be readable against the fill color
    // (e.g. green team + white text).
    text: resolveReadableTextColor(primaryHex, secondaryColor),
  };
}

/** Colours of a player as drawn on the board. */
export function playerColors(player: PlayerElement, teamSettings?: TeamSettings): TeamColors {
  const isGoalkeeper = resolveIsGoalkeeper(player.isGoalkeeper, player.number);
  const colors = getTeamColors(player.team, teamSettings, isGoalkeeper, player.color);
  return player.textColor ? { ...colors, text: player.textColor } : colors;
}

const PLAYER_RADIUS = 18;
const SELECTED_STROKE_WIDTH = 3;
const NORMAL_STROKE_WIDTH = 1.8;

const NUMBER_GROWTH = 22 / 14;

const PlayerNodeComponent: React.FC<PlayerNodeProps> = ({
  player,
  pitchConfig,
  isSelected,
  isLocked = false,
  onSelect,
  onDragEnd,
  onDragStart,
  teamSettings,
  onQuickEditNumber,
  isPrintMode,
  mono = false,
  snapEnabled = true,
  playerOrientationSettings,
  zoom = 100,
  onOrientationPreview,
  onOrientationCommit,
  onGazeCommit,
  isAlone = false,
  touchReach,
  touchRivals,
  viewTurn = 0,
}) => {
  const groupRef = useRef<Konva.Group>(null);
  const [isDragging, setIsDragging] = useState(false);
  const [multiDragActive, setMultiDragActive] = useState(false);
  
  // Rotation state (CORRECTION #2, #5)
  const isRotatingRef = useRef(false);
  const startOrientationRef = useRef(0);
  const lastPointerAngleRef = useRef(0);
  const pointerTurnRef = useRef(0);
  const recorderRef = useRef<TurnRecorder | undefined>(undefined);
  const turnsGazeRef = useRef(false);
  const lastAppliedAngleRef = useRef(0);
  const wasDraggableRef = useRef(true);

  const isGK = resolveIsGoalkeeper(player.isGoalkeeper, player.number);
  const colors = getTeamColors(player.team, teamSettings, isGK, player.color, isPrintMode);
  const r = player.radius ?? PLAYER_RADIUS;
  // The narrow face is set bigger; a number still follows the size chosen for the player.
  // Two digits need a little less room inside a triangle.
  const narrow = player.shape === 'triangle' && (player.number ?? 0) > 9;
  const numberSize = Math.round((player.fontSize ?? 14) * NUMBER_GROWTH * (narrow ? 21 / 22 : 1));
  const look = mono ? monoLook({ ...player, isGoalkeeper: isGK }) : null;
  const unit = r / PLAYER_RADIUS;
  const numberFont = useBoardFont();

  const orientationSettings = playerOrientationSettings ?? DEFAULT_PLAYER_ORIENTATION_SETTINGS;

  // orientationEnabled does NOT require player.orientation to be set —
  // orientation defaults to 0 (north) when undefined, so the feature works
  // for freshly-added players that have never had their angle adjusted.
  //
  // orientationMasterOn: master switch only (no zoom gating)
  // orientationEnabled: master + zoom threshold gate (for arms + text rotation)
  // Vision uses orientationMasterOn only — no zoom gating (lightweight, always visible when enabled)
  const orientationMasterOn = orientationSettings.enabled === true;
  const meetsZoomThreshold = zoom >= orientationSettings.zoomThreshold;
  const orientationEnabled = orientationMasterOn && meetsZoomThreshold;

  const showArms = orientationEnabled && orientationSettings.showArms === true;

  // Vision: requires master ON + global showVision explicitly true + per-player not hidden.
  // undefined → false (OFF by default). Old docs with undefined will now default to OFF.
  const globalShowVision = orientationSettings.showVision === true;
  const showVision = orientationMasterOn && globalShowVision && player.showVision !== false;

  // Konva: 0deg = RIGHT. My: 0deg = UP.
  const [touchFacing, setTouchFacing] = useState<number | null>(null);
  const allowRotation = !isLocked && !isPrintMode && !!onOrientationCommit;
  const trackRotation = useHandleTouch<number>(allowRotation);
  const rotateTouch = (e: Konva.KonvaEventObject<TouchEvent>) => {
    const node = groupRef.current;
    if (!node || !allowRotation || e.evt.touches.length !== 1) return;
    if (!isSelected) onSelect(player.id, false);
    const start = player.orientation ?? 0;
    const angleOf = rotationFromTouch(node, e.evt.touches[0], start);
    const recorder = recordTurn(start);
    trackRotation(e, (touch) => {
      const angle = angleOf(touch);
      recorder.add(angle);
      return angle;
    }, setTouchFacing, (angle) => {
      const gesture = recorder.path();
      if (angle !== start || gesture.length > 1) onOrientationCommit?.(player.id, angle, gesture);
    });
  };
  const facingDeg = touchFacing ?? player.orientation ?? 0;
  const facingKonva = facingDeg - 90;

  // The vision apart from the body: an option, off by default.
  const [turningGaze, setTurningGaze] = useState<number | null>(null);
  const separateVision = showVision && orientationSettings.separateVision === true;
  const gaze = gazeOf(player, orientationSettings);
  const visionKonva = facingKonva + (turningGaze ?? gaze);
  const recordGaze = () => recordTurn(0, [-MAX_GAZE - gaze, MAX_GAZE - gaze]);
  const gazeTouch = (e: Konva.KonvaEventObject<TouchEvent>) => {
    const node = groupRef.current;
    if (!node || !allowRotation || !onGazeCommit || e.evt.touches.length !== 1) return;
    if (!isSelected) onSelect(player.id, false);
    const angleOf = rotationFromTouch(node, e.evt.touches[0], 0);
    const recorder = recordGaze();
    trackRotation(e, (touch) => gaze + recorder.add(angleOf(touch)), setTurningGaze,
      () => onGazeCommit(player.id, recorder.path()));
  };

  // With a separate vision, the far grip turns the gaze and the near one the body.
  const bodyGrip = r * (showVision && !separateVision ? 6 : 2.6);
  const coarsePointer = typeof window !== 'undefined' && window.matchMedia?.('(pointer: coarse)').matches;

  // Numer zawodnika to identyfikator, nie kierunek — nigdy się nie obraca,
  // niezależnie od orientacji/ustawień ciała.
  const textRotation = -viewTurn;

  const handleClick = (e: Konva.KonvaEventObject<MouseEvent | TouchEvent>) => {
    e.cancelBubble = true;
    // A right click only opens the wheel; it must not narrow a chosen group to one.
    if ((e.evt as MouseEvent | undefined)?.button === 2) return;
    const addToSelection = e.evt.shiftKey || e.evt.metaKey || e.evt.ctrlKey;
    onSelect(player.id, addToSelection);
  };

  const handleDblClick = (event: Konva.KonvaEventObject<MouseEvent | TouchEvent>) => {
    // Touch edits are explicit in the player menu. Ignore compatibility clicks.
    const source = event.evt as MouseEvent & { sourceCapabilities?: { firesTouchEvents: boolean } };
    if (isLocked || source.sourceCapabilities?.firesTouchEvents) return;
    onQuickEditNumber?.(player.id, player.number);
  };

  const handleMouseDown = (e: Konva.KonvaEventObject<any>) => {
    if (isLocked) {
      setMultiDragActive(false);
      return;
    }
    // ALT+drag anywhere on the player rotates it.
    if (e.evt.altKey && onOrientationPreview) {
      startRotationDrag(e);
      return;
    }
    const at = onDragStart && pressPoint(e);
    if (at && onDragStart(player.id, at.x, at.y)) {
      e.cancelBubble = true;
      setMultiDragActive(true);
      return;
    }
    setMultiDragActive(false);
  };

  const handleDragStart = () => {
    if (multiDragActive) return;
    setIsDragging(true);
    groupRef.current?.moveToTop();
    applyGrabbing(groupRef);
  };

  const handleDragEnd = (e: Konva.KonvaEventObject<DragEvent>) => {
    setIsDragging(false);
    applyGrab(groupRef);
    const node = e.target;

    const target = snapEnabled
      ? snapToGrid({ x: node.x(), y: node.y() }, pitchConfig.gridSize)
      : { x: node.x(), y: node.y() };
    const clamped = clampToBounds(target, pitchConfig);

    node.x(clamped.x);
    node.y(clamped.y);
    onDragEnd(player.id, clamped);
  };

  // --- ALT+DRAG ROTATION HANDLERS (CORRECTIONS #1-6) ---
  // Core rotation-drag start (used by ALT+drag on body AND by dragging the vision cone).
  const startRotationDrag = (e: Konva.KonvaEventObject<MouseEvent>, onlyGaze = false) => {
    if (!onOrientationPreview || isLocked) return;
    
    e.cancelBubble = true;
    
    // Auto-select (single target for rotation)
    onSelect(player.id, false);
    
    // CORRECTION #5: Store previous draggable state
    const group = groupRef.current;
    if (group) {
      wasDraggableRef.current = group.draggable();
      group.draggable(false);
    }
    
    const stage = e.target.getStage();
    if (!stage) return;
    
    // Get player center in stage coords
    const centerX = player.position.x;
    const centerY = player.position.y;
    
    // CORRECTION #3: Use rect-based coords (like ArrowNode)
    const rect = stage.container().getBoundingClientRect();
    const mouseX = e.evt.clientX - rect.left;
    const mouseY = e.evt.clientY - rect.top;
    
    // Transform screen → stage coords (account for scale/pan)
    // The board is moved and scaled inside the stage, so ask the group the player is in.
    const transform = (groupRef.current?.getParent() ?? stage).getAbsoluteTransform().copy().invert();
    const stagePoint = transform.point({ x: mouseX, y: mouseY });
    
    // Compute angle from center to pointer
    const dx = stagePoint.x - centerX;
    const dy = stagePoint.y - centerY;
    const angleRad = Math.atan2(dy, dx);
    const angleDeg = (angleRad * 180) / Math.PI;
    
    // Store initial state
    isRotatingRef.current = true;
    startOrientationRef.current = player.orientation ?? 0;
    lastPointerAngleRef.current = angleDeg;
    pointerTurnRef.current = 0;
    lastAppliedAngleRef.current = startOrientationRef.current;
    turnsGazeRef.current = onlyGaze;
    recorderRef.current = onlyGaze ? recordGaze() : recordTurn(startOrientationRef.current);
    
    // Attach window listeners
    window.addEventListener('mousemove', handleRotationMouseMove);
    window.addEventListener('mouseup', handleRotationMouseUp);
  };

  // Dragging the vision cone (when selected) rotates the player — no modifier needed.
  const handleVisionRotateStart = (e: Konva.KonvaEventObject<MouseEvent>) => {
    startRotationDrag(e, separateVision);
  };

  const handleRotationMouseMove = (e: MouseEvent) => {
    if (!isRotatingRef.current || !onOrientationPreview) return;
    
    const stage = groupRef.current?.getStage();
    if (!stage) return;
    
    // CORRECTION #3: Use rect-based coords
    const rect = stage.container().getBoundingClientRect();
    const mouseX = e.clientX - rect.left;
    const mouseY = e.clientY - rect.top;
    
    // Transform screen → stage coords
    // The board is moved and scaled inside the stage, so ask the group the player is in.
    const transform = (groupRef.current?.getParent() ?? stage).getAbsoluteTransform().copy().invert();
    const stagePoint = transform.point({ x: mouseX, y: mouseY });
    
    // Compute current angle
    const centerX = player.position.x;
    const centerY = player.position.y;
    const dx = stagePoint.x - centerX;
    const dy = stagePoint.y - centerY;
    const currentAngleDeg = (Math.atan2(dy, dx) * 180) / Math.PI;
    
    // CORRECTION #1: Use wrap-safe delta
    // Added up move by move, so a turn over the back does not jump.
    pointerTurnRef.current += deltaDeg(lastPointerAngleRef.current, currentAngleDeg);
    lastPointerAngleRef.current = currentAngleDeg;
    const delta = pointerTurnRef.current;
    if (turnsGazeRef.current) {
      setTurningGaze(gaze + recorderRef.current!.add(norm360(Math.round(delta))));
      return;
    }
    const rawOrientation = startOrientationRef.current + delta;
    
    // Smooth by default (1°); hold Shift for coarse 15° tactical snapping.
    const snapResolution = e.shiftKey ? 15 : 1;
    const snapped = Math.round(rawOrientation / snapResolution) * snapResolution;
    const normalized = norm360(snapped);
    
    // CORRECTION #2: Only dispatch if changed
    if (Math.abs(normalized - lastAppliedAngleRef.current) >= 0.5) {
      lastAppliedAngleRef.current = normalized;
      recorderRef.current?.add(normalized);
      onOrientationPreview(player.id, normalized);
    }
  };

  const handleRotationMouseUp = () => {
    if (!isRotatingRef.current) return;
    
    const gesture = recorderRef.current?.path() ?? [0];
    if (turnsGazeRef.current) {
      setTurningGaze(null);
      if (gesture.length > 1 || gesture[0] !== 0) onGazeCommit?.(player.id, gesture);
    } else {
      onOrientationCommit?.(player.id, lastAppliedAngleRef.current, gesture);
    }
    
    // CORRECTION #5: Restore previous draggable state
    const group = groupRef.current;
    if (group) {
      group.draggable(wasDraggableRef.current);
    }
    
    // Clear state
    isRotatingRef.current = false;
    
    // Remove window listeners
    window.removeEventListener('mousemove', handleRotationMouseMove);
    window.removeEventListener('mouseup', handleRotationMouseUp);
  };

  // Cleanup effect
  useEffect(() => {
    return () => {
      window.removeEventListener('mousemove', handleRotationMouseMove);
      window.removeEventListener('mouseup', handleRotationMouseUp);
    };
  }, []); // eslint-disable-line react-hooks/exhaustive-deps

  // --- BODY ORIENTATION ---
  // Open arms in the shirt colour, coming out from under the disc.
  const renderArms = () => {
    if (!showArms) return null;
    const shirt = look ? (look.fill === MONO_INK ? MONO_INK : '#ffffff') : colors.fill;
    const outline = { stroke: look ? MONO_INK : colors.stroke, strokeWidth: Math.max(1.5, r * 0.11), listening: false, perfectDrawEnabled: false };
    return (
      <Group name={FACING_NODE} rotation={facingKonva} listening={false}>
        {([-1, 1] as const).map((side) => {
          const arm = armShape(r, side, player.shape);
          return (
            <Fragment key={side}>
              <Line points={arm.outline} closed lineJoin="round" fill={shirt} {...outline} />
              <Circle x={arm.hand.x} y={arm.hand.y} radius={r * 0.19} fill="#ffffff" {...outline} />
            </Fragment>
          );
        })}
      </Group>
    );
  };

  const renderVision = () => {
    if (!showVision) return null;

    // Vision cone: radius scales relative to player radius for consistency at all zoom levels.
    // Stroke added for clear boundary on green pitch.
    const visionRadius = r * 6;
    const visionStrokeWidth = Math.max(1, r * 0.08);

    return (
      <Group name={VISION_NODE} rotation={visionKonva} listening={false}>
        <Wedge
          x={0}
          y={0}
          radius={visionRadius}
          angle={60}
          rotation={-30}
          fill={colors.fill}
          opacity={0.28}
          stroke={colors.fill}
          strokeWidth={visionStrokeWidth}
          strokeEnabled={true}
          listening={false}
          perfectDrawEnabled={false}
        />
      </Group>
    );
  };

  const renderBodyShape = () => {
    const outline = playerOutline(player.shape, r);
    // The apex of a triangle is the front of the player, so it turns with the body.
    const turning = (body: React.ReactElement) => player.shape === 'triangle'
      ? <Group name={FACING_NODE} rotation={facingKonva}><Group rotation={90}>{body}</Group></Group>
      : body;

    if (look) {
      const trace = (context: Pick<CanvasRenderingContext2D, 'beginPath' | 'moveTo' | 'lineTo' | 'closePath'>, grow = 1) => {
        context.beginPath();
        outline.forEach(([x, y], i) => (i ? context.lineTo(x * grow, y * grow) : context.moveTo(x * grow, y * grow)));
        context.closePath();
      };
      return turning(
        <Shape
          fill={look.fill}
          perfectDrawEnabled={false}
          sceneFunc={(context) => {
            const ctx = context._context;
            if (look.keeper) {
              trace(ctx, KEEPER_RING.grow);
              ctx.fillStyle = '#ffffff';
              ctx.strokeStyle = MONO_INK;
              ctx.lineWidth = KEEPER_RING.width * unit;
              ctx.lineJoin = 'round';
              ctx.fill();
              ctx.stroke();
            }
            drawMonoBody(ctx, () => trace(ctx), look, r);
          }}
          hitFunc={(context, shape) => {
            trace(context);
            context.fillStrokeShape(shape);
          }}
        />,
      );
    }

    const common = {
      fill: colors.fill,
      // Light from the top left.
      fillLinearGradientStartPoint: { x: -10 * unit, y: -18 * unit },
      fillLinearGradientEndPoint: { x: 10 * unit, y: 18 * unit },
      fillLinearGradientColorStops: [0, mixColor(colors.fill, 255, 0.18), 0.5, colors.fill, 1, mixColor(colors.fill, 0, 0.12)],
      fillPriority: 'linear-gradient',
      // A light edge lifts the player off the grass; on white paper it has to be dark.
      stroke: isSelected ? '#ffd60a' : isPrintMode ? colors.stroke : '#ffffff',
      strokeWidth: isSelected ? SELECTED_STROKE_WIDTH : NORMAL_STROKE_WIDTH,
      lineJoin: 'round' as const,
      shadowColor: '#000000',
      shadowOpacity: 0.26,
      shadowBlur: 1,
      shadowOffset: { x: 0.8, y: 2.4 },
      shadowEnabled: !isDragging && !isPrintMode,
      perfectDrawEnabled: false,
    };

    if (!player.shape || player.shape === 'circle') {
      return <Circle x={0} y={0} radius={r} {...common} />;
    }
    return turning(<Line points={outline.flat()} closed {...common} />);
  };

  return (
    <Group
      ref={groupRef}
      id={player.id}
      x={player.position.x}
      y={player.position.y}
      opacity={player.opacity ?? 1}
      draggable={!multiDragActive && !isLocked && touchFacing === null && turningGaze === null}
      onClick={handleClick}
      onTap={handleClick}
      onDblClick={handleDblClick}
      onMouseEnter={isLocked ? cursorDefault : cursorGrab}
      onMouseLeave={cursorDefault}
      onMouseDown={handleMouseDown}
      onTouchStart={handleMouseDown}
      onDragStart={handleDragStart}
      onDragEnd={handleDragEnd}
    >
      {/* SELECTION — bardziej wyraźne, ale nie “oszukuje” bounds */}
      {isSelected && (
        <Circle
          x={0}
          y={0}
          radius={r + 6}
          stroke="#00e5ff"
          strokeWidth={4}
          dash={[10, 6]}
          opacity={0.85}
          fill="transparent"
          listening={false}
          perfectDrawEnabled={false}
        />
      )}

      {/* Room for a finger: up to halfway to the next piece, so the nearest one wins. */}
      {touchReach && !isLocked && (
        <Shape
          name="touch-reach"
          sceneFunc={() => {}}
          hitFunc={(context, shape) => {
            context.save();
            for (const rival of touchRivals ?? []) {
              const d = Math.hypot(rival.x, rival.y) || 1;
              const nx = rival.x / d, ny = rival.y / d;
              const mx = rival.x / 2, my = rival.y / 2;
              const far = touchReach * 4;
              context.beginPath();
              context.moveTo(mx - ny * far, my + nx * far);
              context.lineTo(mx + ny * far, my - nx * far);
              context.lineTo(mx + ny * far - nx * far, my - nx * far - ny * far);
              context.lineTo(mx - ny * far - nx * far, my + nx * far - ny * far);
              context.closePath();
              context.clip();
            }
            context.beginPath();
            context.arc(0, 0, touchReach, 0, Math.PI * 2);
            context.closePath();
            context.fillStrokeShape(shape);
            context.restore();
          }}
        />
      )}

      {/* VISION (behind) */}
      {renderVision()}

      {/* ARMS (under the body, so they never cover the number) */}
      {renderArms()}

      {/* BODY */}
      {renderBodyShape()}

      {/* NUMBER (on top) — rotates with body, flips for readability */}
      {/* Numer zawodnika jest osobnym mechanizmem — NIE jest podpisem */}
      {player.number != null && (
        <Group name="upright" rotation={textRotation} listening={false}>
          {look?.stripes && (
            <Rect
              x={(-NUMBER_PLATE.width / 2) * unit}
              y={(-NUMBER_PLATE.height / 2) * unit}
              width={NUMBER_PLATE.width * unit}
              height={NUMBER_PLATE.height * unit}
              cornerRadius={NUMBER_PLATE.radius * unit}
              fill="#ffffff"
              listening={false}
            />
          )}
          <Text
            x={-r}
            y={-numberSize / 2}
            width={r * 2}
            height={numberSize}
            text={String(player.number)}
            fontSize={numberSize}
            fontFamily={numberFont}
            fontStyle="bold"
            fill={look ? look.number : player.textColor ?? colors.text}
            align="center"
            verticalAlign="middle"
            listening={false}
            perfectDrawEnabled={false}
          />
        </Group>
      )}

      {/* ROTATION HIT ZONE — annular vision wedge, excludes the body centre so the
          player can still be dragged to move. Active only when selected: grab the
          cone and drag to rotate (no modifier). ALT+drag on the body works too. */}
      {onOrientationPreview && !isLocked && showVision && (
        <Arc
          x={0}
          y={0}
          innerRadius={r * 1.25}
          outerRadius={r * 6}
          angle={60}
          rotation={visionKonva - 30}
          fill="black"
          opacity={0}
          // Always listening: one click on the cone auto-selects AND starts rotating.
          listening={true}
          hitStrokeWidth={0}
          onMouseDown={handleVisionRotateStart}
          onTouchStart={separateVision ? gazeTouch : rotateTouch}
          onMouseEnter={(e) => {
            const c = e.target.getStage()?.container();
            if (c) c.style.cursor = 'grab';
          }}
          onMouseLeave={(e) => {
            const c = e.target.getStage()?.container();
            if (c) c.style.cursor = 'default';
          }}
          perfectDrawEnabled={false}
        />
      )}
      {allowRotation && isSelected && (coarsePointer ? showVision || showArms : isAlone) && (
        <Group rotation={facingKonva} name="turn-grip">
          <Circle x={bodyGrip} radius={10} fill="#065f46" stroke="white" strokeWidth={2}
            hitFunc={roundHandleHit} onTouchStart={rotateTouch}
            onMouseDown={(e) => startRotationDrag(e)}
            onMouseEnter={cursorGrab} onMouseLeave={cursorDefault} />
          <Line x={bodyGrip} points={[-2,-4, 3,0, -2,4]}
            stroke="white" strokeWidth={2.5} listening={false} lineCap="round" lineJoin="round" />
        </Group>
      )}
      {allowRotation && isSelected && separateVision && (coarsePointer || isAlone) && (
        <Group rotation={visionKonva}>
          <Circle x={r * 6} radius={10} fill="#ffffff" stroke="#065f46" strokeWidth={2.5}
            hitFunc={roundHandleHit} onTouchStart={gazeTouch} onMouseDown={handleVisionRotateStart} />
          <Circle x={r * 6} radius={4} fill="#065f46" listening={false} />
        </Group>
      )}
    </Group>
  );
};

export const PlayerNode = memo(PlayerNodeComponent, (prevProps, nextProps) => {
  const prevColors = prevProps.teamSettings?.[prevProps.player.team];
  const nextColors = nextProps.teamSettings?.[nextProps.player.team];

  const colorsEqual =
    prevColors?.primaryColor === nextColors?.primaryColor &&
    prevColors?.secondaryColor === nextColors?.secondaryColor &&
    prevColors?.goalkeeperColor === nextColors?.goalkeeperColor;

  const pS = prevProps.playerOrientationSettings as any;
  const nS = nextProps.playerOrientationSettings as any;

  const settingsEqual =
    pS?.enabled === nS?.enabled &&
    pS?.showArms === nS?.showArms &&
    pS?.zoomThreshold === nS?.zoomThreshold &&
    pS?.showVision === nS?.showVision &&
    pS?.separateVision === nS?.separateVision;

  return (
    prevProps.player.id === nextProps.player.id &&
    prevProps.player.position.x === nextProps.player.position.x &&
    prevProps.player.position.y === nextProps.player.position.y &&
    prevProps.player.number === nextProps.player.number &&
    prevProps.player.team === nextProps.player.team &&
    prevProps.player.label === nextProps.player.label &&
    prevProps.player.shape === nextProps.player.shape &&
    prevProps.player.showLabel === nextProps.player.showLabel &&
    prevProps.player.fontSize === nextProps.player.fontSize &&
    prevProps.player.textColor === nextProps.player.textColor &&
    prevProps.player.opacity === nextProps.player.opacity &&
    prevProps.player.radius === nextProps.player.radius &&
    prevProps.player.isGoalkeeper === nextProps.player.isGoalkeeper &&
    prevProps.player.color === nextProps.player.color &&
    prevProps.player.orientation === nextProps.player.orientation &&
    prevProps.player.gaze === nextProps.player.gaze &&
    prevProps.player.showVision === nextProps.player.showVision && // Per-player vision toggle
    prevProps.isPrintMode === nextProps.isPrintMode &&
    prevProps.mono === nextProps.mono &&
    prevProps.isSelected === nextProps.isSelected &&
    prevProps.isAlone === nextProps.isAlone &&
    prevProps.viewTurn === nextProps.viewTurn &&
    prevProps.touchReach === nextProps.touchReach &&
    JSON.stringify(prevProps.touchRivals) === JSON.stringify(nextProps.touchRivals) &&
    prevProps.isLocked === nextProps.isLocked &&
    prevProps.snapEnabled === nextProps.snapEnabled &&
    prevProps.zoom === nextProps.zoom &&
    prevProps.onOrientationPreview === nextProps.onOrientationPreview &&
    prevProps.onOrientationCommit === nextProps.onOrientationCommit &&
    prevProps.onGazeCommit === nextProps.onGazeCommit &&
    colorsEqual &&
    settingsEqual
  );
});

export default PlayerNode;
