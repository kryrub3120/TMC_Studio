-- Keys of TMC Admin's outside services, kept in Supabase Vault (encrypted) because Netlify functions
-- may carry only 4 KB of variables. Only the server (service_role) may read them, and only secrets
-- whose name starts with "panel_", so nothing else in the Vault is reachable through this function.
-- No auth.uid() check: no signed-in user may call it at all.

CREATE EXTENSION IF NOT EXISTS supabase_vault WITH SCHEMA vault;

CREATE FUNCTION public.panel_secret(p_name TEXT)
RETURNS TEXT
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = ''
AS $$
  SELECT s.decrypted_secret
  FROM vault.decrypted_secrets s
  WHERE s.name = p_name AND p_name ~ '^panel_[a-z0-9_]+$';
$$;
REVOKE ALL ON FUNCTION public.panel_secret(TEXT) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.panel_secret(TEXT) TO service_role;
