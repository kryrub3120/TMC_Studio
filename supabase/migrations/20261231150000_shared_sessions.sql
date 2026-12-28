-- Public pages of a training session (/s/:id). Like a shared animation, the link
-- is a frozen copy with only what the coach chose to show. Nobody reads the table
-- directly, apart from its author: writing and reading go through the functions.

CREATE TABLE public.shared_sessions (
  id TEXT PRIMARY KEY DEFAULT replace(gen_random_uuid()::text, '-', ''),
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  -- The session. Deleting it takes its link away; in Trash the link stops.
  project_id UUID NOT NULL REFERENCES public.projects(id) ON DELETE CASCADE,
  title TEXT NOT NULL CHECK (length(title) <= 120),
  payload JSONB NOT NULL CHECK (jsonb_typeof(payload) = 'object' AND octet_length(payload::text) <= 2000000),
  preview TEXT CHECK (preview IS NULL OR (length(preview) <= 400000 AND preview ~ '^[A-Za-z0-9+/]+={0,2}$')),
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  revoked_at TIMESTAMPTZ
);

-- One working link for a session, also when two coaches of a Team share it.
CREATE UNIQUE INDEX shared_sessions_live ON public.shared_sessions (project_id) WHERE revoked_at IS NULL;
CREATE INDEX shared_sessions_user ON public.shared_sessions (user_id);
CREATE INDEX shared_sessions_project ON public.shared_sessions (project_id);

ALTER TABLE public.shared_sessions ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON public.shared_sessions FROM PUBLIC, anon, authenticated;
GRANT SELECT ON public.shared_sessions TO authenticated;
CREATE POLICY shared_sessions_own ON public.shared_sessions FOR SELECT TO authenticated USING (user_id = auth.uid());

-- Who may change a project may share it: the same rule as the projects_update policy.
CREATE FUNCTION public.can_share_session(p_project_id UUID)
RETURNS BOOLEAN
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
  SELECT auth.uid() IS NOT NULL AND EXISTS (
    SELECT 1 FROM public.projects p
    WHERE p.id = p_project_id AND p.deleted_at IS NULL AND
      CASE
        WHEN p.organization_id IS NULL THEN p.user_id = auth.uid()
        WHEN p.squad_id IS NULL THEN p.organization_id IN (SELECT public.my_live_full_orgs())
        ELSE p.squad_id IN (SELECT public.my_live_squads())
      END);
$$;

-- Checked here too, so that the app is not the only guard of what goes public.
CREATE FUNCTION public.check_session_payload(p_payload JSONB)
RETURNS BOOLEAN
LANGUAGE plpgsql
IMMUTABLE
SET search_path = public, pg_temp
AS $$
DECLARE
  v_options JSONB := COALESCE(p_payload->'options', '{}');
  v_item JSONB;
BEGIN
  IF jsonb_typeof(p_payload) IS DISTINCT FROM 'object' OR jsonb_typeof(p_payload->'items') IS DISTINCT FROM 'array'
     OR jsonb_array_length(p_payload->'items') > 100
     OR (p_payload - ARRAY['date', 'minutes', 'time', 'place', 'options', 'stamp', 'items']) <> '{}' THEN
    RETURN false;
  END IF;
  IF (v_options->'place') IS DISTINCT FROM 'true' AND p_payload ?| ARRAY['time', 'place'] THEN
    RETURN false;
  END IF;
  FOR v_item IN SELECT * FROM jsonb_array_elements(p_payload->'items') LOOP
    IF jsonb_typeof(v_item) <> 'object' OR (v_item - ARRAY['name', 'minutes', 'note', 'show', 'library']) <> '{}' THEN
      RETURN false;
    END IF;
    IF (v_options->'notes') IS DISTINCT FROM 'true' AND v_item ? 'note' THEN
      RETURN false;
    END IF;
    -- A drill of our library goes out as a button to its page, never as a drawing.
    IF v_item ? 'library' AND (v_item ? 'show'
       OR (v_item->'library' ? 'url'
           AND v_item->'library'->>'url' !~ '^https://(rondopedia|throwinpedia|defensopedia)\.com/')) THEN
      RETURN false;
    END IF;
  END LOOP;
  RETURN (v_options->'names') IS NOT DISTINCT FROM 'true' OR NOT jsonb_path_exists(p_payload,
    '$.items[*].show.steps[*].elements[*] ? (@.type == "player" && exists (@.label))');
END;
$$;

