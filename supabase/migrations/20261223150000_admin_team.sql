-- TMC Admin team: one role per person, invitations, and read access for those roles.
-- The main admin stays in admin_owners. 'content' also gets editor rows in admin_library_roles.

CREATE TABLE public.admin_roles (
  id         UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id    UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  role       TEXT NOT NULL CHECK (role IN ('viewer', 'support', 'content', 'newsletter')),
  granted_by UUID REFERENCES auth.users(id) ON DELETE SET NULL,
  granted_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  revoked_at TIMESTAMPTZ
);
CREATE UNIQUE INDEX admin_roles_one_active ON public.admin_roles (user_id) WHERE revoked_at IS NULL;
ALTER TABLE public.admin_roles ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON TABLE public.admin_roles FROM PUBLIC, anon, authenticated;

-- Only the hash of the link's token is stored.
CREATE TABLE public.admin_invitations (
  id          UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  email       TEXT NOT NULL CHECK (email = lower(email) AND char_length(email) <= 254),
  role        TEXT NOT NULL CHECK (role IN ('viewer', 'support', 'content', 'newsletter')),
  token_hash  TEXT NOT NULL UNIQUE CHECK (token_hash ~ '^[0-9a-f]{64}$'),
  invited_by  UUID REFERENCES auth.users(id) ON DELETE SET NULL,
  created_at  TIMESTAMPTZ NOT NULL DEFAULT now(),
  expires_at  TIMESTAMPTZ NOT NULL DEFAULT now() + interval '7 days',
  accepted_at TIMESTAMPTZ,
  revoked_at  TIMESTAMPTZ
);
ALTER TABLE public.admin_invitations ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON TABLE public.admin_invitations FROM PUBLIC, anon, authenticated;

-- The role of the signed-in person, without the second step.
CREATE FUNCTION public.admin_team_role()
RETURNS TEXT
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = ''
AS $$
  SELECT r.role FROM public.admin_roles r
  JOIN auth.users u ON u.id = r.user_id
  WHERE r.user_id = auth.uid() AND r.revoked_at IS NULL
    AND u.email_confirmed_at IS NOT NULL AND u.deleted_at IS NULL
    AND NOT u.is_anonymous AND (u.banned_until IS NULL OR u.banned_until <= now());
$$;

-- The main admin, or a team member with one of these roles. Both need the second step.
CREATE FUNCTION public.admin_can(p_roles TEXT[])
RETURNS BOOLEAN
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = ''
AS $$
  SELECT public.admin_is_owner()
    OR (public.admin_mfa_ok() AND coalesce(public.admin_team_role() = ANY (p_roles), false));
$$;

CREATE OR REPLACE FUNCTION public.admin_is_member()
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
    ) OR public.admin_team_role() IS NOT NULL
  );
$$;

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

  -- 'role' only for team members; 'owner' already names the main admin.
  RETURN jsonb_strip_nulls(jsonb_build_object('owner', v_owner, 'kinds', v_kinds,
    'role', CASE WHEN NOT v_owner THEN public.admin_team_role() END));
END;
$$;

-- Read screens opened to the team. Amounts, payments and the team list stay with the main admin.
CREATE OR REPLACE FUNCTION public.admin_dashboard(p_days INTEGER)
RETURNS JSONB
LANGUAGE plpgsql
STABLE
SECURITY DEFINER
SET search_path = ''
AS $$
DECLARE
  v_since TIMESTAMPTZ;
  v_result JSONB;
