import { beforeEach, describe, expect, it } from 'vitest';
import { create } from 'zustand';
import { subscribeWithSelector } from 'zustand/middleware';
import {
  createPlayer,
  isPlayerElement,
  standingDirection,
  DEFAULT_LINE_SETTINGS,
  DEFAULT_PITCH_SETTINGS,
  PITCH_BOARDS,
  PLAIN_PITCH_LINES,
  getPitchBoardId,
  getPitchDimensions,
  type EquipmentElement,
  type PlayerElement,
} from '@tmc/core';
import { hasAutoFacing } from '../../../utils/autoFacing';
import type { AppState } from '../../types';
import {
  createDocumentSlice,
  createDrawingSlice,
  createElementsSlice,
  createGroupsSlice,
  createHistorySlice,
  createSelectionSlice,
  createStepsSlice,
} from '../index';

function createTestStore() {
  return create<AppState>()(
    subscribeWithSelector((...args) => {
      const documentSlice = createDocumentSlice(...args);
      const initialElements = documentSlice.document.steps[0]?.elements ?? [];
      return {
        ...documentSlice,
        ...createElementsSlice(...args),
        elements: initialElements,
        ...createSelectionSlice(...args),
        ...createHistorySlice(...args),
        history: [{ elements: initialElements, selectedIds: [] }],
        historyIndex: 0,
        ...createStepsSlice(...args),
        ...createGroupsSlice(...args),
        ...createDrawingSlice(...args),
      };
    }),
  );
}

const plainBoard = PITCH_BOARDS.find((board) => board.id === 'plain')!;
const fullBoard = PITCH_BOARDS.find((board) => board.id === 'full')!;

describe('Blank Pitch board preset', () => {
  beforeEach(() => {
    localStorage.clear();
  });

  it('hides lines for Blank Pitch and restores custom lines when returning to another board', () => {
    const store = createTestStore();
    const customLines = { ...DEFAULT_LINE_SETTINGS, showCenterCircle: false, showGoals: false };
    store.getState().updatePitchSettings({
      lines: customLines,
      primaryColor: '#123456',
      showStripes: false,
      orientation: 'portrait',
    });

    store.getState().applyPitchBoard({
      view: plainBoard.view,
      projection: plainBoard.projection,
      lines: plainBoard.lines,
    });
    expect(store.getState().document.pitchSettings?.lines).toEqual(PLAIN_PITCH_LINES);
    expect(getPitchBoardId(store.getState().document.pitchSettings!)).toBe('plain');
    expect(store.getState().document.pitchSettings).toMatchObject({
      primaryColor: '#123456',
      showStripes: false,
      orientation: 'portrait',
    });

    store.getState().applyPitchBoard({
      view: fullBoard.view,
      projection: fullBoard.projection,
      lines: fullBoard.lines,
    });
    expect(store.getState().document.pitchSettings?.lines).toEqual(customLines);
    expect(getPitchBoardId(store.getState().document.pitchSettings!)).toBe('full');
    expect(store.getState().document.pitchSettings).toMatchObject({
      primaryColor: '#123456',
      showStripes: false,
      orientation: 'portrait',
    });
  });

  it('keeps the saved lines when Blank Pitch is applied again', () => {
    const store = createTestStore();
    const customLines = { ...DEFAULT_LINE_SETTINGS, showPenaltySpots: false };
    store.getState().updatePitchSettings({ lines: customLines });
    const plain = {
      view: plainBoard.view,
      projection: plainBoard.projection,
      lines: plainBoard.lines,
    };

    store.getState().applyPitchBoard(plain);
    store.getState().applyPitchBoard(plain);
    expect(store.getState().document.pitchSettings?.lines).toEqual(PLAIN_PITCH_LINES);

    store.getState().applyPitchBoard({
      view: fullBoard.view,
      projection: fullBoard.projection,
    });
    expect(store.getState().document.pitchSettings?.lines).toEqual(customLines);
  });

  it('restores default lines when leaving Blank Pitch without a saved setup', () => {
    const store = createTestStore();
    store.setState({
      document: {
        ...store.getState().document,
        pitchSettings: {
          ...DEFAULT_PITCH_SETTINGS,
          view: 'plain',
          lines: PLAIN_PITCH_LINES,
        },
      },
    });

    store.getState().applyPitchBoard({
      view: fullBoard.view,
      projection: fullBoard.projection,
    });
    expect(store.getState().document.pitchSettings?.lines).toEqual(DEFAULT_LINE_SETTINGS);
  });
});

