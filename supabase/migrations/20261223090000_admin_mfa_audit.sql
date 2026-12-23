-- TMC Admin: second sign-in step (TOTP) and an append-only change log.
--
-- The code is required only once the OWNER has a verified factor (or for any
-- account that has its own). Deploying this file alone changes nothing, so the
-- owner cannot be locked out before turning the code on in the panel.
--
-- Recovery if every code device is lost: an operator removes the factor in
-- Supabase (Authentication -> Users); the requirement then turns off.

-- ---------------------------------------------------------------------
-- 1. Second step
-- ---------------------------------------------------------------------

CREATE FUNCTION public.admin_has_factor()
RETURNS BOOLEAN
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = ''
AS $$
  SELECT EXISTS (
    SELECT 1 FROM auth.mfa_factors f
    WHERE f.user_id = auth.uid() AND f.status = 'verified'
  );
$$;

CREATE FUNCTION public.admin_mfa_ok()
RETURNS BOOLEAN
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = ''
AS $$
  SELECT coalesce(auth.jwt() ->> 'aal', '') = 'aal2'
    OR (NOT public.admin_has_factor() AND NOT EXISTS (
      SELECT 1 FROM auth.mfa_factors f
      JOIN public.admin_owners o ON o.user_id = f.user_id
      WHERE f.status = 'verified'
    ));
$$;

-- Identity only, without the second step. Used to tell a member "enter the code".
CREATE FUNCTION public.admin_is_member()
RETURNS BOOLEAN
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = ''
AS $$
  SELECT auth.uid() IS NOT NULL AND (
    EXISTS (
      SELECT 1
      FROM public.admin_owners o
      JOIN auth.users u ON u.id = o.user_id
      WHERE o.user_id = auth.uid()
        AND u.email_confirmed_at IS NOT NULL AND u.deleted_at IS NULL
        AND NOT u.is_anonymous AND (u.banned_until IS NULL OR u.banned_until <= now())
    ) OR EXISTS (
      SELECT 1 FROM public.admin_library_roles r
      WHERE r.user_id = auth.uid() AND r.role IN ('editor', 'publisher') AND r.revoked_at IS NULL
    )
  );
$$;

-- Every admin RPC asks one of these three, so the second step covers them all.
CREATE OR REPLACE FUNCTION public.admin_is_owner()
RETURNS BOOLEAN
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = ''
AS $$
  SELECT auth.uid() IS NOT NULL AND public.admin_mfa_ok() AND EXISTS (
    SELECT 1
    FROM public.admin_owners o
    JOIN auth.users u ON u.id = o.user_id
    WHERE o.user_id = auth.uid()
      AND u.email_confirmed_at IS NOT NULL AND u.deleted_at IS NULL
      AND NOT u.is_anonymous AND (u.banned_until IS NULL OR u.banned_until <= now())
  );
$$;

CREATE OR REPLACE FUNCTION public.admin_has_any_role()
RETURNS BOOLEAN
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = ''
AS $$
  SELECT auth.uid() IS NOT NULL AND public.admin_mfa_ok() AND EXISTS (
    SELECT 1
    FROM public.admin_library_roles r
    WHERE r.user_id = auth.uid()
      AND r.role IN ('editor', 'publisher')
      AND r.revoked_at IS NULL
  );
$$;

CREATE OR REPLACE FUNCTION public.admin_has_role(p_kind TEXT)
RETURNS BOOLEAN
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = ''
AS $$
  SELECT auth.uid() IS NOT NULL
    AND public.admin_mfa_ok()
    AND coalesce(p_kind, '') IN ('rondo', 'throwin', 'defence')
    AND EXISTS (
      SELECT 1
      FROM public.admin_library_roles r
      WHERE r.user_id = auth.uid()
        AND r.library = p_kind
        AND r.role IN ('editor', 'publisher')
        AND r.revoked_at IS NULL
    );
$$;

-- { owner, kinds, mfa? }. mfa = 'verify' (enter the code) or 'enroll' (turn it on first).
CREATE OR REPLACE FUNCTION public.admin_access()
RETURNS JSONB
LANGUAGE plpgsql
STABLE
SECURITY DEFINER
SET search_path = ''
AS $$
DECLARE
  v_user_id UUID := auth.uid();
  v_owner BOOLEAN;
  v_kinds JSONB;
BEGIN
  IF v_user_id IS NULL THEN
    RAISE EXCEPTION 'admin_access_denied' USING ERRCODE = '42501';
  END IF;

  IF public.admin_is_member() AND NOT public.admin_mfa_ok() THEN
    RETURN jsonb_build_object('owner', false, 'kinds', '[]'::jsonb,
      'mfa', CASE WHEN public.admin_has_factor() THEN 'verify' ELSE 'enroll' END);
  END IF;

  v_owner := public.admin_is_owner();

  IF v_owner THEN
    v_kinds := '["rondo","throwin","defence"]'::jsonb;
  ELSE
    SELECT coalesce(jsonb_agg(k.library ORDER BY k.library), '[]'::jsonb)
    INTO v_kinds
    FROM (
      SELECT DISTINCT r.library
      FROM public.admin_library_roles r
      WHERE r.user_id = v_user_id
        AND r.role IN ('editor', 'publisher')
        AND r.revoked_at IS NULL
    ) AS k;
  END IF;

  RETURN jsonb_build_object('owner', v_owner, 'kinds', v_kinds);
