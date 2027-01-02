/**
 * CanvasElements - Pure rendering component for legacy Konva canvas
 * Receives all data via props; only PlaybackMotion listens to the playback progress.
 */

import React, { useRef, useCallback, useEffect, useMemo, useState } from 'react';
import { Group, Layer, Line, Rect, Transformer } from 'react-konva';
import type Konva from 'konva';
import type { BoardElement, PlayerElement, Position, TextElement, PitchSettings, TeamSettings, PlayerOrientationSettings, PlayerOutline, EquipmentElement } from '@tmc/core';
import { isPlayerElement, isBallElement, isArrowElement, isZoneElement, isTextElement, isDrawingElement, isEquipmentElement, standingDirection, colorOnPitch, ZONE_COLOR, placeLabels } from '@tmc/core';
import { arrivingElements, changesLook, interpolateArrowEndpoints, interpolateLook, interpolateZone } from '../../../hooks/useAnimationInterpolation';
import { useBoardStore } from '../../../store';
import { useUIStore } from '../../../store/useUIStore';
import { MovingGroup, WithProgress } from './PlaybackMotion';
import { layerPlace, type Turn } from '../../../utils/boardView';
import { Dimmed, RunTrails, TeamOutline } from './RunTrails';
import { useEffectPanel } from '../effectPanel';
import { RunHandles } from './RunHandles';
import { runsInto } from '../../../utils/runTrails';
import { Pitch, PlayerNode, PlayerLabel, playerLabelBody, LABEL_GAP, BallNode, ArrowNode, ZoneNode, TextNode, ArrowPreview, ZonePreview, PolygonPreview, SelectionBox, DrawingNode, EquipmentNode } from '@tmc/board';

/** Screen pixels around a player that a finger still hits. */
const FINGER_REACH = 24;

export interface CanvasElementsProps {
  // Data
  canvasWidth: number;
  canvasHeight: number;
  elements: BoardElement[];
  selectedIds: string[];
  isElementLocked?: (id: string) => boolean;
  hiddenByGroup: Set<string>;
  layerVisibility: {
    zones: boolean;
    arrows: boolean;
    homePlayers: boolean;
    awayPlayers: boolean;
    ball: boolean;
    labels: boolean;
    equipment: boolean;
    drawings: boolean;
  };
  
  // Config
  pitchConfig: ReturnType<typeof import('@tmc/core').getPitchDimensions>;
  pitchSettings: PitchSettings;
  teamSettings: TeamSettings;
  playerOrientationSettings: PlayerOrientationSettings; // PR3
  gridVisible: boolean;
  zoom: number; // PR3
  
  // Animation state
  isPlaying: boolean;
  activeTool: string | null;
  isPrintMode: boolean;
  
  // Marquee
  marqueeStart: Position | null;
  marqueeEnd: Position | null;
  
  // Drawing preview
  drawingStart: Position | null;
  drawingEnd: Position | null;
  freehandPoints: number[] | null;
  polygonPoints: number[] | null;
  polygonCursor: Position | null;
  
  /** Elements of the step playback is moving to; null on the last step. */
  nextStepElements: BoardElement[] | null;
  /** Elements of the previous step, to show the runs into this one. */
  previousStepElements?: BoardElement[];
  /** Players joined by the team shape in this step. */
  stepOutline?: readonly string[];
  /** Shapes between players the coach has chosen. */
  stepOutlines?: readonly PlayerOutline[];
  /** Players without a direction watch the ball or the opponents (documents with an animation). */
  autoFacing: boolean;
  
  // True Virtual Canvas: Group transform applied to Layer
  groupZoom?: number;
  groupPanX?: number;
  groupPanY?: number;
  /** The quarter turn of the view on a phone or tablet. */
  viewTurn?: Turn;
  
