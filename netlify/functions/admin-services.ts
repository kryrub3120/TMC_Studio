/** TMC Admin: "Check now" on the Services screen. Owner only; the panel reads results with admin_services(). */
import type { Handler, HandlerEvent } from '@netlify/functions';
import { requireOwner } from './_adminAuth';
import { runChecks } from './_serviceChecks';

export const handler: Handler = async (event: HandlerEvent) => {
  const request = await requireOwner('admin-services', event);
  if (!('reply' in request)) return request;
  try {
    await runChecks();
    return request.reply(200, { ok: true });
  } catch (error) {
    console.error('admin-services failed:', error instanceof Error ? error.message : 'unknown');
    return request.reply(500, { code: 'unavailable' });
  }
};
