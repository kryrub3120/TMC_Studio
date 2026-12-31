import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { buildGifTimeline } from '../gifTimeline';
import { exportGIF } from '../exportUtils';

const gifMocks = vi.hoisted(() => {
  const writeFrame = vi.fn();
  const finish = vi.fn();
  const bytes = vi.fn(() => new Uint8Array([0x47, 0x49, 0x46]));
  const encoder = vi.fn(() => ({ writeFrame, finish, bytes }));
  const quantize = vi.fn(() => [[0, 0, 0], [255, 255, 255]]);
  const applyPalette = vi.fn(() => new Uint8Array([0]));
  return { writeFrame, finish, bytes, encoder, quantize, applyPalette };
});

vi.mock('gifenc', () => ({
  GIFEncoder: gifMocks.encoder,
  quantize: gifMocks.quantize,
  applyPalette: gifMocks.applyPalette,
}));

describe('buildGifTimeline', () => {
  it('matches transition and hold durations for 3 steps at 0.8 s', () => {
    const frames = buildGifTimeline(3, 0.8);
    const totalDelay = frames.reduce((sum, frame) => sum + frame.delayMs, 0);
    const expected = 2 * 800 + 3 * 600;
    expect(Math.abs(totalDelay - expected)).toBeLessThanOrEqual(50);
  });

  it('includes eased intermediate frames between 0 and 1', () => {
    const frames = buildGifTimeline(2, 0.8);
    const intermediate = frames.filter(
      (frame) => frame.stepIndex === 0 && frame.progress > 0 && frame.progress < 1
    );
    expect(intermediate.length).toBeGreaterThan(0);
    for (const frame of frames) {
      expect(frame.delayMs % 10).toBe(0);
      expect(frame.delayMs).toBeGreaterThan(0);
    }
  });

  it('keeps a 60-step timeline within the 150 frame limit and ends on the last step', () => {
    const frames = buildGifTimeline(60, 0.8);
    expect(frames.length).toBeLessThanOrEqual(150);
    const last = frames[frames.length - 1];
    expect(last).toEqual({ stepIndex: 59, progress: 0, delayMs: 600 });
  });
});

describe('exportGIF', () => {
  beforeEach(() => {
    gifMocks.writeFrame.mockClear();
    gifMocks.finish.mockClear();
    gifMocks.bytes.mockClear();
    gifMocks.encoder.mockClear();
    gifMocks.quantize.mockClear();
    gifMocks.applyPalette.mockClear();

    const context = {
      drawImage: vi.fn(),
      getImageData: vi.fn(() => ({ data: new Uint8ClampedArray(16) })),
    };
    const canvas = { width: 0, height: 0, getContext: vi.fn(() => context) };
    const anchor = { download: '', href: '', click: vi.fn() };

    vi.stubGlobal('document', {
      createElement: vi.fn((tag: string) => (tag === 'canvas' ? canvas : anchor)),
    });
    vi.stubGlobal(
      'Image',
      class {
        width = 2;
        height = 2;
        onload: (() => void) | null = null;
        onerror: (() => void) | null = null;
        set src(_value: string) {
          queueMicrotask(() => this.onload?.());
        }
      }
    );
    vi.stubGlobal('URL', {
      createObjectURL: vi.fn(() => 'blob:mock'),
      revokeObjectURL: vi.fn(),
    });
  });

  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it('passes delays to writeFrame in milliseconds and uses one palette', async () => {
    const timeline = [
      { stepIndex: 0, progress: 0, delayMs: 600 },
      { stepIndex: 0, progress: 0.5, delayMs: 80 },
      { stepIndex: 1, progress: 0, delayMs: 600 },
    ];
    const showFrame = vi.fn();

    await exportGIF(
      async () => 'data:image/png;base64,AAAA',
      timeline,
      showFrame,
      { filename: 'test' }
    );

    // First the stills of both steps for the palette, then every frame.
    expect(showFrame.mock.calls).toEqual([[0, 0], [1, 0], [0, 0], [0, 0.5], [1, 0]]);
    expect(gifMocks.writeFrame).toHaveBeenCalledTimes(3);
    const delays = gifMocks.writeFrame.mock.calls.map((call: unknown[]) => {
      const options = call[3] as { delay?: number };
      return options.delay;
    });
    expect(delays).toEqual([600, 80, 600]);
    expect(gifMocks.quantize).toHaveBeenCalledTimes(1);
    const [pixels] = gifMocks.quantize.mock.calls[0] as unknown as [Uint8ClampedArray];
    expect(pixels.length).toBe(2 * 16); // Pixels of both steps, not only the first.
    expect(gifMocks.finish).toHaveBeenCalledTimes(1);
  });
});

describe('buildGifTimeline with a time for every move', () => {
  const moveMs = (frames: ReturnType<typeof buildGifTimeline>, stepIndex: number) =>
    frames.filter((f) => f.stepIndex === stepIndex && f.progress > 0).reduce((sum, f) => sum + f.delayMs, 0);

  it('gives each move its own length', () => {
    const frames = buildGifTimeline(3, [0.5, 2]);
    expect(moveMs(frames, 0)).toBeCloseTo(480, -2);
    expect(moveMs(frames, 1)).toBeCloseTo(1920, -2);
  });

  it('is the same as one common time when all are equal', () => {
    expect(buildGifTimeline(4, [1.2, 1.2, 1.2])).toEqual(buildGifTimeline(4, 1.2));
  });
});
