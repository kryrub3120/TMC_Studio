/**
 * Keys of TMC Admin's outside services. Netlify functions may carry only 4 KB of variables, so new
 * keys live in Supabase Vault (encrypted), under `panel_<name in lower case>`, and are read with the
 * service role. A new key needs no migration: add it in the Vault and read it here by its name.
 *
 * A Netlify variable of the same name wins (local work, keys already there). The Vault is read only
 * where PANEL_VAULT is "on" (set for production only), so deploy previews get no live keys.
 */
import type { SupabaseClient } from '@supabase/supabase-js';

export async function panelSecret(
  db: SupabaseClient,
  name: string,
  env: Record<string, string | undefined> = process.env,
): Promise<string | undefined> {
  if (env[name]) return env[name];
  if (env.PANEL_VAULT !== 'on') return undefined;
  const { data, error } = await db.rpc('panel_secret', { p_name: `panel_${name.toLowerCase()}` });
  if (error) {
    // The code only, never anything that could quote the key.
    console.error(`panel-secret: ${name}: ${error.code}`);
    return undefined;
  }
  return (typeof data === 'string' && data.trim()) || undefined;
}