describe('formation direction', () => {
  it.each(['landscape', 'portrait'] as const)('faces the attack in %s, including after a pitch turn', orientation => {
    const store = createTestStore();
    const board = store.getState();
    board.updatePitchSettings({ orientation });
    board.applyFormation('4-3-3', 'home');
    board.applyFormation('4-4-2', 'away');
    const check = (portrait: boolean) => {
      const players = store.getState().elements.filter(isPlayerElement);
      expect(players).toHaveLength(22);
      for (const p of players) {
        expect(p.orientation).toBe(p.team === 'home' ? (portrait ? 180 : 90) : (portrait ? 0 : 270));
        expect(p.directionSet).toBe(false);
      }
    };
    check(orientation === 'portrait');
    board.updatePitchSettings({ orientation: orientation === 'portrait' ? 'landscape' : 'portrait' });
    check(orientation === 'landscape');
  });

  it('tracks only on request, leaving manual turns intact', () => {
    const store = createTestStore();
    const board = store.getState();
    board.applyFormation('4-3-3', 'home');
    board.addStep();
    expect(hasAutoFacing(store.getState().document)).toBe(false);
    board.updatePlayerOrientationSettings({ followBall: true });
    expect(hasAutoFacing(store.getState().document)).toBe(true);
    const player = store.getState().elements.filter(isPlayerElement).find(p => p.team === 'home')!;
    const ball = { id: 'b', type: 'ball' as const, position: { x: player.position.x, y: player.position.y - 100 } };
    expect(standingDirection(player, [])).toBe(90);
    expect(standingDirection(player, [ball])).toBe(0);
    board.commitPlayerOrientationAbsolute(player.id, 45);
    const turned = store.getState().elements.filter(isPlayerElement).find(p => p.id === player.id)!;
    expect(standingDirection(turned, [ball])).toBe(45);
    board.updatePlayerOrientationSettings({ followBall: false });
    expect(hasAutoFacing(store.getState().document)).toBe(false);
    expect(turned.orientation).toBe(45);
  });
});

describe('drawing on another view of the pitch', () => {
  beforeEach(() => localStorage.clear());
  const place = (store: ReturnType<typeof createTestStore>) => store.getState().elements.map((e) => 'position' in e && e.position);

  it('stays when the view changes, in every step, and is cleared only without a shift', () => {
    const store = createTestStore();
    store.setState({ elements: [createPlayer({ position: { x: 600, y: 300 }, team: 'home', number: 7 })] });
    store.getState().addStep();
    store.getState().applyPitchBoard({ view: 'half', projection: '2d' }, { x: -100, y: 5 });
    expect(place(store)).toEqual([{ x: 500, y: 305 }]);
    for (const step of store.getState().document.steps) expect(step.elements[0]).toMatchObject({ position: { x: 500, y: 305 } });
    store.getState().applyPitchBoard({ view: 'full', projection: '2d' });
    expect(store.getState().elements).toEqual([]);
  });

  it.each(['full', 'half', 'penalty-area', 'plain'] as const)('turns with the lines of the %s view and back', (view) => {
    const store = createTestStore();
    store.getState().applyPitchBoard({ view, projection: '2d' }, { x: 0, y: 0 });
    const { width, height, padding } = getPitchDimensions('landscape', view);
    // In front of the goal on the right, facing it, with a ladder pointing the same way.
    const goal = { x: padding + width - 20, y: padding + height / 2 - 30 };
    store.setState({ elements: [
      { ...createPlayer({ position: goal, team: 'home', number: 9 }), orientation: 90 },
      { id: 'l', type: 'equipment', equipmentType: 'ladder', variant: 'standard', position: goal, rotation: 90, color: '#fff', scale: 1 },
    ] });
    store.getState().updatePitchSettings({ orientation: 'portrait' });
    const turned = getPitchDimensions('portrait', view);
    const [player, ladder] = store.getState().elements as [PlayerElement, EquipmentElement];
    // The smaller views have their goal at the top of a standing board.
    const top = view === 'half' || view === 'penalty-area';
    expect(player.position.y).toBeCloseTo(top ? padding + 20 : padding + turned.height - 20);
    expect(player.orientation).toBe(top ? 0 : 180);
    expect(ladder.rotation).toBe(top ? 0 : 180);
    store.getState().updatePitchSettings({ orientation: 'landscape' });
    expect((store.getState().elements[0] as PlayerElement).position.x).toBeCloseTo(goal.x);
    expect((store.getState().elements[0] as PlayerElement).position.y).toBeCloseTo(goal.y);
  });
});

describe('recorded turns', () => {
  beforeEach(() => localStorage.clear());

  it('keeps the way round and the looks in the later step, and a new move starts without them', () => {
    const store = createTestStore();
    store.setState({ elements: [{ ...createPlayer({ position: { x: 500, y: 300 }, team: 'home', number: 6 }), orientation: 90 }] });
    const { id } = store.getState().elements[0];
    store.getState().addStep();
    store.getState().commitPlayerOrientationAbsolute(id, 180, [-270]);
    store.getState().turnPlayerGaze(id, [-120, 60]);
    expect(store.getState().elements[0]).toMatchObject({ orientation: 180, turnPath: [-270], gaze: 60, gazePath: [-120] });
    expect(store.getState().document.steps[0].elements[0]).toMatchObject({ orientation: 90 });
    expect(store.getState().document.steps[0].elements[0]).not.toHaveProperty('turnPath');

    store.getState().addStep();
    const next = store.getState().elements[0];
    expect(next).toMatchObject({ orientation: 180, gaze: 60 });
    expect(next).not.toHaveProperty('turnPath');
    expect(next).not.toHaveProperty('gazePath');
  });
});

