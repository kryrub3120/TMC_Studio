/**
 * PlayersLayer - Renders players, ball, equipment, text
 */

import { memo } from 'react';
import { Layer } from 'react-konva';
import type { BoardElement, PitchConfig, TeamSettings } from '@tmc/core';
import { isPlayerElement, isBallElement, isEquipmentElement, isTextElement } from '@tmc/core';
import { PlayerNode, PlayerLabel, BallNode, EquipmentNode, TextNode } from '@tmc/board';

export interface PlayersLayerProps {
  elements: BoardElement[];
  selectedIds: string[];
  pitchConfig: PitchConfig;
  teamSettings: TeamSettings;
  layerVisibility: {
    homePlayers: boolean;
    awayPlayers: boolean;
    ball: boolean;
    equipment: boolean;
    text: boolean;
  };
  hiddenByGroup: Set<string>;
  isPlaying: boolean;
  isElementLocked?: (id: string) => boolean;
  onSelect?: (id: string, addToSelection: boolean) => void;
  onDragEnd?: (id: string, newPos: { x: number; y: number }) => void;
  onDragStart?: (id: string, mouseX?: number, mouseY?: number) => boolean;
  snapEnabled?: boolean;
  onPlayerQuickEdit?: (id: string) => void;
  onRotateEquipment?: (id: string, delta: number) => void;
  onResizeEquipment?: (id: string, scale: number) => void;
}

export const PlayersLayer = memo<PlayersLayerProps>(({
  elements,
  selectedIds,
  pitchConfig,
  teamSettings,
  layerVisibility,
  hiddenByGroup,
  isPlaying,
  isElementLocked = (id: string) => elements.find((el) => el.id === id)?.locked === true,
  onSelect,
  onDragEnd,
  onDragStart,
  snapEnabled = true,
  onPlayerQuickEdit,
  onRotateEquipment,
  onResizeEquipment,
}) => {
  const players = elements
    .filter(isPlayerElement)
    .filter((p) => !hiddenByGroup.has(p.id))
    .filter((p) =>
      (p.team === 'home' && layerVisibility.homePlayers) ||
      (p.team === 'away' && layerVisibility.awayPlayers) ||
      // team3/team4 have no dedicated toggle yet: visible if any player layer is on
      (p.team !== 'home' && p.team !== 'away' &&
        (layerVisibility.homePlayers || layerVisibility.awayPlayers))
    );
  const balls = layerVisibility.ball ? elements.filter(isBallElement).filter((b) => !hiddenByGroup.has(b.id)) : [];
  const equipment = layerVisibility.equipment ? elements.filter(isEquipmentElement) : [];
  const texts = layerVisibility.text ? elements.filter(isTextElement) : [];
  
  return (
    <Layer>
      {players.map((player) => (
        <PlayerNode
          key={player.id}
          player={player}
          pitchConfig={pitchConfig}
          teamSettings={teamSettings}
          isSelected={!isPlaying && selectedIds.includes(player.id)}
          isLocked={isElementLocked(player.id)}
          onSelect={isPlaying ? () => {} : (onSelect || (() => {}))}
          onDragEnd={isPlaying ? () => {} : (onDragEnd || (() => {}))}
          onDragStart={isPlaying ? () => false : (onDragStart || (() => false))}
          snapEnabled={snapEnabled}
          onQuickEditNumber={isPlaying ? undefined : onPlayerQuickEdit}
        />
      ))}
      {players.map((player) => (
        <PlayerLabel key={player.id} player={player} teamSettings={teamSettings} side="below" />
      ))}
      {balls.map((ball) => {
        const handleBallDragEnd = (id: string, position: { x: number; y: number }) => {
          onDragEnd?.(id, position);
        };
        return (
          <BallNode
            key={ball.id}
            ball={ball}
            pitchConfig={pitchConfig}
            isSelected={!isPlaying && selectedIds.includes(ball.id)}
            isLocked={isElementLocked(ball.id)}
            onSelect={isPlaying ? () => {} : (onSelect || (() => {}))}
            onDragEnd={isPlaying ? () => {} : handleBallDragEnd}
            onDragStart={isPlaying ? () => false : (onDragStart || (() => false))}
            snapEnabled={snapEnabled}
          />
        );
      })}
      {equipment.map((eq) => {
        const handleDragEnd = (id: string, x: number, y: number) => {
          onDragEnd?.(id, { x, y });
        };
        return (
          <EquipmentNode
            key={eq.id}
            element={eq}
            isSelected={!isPlaying && selectedIds.includes(eq.id)}
            isLocked={isElementLocked(eq.id)}
            onSelect={isPlaying ? () => {} : (onSelect || (() => {}))}
            onDragStart={isPlaying ? () => false : (onDragStart || (() => false))}
            onDragEnd={isPlaying ? () => {} : handleDragEnd}
            onRotate={isPlaying || selectedIds.length !== 1 ? undefined : onRotateEquipment}
            onResize={isPlaying ? undefined : onResizeEquipment}
          />
        );
      })}
      {texts.map((text) => {
        const handleDragEnd = (id: string, position: { x: number; y: number }) => {
          onDragEnd?.(id, position);
        };
        return (
          <TextNode
            key={text.id}
            text={text}
            pitchConfig={pitchConfig}
            isSelected={!isPlaying && selectedIds.includes(text.id)}
            isLocked={isElementLocked(text.id)}
            onSelect={isPlaying ? () => {} : (onSelect || (() => {}))}
            onDragEnd={isPlaying ? () => {} : handleDragEnd}
            onDragStart={isPlaying ? () => false : (onDragStart || (() => false))}
            snapEnabled={snapEnabled}
          />
        );
      })}
    </Layer>
  );
});

PlayersLayer.displayName = 'PlayersLayer';