-- Animations and sessions count towards one limit.
CREATE FUNCTION public.live_share_count(p_user UUID)
RETURNS BIGINT
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
  SELECT (SELECT count(*) FROM public.shared_animations WHERE user_id = p_user AND revoked_at IS NULL)
       + (SELECT count(*) FROM public.shared_sessions WHERE user_id = p_user AND revoked_at IS NULL);
$$;

CREATE FUNCTION public.share_session(p_project_id UUID, p_title TEXT, p_payload JSONB, p_preview TEXT)
RETURNS TEXT
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
DECLARE
  v_user UUID := auth.uid();
  v_paid BOOLEAN;
  v_id TEXT;
BEGIN
  IF v_user IS NULL THEN
    RAISE EXCEPTION 'authentication_required' USING ERRCODE = '42501';
  END IF;
  IF NOT public.can_share_session(p_project_id) THEN
    RAISE EXCEPTION 'read_only' USING ERRCODE = '42501';
  END IF;
  IF public.check_session_payload(p_payload) IS NOT TRUE THEN
    RAISE EXCEPTION 'invalid_session' USING ERRCODE = '22023';
  END IF;
  v_paid := EXISTS (SELECT 1 FROM public.profiles p WHERE p.id = v_user AND p.subscription_tier IN ('pro', 'team'))
    OR public.get_my_club_access() IS NOT NULL;

  PERFORM pg_advisory_xact_lock(hashtextextended('share:' || v_user::text, 0));
  PERFORM pg_advisory_xact_lock(hashtextextended('share-session:' || p_project_id::text, 0));

  UPDATE public.shared_sessions
  SET title = left(p_title, 120), payload = p_payload, preview = p_preview, updated_at = now()
  WHERE project_id = p_project_id AND revoked_at IS NULL
  RETURNING id INTO v_id;
  IF v_id IS NOT NULL THEN
    RETURN v_id;
  END IF;

  IF public.live_share_count(v_user) >= (CASE WHEN v_paid THEN 500 ELSE 20 END) THEN
    RAISE EXCEPTION 'share_limit' USING ERRCODE = 'P0001';
  END IF;
  INSERT INTO public.shared_sessions (user_id, project_id, title, payload, preview)
  VALUES (v_user, p_project_id, left(p_title, 120), p_payload, p_preview)
  RETURNING id INTO v_id;
  RETURN v_id;
END;
$$;

-- The working link of a session, for everybody who may change it.
CREATE FUNCTION public.get_session_link(p_project_id UUID)
RETURNS JSONB
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
  SELECT jsonb_build_object('id', s.id, 'options', s.payload->'options', 'stamp', s.payload->>'stamp')
  FROM public.shared_sessions s
  WHERE s.project_id = p_project_id AND s.revoked_at IS NULL AND public.can_share_session(p_project_id);
$$;

CREATE FUNCTION public.revoke_shared_session(p_id TEXT)
RETURNS BOOLEAN
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
BEGIN
  IF auth.uid() IS NULL THEN
    RAISE EXCEPTION 'authentication_required' USING ERRCODE = '42501';
  END IF;
  UPDATE public.shared_sessions
  SET revoked_at = now(), payload = '{}'::jsonb, preview = NULL, title = ''
  WHERE id = p_id AND revoked_at IS NULL AND (user_id = auth.uid() OR public.can_share_session(project_id));
  RETURN FOUND;
END;
$$;

CREATE FUNCTION public.get_shared_session(p_id TEXT)
RETURNS JSONB
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
  SELECT jsonb_build_object('title', s.title, 'payload', s.payload)
  FROM public.shared_sessions s
  JOIN public.projects p ON p.id = s.project_id AND p.deleted_at IS NULL
  WHERE s.id = p_id AND s.revoked_at IS NULL;
$$;

CREATE FUNCTION public.get_shared_session_preview(p_id TEXT)
RETURNS TEXT
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
  SELECT s.preview FROM public.shared_sessions s
  JOIN public.projects p ON p.id = s.project_id AND p.deleted_at IS NULL
  WHERE s.id = p_id AND s.revoked_at IS NULL;
$$;

-- The two functions below change only for sessions: one limit, one switch for TMC Admin.
CREATE OR REPLACE FUNCTION public.share_animation(
  p_source_key TEXT, p_project_id UUID, p_title TEXT, p_view TEXT, p_payload JSONB, p_preview TEXT
)
RETURNS TEXT
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
DECLARE
  v_user UUID := auth.uid();
  v_paid BOOLEAN;
  v_id TEXT;
