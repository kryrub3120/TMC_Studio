import { describe, expect, it } from 'vitest';
import { movePlanItem, newItem, assignZone, zones } from './training-plan';
import type { LibraryDrill } from './types';
import { type PlanItem } from './training-plan';

const testItems: PlanItem[] = [
  { id: '1', drill_id: null, minutes: null, custom_title: 'Item 1', notes: null },
  { id: '2', drill_id: null, minutes: null, custom_title: 'Item 2', notes: null },
  { id: '3', drill_id: null, minutes: null, custom_title: 'Item 3', notes: null },
  { id: '4', drill_id: null, minutes: null, custom_title: 'Item 4', notes: null },
];

describe('movePlanItem', () => {
  it('should return same array when moving to same position', () => {
    expect(movePlanItem(testItems, 1, 1)).toBe(testItems);
  });

  it('should move item down', () => {
    const result = movePlanItem(testItems, 1, 2);
    expect(result[2].id).toBe('2');
    expect(result).not.toBe(testItems);
  });

  it('should move item up', () => {
    const result = movePlanItem(testItems, 2, 1);
    expect(result[1].id).toBe('3');
    expect(result).not.toBe(testItems);
  });

  it('should move item to first position', () => {
    const result = movePlanItem(testItems, 2, 0);
    expect(result[0].id).toBe('3');
    expect(result).not.toBe(testItems);
  });

  it('should move item to last position', () => {
    const result = movePlanItem(testItems, 1, testItems.length - 1);
    expect(result[testItems.length - 1].id).toBe('2');
    expect(result).not.toBe(testItems);
  });

  it('should return same array when from index is out of bounds', () => {
    expect(movePlanItem(testItems, -1, 1)).toBe(testItems);
    expect(movePlanItem(testItems, testItems.length, 1)).toBe(testItems);
  });

  it('should return same array when to index is out of bounds', () => {
    expect(movePlanItem(testItems, 1, -1)).toBe(testItems);
    expect(movePlanItem(testItems, 1, testItems.length)).toBe(testItems);
  });
});

describe('newItem', () => {
  const drill: LibraryDrill = { id: 'drill1', title: 'Test Drill 🎉', } as LibraryDrill;

  it('should create item with drill', () => {
    const item = newItem(drill);
    expect(item.drill_id).toBe('drill1');
    expect(item.minutes).toBe(10);
    expect(item.custom_title).toBe('Test Drill 🎉');
  });

  it('should create item without drill', () => {
    const item = newItem(null);
    expect(item.drill_id).toBeNull();
    expect(item.minutes).toBe(10);
    expect(item.custom_title).toBeNull();
  });

  it('should truncate long titles to 120 characters without splitting an emoji', () => {
    const longTitle = 'a'.repeat(119) + '🎉🎉';
    const drill: LibraryDrill = { id: 'drill1', title: longTitle } as LibraryDrill;
    const item = newItem(drill);
    expect(Array.from(item.custom_title ?? '')).toHaveLength(120);
    expect(item.custom_title).toBe('a'.repeat(119) + '🎉');
  });

  it('should generate unique IDs', () => {
    const item1 = newItem(null);
    const item2 = newItem(null);
    expect(item1.id).not.toBe(item2.id);
  });
});

describe('assignZone', () => {
  const testZoneItems: PlanItem[] = [
    { id: '1', drill_id: null, minutes: null, custom_title: 'Item 1', notes: null, zone: 'high' },
    { id: '2', drill_id: null, minutes: null, custom_title: 'Item 2', notes: null, zone: 'middle' },
  ];

  it('should assign new zone and sort by predefined order', () => {
    const itemToAdd: PlanItem = { id: '3', drill_id: null, minutes: null, custom_title: 'Item 3', notes: null };
    const result = assignZone(testZoneItems, 'low', itemToAdd);
    expect(result.length).toBe(3);
    expect(result.map(i => i.zone)).toEqual(['low', 'middle', 'high']);
  });

  it('should handle zones not in predefined list', () => {
    const itemToAdd: PlanItem = { id: '3', drill_id: null, minutes: null, custom_title: 'Item 3', notes: null };
    const result = assignZone(testZoneItems, 'unknown_zone', itemToAdd);
    expect(result.length).toBe(3);
    expect(result.map(i => i.zone)).toEqual(['unknown_zone', 'middle', 'high']);
  });
});
