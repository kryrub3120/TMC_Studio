/**
 * Netlify Function: export the signed-in user's account data as JSON.
 * What is exported: _accountExport.ts. Called from the account pages of
 * Rondopedia, Throwinpedia, the store and TMC Studio.
 */

import type { Handler } from '@netlify/functions';
import { createClient } from '@supabase/supabase-js';
import { AuthError, verifyAuth } from './_auth';
import { getCorsHeaders, handlePreflight } from './_cors';
import { checkRateLimit } from './_rateLimit';
import { buildAccountExport, serializeAccountExport, type ExportReader } from './_accountExport';

function supabaseReader(url: string, serviceKey: string): ExportReader {
  const client = createClient(url, serviceKey);
  return {
    async readAll({ table, select, eq: [column, value], order, pageSize = 500 }) {
      const rows: unknown[] = [];
      for (let from = 0; ; from += pageSize) {
        const { data, error } = await client
          .from(table)
          .select(select)
          .eq(column, value)
          .order(order)
          .range(from, from + pageSize - 1);
        if (error || !data) throw new Error(`Could not read ${table}`);
        rows.push(...data);
        if (data.length < pageSize) return rows;
      }
    },
    async profile(userId) {
      const { data, error } = await client.from('profiles').select('*').eq('id', userId).single();
      if (error) throw new Error('Could not read profile');
      return data;
    },
    async appMetadata(userId) {
      const { data, error } = await client.auth.admin.getUserById(userId);
      if (error || !data.user) throw new Error('Could not read account');
      return data.user.app_metadata;
    },
  };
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
  if (!process.env.SUPABASE_URL || !process.env.SUPABASE_SERVICE_ROLE_KEY) return fail(500, 'Account export is not configured');

  try {
    const { id, email } = await verifyAuth(event.headers.authorization);
    if (!checkRateLimit(`account-export:${id}`, { maxRequests: 5, windowMs: 60_000 }).allowed) {
      return fail(429, 'Too many requests');
    }
    const reader = supabaseReader(process.env.SUPABASE_URL, process.env.SUPABASE_SERVICE_ROLE_KEY);
    const data = await buildAccountExport(reader, { id, email });

    return {
      statusCode: 200,
      headers: { ...headers, 'Content-Disposition': 'attachment; filename="tmc-account-data.json"' },
      body: serializeAccountExport(data).toString('utf8'),
    };
  } catch (error) {
    if (error instanceof AuthError) return fail(error.statusCode, error.message);
    console.error('Account export failed:', error instanceof Error ? error.message : error);
    return fail(500, 'Account export failed');
  }
};