BEGIN
  IF NOT public.admin_can(ARRAY['viewer', 'support']) THEN
    RAISE EXCEPTION 'admin_access_denied' USING ERRCODE = '42501';
  END IF;
  IF p_days IS NULL OR p_days NOT IN (7, 30, 90) THEN
    RAISE EXCEPTION 'invalid_period' USING ERRCODE = '22023';
  END IF;
  v_since := now() - make_interval(days => p_days);

  SELECT jsonb_build_object(
    'accounts', count(*),
    'paying', count(*) FILTER (WHERE a.plan <> 'free'),
    'active', count(*) FILTER (WHERE a.last_seen_at >= v_since),
    'activeSince', (SELECT min(first_seen_at) FROM public.user_activity),
    -- The path of the accounts created in this period.
    'new', count(*) FILTER (WHERE a.joined_at >= v_since),
    'newWithBoard', count(*) FILTER (WHERE a.joined_at >= v_since AND a.boards > 0),
    'newAnimated', count(*) FILTER (WHERE a.joined_at >= v_since AND a.animated),
    'newPaying', count(*) FILTER (WHERE a.joined_at >= v_since AND a.plan <> 'free')
  ) INTO v_result
  FROM public.admin_accounts() a;

  RETURN v_result || jsonb_build_object(
    -- Last 12 weeks, oldest first, the last one ending today.
    'weeks', (
      SELECT jsonb_agg(jsonb_build_object('from', w.day_from, 'to', w.day_to, 'count',
        (SELECT count(*) FROM public.admin_accounts() a
          WHERE a.joined_at >= w.day_from AND a.joined_at < w.day_to + 1)) ORDER BY w.n DESC)
      FROM (SELECT n, current_date - (n * 7 + 6) AS day_from, current_date - n * 7 AS day_to
            FROM generate_series(0, 11) AS n) w
    ),
    'outdated', (
      SELECT coalesce(jsonb_agg(jsonb_build_object('code', p.code, 'title', d.title) ORDER BY p.code), '[]'::jsonb)
      FROM public.admin_publications p
      JOIN public.admin_drafts d ON d.id = p.draft_id
      WHERE p.status = 'published' AND p.revision IS DISTINCT FROM d.revision
    ),
    'log', (
      SELECT coalesce(jsonb_agg(jsonb_build_object('at', l.at, 'action', l.action,
        'target', l.target, 'actor', coalesce(u.email, '')) ORDER BY l.id DESC), '[]'::jsonb)
      FROM (SELECT * FROM public.admin_audit_log ORDER BY id DESC LIMIT 4) l
      LEFT JOIN auth.users u ON u.id = l.actor_id
    )
  );
END;
$$;

CREATE OR REPLACE FUNCTION public.admin_users(p_search TEXT, p_filter TEXT, p_page INTEGER)
RETURNS JSONB
LANGUAGE plpgsql
STABLE
SECURITY DEFINER
SET search_path = ''
AS $$
DECLARE
  v_like TEXT;
  v_result JSONB;
