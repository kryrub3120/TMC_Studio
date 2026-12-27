import { afterEach, describe, expect, it, vi } from 'vitest';
import { canSaveToPhotos } from './exportVideo';

const film = new File([], 'a.mp4', { type: 'video/mp4' });
function device(userAgent: string, touches: number) {
  vi.stubGlobal('navigator', { userAgent, maxTouchPoints: touches, canShare: () => true });
  vi.stubGlobal('matchMedia', () => ({ matches: true }));
}

describe('saving a film to the gallery', () => {
  afterEach(() => vi.unstubAllGlobals());

  it('uses the share sheet on an iPhone and on an iPad that calls itself a Mac', () => {
    device('Mozilla/5.0 (iPhone; CPU iPhone OS 26_0 like Mac OS X)', 5);
    expect(canSaveToPhotos(film)).toBe(true);
    device('Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7)', 5);
    expect(canSaveToPhotos(film)).toBe(true);
  });

  it('downloads on an Android phone or tablet, whose sheet has no "save video"', () => {
    device('Mozilla/5.0 (Linux; Android 16; SM-X710)', 5);
    expect(canSaveToPhotos(film)).toBe(false);
  });
});
