describe('removeStepAt', () => {
  const steps = [mockStep, createStep([], 'Step 2'), createStep([], 'Step 3')];
  
  it('removes at beginning', () => {
    const result = removeStepAt(steps, 0);
    
    expect(result).toHaveLength(2);
    expect(result[0]).toBe(steps[1]);
    expect(result[1]).toBe(steps[2]);
    
    // Verify no mutation
    expect(steps).toHaveLength(3);
  });

  it('removes in middle', () => {
    const result = removeStepAt(steps, 1);
    
    expect(result).toHaveLength(2);
    expect(result[0]).toBe(steps[0]);
    expect(result[1]).toBe(steps[2]);
  });

  it('removes at end', () => {
    const result = removeStepAt(steps, 2);
    
    expect(result).toHaveLength(2);
    expect(result[0]).toBe(steps[0]);
    expect(result[1]).toBe(steps[1]);
  });

  it('does nothing for index out of bounds', () => {
    const result = removeStepAt(steps, 5);
    expect(result).toBe(steps);
  });

  it('does nothing for negative index', () => {
    const result = removeStepAt(steps, -1);
    expect(result).toBe(steps);
  });
});

describe('moveStep', () => {
  const steps = [
    createStep([], 'Step 1'),
    createStep([], 'Step 2'),
    createStep([], 'Step 3'),
  ];
  
  it('moves forward', () => {
    const result = moveStep(steps, 0, 1);
    expect(result[0].name).toBe('Step 2');
    expect(result[1].name).toBe('Step 1');
    expect(result[2].name).toBe('Step 3');
  });

  it('moves backward', () => {
    const result = moveStep(steps, 2, 0);
    expect(result[0].name).toBe('Step 3');
    expect(result[1].name).toBe('Step 1');
    expect(result[2].name).toBe('Step 2');
  });

  it('does nothing when moving to same index', () => {
    const result = moveStep(steps, 1, 1);
    expect(result).toStrictEqual(steps);
  });

  it('does nothing for out of bounds indices', () => {
    expect(moveStep(steps, 0, 5)).toBe(steps);
    expect(moveStep(steps, -1, 1)).toBe(steps);
    expect(moveStep(steps, 1, -1)).toBe(steps);
  });
});

describe('getTotalDuration', () => {
  it('returns 0 for empty array', () => {
    expect(getTotalDuration([])).toBe(0);
  });

  it('sums durations of all steps', () => {
    const steps = [
      createStep([], 'Step 1', 500),
      createStep([], 'Step 2', 1000),
      createStep([], 'Step 3', 1500),
    ];
    expect(getTotalDuration(steps)).toBe(3000);
  });
});

describe('findStepById', () => {
  const steps = [
    createStep([], 'Step 1'),
    createStep([], 'Step 2'),
    createStep([], 'Step 3'),
  ];
  
  it('finds existing step', () => {
    const found = findStepById(steps, steps[1].id);
    expect(found).toBe(steps[1]);
  });

  it('returns undefined for non-existent id', () => {
    expect(findStepById(steps, 'nonexistent')).toBeUndefined();
  });
});

describe('findStepIndexById', () => {
  const steps = [
    createStep([], 'Step 1'),
    createStep([], 'Step 2'),
    createStep([], 'Step 3'),
  ];
  
  it('finds index of existing step', () => {
    const index = findStepIndexById(steps, steps[1].id);
    expect(index).toBe(1);
  });

  it('returns -1 for non-existent id', () => {
    expect(findStepIndexById(steps, 'nonexistent')).toBe(-1);
  });
});
/**
 * Tests for step management utilities
 */
import { describe, it, expect } from 'vitest';
import {
  stepSeconds,
  createStep,
  updateStepElements,
  updateStepName,
  updateStepDuration,
  duplicateStep,
  insertStepAt,
  removeStepAt,
  moveStep,
  getTotalDuration,
  findStepById,
  findStepIndexById,
  DEFAULT_STEP_DURATION,
} from './step.js';

import type { BoardElement } from './types.js';

const mockElement: BoardElement = {
  id: 'el1',
  type: 'player',
  position: { x: 0, y: 0 },
  team: 'home',
  number: 1,
  shape: 'circle',
  showLabel: false,
  fontSize: 12,
  textColor: '#ffffff',
  opacity: 1
};
const mockStep = createStep([mockElement], 'Test Step', 500);

describe('createStep', () => {
  it('creates a step with provided elements, name and duration', () => {
    const step = createStep([mockElement], 'Test Step', 500);
    expect(step.elements).toEqual([mockElement]);
    expect(step.name).toBe('Test Step');
    expect(step.duration).toBe(500);
    expect(step.id).toBeDefined();
  });

  it('uses default name if not provided', () => {
    const step = createStep([mockElement]);
    expect(step.name).toMatch(/^Step \d+$/);
  });

  it('uses default duration if not provided', () => {
    const step = createStep([mockElement]);
    expect(step.duration).toBe(DEFAULT_STEP_DURATION);
  });

  it('does not mutate input elements', () => {
    const elements = [mockElement];
    const step = createStep(elements);
    expect(step.elements).not.toBe(elements);
    expect(step.elements[0]).not.toBe(elements[0]);
  });
});

