import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import type { RealtimeChannel } from '@supabase/supabase-js';
import { fieldAnnouncer, openLive } from './liveChannel';

beforeEach(() => void vi.useFakeTimers());
afterEach(() => void vi.useRealTimers());

describe('who is writing where', () => {
  const start = () => {
    const calls: { at: number; field: string | null }[] = [];
    const me = fieldAnnouncer((field) => calls.push({ at: Date.now(), field }));
    return { me, calls, held: () => calls.at(-1)?.field ?? null };
  };
  const withinLimit = (calls: { at: number }[]) =>
    calls.forEach(({ at }) => expect(calls.filter((c) => c.at >= at && c.at < at + 30_000).length).toBeLessThan(5));

  it('goes from field to field in one call and is free after the last one', () => {
    const { me, calls } = start();
    me.want('goal');
    vi.advanceTimersByTime(400);
    me.want(null);
    me.want('load');
    vi.advanceTimersByTime(3000);
    me.want(null);
    vi.advanceTimersByTime(400);
    expect(calls.map((c) => c.field)).toEqual(['goal', 'load', null]);
  });

  it('shows where I stay, also right after running through many fields', () => {
    const { me, calls, held } = start();
    for (let i = 0; i < 24; i += 1) {
      me.want(`field-${i}`);
      vi.advanceTimersByTime(2000);
      me.want(null);
    }
    me.want('last');
    vi.advanceTimersByTime(3000);
    expect(held()).toBe('last');
    me.want(null);
    vi.advanceTimersByTime(400);
    expect(held()).toBeNull();
    withinLimit(calls);
  });

  it('never makes 5 calls in 30 s and never keeps a field I left, at any pace', () => {
    for (const pace of [200, 1000, 2000, 2600, 4000, 7000, 10_000]) {
      const { me, calls, held } = start();
      for (let i = 0; i < 60; i += 1) {
        me.want(`field-${i}`);
        vi.advanceTimersByTime(pace);
        // The field before may still be held, but no longer than STAY_MS.
        if (pace > 2500) expect([null, `field-${i}`]).toContain(held());
        me.want(null);
      }
      vi.advanceTimersByTime(32_000);
      expect(held()).toBeNull();
      withinLimit(calls);
    }
  });
});

describe('a live channel', () => {
  it('opens again when the server closes it, reads what was missed, and stays closed after close()', async () => {
    const says: ((status: string) => void)[] = [];
    const create = vi.fn(() => ({ subscribe: (say: (status: string) => void) => says.push(say) }) as unknown as RealtimeChannel);
    const client = { removeChannel: vi.fn(async (_channel: RealtimeChannel) => 'ok' as const) };
    const back = vi.fn();
    const live = openLive(client, create, back);
    await vi.advanceTimersByTimeAsync(0);
    says[0]('SUBSCRIBED');
    expect(back).not.toHaveBeenCalled();

    says[0]('CLOSED');
    await vi.advanceTimersByTimeAsync(2100);
    expect(create).toHaveBeenCalledTimes(2);
    says[1]('SUBSCRIBED');
    expect(back).toHaveBeenCalledTimes(1);
    // The library joined again by itself after an error.
    says[1]('CHANNEL_ERROR');
    says[1]('SUBSCRIBED');
    expect(back).toHaveBeenCalledTimes(2);

    live.close();
    says[1]('CLOSED');
    await vi.advanceTimersByTimeAsync(5000);
    expect(create).toHaveBeenCalledTimes(2);
  });

  it('waits until the channel before it has left', async () => {
    let gone = () => {};
    const client = { removeChannel: vi.fn(() => new Promise<'ok'>((resolve) => { gone = () => resolve('ok'); })) };
    const create = vi.fn(() => ({ subscribe: vi.fn() }) as unknown as RealtimeChannel);
    const first = openLive(client, create, vi.fn());
    await vi.advanceTimersByTimeAsync(0);
    first.close();
    openLive(client, create, vi.fn());
    await vi.advanceTimersByTimeAsync(1000);
    expect(create).toHaveBeenCalledTimes(1);
    gone();
    await vi.advanceTimersByTimeAsync(0);
    expect(create).toHaveBeenCalledTimes(2);
  });
});
