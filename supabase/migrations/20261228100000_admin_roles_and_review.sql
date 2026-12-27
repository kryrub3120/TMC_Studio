-- TMC Admin: several roles per person (one of them new: 'social'), and drills sent to the owner
-- for review. Publishing itself does not change: the owner publishes exactly the revision they see.

-- ---------------------------------------------------------------------
-- 1. Roles
-- ---------------------------------------------------------------------

ALTER TABLE public.admin_roles DROP CONSTRAINT admin_roles_role_check,
  ADD CONSTRAINT admin_roles_role_check CHECK (role IN ('viewer', 'support', 'content', 'newsletter', 'social'));
DROP INDEX public.admin_roles_one_active;
CREATE UNIQUE INDEX admin_roles_one_active ON public.admin_roles (user_id, role) WHERE revoked_at IS NULL;

-- An invitation may carry several roles, written as 'social,newsletter'.
CREATE FUNCTION public.admin_roles_of(p_value TEXT)
RETURNS TEXT[]
LANGUAGE sql
IMMUTABLE
SET search_path = ''
AS $$
  SELECT CASE
    WHEN p_value IS NOT NULL
      AND string_to_array(p_value, ',') <@ ARRAY['viewer', 'support', 'content', 'newsletter', 'social']
      AND cardinality(string_to_array(p_value, ',')) BETWEEN 1 AND 5
    THEN (SELECT array_agg(DISTINCT r ORDER BY r) FROM unnest(string_to_array(p_value, ',')) r)
  END;
$$;

ALTER TABLE public.admin_invitations DROP CONSTRAINT admin_invitations_role_check,
  ADD CONSTRAINT admin_invitations_role_check CHECK (public.admin_roles_of(role) IS NOT NULL);

-- Roles of the signed-in person, without the second step.
CREATE FUNCTION public.admin_team_roles()
RETURNS TEXT[]
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = ''
AS $$
  SELECT coalesce(array_agg(r.role ORDER BY array_position(
      ARRAY['viewer', 'support', 'content', 'social', 'newsletter'], r.role)), '{}')
  FROM public.admin_roles r
  JOIN auth.users u ON u.id = r.user_id
  WHERE r.user_id = auth.uid() AND r.revoked_at IS NULL
    AND u.email_confirmed_at IS NOT NULL AND u.deleted_at IS NULL
    AND NOT u.is_anonymous AND (u.banned_until IS NULL OR u.banned_until <= now());
$$;

-- The first role only; the older panel and admin_is_member() read it.
CREATE OR REPLACE FUNCTION public.admin_team_role()
RETURNS TEXT
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = ''
AS $$
  SELECT (public.admin_team_roles())[1];
$$;

CREATE OR REPLACE FUNCTION public.admin_can(p_roles TEXT[])
RETURNS BOOLEAN
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = ''
AS $$
  SELECT public.admin_is_owner()
    OR (public.admin_mfa_ok() AND public.admin_team_roles() && p_roles);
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
  v_roles TEXT[];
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
    v_roles := public.admin_team_roles();
  END IF;

  -- 'role' and 'roles' only for team members; 'owner' already names the main admin.
  RETURN jsonb_strip_nulls(jsonb_build_object('owner', v_owner, 'kinds', v_kinds,
    'role', v_roles[1], 'roles', CASE WHEN cardinality(v_roles) > 0 THEN to_jsonb(v_roles) END));
END;
$$;

CREATE OR REPLACE FUNCTION public.admin_team()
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
        'id', m.user_id, 'email', u.email, 'name', coalesce(p.full_name, ''),
        'role', m.roles[1], 'roles', to_jsonb(m.roles), 'since', m.since, 'lastSignInAt', u.last_sign_in_at
      ) ORDER BY m.since, u.email)
      FROM (
        SELECT r.user_id, min(r.granted_at) AS since, array_agg(r.role ORDER BY array_position(
          ARRAY['viewer', 'support', 'content', 'social', 'newsletter'], r.role)) AS roles
        FROM public.admin_roles r WHERE r.revoked_at IS NULL GROUP BY r.user_id
      ) m
      JOIN auth.users u ON u.id = m.user_id
      LEFT JOIN public.profiles p ON p.id = m.user_id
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

