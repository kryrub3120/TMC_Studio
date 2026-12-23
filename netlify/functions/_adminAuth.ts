/**
 * Shared gate for the TMC Admin functions. The owner is verified in Postgres with the caller's own
 * token (admin_people_by_customer raises 42501 for anyone else, including a session without the code
 * from the phone). Only after that may a function use the service role or a Stripe key.
 */
import type { HandlerEvent } from '@netlify/functions';
import { createClient, type SupabaseClient } from '@supabase/supabase-js';
import { getCorsHeaders, handlePreflight } from './_cors';
import { checkRateLimit } from './_rateLimit';

export interface OwnerRequest {
  /** Runs database functions as the signed-in owner. */
  user: SupabaseClient;
  service: SupabaseClient;
  reply: (statusCode: number, body: object) => { statusCode: number; headers: Record<string, string>; body: string };
}

type Response = { statusCode: number; headers?: Record<string, string>; body: string };

export async function requireOwner(name: string, event: HandlerEvent): Promise<OwnerRequest | Response> {
  const cors = getCorsHeaders(event.headers.origin);
  if (!cors) return { statusCode: 403, body: JSON.stringify({ code: 'origin' }) };
  const preflight = handlePreflight(event);
  if (preflight) return preflight;
  const reply: OwnerRequest['reply'] = (statusCode, body) => ({ statusCode, ...cors, body: JSON.stringify(body) });
  if (event.httpMethod !== 'POST') return reply(405, { code: 'method' });

  const ip = event.headers['x-nf-client-connection-ip'] ?? 'unknown';
  if (!checkRateLimit(`${name}:${ip}`, { maxRequests: 30, windowMs: 60_000 }).allowed) {
    return reply(429, { code: 'rate-limited' });
  }
  const { SUPABASE_URL: url, SUPABASE_ANON_KEY: anonKey, SUPABASE_SERVICE_ROLE_KEY: serviceKey } = process.env;
  if (!url || !anonKey || !serviceKey) {
    console.error(`${name}: missing Supabase configuration`);
    return reply(500, { code: 'unavailable' });
  }
  const authorization = event.headers.authorization;
  if (!authorization?.startsWith('Bearer ')) return reply(401, { code: 'session-expired' });

  const auth = { persistSession: false, autoRefreshToken: false };
  const user = createClient(url, anonKey, { auth, global: { headers: { Authorization: authorization } } });
  const { error } = await user.rpc('admin_people_by_customer', { p_customer_ids: [] });
  if (error) {
    if (error.code === '42501') return reply(403, { code: 'no-access' });
    if (error.code?.startsWith('PGRST3')) return reply(401, { code: 'session-expired' });
    console.error(`${name}: access check failed: ${error.code}`);
    return reply(500, { code: 'unavailable' });
  }
  return { user, service: createClient(url, serviceKey, { auth }), reply };
}
