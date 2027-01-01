/** Live channels that come back by themselves, and "who is writing where" within Supabase's limit. */
import type { RealtimeChannel, SupabaseClient } from '@supabase/supabase-js';

/** Supabase closes a channel after 5 presence calls of one client in 30 s; one stays in reserve. */
const CALLS = 4;
const WINDOW_MS = 31_000;
/** Leaving one field and entering the next is one call, not two. */
const SETTLE_MS = 300;
/** After the first call, a field counts once I stay in it: passing through costs nothing. */
const STAY_MS = 2_500;
const REOPEN_MS = 2_000;

/**
 * Tells the others which field I am in. Moving on is one call, made when I stay in
 * the new field; until then the old one is taken for at most `STAY_MS`. The last call
 * of the window is kept for leaving, so a field never stays taken after I left it.
 */
export function fieldAnnouncer(send: (field: string | null) => void) {
  let wanted: string | null = null;
  let sent: string | null = null;
  let since = 0;
  let left = 0;
  let calls: number[] = [];
  let timer: ReturnType<typeof setTimeout> | undefined;
  const say = (field: string | null) => {
    sent = field;
    calls.push(Date.now());
    send(field);
  };
  /** When at most `max` calls are left in the window. */
  const free = (max: number) => calls.length > max ? calls[calls.length - max - 1] + WINDOW_MS : 0;
  const run = () => {
    clearTimeout(timer);
    const now = Date.now();
    calls = calls.filter((at) => now - at < WINDOW_MS);
    if (wanted === sent) return;
    const enter = wanted ? Math.max(since + (calls.length ? STAY_MS : SETTLE_MS), free(CALLS - 2)) : Infinity;
    const leave = sent ? Math.max(left + (wanted ? STAY_MS : SETTLE_MS), free(CALLS - 1)) : Infinity;
    if (enter <= now) say(wanted);
    else if (leave <= now) {
      say(null);
      run();
    } else timer = setTimeout(run, Math.min(enter, leave) - now);
  };
  return {
    want(field: string | null) {
      if (field === wanted) return;
      if (wanted === sent) left = Date.now();
      wanted = field;
      since = Date.now();
      run();
    },
    /** A new connection knows nothing about me yet. */
    forget() {
      sent = null;
      run();
    },
    stop: () => clearTimeout(timer),
  };
}

/** While a channel is leaving, the library hands out the same one again, so the next one waits. */
let leaving: Promise<unknown> = Promise.resolve();
const remove = (client: Pick<SupabaseClient, 'removeChannel'>, channel: RealtimeChannel) => {
  const gone = Promise.resolve(client.removeChannel(channel)).catch(() => undefined);
  leaving = Promise.all([leaving, gone]);
};

/**
 * Keeps a channel open until the returned `close`. The library joins again after an
 * error, but not when the server closes the channel. What was announced while it was
 * away is lost, so `onBack` reads everything again.
 */
export function openLive(
  client: Pick<SupabaseClient, 'removeChannel'>,
  create: () => RealtimeChannel,
  onBack: () => void,
) {
  let channel: RealtimeChannel | undefined;
  let done = false;
  let joined = false;
  let timer: ReturnType<typeof setTimeout> | undefined;
  const open = async () => {
    await leaving;
    if (done) return;
    const mine = create();
    channel = mine;
    mine.subscribe((status) => {
      if (done || channel !== mine) return;
      if (status === 'SUBSCRIBED') {
        if (joined) onBack();
        joined = true;
      } else if (status === 'CLOSED') {
        clearTimeout(timer);
        timer = setTimeout(() => {
          remove(client, mine);
          void open();
        }, REOPEN_MS);
      }
    });
  };
  void open();
  return {
    current: () => channel,
    close() {
      done = true;
      clearTimeout(timer);
      if (channel) remove(client, channel);
    },
  };
}
