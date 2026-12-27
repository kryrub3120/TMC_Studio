/** Scheduled every night (netlify.toml); not a public address. */
import type { Handler } from '@netlify/functions';
import { createClient } from '@supabase/supabase-js';
import { refreshSends } from './_buffer';
import { panelSecret } from './_panelSecrets';
import { refreshStats } from './_stats';

export const handler: Handler = async () => {
  const { SUPABASE_URL: url, SUPABASE_SERVICE_ROLE_KEY: key } = process.env;
  if (!url || !key) return { statusCode: 500 };
  const db = createClient(url, key, { auth: { persistSession: false, autoRefreshToken: false } });
  const results = await refreshStats(db);
  const buffer = await panelSecret(db, 'BUFFER_API_KEY');
  const posts = buffer ? await refreshSends(buffer, db) : true;
  return { statusCode: !posts || Object.values(results).includes('failed') ? 500 : 200 };
};
