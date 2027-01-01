import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import type { RealtimeChannel } from '@supabase/supabase-js';
import { fieldAnnouncer, openLive } from './liveChannel';

beforeEach(() => void vi.useFakeTimers());
afterEach(() => void vi.useRealTimers());

describe('who is writing where', () => {
  it('goes from field to field in one call and is free after the last one', () => {
    const sent: (string | null)[] = [];
    const me = fieldAnnouncer((field) => sent.push(field));
    me.want('goal');
    vi.advanceTimersByTime(400);
    me.want(null);
    me.want('load');
    vi.advanceTimersByTime(400);
    me.want(null);
    vi.advanceTimersByTime(400);
    expect(sent).toEqual(['goal', 'load', null]);
  });

  it('never makes 5 calls in 30 s, never keeps a field I left, and ends where I am', () => {
    const at: number[] = [];
    let held: string | null = null;
    const me = fieldAnnouncer((field) => {
      at.push(Date.now());
      held = field;
    });
    for (let i = 0; i < 60; i += 1) {
      me.want(`field-${i}`);
      vi.advanceTimersByTime(2000);
      expect([null, `field-${i}`]).toContain(held);
      me.want(null);
    }
    me.want('last');
    vi.advanceTimersByTime(32_000);
    expect(held).toBe('last');
    at.forEach((from) => expect(at.filter((time) => time >= from && time < from + 30_000).length).toBeLessThan(5));
    me.want(null);
    vi.advanceTimersByTime(400);
    expect(held).toBeNull();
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
