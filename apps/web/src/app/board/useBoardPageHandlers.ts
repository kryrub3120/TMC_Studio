/**
 * useBoardPageHandlers - Callbacks and handlers for BoardPage
 * Extracted from App.tsx for modularity
 */

import { useCallback, useMemo, useRef } from 'react';
import type { ArrowType, Position, PlayerElement as PlayerElementType, Team, ZoneShape } from '@tmc/core';
import { isPlayerElement, isTextElement, isZoneElement, isArrowElement, isBallElement, isEquipmentElement } from '@tmc/core';
import { useTranslation, type CommandAction } from '@tmc/ui';
import { createCommandActions } from '../../commands/commandPalette/createCommandActions';
import { useBoardStore } from '../../store';
import { useUIStore } from '../../store/useUIStore';
import { ANIMATION_ENABLED } from '../../config/featureFlags';

export interface BoardPageHandlersInput {
  // Board store actions
  addPlayerAtCursor: (team: Team) => void;
  addBallAtCursor: () => void;
  addArrowAtCursor: (type: ArrowType) => void;
  addZoneAtCursor: (shape?: ZoneShape) => void;
  addTextAtCursor: () => void;
  selectElement: (id: string, addToSelection: boolean) => void;
  clearSelection: () => void;
  deleteSelected: () => void;
  duplicateSelected: () => void;
  updateSelectedElement: (updates: Partial<PlayerElementType>) => void;
  updateTextContent: (id: string, content: string) => void;
  commitElementDrag: (id: string, position: Position, trail?: readonly Position[]) => void;
  takeDragTrail?: (id: string) => Position[];
  undo: () => void;
  redo: () => void;
  selectAll: () => void;
  
  // Steps
  addStep: () => void;
  prevStep: () => void;
  nextStep: () => void;
  
  // UI actions
  openCommandPalette: () => void;
  toggleInspector: () => void;
  toggleCheatSheet: () => void;
  toggleFocusMode: () => void;
  showToast: (message: string) => void;
  play: () => void;
  pause: () => void;
  toggleLoop: () => void;
  
  // Export
  handleExportPNG: () => void;
  handleExportAllSteps: () => void;
  handleExportGIF: () => void;
  handleExportPDF: () => void;
  handleExportSVG: () => void;
  
  // State
  elements: { id: string; type: string }[];
  selectedIds: string[];
  canUndo: boolean;
  canRedo: boolean;
  currentStepIndex: number;
  stepsCount: number;
  isPlaying: boolean;
  isLooping: boolean;
  
  // Editing state setters
  setEditingTextId: (id: string | null) => void;
  setEditingTextValue: (value: string) => void;
  setEditingPlayerId: (id: string | null) => void;
  setEditingPlayerNumber: (value: string) => void;
  
  // Context menu
}

