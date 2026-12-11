import type { Handler } from '@netlify/functions';
import { createClient } from '@supabase/supabase-js';
import { AuthError, verifyAuth } from './_auth';
import { getCorsHeaders, handlePreflight } from './_cors';
import { checkRateLimit } from './_rateLimit';

type Page = { data: unknown[] | null; error: unknown };
async function readAll(readPage: (from: number, to: number) => PromiseLike<Page>) {
  const records: unknown[] = [];
  for (let from = 0; ; from += 500) {
    const { data, error } = await readPage(from, from + 499);
    if (error || !data) throw new Error('Could not read account data');
    records.push(...data);
    if (data.length < 500) return records;
  }
}

export const handler: Handler = async (event) => {
  const origin = typeof event.headers.origin === 'string' ? event.headers.origin : undefined;
  const cors = getCorsHeaders(origin);
  if (!cors) return { statusCode: 403, body: JSON.stringify({ error: 'Origin not allowed' }) };
  const preflight = handlePreflight(event);
  if (preflight) return preflight;
  const headers = { ...cors.headers, 'Cache-Control': 'no-store' };
  const fail = (statusCode: number, error: string) => ({ statusCode, headers, body: JSON.stringify({ error }) });
  if (event.httpMethod !== 'POST') return fail(405, 'Method not allowed');

  try {
    const { id, email } = await verifyAuth(event.headers.authorization);
    if (!checkRateLimit(`account-export:${id}`, { maxRequests: 5, windowMs: 60_000 }).allowed) {
      return fail(429, 'Too many requests');
    }
    const client = createClient(process.env.SUPABASE_URL!, process.env.SUPABASE_SERVICE_ROLE_KEY!);
    const [profile, saved_drills, training_plans, training_plan_items, entitlements, subscribers] = await Promise.all([
      client.from('profiles').select('*').eq('id', id).single(),
      readAll((from, to) => client.from('saved_drills').select('*').eq('user_id', id).order('drill_id').range(from, to)),
      readAll((from, to) => client.from('training_plans').select('*').eq('user_id', id).order('id').range(from, to)),
      readAll((from, to) => client.from('training_plan_items').select('*,training_plans!inner(user_id)')
        .eq('training_plans.user_id', id).order('id').range(from, to)),
      readAll((from, to) => client.from('entitlements').select('*').eq('user_id', id).order('id').range(from, to)),
      email ? readAll((from, to) => client.from('subscribers')
        .select('id,email,list,locale,source_site,consent_version,consent_at,confirmed_at,unsubscribed_at')
        .eq('email', email.toLowerCase()).order('id').range(from, to)) : [],
    ]);
    if (profile.error) throw new Error('Could not read profile');

    return {
      statusCode: 200,
      headers: { ...headers, 'Content-Disposition': 'attachment; filename="tmc-account-data.json"' },
      body: JSON.stringify({ profile: profile.data, saved_drills, training_plans, training_plan_items, entitlements, subscribers }, null, 2),
    };
  } catch (error) {
    if (error instanceof AuthError) return fail(error.statusCode, error.message);
    return fail(500, 'Account export failed');
  }
};