describe('updateStepElements', () => {
  it('updates elements without mutating original step', () => {
    const newElements: BoardElement[] = [{
      id: 'el2',
      type: 'ball',
      position: { x: 0, y: 0 },
      radius: 12,
      color: '#ffffff',
      strokeColor: '#000000',
      strokeWidth: 2
    }];
    const original = structuredClone(mockStep);
    const updated = updateStepElements(mockStep, newElements);
    
    expect(updated.elements).toEqual(newElements);
    expect(updated.elements).not.toBe(newElements);
    expect(updated.id).toBe(mockStep.id);
    expect(updated.name).toBe(mockStep.name);
    expect(updated.duration).toBe(mockStep.duration);
    
    // Verify no mutation
    expect(mockStep).toEqual(original);
  });
});

describe('updateStepName', () => {
  it('updates name without mutating original step', () => {
    const original = structuredClone(mockStep);
    const updated = updateStepName(mockStep, 'New Name');
    
    expect(updated.name).toBe('New Name');
    expect(updated.id).toBe(mockStep.id);
    expect(updated.elements).toEqual(mockStep.elements);
    expect(updated.duration).toBe(mockStep.duration);
    
    // Verify no mutation
    expect(mockStep).toEqual(original);
  });
});

describe('updateStepDuration', () => {
  it('updates duration without mutating original step', () => {
    const original = structuredClone(mockStep);
    const updated = updateStepDuration(mockStep, 1000);
    
    expect(updated.duration).toBe(1000);
    expect(updated.id).toBe(mockStep.id);
    expect(updated.name).toBe(mockStep.name);
    expect(updated.elements).toEqual(mockStep.elements);
    
    // Verify no mutation
    expect(mockStep).toEqual(original);
  });

  it('enforces minimum duration of 100ms', () => {
    const updated = updateStepDuration(mockStep, 50);
    expect(updated.duration).toBe(100);
  });
});

describe('duplicateStep', () => {
  it('creates a copy with new id and default suffix', () => {
    const copy = duplicateStep(mockStep);
    
    expect(copy.id).not.toBe(mockStep.id);
    expect(copy.name).toBe(mockStep.name + ' (copy)');
    expect(copy.elements).toEqual(mockStep.elements);
    expect(copy.elements).not.toBe(mockStep.elements);
    expect(copy.duration).toBe(mockStep.duration);
  });

  it('uses custom name suffix when provided', () => {
    const copy = duplicateStep(mockStep, ' - copy');
    expect(copy.name).toBe(mockStep.name + ' - copy');
  });
});

describe('insertStepAt', () => {
  const steps = [mockStep, createStep([], 'Step 2')];
  
  it('inserts at beginning', () => {
    const newStep = createStep([], 'New Step');
    const result = insertStepAt(steps, newStep, 0);
    
    expect(result).toHaveLength(3);
    expect(result[0]).toBe(newStep);
    expect(result[1]).toBe(steps[0]);
    expect(result[2]).toBe(steps[1]);
    
    // Verify no mutation
    expect(steps).toHaveLength(2);
  });

  it('inserts in middle', () => {
    const newStep = createStep([], 'New Step');
    const result = insertStepAt(steps, newStep, 1);
    
    expect(result).toHaveLength(3);
    expect(result[0]).toBe(steps[0]);
    expect(result[1]).toBe(newStep);
    expect(result[2]).toBe(steps[1]);
  });

  it('inserts at end', () => {
    const newStep = createStep([], 'New Step');
    const result = insertStepAt(steps, newStep, 2);
    
    expect(result).toHaveLength(3);
    expect(result[0]).toBe(steps[0]);
    expect(result[1]).toBe(steps[1]);
    expect(result[2]).toBe(newStep);
  });

  it('handles index out of bounds (appends)', () => {
    const newStep = createStep([], 'New Step');
    const result = insertStepAt(steps, newStep, 5);
    
    expect(result).toHaveLength(3);
    expect(result[2]).toBe(newStep);
  });

  it('treats a negative index like Array.splice (inserts before the last step)', () => {
    const newStep = createStep([], 'New Step');
    const result = insertStepAt(steps, newStep, -1);

    expect(result).toHaveLength(3);
    expect(result[1]).toStrictEqual(newStep);
    expect(result[2]).toBe(steps[1]);
    // Verify no mutation
    expect(steps).toHaveLength(2);
  });
});
describe('stepSeconds', () => {
  it('uses the own time of the step, else the common one', () => {
    expect(stepSeconds({ moveSeconds: 2 }, 1)).toBe(2);
    expect(stepSeconds({}, 1)).toBe(1);
    expect(stepSeconds(undefined, 1)).toBe(1);
  });

  it('ignores a broken value from a copy', () => {
    for (const moveSeconds of [0, -1, 100, NaN, '3' as unknown as number]) expect(stepSeconds({ moveSeconds }, 1)).toBe(1);
  });
});