BEGIN
  IF v_user IS NULL THEN
    RAISE EXCEPTION 'authentication_required' USING ERRCODE = '42501';
  END IF;
  v_paid := EXISTS (SELECT 1 FROM public.profiles p WHERE p.id = v_user AND p.subscription_tier IN ('pro', 'team'))
    OR public.get_my_club_access() IS NOT NULL;
  -- Sharing in 2.5D is part of Pro; the button is not the only guard.
  IF p_view = '25d' AND NOT v_paid THEN
    RAISE EXCEPTION 'pro_required' USING ERRCODE = '42501';
  END IF;
  IF p_project_id IS NOT NULL AND NOT EXISTS (SELECT 1 FROM public.projects WHERE id = p_project_id AND user_id = v_user) THEN
    p_project_id := NULL;
  END IF;

  -- One sharing at a time for an account, so the limit holds.
  PERFORM pg_advisory_xact_lock(hashtextextended('share:' || v_user::text, 0));

  UPDATE public.shared_animations
  SET project_id = p_project_id, title = left(p_title, 120), view = p_view, payload = p_payload,
      preview = p_preview, updated_at = now()
  WHERE user_id = v_user AND source_key = p_source_key AND revoked_at IS NULL
  RETURNING id INTO v_id;
  IF v_id IS NOT NULL THEN
    RETURN v_id;
  END IF;

  IF public.live_share_count(v_user)
     >= (CASE WHEN v_paid THEN 500 ELSE 20 END) THEN
    RAISE EXCEPTION 'share_limit' USING ERRCODE = 'P0001';
  END IF;
  INSERT INTO public.shared_animations (user_id, project_id, source_key, title, view, payload, preview)
  VALUES (v_user, p_project_id, p_source_key, left(p_title, 120), p_view, p_payload, p_preview)
  RETURNING id INTO v_id;
  RETURN v_id;
END;
$$;

CREATE OR REPLACE FUNCTION public.admin_revoke_shared_animation(p_id TEXT, p_reason TEXT)
RETURNS BOOLEAN
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $$
BEGIN
  IF auth.uid() IS NULL OR NOT public.admin_can(ARRAY['support']) THEN
    RAISE EXCEPTION 'admin_access_denied' USING ERRCODE = '42501';
  END IF;
  IF btrim(coalesce(p_reason, '')) = '' THEN
    RAISE EXCEPTION 'reason_required' USING ERRCODE = '22023';
  END IF;
  UPDATE public.shared_animations
  SET revoked_at = now(), payload = '{}'::jsonb, preview = NULL, title = ''
  WHERE id = p_id AND revoked_at IS NULL;
  IF NOT FOUND THEN
    UPDATE public.shared_sessions
    SET revoked_at = now(), payload = '{}'::jsonb, preview = NULL, title = ''
    WHERE id = p_id AND revoked_at IS NULL;
    IF NOT FOUND THEN
      RETURN false;
    END IF;
  END IF;
  INSERT INTO public.admin_audit_log (actor_id, action, target, reason)
  VALUES (auth.uid(), 'shared_link_removed', p_id, left(btrim(p_reason), 1000));
  RETURN true;
END;
$$;

REVOKE ALL ON FUNCTION public.can_share_session(UUID) FROM PUBLIC, anon, authenticated;
REVOKE ALL ON FUNCTION public.check_session_payload(JSONB) FROM PUBLIC, anon, authenticated;
REVOKE ALL ON FUNCTION public.live_share_count(UUID) FROM PUBLIC, anon, authenticated;
REVOKE ALL ON FUNCTION public.share_session(UUID, TEXT, JSONB, TEXT) FROM PUBLIC, anon;
REVOKE ALL ON FUNCTION public.get_session_link(UUID) FROM PUBLIC, anon;
REVOKE ALL ON FUNCTION public.revoke_shared_session(TEXT) FROM PUBLIC, anon;
REVOKE ALL ON FUNCTION public.get_shared_session(TEXT) FROM PUBLIC;
REVOKE ALL ON FUNCTION public.get_shared_session_preview(TEXT) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.share_session(UUID, TEXT, JSONB, TEXT) TO authenticated;
GRANT EXECUTE ON FUNCTION public.get_session_link(UUID) TO authenticated;
GRANT EXECUTE ON FUNCTION public.revoke_shared_session(TEXT) TO authenticated;
GRANT EXECUTE ON FUNCTION public.get_shared_session(TEXT) TO anon, authenticated;
GRANT EXECUTE ON FUNCTION public.get_shared_session_preview(TEXT) TO anon, authenticated;