BEGIN
  IF NOT public.admin_can(ARRAY['viewer', 'support']) THEN
    RAISE EXCEPTION 'admin_access_denied' USING ERRCODE = '42501';
  END IF;
  IF p_filter IS NULL OR p_filter NOT IN ('all', 'free', 'paid', 'idle') OR char_length(coalesce(p_search, '')) > 100 THEN
    RAISE EXCEPTION 'invalid_filter' USING ERRCODE = '22023';
  END IF;
  v_like := '%' || replace(replace(replace(btrim(coalesce(p_search, '')), '\', '\\'), '%', '\%'), '_', '\_') || '%';

  WITH found AS (
    SELECT a.* FROM public.admin_accounts() a
    WHERE (p_filter = 'all'
        OR (p_filter = 'free' AND a.plan = 'free')
        OR (p_filter = 'paid' AND a.plan <> 'free')
        OR (p_filter = 'idle' AND a.boards = 0))
      AND (a.email ILIKE v_like OR a.name ILIKE v_like OR EXISTS (
        SELECT 1 FROM public.organization_members m
        JOIN public.organizations o ON o.id = m.organization_id
        WHERE m.user_id = a.id AND o.name ILIKE v_like))
  )
  SELECT jsonb_build_object(
    'total', (SELECT count(*) FROM found),
    'rows', (
      SELECT coalesce(jsonb_agg(jsonb_build_object('id', f.id, 'name', f.name, 'email', f.email,
        'plan', f.plan, 'joinedAt', f.joined_at, 'lastSeenAt', f.last_seen_at, 'boards', f.boards)
        ORDER BY f.joined_at DESC, f.id), '[]'::jsonb)
      FROM (SELECT * FROM found ORDER BY joined_at DESC, id
            LIMIT 10 OFFSET 10 * greatest(coalesce(p_page, 0), 0)) f
    )
  ) INTO v_result;
  RETURN v_result;
END;
$$;

CREATE OR REPLACE FUNCTION public.admin_user(p_id UUID)
RETURNS JSONB
LANGUAGE plpgsql
STABLE
SECURITY DEFINER
SET search_path = ''
AS $$
DECLARE
  v_result JSONB;
BEGIN
  IF NOT public.admin_can(ARRAY['viewer', 'support']) THEN
    RAISE EXCEPTION 'admin_access_denied' USING ERRCODE = '42501';
  END IF;

  SELECT jsonb_build_object(
    'id', a.id, 'name', a.name, 'email', a.email, 'plan', a.plan, 'joinedAt', a.joined_at,
    'lastSeenAt', a.last_seen_at, 'lastSignInAt', a.last_sign_in_at,
    'boards', a.boards, 'animated', a.animated,
    'providers', (SELECT coalesce(jsonb_agg(DISTINCT i.provider), '[]'::jsonb)
                  FROM auth.identities i WHERE i.user_id = a.id),
    'clubs', (SELECT coalesce(jsonb_agg(jsonb_build_object('name', o.name, 'role', m.role) ORDER BY o.name), '[]'::jsonb)
              FROM public.organization_members m
              JOIN public.organizations o ON o.id = m.organization_id
              WHERE m.user_id = a.id)
  ) INTO v_result
  FROM public.admin_accounts() a
  WHERE a.id = p_id;

  IF v_result IS NULL THEN
    RAISE EXCEPTION 'user_not_found' USING ERRCODE = 'P0002';
  END IF;
  RETURN v_result;
END;
$$;

CREATE OR REPLACE FUNCTION public.admin_services()
RETURNS JSONB
LANGUAGE plpgsql
STABLE
SECURITY DEFINER
SET search_path = ''
AS $$
BEGIN
  IF NOT public.admin_can(ARRAY['viewer']) THEN
    RAISE EXCEPTION 'admin_access_denied' USING ERRCODE = '42501';
  END IF;
  RETURN coalesce((
    SELECT jsonb_agg(jsonb_build_object(
      'id', s.service,
      -- One failed check is only a warning: the alarm needs two in a row.
      'state', CASE WHEN s.state = 'down' AND s.fail_streak < 2 THEN 'warn' ELSE s.state END,
      'detail', s.detail,
      'checkedAt', s.checked_at,
      'lastOkAt', s.last_ok_at,
      'days', coalesce((
        SELECT jsonb_agg(jsonb_build_object('day', d.day, 'checks', d.checks, 'failures', d.failures) ORDER BY d.day)
        FROM public.service_days d
        WHERE d.service = s.service AND d.day > (now() AT TIME ZONE 'UTC')::date - 30
      ), '[]'::jsonb)
    ) ORDER BY s.service)
    FROM public.service_checks s
  ), '[]'::jsonb);
END;
$$;

CREATE FUNCTION public.admin_require_owner()
RETURNS VOID
LANGUAGE plpgsql
STABLE
SECURITY DEFINER
SET search_path = ''
AS $$
BEGIN
  IF NOT public.admin_is_owner() THEN
    RAISE EXCEPTION 'admin_access_denied' USING ERRCODE = '42501';
  END IF;
END;
$$;

CREATE FUNCTION public.admin_team()
RETURNS JSONB
LANGUAGE plpgsql
STABLE
SECURITY DEFINER
SET search_path = ''
AS $$
BEGIN
  PERFORM public.admin_require_owner();
  RETURN jsonb_build_object(
    'members', coalesce((
      SELECT jsonb_agg(jsonb_build_object(
        'id', r.user_id, 'email', u.email, 'name', coalesce(p.full_name, ''),
        'role', r.role, 'since', r.granted_at, 'lastSignInAt', u.last_sign_in_at
      ) ORDER BY r.granted_at)
      FROM public.admin_roles r
      JOIN auth.users u ON u.id = r.user_id
      LEFT JOIN public.profiles p ON p.id = r.user_id
      WHERE r.revoked_at IS NULL
    ), '[]'::jsonb),
    'invitations', coalesce((
      SELECT jsonb_agg(jsonb_build_object(
        'id', i.id, 'email', i.email, 'role', i.role, 'createdAt', i.created_at, 'expiresAt', i.expires_at
      ) ORDER BY i.created_at DESC)
      FROM public.admin_invitations i
      WHERE i.accepted_at IS NULL AND i.revoked_at IS NULL AND i.expires_at > now()
    ), '[]'::jsonb));
END;
$$;

-- A new invitation replaces the waiting one for the same address.
CREATE FUNCTION public.admin_invite(p_email TEXT, p_role TEXT, p_token_hash TEXT)
RETURNS VOID
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $$
DECLARE
  v_email TEXT := lower(btrim(coalesce(p_email, '')));
BEGIN
  PERFORM public.admin_require_owner();
  IF v_email !~ '^[^@\s]+@[^@\s]+\.[^@\s]+$' OR p_role IS NULL
     OR p_role NOT IN ('viewer', 'support', 'content', 'newsletter') THEN
    RAISE EXCEPTION 'invalid_invitation' USING ERRCODE = '22023';
  END IF;
  IF EXISTS (SELECT 1 FROM public.admin_owners o JOIN auth.users u ON u.id = o.user_id
             WHERE lower(u.email) = v_email) THEN
    RAISE EXCEPTION 'already_main_admin' USING ERRCODE = '22023';
  END IF;
  UPDATE public.admin_invitations SET revoked_at = now()
    WHERE email = v_email AND accepted_at IS NULL AND revoked_at IS NULL;
  INSERT INTO public.admin_invitations (email, role, token_hash, invited_by)
    VALUES (v_email, p_role, p_token_hash, auth.uid());
  INSERT INTO public.admin_audit_log (actor_id, action, target, details)
    VALUES (auth.uid(), 'team_invited', v_email, jsonb_build_object('role', p_role));
END;
$$;

-- Single use, within 7 days, only for the signed-in, confirmed address it was sent to.
CREATE FUNCTION public.admin_accept_invitation(p_token_hash TEXT)
RETURNS TEXT
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $$
DECLARE
  v_invitation public.admin_invitations%ROWTYPE;
  v_email TEXT;
BEGIN
  SELECT lower(u.email) INTO v_email FROM auth.users u
    WHERE u.id = auth.uid() AND u.email_confirmed_at IS NOT NULL
      AND u.deleted_at IS NULL AND NOT u.is_anonymous;
  SELECT * INTO v_invitation FROM public.admin_invitations
    WHERE token_hash = p_token_hash AND accepted_at IS NULL AND revoked_at IS NULL AND expires_at > now()
    FOR UPDATE;
  -- One answer for every reason, so a guessed link learns nothing.
  IF v_email IS NULL OR v_invitation.id IS NULL OR v_invitation.email <> v_email THEN
    RAISE EXCEPTION 'invitation_invalid' USING ERRCODE = 'P0002';
  END IF;

  UPDATE public.admin_invitations SET accepted_at = now() WHERE id = v_invitation.id;
  UPDATE public.admin_roles SET revoked_at = now() WHERE user_id = auth.uid() AND revoked_at IS NULL;
  UPDATE public.admin_library_roles SET revoked_at = now() WHERE user_id = auth.uid() AND revoked_at IS NULL;
  INSERT INTO public.admin_roles (user_id, role, granted_by)
    VALUES (auth.uid(), v_invitation.role, v_invitation.invited_by);
  IF v_invitation.role = 'content' THEN
    INSERT INTO public.admin_library_roles (user_id, library, role, granted_by)
    SELECT auth.uid(), l, 'editor', v_invitation.invited_by FROM unnest(ARRAY['rondo', 'throwin', 'defence']) AS l;
  END IF;
  INSERT INTO public.admin_audit_log (actor_id, action, target, details)
    VALUES (auth.uid(), 'team_joined', v_email, jsonb_build_object('role', v_invitation.role));
  RETURN v_invitation.role;
END;
$$;

-- Takes effect on the next request. The main admin is not in admin_roles, so cannot remove themselves.
CREATE FUNCTION public.admin_revoke_access(p_user_id UUID)
RETURNS VOID
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $$
BEGIN
  PERFORM public.admin_require_owner();
  IF p_user_id IS NULL OR p_user_id = auth.uid() THEN
    RAISE EXCEPTION 'invalid_person' USING ERRCODE = '22023';
  END IF;
  UPDATE public.admin_roles SET revoked_at = now() WHERE user_id = p_user_id AND revoked_at IS NULL;
  UPDATE public.admin_library_roles SET revoked_at = now() WHERE user_id = p_user_id AND revoked_at IS NULL;
  INSERT INTO public.admin_audit_log (actor_id, action, target)
    VALUES (auth.uid(), 'team_removed', (SELECT email FROM auth.users WHERE id = p_user_id));
END;
$$;

CREATE FUNCTION public.admin_revoke_invitation(p_id UUID)
RETURNS VOID
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $$
BEGIN
  PERFORM public.admin_require_owner();
  UPDATE public.admin_invitations SET revoked_at = now()
    WHERE id = p_id AND accepted_at IS NULL AND revoked_at IS NULL;
  IF NOT FOUND THEN
    RAISE EXCEPTION 'invitation_invalid' USING ERRCODE = 'P0002';
  END IF;
  INSERT INTO public.admin_audit_log (actor_id, action, target)
    VALUES (auth.uid(), 'team_invitation_cancelled', (SELECT email FROM public.admin_invitations WHERE id = p_id));
END;
$$;

REVOKE ALL ON FUNCTION public.admin_team_role() FROM PUBLIC, anon, authenticated;
REVOKE ALL ON FUNCTION public.admin_can(TEXT[]) FROM PUBLIC, anon, authenticated;
REVOKE ALL ON FUNCTION public.admin_require_owner() FROM PUBLIC, anon, authenticated;
REVOKE ALL ON FUNCTION public.admin_team() FROM PUBLIC, anon, authenticated;
REVOKE ALL ON FUNCTION public.admin_invite(TEXT, TEXT, TEXT) FROM PUBLIC, anon, authenticated;
REVOKE ALL ON FUNCTION public.admin_accept_invitation(TEXT) FROM PUBLIC, anon, authenticated;
REVOKE ALL ON FUNCTION public.admin_revoke_access(UUID) FROM PUBLIC, anon, authenticated;
REVOKE ALL ON FUNCTION public.admin_revoke_invitation(UUID) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.admin_team() TO authenticated;
GRANT EXECUTE ON FUNCTION public.admin_invite(TEXT, TEXT, TEXT) TO authenticated;
GRANT EXECUTE ON FUNCTION public.admin_accept_invitation(TEXT) TO authenticated;
GRANT EXECUTE ON FUNCTION public.admin_revoke_access(UUID) TO authenticated;
GRANT EXECUTE ON FUNCTION public.admin_revoke_invitation(UUID) TO authenticated;