describe('quarter turns of the pitch', () => {
  beforeEach(() => localStorage.clear());

  it.each(['full', 'half', 'penalty-area'] as const)('four of them give the first %s view back', (view) => {
    const store = createTestStore();
    store.getState().updatePitchSettings({ view });
    const { width, height } = getPitchDimensions('landscape', view);
    store.setState({
      elements: [
        { ...createPlayer({ position: { x: 150, y: 200 }, team: 'home', number: 7 }), orientation: 30, directionSet: true },
        { id: 'cone', type: 'equipment', equipmentType: 'cone', variant: 'standard', position: { x: 300, y: 100 }, rotation: 0, color: '#f97316', scale: 1 },
        { id: 'goal', type: 'equipment', equipmentType: 'goal', variant: 'standard', position: { x: 400, y: 300 }, rotation: 0, color: '#ffffff', scale: 1 },
      ],
    });
    const before = store.getState().elements;
    const seen: { x: number; y: number }[] = [];
    for (let i = 0; i < 4; i += 1) {
      store.getState().rotatePitch();
      const { elements } = store.getState();
      seen.push((elements[0] as PlayerElement).position);
      // A cone never lies on its side, a goal turns with the pitch.
      expect((elements[1] as EquipmentElement).rotation).toBe(0);
      expect((elements[2] as EquipmentElement).rotation).toBe(((i + 1) * 90) % 360);
    }
    const board = { width: width + 80, height: height + 80 };
    // Half a turn puts everything at the opposite place.
    expect(seen[1].x).toBeCloseTo(board.width - 150);
    expect(seen[1].y).toBeCloseTo(board.height - 200);
    const after = store.getState().elements;
    after.forEach((element, i) => {
      expect((element as PlayerElement).position.x).toBeCloseTo((before[i] as PlayerElement).position.x);
      expect((element as PlayerElement).position.y).toBeCloseTo((before[i] as PlayerElement).position.y);
    });
    expect((after[0] as PlayerElement).orientation).toBe(30);
    expect(store.getState().document.pitchSettings).toMatchObject({ orientation: 'landscape' });
    expect(!!store.getState().document.pitchSettings?.flipped).toBe(false);
  });

  it.each(['half', 'penalty-area'] as const)('the goal of a %s board stays with its players', (view) => {
    const store = createTestStore();
    store.getState().updatePitchSettings({ view });
    const goal = () => {
      const { orientation, flipped } = store.getState().document.pitchSettings!;
      const { width, height, padding } = getPitchDimensions(orientation, view);
      return orientation === 'landscape'
        ? { x: padding + (flipped ? 0 : width), y: padding + height / 2 }
        : { x: padding + width / 2, y: padding + (flipped ? height : 0) };
    };
    store.setState({ elements: [createPlayer({ position: goal(), team: 'home', number: 1 })] });
    for (let i = 0; i < 4; i += 1) {
      store.getState().rotatePitch();
      const { position } = store.getState().elements[0] as PlayerElement;
      expect(Math.hypot(position.x - goal().x, position.y - goal().y)).toBeLessThan(1);
    }
  });
});

describe('following the ball in the document', () => {
  beforeEach(() => localStorage.clear());

  it('switched off, it leaves the players of every step turned to the ball', () => {
    const store = createTestStore();
    store.setState({ elements: [{ ...createPlayer({ position: { x: 100, y: 300 }, team: 'home', number: 7 }) }, { id: 'ball', type: 'ball', position: { x: 400, y: 300 } }] });
    store.getState().updatePlayerOrientationSettings({ enabled: true, showArms: true, followBall: true });
    store.getState().addStep();
    store.getState().updatePlayerOrientationSettings({ followBall: false });
    for (const { elements } of store.getState().document.steps) expect(elements.find(isPlayerElement)!.orientation).toBe(90);
    expect(store.getState().elements.find(isPlayerElement)!.orientation).toBe(90);
  });

  it('one player can leave it and come back', () => {
    const store = createTestStore();
    const one = createPlayer({ position: { x: 100, y: 300 }, team: 'home', number: 7 });
    const two = createPlayer({ position: { x: 700, y: 300 }, team: 'home', number: 8 });
    store.setState({ elements: [one, two, { id: 'ball', type: 'ball', position: { x: 400, y: 300 } }] });
    store.getState().updatePlayerOrientationSettings({ enabled: true, showArms: true, followBall: true });
    const direction = (id: string) => {
      const elements = store.getState().elements.map((e) => (e.type === 'ball' ? { ...e, position: { x: 400, y: 0 } } : e)) as typeof one[];
      return standingDirection(elements.find((e) => e.id === id)!, elements);
    };
    store.getState().setFollowsBall([one.id], false);
    expect(direction(one.id)).toBe(90);
    expect(direction(two.id)).toBeCloseTo(315);
    store.getState().setFollowsBall([one.id], true);
    expect(direction(one.id)).toBeCloseTo(45);
  });
});
