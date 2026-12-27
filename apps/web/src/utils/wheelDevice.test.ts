import { describe, expect, it } from 'vitest';
import { createWheelDeviceReader, type WheelSample } from './wheelDevice';

const sample = (over: Partial<WheelSample>): WheelSample => ({
  deltaX: 0, deltaY: 0, deltaMode: 0, wheelDeltaY: 0, timeStamp: 1000, ...over,
});
const read = (over: Partial<WheelSample>) => createWheelDeviceReader()(sample(over));

describe('createWheelDeviceReader', () => {
  it('knows a mouse wheel', () => {
    expect(read({ deltaY: 100, wheelDeltaY: -120 })).toBe('mouse'); // Chrome on Windows
    expect(read({ deltaY: -4.000244, wheelDeltaY: 120 })).toBe('mouse'); // Chrome on a Mac
    expect(read({ deltaY: 3, deltaMode: 1 })).toBe('mouse'); // Firefox, in lines
  });

  it('knows two fingers on a trackpad', () => {
    expect(read({ deltaY: 8, wheelDeltaY: -24 })).toBe('trackpad');
    expect(read({ deltaY: -40, wheelDeltaY: 120 })).toBe('trackpad'); // a chance 120
    expect(read({ deltaX: 12, deltaY: 1, wheelDeltaY: -3 })).toBe('trackpad');
    expect(read({ deltaY: 2 })).toBe('trackpad'); // no wheelDelta at all
  });

  it('keeps the answer for the gesture and asks again after a pause', () => {
    const reader = createWheelDeviceReader();
    expect(reader(sample({ deltaY: 8, wheelDeltaY: -24, timeStamp: 0 }))).toBe('trackpad');
    expect(reader(sample({ deltaY: 100, wheelDeltaY: -120, timeStamp: 16 }))).toBe('trackpad');
    expect(reader(sample({ deltaY: 100, wheelDeltaY: -120, timeStamp: 600 }))).toBe('mouse');
    expect(reader(sample({ deltaX: 5, deltaY: 5, timeStamp: 616 }))).toBe('trackpad');
  });
});