END;
$$;

-- ---------------------------------------------------------------------
-- 2. Change log: append only, written in the same transaction as the change
-- ---------------------------------------------------------------------

-- No foreign key on actor_id: the log outlives deleted accounts and is never updated.
CREATE TABLE public.admin_audit_log (
  id        BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  at        TIMESTAMPTZ NOT NULL DEFAULT now(),
  actor_id  UUID,
  action    TEXT NOT NULL CHECK (char_length(action) BETWEEN 1 AND 64),
  target    TEXT CHECK (char_length(target) <= 200),
  reason    TEXT CHECK (char_length(reason) <= 1000),
  details   JSONB NOT NULL DEFAULT '{}'::jsonb CHECK (jsonb_typeof(details) = 'object')
);
ALTER TABLE public.admin_audit_log ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON TABLE public.admin_audit_log FROM PUBLIC, anon, authenticated, service_role;
GRANT SELECT ON TABLE public.admin_audit_log TO service_role;

CREATE FUNCTION public.admin_audit_log_guard()
RETURNS TRIGGER
LANGUAGE plpgsql
SET search_path = ''
AS $$
BEGIN
  RAISE EXCEPTION 'audit_log_is_append_only' USING ERRCODE = '42501';
END;
$$;

CREATE TRIGGER admin_audit_log_no_change
  BEFORE UPDATE OR DELETE ON public.admin_audit_log
  FOR EACH ROW EXECUTE FUNCTION public.admin_audit_log_guard();
CREATE TRIGGER admin_audit_log_no_truncate
  BEFORE TRUNCATE ON public.admin_audit_log
  FOR EACH STATEMENT EXECUTE FUNCTION public.admin_audit_log_guard();

-- Publishing runs under the service role after the owner was verified, so there
-- is no auth.uid() here. Only the owner publishes; record the owner.
CREATE FUNCTION public.admin_audit_publication()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $$
BEGIN
  INSERT INTO public.admin_audit_log (actor_id, action, target, details)
  VALUES (
    coalesce(auth.uid(), (SELECT user_id FROM public.admin_owners)),
    CASE NEW.status WHEN 'published' THEN 'drill_published' ELSE 'drill_hidden' END,
    NEW.code,
    jsonb_build_object('revision', NEW.revision)
  );
  RETURN NEW;
END;
$$;

CREATE TRIGGER admin_publications_audit
  AFTER UPDATE ON public.admin_publications
  FOR EACH ROW
  WHEN (NEW.status IN ('published', 'hidden') AND NEW.changed_at IS DISTINCT FROM OLD.changed_at)
  EXECUTE FUNCTION public.admin_audit_publication();

-- Code devices are changed through Supabase Auth, outside our functions. The
-- panel calls this afterwards; entries come from the real factor list, so the
-- caller cannot invent them.
CREATE FUNCTION public.admin_sync_security_log()
RETURNS VOID
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $$
DECLARE
  v_user_id UUID := auth.uid();
BEGIN
  IF v_user_id IS NULL OR NOT public.admin_is_member() THEN
    RAISE EXCEPTION 'admin_access_denied' USING ERRCODE = '42501';
  END IF;
  PERFORM pg_catalog.pg_advisory_xact_lock(
    pg_catalog.hashtextextended('public.admin_audit_log:' || v_user_id, 0));

  INSERT INTO public.admin_audit_log (actor_id, action, target)
  SELECT v_user_id, 'mfa_added', f.id::text
  FROM auth.mfa_factors f
  WHERE f.user_id = v_user_id AND f.status = 'verified'
    AND NOT EXISTS (SELECT 1 FROM public.admin_audit_log l
      WHERE l.actor_id = v_user_id AND l.action = 'mfa_added' AND l.target = f.id::text);

  INSERT INTO public.admin_audit_log (actor_id, action, target)
  SELECT v_user_id, 'mfa_removed', l.target
  FROM public.admin_audit_log l
  WHERE l.actor_id = v_user_id AND l.action = 'mfa_added'
    AND NOT EXISTS (SELECT 1 FROM auth.mfa_factors f
      WHERE f.user_id = v_user_id AND f.status = 'verified' AND f.id::text = l.target)
    AND NOT EXISTS (SELECT 1 FROM public.admin_audit_log r
      WHERE r.actor_id = v_user_id AND r.action = 'mfa_removed' AND r.target = l.target);
END;
$$;

REVOKE ALL ON FUNCTION public.admin_has_factor() FROM PUBLIC, anon, authenticated;
REVOKE ALL ON FUNCTION public.admin_mfa_ok() FROM PUBLIC, anon, authenticated;
REVOKE ALL ON FUNCTION public.admin_is_member() FROM PUBLIC, anon, authenticated;
REVOKE ALL ON FUNCTION public.admin_audit_log_guard() FROM PUBLIC, anon, authenticated;
REVOKE ALL ON FUNCTION public.admin_audit_publication() FROM PUBLIC, anon, authenticated;
REVOKE ALL ON FUNCTION public.admin_sync_security_log() FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.admin_sync_security_log() TO authenticated;
