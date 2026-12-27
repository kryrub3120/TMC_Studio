/** Scheduled every night (netlify.toml); not a public address. */
import type { Handler } from '@netlify/functions';
import { createClient } from '@supabase/supabase-js';
import { refreshStats } from './_stats';

export const handler: Handler = async () => {
  const { SUPABASE_URL: url, SUPABASE_SERVICE_ROLE_KEY: key } = process.env;
  if (!url || !key) return { statusCode: 500 };
  const results = await refreshStats(createClient(url, key, { auth: { persistSession: false, autoRefreshToken: false } }));
  return { statusCode: Object.values(results).includes('failed') ? 500 : 200 };
};