CREATE OR REPLACE FUNCTION public.admin_invite(p_email TEXT, p_role TEXT, p_token_hash TEXT)
RETURNS VOID
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $$
DECLARE
  v_email TEXT := lower(btrim(coalesce(p_email, '')));
BEGIN
  PERFORM public.admin_require_owner();
  IF v_email !~ '^[^@\s]+@[^@\s]+\.[^@\s]+$' OR public.admin_roles_of(p_role) IS NULL THEN
    RAISE EXCEPTION 'invalid_invitation' USING ERRCODE = '22023';
  END IF;
  IF EXISTS (SELECT 1 FROM public.admin_owners o JOIN auth.users u ON u.id = o.user_id
             WHERE lower(u.email) = v_email) THEN
    RAISE EXCEPTION 'already_main_admin' USING ERRCODE = '22023';
  END IF;
  UPDATE public.admin_invitations SET revoked_at = now()
    WHERE email = v_email AND accepted_at IS NULL AND revoked_at IS NULL;
  INSERT INTO public.admin_invitations (email, role, token_hash, invited_by)
    VALUES (v_email, array_to_string(public.admin_roles_of(p_role), ','), p_token_hash, auth.uid());
  INSERT INTO public.admin_audit_log (actor_id, action, target, details)
    VALUES (auth.uid(), 'team_invited', v_email, jsonb_build_object('role', p_role));
END;
$$;

-- Makes the person's roles exactly p_roles; 'content' also edits the three libraries. Internal.
CREATE FUNCTION public.admin_apply_roles(p_user_id UUID, p_roles TEXT[], p_by UUID)
RETURNS VOID
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $$
BEGIN
  UPDATE public.admin_roles SET revoked_at = now()
    WHERE user_id = p_user_id AND revoked_at IS NULL AND NOT (role = ANY (p_roles));
  INSERT INTO public.admin_roles (user_id, role, granted_by)
    SELECT p_user_id, r, p_by FROM unnest(p_roles) r
    WHERE NOT EXISTS (SELECT 1 FROM public.admin_roles a
      WHERE a.user_id = p_user_id AND a.role = r AND a.revoked_at IS NULL);
  IF 'content' = ANY (p_roles) THEN
    INSERT INTO public.admin_library_roles (user_id, library, role, granted_by)
    SELECT p_user_id, l, 'editor', p_by FROM unnest(ARRAY['rondo', 'throwin', 'defence']) AS l
    WHERE NOT EXISTS (SELECT 1 FROM public.admin_library_roles x
      WHERE x.user_id = p_user_id AND x.library = l AND x.revoked_at IS NULL);
  ELSE
    UPDATE public.admin_library_roles SET revoked_at = now() WHERE user_id = p_user_id AND revoked_at IS NULL;
  END IF;
END;
$$;

CREATE OR REPLACE FUNCTION public.admin_accept_invitation(p_token_hash TEXT)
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
  PERFORM public.admin_apply_roles(auth.uid(), public.admin_roles_of(v_invitation.role), v_invitation.invited_by);
  INSERT INTO public.admin_audit_log (actor_id, action, target, details)
    VALUES (auth.uid(), 'team_joined', v_email, jsonb_build_object('role', v_invitation.role));
  RETURN v_invitation.role;
END;
$$;

CREATE FUNCTION public.admin_set_roles(p_user_id UUID, p_roles TEXT[])
RETURNS VOID
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $$
DECLARE
  v_roles TEXT[] := public.admin_roles_of(array_to_string(p_roles, ','));
