/** Live channels that come back by themselves, and "who is writing where" within Supabase's limit. */
import type { RealtimeChannel, SupabaseClient } from '@supabase/supabase-js';

/** Supabase closes a channel after 5 presence calls of one client in 30 s; one stays in reserve. */
const CALLS = 4;
const WINDOW_MS = 31_000;
/** Leaving one field and entering the next is one call, not two. */
const SETTLE_MS = 300;
const REOPEN_MS = 2_000;

/**
 * Tells the others which field I am in. The last call of the window is kept for
 * leaving, so a field never stays taken after I left it; with many fields in a
 * short time the later ones are simply not announced until calls are free again.
 */
export function fieldAnnouncer(send: (field: string | null) => void) {
  let wanted: string | null = null;
  let sent: string | null = null;
  let calls: number[] = [];
  let timer: ReturnType<typeof setTimeout> | undefined;
  const say = (field: string | null) => {
    sent = field;
    calls.push(Date.now());
    send(field);
  };
  const run = () => {
    clearTimeout(timer);
    calls = calls.filter((at) => Date.now() - at < WINDOW_MS);
    if (wanted === sent) return;
    if (wanted && calls.length <= CALLS - 2) say(wanted);
    else if (sent && calls.length < CALLS) say(null);
    if (wanted === sent) return;
    const free = calls.length - (wanted ? CALLS - 2 : CALLS - 1);
    timer = setTimeout(run, Math.max(0, calls[free - 1] + WINDOW_MS - Date.now()));
  };
  return {
    want(field: string | null) {
      wanted = field;
      clearTimeout(timer);
      timer = setTimeout(run, SETTLE_MS);
    },
    /** A new connection knows nothing about me yet. */
    forget() {
      sent = null;
      if (wanted) this.want(wanted);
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