export function useBoardPageHandlers(input: BoardPageHandlersInput) {
  const { t } = useTranslation();
  const {
    addPlayerAtCursor,
    addBallAtCursor,
    addArrowAtCursor,
    addZoneAtCursor,
    addTextAtCursor,
    selectElement,
    clearSelection,
    deleteSelected,
    duplicateSelected,
    updateSelectedElement,
    updateTextContent,
    commitElementDrag,
    takeDragTrail,
    undo,
    redo,
    selectAll,
    addStep,
    prevStep,
    nextStep,
    openCommandPalette,
    toggleInspector,
    toggleCheatSheet,
    toggleFocusMode,
    showToast,
    play,
    pause,
    toggleLoop,
    handleExportPNG,
    handleExportAllSteps,
    handleExportGIF,
    handleExportPDF,
    handleExportSVG,
    elements,
    selectedIds,
    canUndo,
    canRedo,
    currentStepIndex,
    stepsCount,
    isPlaying,
    isLooping,
    setEditingTextId,
    setEditingTextValue,
    setEditingPlayerId,
    setEditingPlayerNumber,
  } = input;

  // Quick action handler
  const handleQuickAction = useCallback((action: string) => {
    switch (action) {
      case 'add-home-player': addPlayerAtCursor('home'); break;
      case 'add-away-player': addPlayerAtCursor('away'); break;
      case 'add-ball': addBallAtCursor(); break;
      case 'add-pass-arrow': addArrowAtCursor('pass'); break;
      case 'add-run-arrow': addArrowAtCursor('run'); break;
      case 'add-shoot-arrow': addArrowAtCursor('shoot'); break;
      case 'add-dribble-arrow': addArrowAtCursor('dribble'); break;
      case 'add-zone': addZoneAtCursor(); break;
      case 'add-ellipse-zone': addZoneAtCursor('ellipse'); break;
      case 'add-freehand-draw': useUIStore.getState().setActiveTool('drawing'); break;
      case 'add-text': addTextAtCursor(); break;
      case 'open-palette': openCommandPalette(); break;
    }
  }, [addPlayerAtCursor, addBallAtCursor, addArrowAtCursor, addZoneAtCursor, addTextAtCursor, openCommandPalette]);

  // Element select handler
  const handleElementSelect = useCallback(
    (id: string, addToSelection: boolean) => selectElement(id, addToSelection),
    [selectElement]
  );

  // Element drag end handler
  // I5 follow-up: replace with cmdRegistry.canvas.moveElementLive +
  // cmdRegistry.history.commitUserAction once the new canvas path is active.
  const handleElementDragEnd = useCallback(
    (id: string, position: Position) => {
      commitElementDrag(id, position, takeDragTrail?.(id));
    },
    [commitElementDrag, takeDragTrail]
  );

  // Update element handler
  const handleUpdateElement = useCallback(
    (updates: {
      number?: number; label?: string; showLabel?: boolean; fontSize?: number;
      textColor?: string; opacity?: number; isGoalkeeper?: boolean;
      showNumber?: boolean; arrowNumber?: number;
      // Arrow head style (PR-5) + thickness
      color?: string;
      startHead?: 'arrow' | 'none' | 'bar' | 'dot';
      endHead?: 'arrow' | 'none' | 'bar' | 'dot';
      strokeWidth?: number;
      // Zone border style (PR-4)
      borderStyle?: 'solid' | 'dashed' | 'none';
      borderColor?: string; borderWidth?: number; showCorners?: boolean;
    }) => {
      const store = useBoardStore.getState();
      if (store.selectedIds.length !== 1) return;
      const el = store.elements.find(e => e.id === store.selectedIds[0]);
      if (!el) return;

      if (isArrowElement(el as any)) {
        // Arrow style props (heads + thickness) — route to dedicated store action.
        if ('startHead' in updates || 'endHead' in updates || 'strokeWidth' in updates || 'color' in updates) {
          const patch: { startHead?: 'arrow' | 'none' | 'bar' | 'dot'; endHead?: 'arrow' | 'none' | 'bar' | 'dot'; strokeWidth?: number; color?: string } = {};
          if ('startHead' in updates) patch.startHead = updates.startHead;
          if ('endHead' in updates) patch.endHead = updates.endHead;
          if ('strokeWidth' in updates) patch.strokeWidth = updates.strokeWidth;
          if ('color' in updates) patch.color = updates.color;
          store.updateArrowStyle(el.id, patch);
          return;
        }
        // Numbering. arrowNumber ma priorytet przed showNumber.
        if ('arrowNumber' in updates) {
          store.setArrowNumber(el.id, updates.arrowNumber);
        } else if ('showNumber' in updates) {
          store.toggleArrowNumber(el.id);
        }
        return;
      }

      if (isZoneElement(el as any)) {
        // Zone border / corner style — route to dedicated store action.
        const patch: { borderStyle?: 'solid' | 'dashed' | 'none'; borderColor?: string; borderWidth?: number; showCorners?: boolean; opacity?: number } = {};
        if ('borderStyle' in updates) patch.borderStyle = updates.borderStyle;
        if ('borderColor' in updates) patch.borderColor = updates.borderColor;
        if ('borderWidth' in updates) patch.borderWidth = updates.borderWidth;
        if ('showCorners' in updates) patch.showCorners = updates.showCorners;
        if ('opacity' in updates) patch.opacity = updates.opacity;
        if (Object.keys(patch).length > 0) store.updateZoneStyle(el.id, patch);
        return;
      }

      // Player (and other player-like) elements.
      updateSelectedElement(updates as Partial<PlayerElementType>);
    },
    [updateSelectedElement]
  );

  // Save the currently-selected arrow's style as the user-level default.
  const handleSetArrowDefault = useCallback(() => {
    const store = useBoardStore.getState();
    if (store.selectedIds.length !== 1) return;
    const el = store.elements.find((e) => e.id === store.selectedIds[0]);
    if (!el || !isArrowElement(el as any)) return;
    const a = el as any;
    useUIStore.getState().setArrowDefaults({
      strokeWidth: { [a.arrowType]: a.strokeWidth ?? 4 } as any,
      color: { [a.arrowType]: a.color },
      startHead: a.startHead ?? 'none',
      endHead: a.endHead ?? 'arrow',
    });
    showToast(t('inspector.setAsDefaultDone'));
  }, [showToast, t]);

  // Save the currently-selected zone's style as the user-level default.
  const handleSetZoneDefault = useCallback(() => {
    const store = useBoardStore.getState();
    if (store.selectedIds.length !== 1) return;
    const el = store.elements.find((e) => e.id === store.selectedIds[0]);
    if (!el || !isZoneElement(el as any)) return;
    const z = el as any;
    useUIStore.getState().setZoneDefaults({
      borderStyle: z.borderStyle ?? 'none',
      borderWidth: z.borderWidth ?? 3,
      borderColor: z.borderColor,
      showCorners: z.showCorners ?? false,
      fillColor: z.fillColor,
      opacity: z.opacity,
    });
    showToast(t('inspector.setAsDefaultDone'));
  }, [showToast, t]);

  const handleSetElementDefault = useCallback(() => {
    const store = useBoardStore.getState();
    if (store.selectedIds.length !== 1) return;
    const el = store.elements.find((item) => item.id === store.selectedIds[0]);
    if (!el) return;

    if (isPlayerElement(el)) {
      const teamPatch = el.team === 'home'
        ? { homeShape: el.shape, homeColor: el.color }
        : el.team === 'away'
          ? { awayShape: el.shape, awayColor: el.color }
          : {};
      store.updatePlayerDefaults({
        ...teamPatch,
        radius: el.radius,
        fontSize: el.fontSize,
        textColor: el.textColor,
        opacity: el.opacity,
        showLabel: el.showLabel,
      });
    } else if (isBallElement(el)) {
      useUIStore.getState().setBallDefaults({
        color: el.color ?? '#ffffff',
        strokeColor: el.strokeColor ?? '#1a1a1a',
        strokeWidth: el.strokeWidth ?? 2,
        radius: el.radius ?? 12,
      });
    } else if (isTextElement(el)) {
      useUIStore.getState().setTextDefaults({
        fontSize: el.fontSize,
        fontFamily: el.fontFamily,
        color: el.color,
        backgroundColor: el.backgroundColor,
        borderColor: el.borderColor,
        borderWidth: el.borderWidth,
        bold: el.bold,
        italic: el.italic,
        textAlign: el.textAlign ?? 'left',
      });
    } else if (isEquipmentElement(el)) {
      useUIStore.getState().setEquipmentDefaults(el.equipmentType, {
        variant: el.variant,
        rotation: el.rotation,
        color: el.color,
        scale: el.scale,
      });
    } else {
      return;
    }

    showToast(t('inspector.setAsDefaultDone'));
  }, [showToast, t]);

  // Text editing handlers
  const handleTextDoubleClick = useCallback((id: string) => {
    const textEl = elements.find((el) => el.id === id);
    if (textEl && isTextElement(textEl as any)) {
      setEditingTextId(id);
      setEditingTextValue((textEl as any).content || '');
    }
  }, [elements, setEditingTextId, setEditingTextValue]);

  const handleTextEditSave = useCallback((editingTextId: string | null, editingTextValue: string) => {
    if (editingTextId && editingTextValue.trim()) {
      updateTextContent(editingTextId, editingTextValue.trim());
    }
    setEditingTextId(null);
    setEditingTextValue('');
  }, [updateTextContent, setEditingTextId, setEditingTextValue]);

  const handleTextEditCancel = useCallback(() => {
    setEditingTextId(null);
    setEditingTextValue('');
  }, [setEditingTextId, setEditingTextValue]);

  // Player quick-edit handlers
  const handlePlayerQuickEdit = useCallback((id: string, currentNumber: number | null | undefined) => {
    setEditingPlayerId(id);
    setEditingPlayerNumber(currentNumber !== null && currentNumber !== undefined ? String(currentNumber) : '');
    selectElement(id, false);
  }, [selectElement, setEditingPlayerId, setEditingPlayerNumber]);

  const handlePlayerNumberSave = useCallback((editingPlayerId: string | null, editingPlayerNumber: string) => {
    if (editingPlayerId) {
      const trimmed = editingPlayerNumber.trim();
      
      if (!trimmed) {
        // Empty input → remove number
        selectElement(editingPlayerId, false);
        updateSelectedElement({ number: undefined });
        setEditingPlayerId(null);
        setEditingPlayerNumber('');
        return;
      }
      
      const numValue = parseInt(trimmed, 10);
      if (!isNaN(numValue) && numValue >= 1 && numValue <= 99) {
        selectElement(editingPlayerId, false);
        updateSelectedElement({ number: numValue });
        showToast(`#${numValue}`);
      }
      // Invalid input (0 or out of range) → cancel edit, keep original number
    }
    setEditingPlayerId(null);
    setEditingPlayerNumber('');
  }, [selectElement, updateSelectedElement, showToast, setEditingPlayerId, setEditingPlayerNumber]);

  const handlePlayerNumberCancel = useCallback(() => {
    setEditingPlayerId(null);
    setEditingPlayerNumber('');
  }, [setEditingPlayerId, setEditingPlayerNumber]);

  const storeElements = useBoardStore(s => s.elements);

  // ALT+Drag rotation hooks
  const previewPlayerOrientationAbsolute = useBoardStore(s => s.previewPlayerOrientationAbsolute);
  const commitPlayerOrientationAbsolute = useBoardStore(s => s.commitPlayerOrientationAbsolute);

  // State to track start orientations for multi-selection rotation
  const rotationStartRef = useRef<{ clickedId: string; startOrientations: Record<string, number> } | null>(null);

  // ALT+Drag rotation handlers (with multi-selection support)
  const handleOrientationPreview = useCallback((id: string, orientation: number) => {
    // If clicked player is in selection, rotate all selected players
    if (selectedIds.includes(id) && selectedIds.length > 1) {
      // Initialize start orientations on first preview call for this rotation
      if (!rotationStartRef.current || rotationStartRef.current.clickedId !== id) {
        const startOrientations: Record<string, number> = {};
        selectedIds.forEach(selectedId => {
          const player = storeElements.find(el => el.id === selectedId);
          if (player && isPlayerElement(player)) {
            startOrientations[selectedId] = (player as any).orientation ?? 0;
          }
        });
        rotationStartRef.current = { clickedId: id, startOrientations };
      }
      
      const startOrientations = rotationStartRef.current.startOrientations;
      const clickedStartOrientation = startOrientations[id] ?? 0;
      const delta = orientation - clickedStartOrientation;
      
      // Apply same delta to all selected players
      selectedIds.forEach(selectedId => {
        const startOrientation = startOrientations[selectedId];
        if (startOrientation !== undefined) {
          const newOrientation = (startOrientation + delta + 360) % 360;
          previewPlayerOrientationAbsolute(selectedId, newOrientation);
        }
      });
    } else {
      // Single player rotation
      rotationStartRef.current = null;
      previewPlayerOrientationAbsolute(id, orientation);
    }
  }, [selectedIds, storeElements, previewPlayerOrientationAbsolute]);

  const handleOrientationCommit = useCallback((id: string, orientation: number, gesture: number[]) => {
    // If clicked player is in selection, commit all selected players
    if (selectedIds.includes(id) && selectedIds.length > 1 && rotationStartRef.current) {
      const startOrientations = rotationStartRef.current.startOrientations;
      const clickedStartOrientation = startOrientations[id] ?? 0;
      const delta = orientation - clickedStartOrientation;
      
      // Commit same delta to all selected players
      selectedIds.forEach(selectedId => {
        const startOrientation = startOrientations[selectedId];
        if (startOrientation !== undefined) {
          const newOrientation = (startOrientation + delta + 360) % 360;
          commitPlayerOrientationAbsolute(selectedId, newOrientation, gesture);
        }
      });
    } else {
      // Single player rotation
      commitPlayerOrientationAbsolute(id, orientation, gesture);
    }
    useBoardStore.getState().showDirections();
    
    // Clear rotation state
    rotationStartRef.current = null;
  }, [selectedIds, commitPlayerOrientationAbsolute]);

  const toggleAutoNumbering = useCallback(() => {
    useBoardStore.getState().toggleAutoNumbering();
    const isOn = useBoardStore.getState().isAutoNumbering;
    showToast(isOn ? t('commands.toast.autoNumberingOn') : t('commands.toast.autoNumberingOff'));
  }, [showToast, t]);

  // Command palette actions
  const commandActions: CommandAction[] = useMemo(() => {
    const isMac = typeof navigator !== 'undefined' && navigator.platform.includes('Mac');
    const toggleGridWithToast = () => {
      useUIStore.getState().toggleGrid();
      showToast(useUIStore.getState().gridVisible ? t('commands.toast.gridVisible') : t('commands.toast.gridHidden'));
    };
    return createCommandActions({
      isMac,
      addHomePlayer: () => addPlayerAtCursor('home'),
      addAwayPlayer: () => addPlayerAtCursor('away'),
      addTeam3Player: () => addPlayerAtCursor('team3'),
      addTeam4Player: () => addPlayerAtCursor('team4'),
      addBall: addBallAtCursor,
      addPassArrow: () => addArrowAtCursor('pass'),
      addRunArrow: () => addArrowAtCursor('run'),
      addShootArrow: () => addArrowAtCursor('shoot'),
      addDribbleArrow: () => addArrowAtCursor('dribble'),
      addZone: addZoneAtCursor,
      addEllipseZone: () => addZoneAtCursor('ellipse'),
      addText: addTextAtCursor,
      duplicateSelected,
      deleteSelected,
      undo,
      redo,
      selectAll,
      clearSelection,
      toggleInspector,
      toggleCheatSheet,
      toggleGrid: toggleGridWithToast,
      toggleFocusMode,
      showToast,
      addStepWithGating: addStep,
      prevStep,
      nextStep,
      play,
      pause,
      toggleLoop,
      openPlan: (part) => {
        const ui = useUIStore.getState();
        if (ui.focusMode) ui.toggleFocusMode();
        ui.setBottomStrip('session');
        if (part === 'full') ui.setPlanFull(true);
        else if (part !== 'bar') useUIStore.setState({ planAsk: part });
      },
      exportPNG: handleExportPNG,
      exportAllStepsPNG: handleExportAllSteps,
      exportGIF: handleExportGIF,
      exportPDF: handleExportPDF,
      exportSVG: handleExportSVG,
      selectedCount: selectedIds.length,
      canUndo,
      canRedo,
      currentStepIndex,
      stepsCount,
      isPlaying,
      isLooping,
      animationEnabled: ANIMATION_ENABLED,
      t,
    });
  }, [
    t,
    addPlayerAtCursor,
    addBallAtCursor,
    addArrowAtCursor,
    addZoneAtCursor,
    addTextAtCursor,
    duplicateSelected,
    deleteSelected,
    undo,
    redo,
    selectAll,
    clearSelection,
    toggleInspector,
    toggleCheatSheet,
    toggleFocusMode,
    showToast,
    addStep,
    prevStep,
    nextStep,
    play,
    pause,
    toggleLoop,
    handleExportPNG,
    handleExportAllSteps,
    handleExportGIF,
    handleExportPDF,
    handleExportSVG,
    selectedIds.length,
    canUndo,
    canRedo,
    currentStepIndex,
    stepsCount,
    isPlaying,
    isLooping,
  ]);

  return {
    handleQuickAction,
    handleElementSelect,
    handleElementDragEnd,
    handleUpdateElement,
    handleTextDoubleClick,
    handleTextEditSave,
    handleTextEditCancel,
    handlePlayerQuickEdit,
    handlePlayerNumberSave,
    handlePlayerNumberCancel,
    toggleAutoNumbering,
    commandActions,
    // ALT+Drag rotation exports
    handleOrientationPreview,
    handleOrientationCommit,
    handleSetArrowDefault,
    handleSetZoneDefault,
    handleSetElementDefault,
  };
}