  // Handlers
  onElementSelect: (id: string, addToSelection: boolean) => void;
  onElementDragEnd: (id: string, position: Position) => void;
  onElementDragStart: (id: string, mouseX?: number, mouseY?: number) => boolean;
  snapEnabled: boolean;
  onResizeZone: (id: string, position: Position, width: number, height: number) => void;
  onUpdateZonePoints?: (id: string, points: number[]) => void;
  onRotateEquipment?: (id: string, delta: number) => void;
  onResizeEquipment?: (id: string, scale: number) => void;
  onUpdateArrowEndpoint: (id: string, endpoint: 'start' | 'end' | 'control', position: Position) => void;
  onPlayerQuickEdit: (id: string, currentNumber: number | null | undefined) => void;
  onTextDoubleClick: (id: string) => void;
  onResizeText?: (id: string, boxWidth: number, position?: Position) => void;
  onMeasureText?: (id: string, box: { width: number; height: number }) => void;
  onTextResizeStateChange?: (id: string, isResizing: boolean) => void;
  pushHistory: () => void;
  
  // ALT+Drag rotation
  onOrientationPreview: (id: string, orientation: number) => void;
  onOrientationCommit: (id: string, orientation: number, gesture: number[]) => void;
}

export const CanvasElements = React.memo(function CanvasElements(props: CanvasElementsProps) {
  const {
    elements,
    canvasWidth,
    canvasHeight,
    selectedIds,
    isElementLocked = (id: string) => elements.find((el) => el.id === id)?.locked === true,
    hiddenByGroup,
    layerVisibility,
    pitchConfig,
    pitchSettings,
    teamSettings,
    playerOrientationSettings, // PR3
    gridVisible,
    zoom, // PR3
    isPlaying,
    activeTool,
    isPrintMode,
    marqueeStart,
    marqueeEnd,
    drawingStart,
    polygonPoints,
    polygonCursor,
    drawingEnd,
    freehandPoints,
    nextStepElements,
    previousStepElements,
    stepOutline,
    stepOutlines,
    autoFacing,
    groupZoom = 1,
    groupPanX = 0,
    groupPanY = 0,
    viewTurn = 0,
    onElementSelect,
    onElementDragEnd,
    onElementDragStart,
    snapEnabled,
    onResizeZone,
    onUpdateZonePoints,
    onRotateEquipment,
    onResizeEquipment,
    onUpdateArrowEndpoint,
    onPlayerQuickEdit,
    onTextDoubleClick,
    onResizeText,
    onMeasureText,
    onTextResizeStateChange,
    pushHistory,
    onOrientationPreview,
    onOrientationCommit,
  } = props;
  const turnPlayerGaze = useBoardStore((s) => s.turnPlayerGaze);
  const setMotionPath = useBoardStore((s) => s.setMotionPath);
  const captionStyle = useBoardStore((s) => s.document.captionStyle);
  /** The run while one of its handles is being dragged. */
  const [bent, setBent] = useState<{ id: string; path?: Position[] } | null>(null);

  // During playback the next step's new elements are drawn too, fading in,
  // while elements that leave fade out (see PlaybackMotion).
  const appearingElements = useMemo(
    () => (isPlaying ? arrivingElements(elements, nextStepElements) : []),
    [isPlaying, elements, nextStepElements],
  );
  const renderedElements = appearingElements.length > 0 ? [...elements, ...appearingElements] : elements;
  const moving = (element: BoardElement, node: React.JSX.Element): React.JSX.Element =>
    isPlaying ? (
      <MovingGroup key={element.id} element={element} current={elements} next={nextStepElements} autoFacing={autoFacing}
        orientation={playerOrientationSettings}>
        {node}
      </MovingGroup>
    ) : (
      node
    );
  /** Changes between the steps, so it has to be drawn anew on every frame. */
  const reshapes = (element: BoardElement): boolean => {
    const next = isPlaying ? nextStepElements?.find((e) => e.id === element.id) : undefined;
    return next !== undefined && next !== element;
  };

  /** An element that only moves is drawn once; one that grows or turns, on every frame. */
  const resizing = <T extends BoardElement>(element: T, draw: (element: T) => React.JSX.Element): React.JSX.Element =>
    isPlaying && changesLook(element, nextStepElements)
      ? moving(element, <WithProgress active>{(t) => draw(interpolateLook(element, nextStepElements, t))}</WithProgress>)
      : moving(element, draw(element));

  /** The player a bubble points at, in the step where the bubble is. */
  const anchorOf = (text: TextElement) => {
    if (!text.anchorId) return undefined;
    const player = (elements.includes(text) ? elements : nextStepElements ?? []).find((e) => e.id === text.anchorId);
    return player && isPlayerElement(player) && !hiddenByGroup.has(player.id)
      ? { ...player.position, radius: player.radius ?? 18 }
      : undefined;
  };

  const shownPlayers = renderedElements
    .filter(isPlayerElement)
    .filter((player) => !hiddenByGroup.has(player.id))
    .filter((player) =>
      (player.team === 'home' && layerVisibility.homePlayers) ||
      (player.team === 'away' && layerVisibility.awayPlayers) ||
      (player.team !== 'home' && player.team !== 'away' &&
        (layerVisibility.homePlayers || layerVisibility.awayPlayers))
    );
  /** On which side of each player their name goes, so no other piece covers it. */
  const sidesIn = (step: BoardElement[], turn: Turn = viewTurn) => placeLabels(
    step.flatMap((e) => {
      if (hiddenByGroup.has(e.id)) return [];
      if (isPlayerElement(e)) {
        const shown = e.team === 'away' ? layerVisibility.awayPlayers : e.team === 'home' ? layerVisibility.homePlayers
          : layerVisibility.homePlayers || layerVisibility.awayPlayers;
        return shown ? [playerLabelBody(e, autoFacing ? standingDirection(e, step) : undefined)] : [];
      }
      return isBallElement(e) && layerVisibility.ball ? [{ id: e.id, ...e.position, rx: e.radius ?? 11, ry: e.radius ?? 11 }] : [];
    }).map((body) => (turn
      // Names go beside players as they are seen, so the neighbours are turned too.
      ? { ...body, x: turn === 90 ? -body.y : body.y, y: turn === 90 ? body.x : -body.x, rx: body.ry, ry: body.rx }
      : body)),
    LABEL_GAP,
  );
  const labelSides = sidesIn(elements);
  /** Files show the board unturned. */
  const flatSides = viewTurn ? sidesIn(elements, 0) : labelSides;

  // A finger takes the nearest player within 24 px; a ball or another player close by keeps its half.
  const touchReach = !isPlaying && (!activeTool || activeTool === 'select') &&
    typeof window !== 'undefined' && window.matchMedia?.('(pointer: coarse)').matches
    ? FINGER_REACH / (groupZoom || 1) : undefined;
  const pieces = touchReach ? renderedElements.filter((e) => isPlayerElement(e) || isBallElement(e)) : [];
  const rivalsOf = (player: PlayerElement) => touchReach
    ? pieces.filter((e) => e.id !== player.id && !hiddenByGroup.has(e.id)).map((e) => ({
        x: e.position.x - player.position.x, y: e.position.y - player.position.y,
      })).filter((at) => Math.hypot(at.x, at.y) < touchReach * 2)
    : undefined;
  const nextLabelSides = isPlaying && nextStepElements ? sidesIn(nextStepElements) : undefined;

  const transformerRef = useRef<Konva.Transformer>(null);
  // The frame of a chosen text must follow when its letters or its font change its size.
  // A black-and-white file is being made of the board.
  const mono = useUIStore((s) => s.exportLook === 'bw');

  const measuredText = useCallback((id: string, box: { width: number; height: number }) => {
    transformerRef.current?.forceUpdate();
    onMeasureText?.(id, box);
  }, [onMeasureText]);
  const lockedSelectedElements = elements.filter((el) => selectedIds.includes(el.id) && isElementLocked(el.id));

  const getLockBadgePosition = (el: BoardElement): Position | null => {
    if (isArrowElement(el)) {
      return {
        x: (el.startPoint.x + el.endPoint.x) / 2,
        y: (el.startPoint.y + el.endPoint.y) / 2,
      };
    }
    if ('position' in el) {
      return el.position;
    }
    return null;
  };

  // Attach Konva Transformer to the selected TextNode only (Sprint B POC)
  useEffect(() => {
    const tr = transformerRef.current;
    if (!tr) return;

    if (!isPlaying && selectedIds.length === 1) {
      const selectedId = selectedIds[0];
      // Verify the selected element is a TextNode
      const isText = elements.some((el) => el.id === selectedId && isTextElement(el));
      if (isText) {
        const stage = tr.getStage();
        if (stage) {
          const node = stage.findOne('#' + selectedId);
          if (node) {
            tr.nodes([node]);
            tr.getLayer()?.batchDraw();
            return;
          }
        }
      }
    }

    // Detach transformer when no valid single TextNode is selected
    tr.nodes([]);
    tr.getLayer()?.batchDraw();
  }, [selectedIds, elements, isPlaying]);

  // A pass starts at the player centre. On touch screens the selected
  // arrow must receive the first hit there, before the player underneath.
  const arrows = layerVisibility.arrows ? renderedElements.filter(isArrowElement) : [];
  const touchSelection = !isPlaying && selectedIds.length === 1 &&
    typeof window !== 'undefined' && window.matchMedia?.('(pointer: coarse)').matches;
  // Keep the selected corners reachable when players overlap the zone.
  const zones = layerVisibility.zones ? renderedElements.filter(isZoneElement) : [];
  const editingZone = touchSelection
    ? zones.find((zone) => zone.id === selectedIds[0] && zone.shape !== 'polygon' && !isElementLocked(zone.id))
    : undefined;
  /** A white bright area is drawn in ink on the print pitch. */
  const onPaper = (zone: (typeof zones)[number]) => {
    if (!isPrintMode) return zone;
    if (zone.spotlight) return { ...zone, fillColor: '#000000', opacity: 0.06, borderColor: '#000000' };
    // The default yellow hardly shows on white, so its line is darker there.
    return zone.borderColor === ZONE_COLOR ? { ...zone, borderColor: '#a16207' } : zone;
  };
  const renderZone = (zone: (typeof zones)[number]) => {
    const draw = (progress: number) => (
      <ZoneNode
        key={zone.id}
        zone={onPaper(progress === 0 ? zone : { ...interpolateLook(zone, nextStepElements, progress), ...interpolateZone(nextStepElements, zone.id, zone.position, zone.width, zone.height, progress) })}
        pitchConfig={pitchConfig}
        isSelected={!isPlaying && selectedIds.includes(zone.id)}
        isLocked={isElementLocked(zone.id)}
        onSelect={isPlaying ? () => {} : onElementSelect}
        onDragEnd={isPlaying ? () => {} : onElementDragEnd}
        onDragStart={isPlaying ? () => false : onElementDragStart}
        onResize={onResizeZone}
        onUpdatePoints={isPlaying ? undefined : onUpdateZonePoints}
      />
    );
    return isPlaying ? moving(zone, <WithProgress active={reshapes(zone)}>{draw}</WithProgress>) : draw(0);
  };
  const editingArrow = touchSelection
    ? arrows.find((arrow) => arrow.id === selectedIds[0] && !isElementLocked(arrow.id))
    : undefined;
  const renderArrow = (arrow: (typeof arrows)[number]) => {
    const between = (progress: number) => {
      const { start, end } = interpolateArrowEndpoints(nextStepElements, arrow.id, arrow.startPoint, arrow.endPoint, progress);
      return { ...arrow, startPoint: start, endPoint: end };
    };
    const draw = (progress: number) => (
      <ArrowNode
        key={arrow.id}
        arrow={progress === 0 ? arrow : between(progress)}
        pitchConfig={pitchConfig}
        isSelected={!isPlaying && selectedIds.includes(arrow.id)}
        isLocked={isElementLocked(arrow.id)}
        onSelect={isPlaying ? () => {} : onElementSelect}
        onDragEnd={isPlaying ? () => {} : onElementDragEnd}
        onDragStart={isPlaying ? () => false : onElementDragStart}
        isPrintMode={isPrintMode}
        onEndpointDrag={(id, endpoint, pos) => {
          onUpdateArrowEndpoint(id, endpoint, pos);
          pushHistory();
        }}
      />
    );
    return isPlaying ? moving(arrow, <WithProgress active={reshapes(arrow)}>{draw}</WithProgress>) : draw(0);
  };

  const runs = previousStepElements && !isPlaying && !isPrintMode
    ? { previous: previousStepElements, current: bent ? elements.map((e) => (e.id === bent.id ? { ...e, motionPath: bent.path } as BoardElement : e)) : elements }
    : null;
  const editedRun = runs && selectedIds.length === 1 && (!activeTool || activeTool === 'select') &&
    !hiddenByGroup.has(selectedIds[0]) && !isElementLocked(selectedIds[0])
    ? runsInto(runs.previous, elements).find((run) => run.id === selectedIds[0])
    : undefined;

  const pickShape = (shape: number | 'team') => (activeTool && activeTool !== 'select' ? undefined : (x: number, y: number) => {
    useBoardStore.getState().clearSelection();
    useEffectPanel.getState().pick({ shape, x, y });
  });

  const pitchColor = pitchSettings?.primaryColor ?? '';

  const view = layerPlace({ x: groupPanX, y: groupPanY }, groupZoom, viewTurn, { width: canvasWidth, height: canvasHeight });

  return (
    <>
    {/* The pitch has its own layer, so playback and dragging do not redraw it on every frame. */}
    <Layer {...view}>
      {/* Also behind a white pitch kept in an old project: its black lines need it. */}
      {(isPrintMode || pitchColor.toLowerCase() === '#ffffff') && (
        <Rect
          x={0}
          y={0}
          width={canvasWidth}
          height={canvasHeight}
          fill="#ffffff"
          listening={false}
        />
      )}

      <Pitch config={pitchConfig} pitchSettings={pitchSettings} gridVisible={gridVisible} />
    </Layer>

    <Layer {...view}>
      {zones.filter((zone) => zone !== editingZone).map(renderZone)}

      {stepOutline && !isPlaying && <TeamOutline ids={stepOutline} elements={elements} print={isPrintMode} shape="team" onPick={pickShape('team')} />}
      {!isPlaying && stepOutlines?.map(({ players, color }, i) => (
        <TeamOutline key={i} ids={players} color={color} elements={elements} print={isPrintMode} shape={i} onPick={pickShape(i)} />
      ))}
      {runs && <RunTrails {...runs} />}

      {/* Arrows */}
      {arrows.filter((arrow) => arrow !== editingArrow).map(renderArrow)}

      {/* Players */}
      {shownPlayers
        .map((player) => {
          return resizing(player, (shown) => (
            <PlayerNode
              key={player.id}
              player={autoFacing ? { ...shown, orientation: standingDirection(player, elements) } : shown}
              pitchConfig={pitchConfig}
              teamSettings={teamSettings}
              playerOrientationSettings={playerOrientationSettings}
              zoom={Math.round(zoom * 100)}
              isPrintMode={isPrintMode}
              mono={mono}
              isSelected={!isPlaying && selectedIds.includes(player.id)}
              isAlone={!isPlaying && selectedIds.length === 1 && selectedIds[0] === player.id && (!activeTool || activeTool === 'select')}
              isLocked={isElementLocked(player.id)}
              onSelect={isPlaying ? () => {} : onElementSelect}
              onDragEnd={isPlaying ? () => {} : onElementDragEnd}
              onDragStart={isPlaying ? () => false : onElementDragStart}
              snapEnabled={snapEnabled}
              onQuickEditNumber={isPlaying ? undefined : onPlayerQuickEdit}
              onOrientationPreview={isPlaying ? undefined : onOrientationPreview}
              onOrientationCommit={isPlaying ? undefined : onOrientationCommit}
              onGazeCommit={isPlaying ? undefined : turnPlayerGaze}
              viewTurn={viewTurn}
              touchReach={touchReach}
              touchRivals={rivalsOf(player)}
            />
          ));
        })}

      {/* Names lie above all players */}
      {shownPlayers.map((player) => {
        const side = labelSides.get(player.id) ?? nextLabelSides?.get(player.id);
        if (!side) return null;
        const nextSide = nextLabelSides?.get(player.id);
        const facing = autoFacing ? standingDirection(player, elements) : undefined;
        const name = (progress: number) => (
          <PlayerLabel key={player.id} player={player} print={isPrintMode} teamSettings={teamSettings} side={side} nextSide={nextSide} progress={progress} facing={facing} viewTurn={viewTurn} flatSide={flatSides.get(player.id) ?? side} />
        );
        return isPlaying
          ? <WithProgress key={player.id} active={nextSide !== undefined && nextSide !== side}>{(t) => moving(player, name(t))}</WithProgress>
          : name(0);
      })}

      {/* Ball */}
      {layerVisibility.ball && renderedElements
        .filter(isBallElement)
        .filter((ball) => !hiddenByGroup.has(ball.id))
        .map((ball) => {
          return resizing(ball, (shown) => (
            <BallNode
              key={ball.id}
              ball={shown}
              pitchConfig={pitchConfig}
              isSelected={!isPlaying && selectedIds.includes(ball.id)}
              isLocked={isElementLocked(ball.id)}
              onSelect={isPlaying ? () => {} : onElementSelect}
              onDragEnd={isPlaying ? () => {} : onElementDragEnd}
              onDragStart={isPlaying ? () => false : onElementDragStart}
              snapEnabled={snapEnabled}
            />
          ));
        })}

      {/* Equipment */}
      {layerVisibility.equipment && renderedElements
        .filter(isEquipmentElement)
        .map((equipment) => {
          return resizing(equipment, (shown) => (
            <EquipmentNode
              viewTurn={viewTurn}
              key={equipment.id}
              element={{ ...(shown as EquipmentElement), color: colorOnPitch((shown as EquipmentElement).color, pitchColor) }}
              isSelected={!isPlaying && selectedIds.includes(equipment.id)}
              isLocked={isElementLocked(equipment.id)}
              isPrintMode={isPrintMode}
              onSelect={isPlaying ? () => {} : onElementSelect}
              onDragStart={isPlaying ? () => false : onElementDragStart}
              onDragEnd={isPlaying ? () => {} : (id, x, y) => {
                onElementDragEnd(id, { x, y });
              }}
              onRotate={isPlaying || selectedIds.length !== 1 ? undefined : onRotateEquipment}
              onResize={isPlaying ? undefined : onResizeEquipment}
            />
          ));
        })}

      {!isPrintMode && (
        <WithProgress active={isPlaying}>
          {(progress) => <Dimmed elements={elements} next={isPlaying ? nextStepElements : null} progress={progress} width={canvasWidth} height={canvasHeight} />}
        </WithProgress>
      )}

      {/* Text elements */}
      {layerVisibility.labels && renderedElements
        .filter(isTextElement)
        .map((textEl) => {
          return resizing(textEl, (shown) => (
            <TextNode
              key={textEl.id}
              text={shown}
              viewTurn={viewTurn}
              anchor={anchorOf(textEl)}
              captionStyle={captionStyle}
              pitchConfig={pitchConfig}
              isPrintMode={isPrintMode}
              isSelected={!isPlaying && selectedIds.includes(textEl.id)}
              isLocked={isElementLocked(textEl.id)}
              onSelect={isPlaying ? () => {} : onElementSelect}
              onDragEnd={isPlaying ? () => {} : onElementDragEnd}
              onDragStart={isPlaying ? () => false : onElementDragStart}
              snapEnabled={snapEnabled}
              onDoubleClick={isPlaying ? undefined : onTextDoubleClick}
              onResize={isPlaying ? undefined : onResizeText}
              onResizeStateChange={isPlaying ? undefined : onTextResizeStateChange}
              onMeasure={measuredText}
            />
          ));
        })}

      {/* Transformer for selected TextNode — Sprint B POC */}
      <Transformer
        ref={transformerRef}
        borderEnabled={true}
        borderStroke="#3b82f6"
        borderStrokeWidth={1}
        anchorStroke="#3b82f6"
        anchorFill="#ffffff"
        anchorSize={8}
        rotateAnchorOffset={25}
        // Text boxes resize horizontally only. Font size/vertical rhythm stay
        // typographic, so resizing feels like changing a text frame, not
        // stretching artwork.
        enabledAnchors={['middle-left', 'middle-right']}
        rotateEnabled={false}
        boundBoxFunc={(oldBox, newBox) => {
          // Prevent shrinking below minimum size
          if (newBox.width < 30) return oldBox;
          return newBox;
        }}
      />

      {/* Drawing preview */}
      {drawingStart && drawingEnd && (activeTool === 'arrow-pass' || activeTool === 'arrow-run' || activeTool === 'arrow-shoot' || activeTool === 'arrow-dribble') && (
        <ArrowPreview
          start={drawingStart}
          end={drawingEnd}
          type={
            activeTool === 'arrow-pass'
              ? 'pass'
              : activeTool === 'arrow-run'
                ? 'run'
                : activeTool === 'arrow-shoot'
                  ? 'shoot'
                  : 'dribble'
          }
        />
      )}
      {drawingStart && drawingEnd && activeTool === 'zone' && (
        <ZonePreview start={drawingStart} end={drawingEnd} shape="rect" />
      )}
      {drawingStart && drawingEnd && activeTool === 'zone-ellipse' && (
        <ZonePreview start={drawingStart} end={drawingEnd} shape="ellipse" />
      )}
      {activeTool === 'zone-polygon' && polygonPoints && (
        <PolygonPreview points={polygonPoints} cursor={polygonCursor} />
      )}

      {/* Freehand drawings */}
      {layerVisibility.drawings && renderedElements.filter(isDrawingElement).map((drawing) => moving(drawing,
        <DrawingNode
          key={drawing.id}
          drawing={drawing}
          touchScale={typeof window !== 'undefined' && window.matchMedia?.('(pointer: coarse)').matches ? groupZoom : undefined}
          isSelected={selectedIds.includes(drawing.id)}
          onSelect={onElementSelect}
        />
      ))}

      {editingZone && renderZone(editingZone)}
      {editingArrow && renderArrow(editingArrow)}

      {editedRun && (
        <RunHandles
          points={editedRun.points}
          scale={groupZoom}
          onPreview={(path) => setBent({ id: editedRun.id, path })}
          onCommit={(path) => {
            setBent(null);
            setMotionPath(editedRun.id, path);
          }}
        />
      )}

      {!isPlaying && lockedSelectedElements.map((el) => {
        const pos = getLockBadgePosition(el);
        if (!pos) return null;
        return (
          <Group key={`lock-${el.id}`} x={pos.x + 18} y={pos.y - 30} listening={false}>
            <Rect
              x={-8}
              y={-5}
              width={16}
              height={14}
              cornerRadius={3}
              fill="rgba(15,23,42,0.88)"
              stroke="#facc15"
              strokeWidth={1.5}
            />
            <Line
              points={[-4, -5, -4, -10, 4, -10, 4, -5]}
              stroke="#facc15"
              strokeWidth={1.8}
              lineCap="round"
              lineJoin="round"
            />
            <Rect x={-1.5} y={0} width={3} height={5} cornerRadius={1.5} fill="#facc15" />
          </Group>
        );
      })}

      {/* Live freehand preview */}
      {freehandPoints && freehandPoints.length >= 4 && (
        <Line
          points={freehandPoints}
          stroke={activeTool === 'highlighter' ? '#ffff00' : '#ff0000'}
          strokeWidth={activeTool === 'highlighter' ? 20 : 3}
          opacity={activeTool === 'highlighter' ? 0.4 : 1}
          lineCap="round"
          lineJoin="round"
          listening={false}
        />
      )}

      {/* Marquee selection box */}
      {marqueeStart && marqueeEnd && (
        <SelectionBox
          x={marqueeStart.x}
          y={marqueeStart.y}
          width={marqueeEnd.x - marqueeStart.x}
          height={marqueeEnd.y - marqueeStart.y}
          visible={true}
        />
      )}
    </Layer>
    </>
  );
});
