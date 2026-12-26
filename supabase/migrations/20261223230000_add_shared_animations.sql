-- Public animation pages (/a/:id). A share is a frozen copy of the animation, with
-- only what is seen in it. Nobody reads the table directly: the owner writes and
-- anyone with the id reads one row, both through the functions below.

CREATE TABLE public.shared_animations (
  id TEXT PRIMARY KEY DEFAULT replace(gen_random_uuid()::text, '-', ''),
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  -- Deleting the project takes its link away. Empty for a board not saved as a project.
  project_id UUID REFERENCES public.projects(id) ON DELETE CASCADE,
  -- Which board this is, so sharing it again updates the same link.
  source_key TEXT NOT NULL CHECK (length(source_key) BETWEEN 1 AND 100),
  title TEXT NOT NULL CHECK (length(title) <= 120),
  view TEXT NOT NULL CHECK (view IN ('flat', '25d')),
  payload JSONB NOT NULL CHECK (jsonb_typeof(payload) = 'object' AND octet_length(payload::text) <= 500000),
  -- The picture for link previews, a base64 JPEG. Kept here so switching the link off removes it too.
  preview TEXT CHECK (preview IS NULL OR (length(preview) <= 400000 AND preview ~ '^[A-Za-z0-9+/]+={0,2}$')),
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  revoked_at TIMESTAMPTZ
);

CREATE UNIQUE INDEX shared_animations_live_source ON public.shared_animations (user_id, source_key) WHERE revoked_at IS NULL;
CREATE INDEX shared_animations_project ON public.shared_animations (project_id);

ALTER TABLE public.shared_animations ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON public.shared_animations FROM PUBLIC, anon, authenticated;
-- The owner sees which of their boards have a live link.
GRANT SELECT ON public.shared_animations TO authenticated;
CREATE POLICY shared_animations_own ON public.shared_animations FOR SELECT TO authenticated USING (user_id = auth.uid());

CREATE FUNCTION public.share_animation(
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

  IF (SELECT count(*) FROM public.shared_animations WHERE user_id = v_user AND revoked_at IS NULL)
     >= (CASE WHEN v_paid THEN 500 ELSE 20 END) THEN
    RAISE EXCEPTION 'share_limit' USING ERRCODE = 'P0001';
  END IF;
  INSERT INTO public.shared_animations (user_id, project_id, source_key, title, view, payload, preview)
  VALUES (v_user, p_project_id, p_source_key, left(p_title, 120), p_view, p_payload, p_preview)
  RETURNING id INTO v_id;
  RETURN v_id;
END;
$$;

CREATE FUNCTION public.revoke_shared_animation(p_id TEXT)
RETURNS BOOLEAN
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
BEGIN
  IF auth.uid() IS NULL THEN
    RAISE EXCEPTION 'authentication_required' USING ERRCODE = '42501';
  END IF;
  -- The copy goes too: a switched-off link keeps nothing of the board.
  UPDATE public.shared_animations
  SET revoked_at = now(), payload = '{}'::jsonb, preview = NULL, title = ''
  WHERE id = p_id AND user_id = auth.uid() AND revoked_at IS NULL;
  RETURN FOUND;
END;
$$;

-- A reported link can be switched off from TMC Admin, not only by its author.
CREATE FUNCTION public.admin_revoke_shared_animation(p_id TEXT, p_reason TEXT)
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
    RETURN false;
  END IF;
  INSERT INTO public.admin_audit_log (actor_id, action, target, reason)
  VALUES (auth.uid(), 'shared_link_removed', p_id, left(btrim(p_reason), 1000));
  RETURN true;
END;
$$;

CREATE FUNCTION public.get_shared_animation(p_id TEXT)
RETURNS JSONB
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
  SELECT jsonb_build_object('title', s.title, 'view', s.view, 'payload', s.payload)
  FROM public.shared_animations s
  WHERE s.id = p_id AND s.revoked_at IS NULL;
$$;

CREATE FUNCTION public.get_shared_preview(p_id TEXT)
RETURNS TEXT
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
  SELECT s.preview FROM public.shared_animations s WHERE s.id = p_id AND s.revoked_at IS NULL;
$$;

REVOKE ALL ON FUNCTION public.share_animation(TEXT, UUID, TEXT, TEXT, JSONB, TEXT) FROM PUBLIC, anon;
REVOKE ALL ON FUNCTION public.revoke_shared_animation(TEXT) FROM PUBLIC, anon;
REVOKE ALL ON FUNCTION public.admin_revoke_shared_animation(TEXT, TEXT) FROM PUBLIC, anon;
REVOKE ALL ON FUNCTION public.get_shared_animation(TEXT) FROM PUBLIC;
REVOKE ALL ON FUNCTION public.get_shared_preview(TEXT) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.share_animation(TEXT, UUID, TEXT, TEXT, JSONB, TEXT) TO authenticated;
GRANT EXECUTE ON FUNCTION public.revoke_shared_animation(TEXT) TO authenticated;
GRANT EXECUTE ON FUNCTION public.admin_revoke_shared_animation(TEXT, TEXT) TO authenticated;
GRANT EXECUTE ON FUNCTION public.get_shared_animation(TEXT) TO anon, authenticated;
GRANT EXECUTE ON FUNCTION public.get_shared_preview(TEXT) TO anon, authenticated;