BEGIN
  PERFORM public.admin_require_owner();
  IF p_user_id IS NULL OR p_user_id = auth.uid() OR v_roles IS NULL THEN
    RAISE EXCEPTION 'invalid_person' USING ERRCODE = '22023';
  END IF;
  -- Only a current team member; joining goes through an invitation.
  IF NOT EXISTS (SELECT 1 FROM public.admin_roles r WHERE r.user_id = p_user_id AND r.revoked_at IS NULL) THEN
    RAISE EXCEPTION 'invalid_person' USING ERRCODE = '22023';
  END IF;
  PERFORM public.admin_apply_roles(p_user_id, v_roles, auth.uid());
  INSERT INTO public.admin_audit_log (actor_id, action, target, details)
    VALUES (auth.uid(), 'team_roles_changed', (SELECT email FROM auth.users WHERE id = p_user_id),
      jsonb_build_object('role', array_to_string(v_roles, ',')));
END;
$$;

-- ---------------------------------------------------------------------
-- 2. Review of drills
-- ---------------------------------------------------------------------

ALTER TABLE public.admin_drafts
  ADD COLUMN review_status TEXT NOT NULL DEFAULT 'draft' CHECK (review_status IN ('draft', 'review', 'changes')),
  ADD COLUMN review_note TEXT NOT NULL DEFAULT '' CHECK (char_length(review_note) <= 1000),
  ADD COLUMN review_at TIMESTAMPTZ;

-- A save after sending takes the draft back: the owner reviews what was sent, nothing newer.
CREATE FUNCTION public.admin_drafts_review_reset()
RETURNS TRIGGER
LANGUAGE plpgsql
SET search_path = ''
AS $$
BEGIN
  IF NEW.revision IS DISTINCT FROM OLD.revision AND NEW.review_status = 'review' THEN
    NEW.review_status := 'draft';
  END IF;
  RETURN NEW;
END;
$$;
CREATE TRIGGER admin_drafts_review_reset
  BEFORE UPDATE ON public.admin_drafts
  FOR EACH ROW EXECUTE FUNCTION public.admin_drafts_review_reset();

-- Publishing closes the review.
CREATE FUNCTION public.admin_publications_close_review()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $$
BEGIN
  UPDATE public.admin_drafts SET review_status = 'draft', review_note = ''
    WHERE id = NEW.draft_id AND revision = NEW.revision;
  RETURN NEW;
END;
$$;
CREATE TRIGGER admin_publications_close_review
  AFTER UPDATE ON public.admin_publications
  FOR EACH ROW WHEN (NEW.status = 'published')
  EXECUTE FUNCTION public.admin_publications_close_review();

CREATE FUNCTION public.admin_submit_draft(p_id TEXT, p_revision INTEGER)
RETURNS VOID
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $$
DECLARE
  v_row public.admin_drafts;
BEGIN
  SELECT * INTO v_row FROM public.admin_drafts d WHERE d.id = p_id FOR UPDATE;
  -- Missing and foreign look the same.
  IF auth.uid() IS NULL OR v_row.id IS NULL OR NOT (public.admin_is_owner()
       OR (v_row.author_id = auth.uid() AND public.admin_has_role(v_row.kind))) THEN
    RAISE EXCEPTION 'admin_access_denied' USING ERRCODE = '42501';
  END IF;
  IF p_revision IS DISTINCT FROM v_row.revision THEN
    RAISE EXCEPTION 'conflict' USING ERRCODE = '40001';
  END IF;
  IF btrim(v_row.title) = '' THEN
    RAISE EXCEPTION 'incomplete' USING ERRCODE = '22023';
  END IF;
  UPDATE public.admin_drafts SET review_status = 'review', review_note = '', review_at = now() WHERE id = p_id;
  INSERT INTO public.admin_audit_log (actor_id, action, target)
    VALUES (auth.uid(), 'drill_sent_to_review', left(v_row.title, 200));
END;
$$;

CREATE FUNCTION public.admin_return_draft(p_id TEXT, p_revision INTEGER, p_note TEXT)
RETURNS VOID
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $$
DECLARE
  v_row public.admin_drafts;
BEGIN
  PERFORM public.admin_require_owner();
  IF btrim(coalesce(p_note, '')) = '' OR char_length(p_note) > 1000 THEN
    RAISE EXCEPTION 'invalid_note' USING ERRCODE = '22023';
  END IF;
  SELECT * INTO v_row FROM public.admin_drafts d WHERE d.id = p_id FOR UPDATE;
  IF v_row.id IS NULL OR p_revision IS DISTINCT FROM v_row.revision OR v_row.review_status <> 'review' THEN
    RAISE EXCEPTION 'conflict' USING ERRCODE = '40001';
  END IF;
  UPDATE public.admin_drafts SET review_status = 'changes', review_note = btrim(p_note), review_at = now()
    WHERE id = p_id;
  INSERT INTO public.admin_audit_log (actor_id, action, target)
    VALUES (auth.uid(), 'drill_returned', left(v_row.title, 200));
END;
$$;

-- Review state of the drafts the caller may see: the owner all, an author their own.
CREATE FUNCTION public.admin_reviews()
RETURNS JSONB
LANGUAGE plpgsql
STABLE
SECURITY DEFINER
SET search_path = ''
AS $$
DECLARE
  v_owner BOOLEAN := public.admin_is_owner();
BEGIN
  IF auth.uid() IS NULL OR NOT (v_owner OR public.admin_has_any_role()) THEN
    RAISE EXCEPTION 'admin_access_denied' USING ERRCODE = '42501';
  END IF;
  RETURN coalesce((
    SELECT jsonb_agg(jsonb_build_object('id', d.id, 'kind', d.kind, 'title', d.title, 'revision', d.revision,
      'status', d.review_status, 'note', d.review_note, 'at', d.review_at,
      'author', coalesce(u.email, '')) ORDER BY d.review_at DESC NULLS LAST, d.id)
    FROM public.admin_drafts d
    LEFT JOIN auth.users u ON u.id = d.author_id
    WHERE d.review_status <> 'draft'
      AND (v_owner OR (d.author_id = auth.uid() AND public.admin_has_role(d.kind)))
  ), '[]'::jsonb);
END;
$$;

REVOKE ALL ON FUNCTION public.admin_roles_of(TEXT) FROM PUBLIC, anon, authenticated;
REVOKE ALL ON FUNCTION public.admin_team_roles() FROM PUBLIC, anon, authenticated;
REVOKE ALL ON FUNCTION public.admin_apply_roles(UUID, TEXT[], UUID) FROM PUBLIC, anon, authenticated;
REVOKE ALL ON FUNCTION public.admin_drafts_review_reset() FROM PUBLIC, anon, authenticated;
REVOKE ALL ON FUNCTION public.admin_publications_close_review() FROM PUBLIC, anon, authenticated;
REVOKE ALL ON FUNCTION public.admin_set_roles(UUID, TEXT[]) FROM PUBLIC, anon, authenticated;
REVOKE ALL ON FUNCTION public.admin_submit_draft(TEXT, INTEGER) FROM PUBLIC, anon, authenticated;
REVOKE ALL ON FUNCTION public.admin_return_draft(TEXT, INTEGER, TEXT) FROM PUBLIC, anon, authenticated;
REVOKE ALL ON FUNCTION public.admin_reviews() FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.admin_set_roles(UUID, TEXT[]) TO authenticated;
GRANT EXECUTE ON FUNCTION public.admin_submit_draft(TEXT, INTEGER) TO authenticated;
GRANT EXECUTE ON FUNCTION public.admin_return_draft(TEXT, INTEGER, TEXT) TO authenticated;
GRANT EXECUTE ON FUNCTION public.admin_reviews() TO authenticated;
