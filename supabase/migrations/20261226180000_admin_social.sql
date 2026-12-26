-- TMC Admin "Social Media": planned posts, short links tmcstudio.app/r/<code> and, once the
-- legal basis is confirmed, the link a new account came from. Visits are daily totals only:
-- nothing about the visitor is stored.

CREATE TABLE public.social_posts (
  id           UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  code         TEXT NOT NULL UNIQUE CHECK (code ~ '^[a-z0-9][a-z0-9-]{1,39}$'),
  title        TEXT NOT NULL CHECK (char_length(title) BETWEEN 1 AND 120),
  channel      TEXT NOT NULL CHECK (channel IN ('instagram', 'tiktok', 'facebook', 'x', 'rondopedia', 'other')),
  scheduled_at TIMESTAMPTZ,
  caption      TEXT NOT NULL DEFAULT '' CHECK (char_length(caption) <= 5000),
  -- A link leads only to our own pages: a path of TMC Studio or an address of one of our sites.
  target       TEXT NOT NULL CHECK (
    char_length(target) <= 300 AND (
      target ~ '^/([A-Za-z0-9._~-][A-Za-z0-9._~/-]*)?$'
      OR target ~ '^https://(www\.)?(rondopedia\.com|throwinpedia\.com|defensopedia\.com|tacticsmadeclear\.store)(/[A-Za-z0-9._~/-]*)?$'
    )
  ),
  -- The animation shown with the post. Deleting it keeps the post and its numbers.
  animation_id TEXT REFERENCES public.shared_animations(id) ON DELETE SET NULL,
  posted_url   TEXT CHECK (posted_url IS NULL OR (char_length(posted_url) <= 500 AND posted_url ~ '^https://[^[:space:]]+$')),
  created_at   TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at   TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE public.social_hits (
  post_id UUID NOT NULL REFERENCES public.social_posts(id) ON DELETE CASCADE,
  day     DATE NOT NULL,
  hits    INTEGER NOT NULL DEFAULT 0,
  PRIMARY KEY (post_id, day)
);

CREATE TABLE public.social_signups (
  user_id    UUID PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  post_id    UUID NOT NULL REFERENCES public.social_posts(id) ON DELETE CASCADE,
  clicked_at TIMESTAMPTZ NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE INDEX social_signups_post ON public.social_signups (post_id);

ALTER TABLE public.social_posts ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.social_hits ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.social_signups ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON TABLE public.social_posts, public.social_hits, public.social_signups FROM PUBLIC, anon, authenticated;

-- Owner only: admin_can with no extra roles.
CREATE FUNCTION public.admin_social_overview()
RETURNS JSONB
LANGUAGE plpgsql
STABLE
SECURITY DEFINER
SET search_path = ''
AS $$
DECLARE
  v_since TIMESTAMPTZ := now() - interval '30 days';
BEGIN
  IF auth.uid() IS NULL OR NOT public.admin_can(ARRAY[]::text[]) THEN
    RAISE EXCEPTION 'admin_access_denied' USING ERRCODE = '42501';
  END IF;
  RETURN jsonb_build_object(
    'posts', coalesce((
      SELECT jsonb_agg(to_jsonb(p) ORDER BY p."scheduledAt" DESC NULLS LAST, p."createdAt" DESC) FROM (
        SELECT s.id, s.code, s.title, s.channel, s.scheduled_at AS "scheduledAt", s.caption, s.target,
          s.animation_id AS "animationId", s.posted_url AS "postedUrl", s.created_at AS "createdAt",
          (SELECT coalesce(sum(h.hits), 0) FROM public.social_hits h WHERE h.post_id = s.id) AS hits,
          (SELECT count(*) FROM public.social_signups g WHERE g.post_id = s.id) AS signups,
          (SELECT count(*) FROM public.social_signups g WHERE g.post_id = s.id
             AND EXISTS (SELECT 1 FROM public.projects pr WHERE pr.user_id = g.user_id)) AS boards
        FROM public.social_posts s
        ORDER BY s.scheduled_at DESC NULLS LAST, s.created_at DESC
        LIMIT 200) p), '[]'::jsonb),
    'animations', coalesce((
      SELECT jsonb_agg(to_jsonb(a) ORDER BY a."updatedAt" DESC) FROM (
        SELECT sa.id, sa.title, sa.updated_at AS "updatedAt" FROM public.shared_animations sa
        WHERE sa.user_id = auth.uid() AND sa.revoked_at IS NULL
        ORDER BY sa.updated_at DESC LIMIT 100) a), '[]'::jsonb),
    -- On only when accounts may be linked (the grant on claim_signup_source).
    'sourceOn', has_function_privilege('authenticated', 'public.claim_signup_source(text,timestamptz)', 'execute'),
    'accounts', (SELECT count(*) FROM auth.users u
                 WHERE u.created_at >= v_since AND u.deleted_at IS NULL AND NOT coalesce(u.is_anonymous, false)),
    'channels', coalesce((
      SELECT jsonb_object_agg(c.channel, c.n) FROM (
        SELECT s.channel, count(*) AS n FROM public.social_signups g
        JOIN public.social_posts s ON s.id = g.post_id
        JOIN auth.users u ON u.id = g.user_id
        WHERE u.created_at >= v_since AND u.deleted_at IS NULL
        GROUP BY s.channel) c), '{}'::jsonb));
END;
$$;

CREATE FUNCTION public.admin_social_save(p_post JSONB)
RETURNS UUID
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $$
DECLARE
  v_id UUID := nullif(p_post ->> 'id', '')::uuid;
  v_code TEXT := p_post ->> 'code';
  v_animation TEXT := nullif(p_post ->> 'animationId', '');
  v_old TEXT;
BEGIN
  IF auth.uid() IS NULL OR NOT public.admin_can(ARRAY[]::text[]) THEN
    RAISE EXCEPTION 'admin_access_denied' USING ERRCODE = '42501';
  END IF;
  -- Only an own live animation can be picked; one already saved with the post may stay.
  IF v_animation IS NOT NULL AND NOT EXISTS (
       SELECT 1 FROM public.shared_animations sa
       WHERE sa.id = v_animation AND sa.user_id = auth.uid() AND sa.revoked_at IS NULL)
     AND NOT EXISTS (SELECT 1 FROM public.social_posts s WHERE s.id = v_id AND s.animation_id = v_animation) THEN
    RAISE EXCEPTION 'invalid_post' USING ERRCODE = '22023';
  END IF;

  IF v_id IS NULL THEN
    INSERT INTO public.social_posts (code, title, channel, scheduled_at, caption, target, animation_id, posted_url)
    VALUES (v_code, btrim(p_post ->> 'title'), p_post ->> 'channel', nullif(p_post ->> 'scheduledAt', '')::timestamptz,
            coalesce(p_post ->> 'caption', ''), p_post ->> 'target', v_animation, nullif(btrim(p_post ->> 'postedUrl'), ''))
    RETURNING id INTO v_id;
    INSERT INTO public.admin_audit_log (actor_id, action, target)
      VALUES (auth.uid(), 'social_post_added', v_code);
    RETURN v_id;
  END IF;

  SELECT s.code INTO v_old FROM public.social_posts s WHERE s.id = v_id FOR UPDATE;
  IF v_old IS NULL THEN
    RAISE EXCEPTION 'invalid_post' USING ERRCODE = '22023';
  END IF;
  -- A link somebody has used is already out in the world, so its code stays.
  IF v_old <> v_code AND EXISTS (SELECT 1 FROM public.social_hits h WHERE h.post_id = v_id) THEN
    RAISE EXCEPTION 'code_in_use' USING ERRCODE = '55000';
  END IF;
  UPDATE public.social_posts SET
    code = v_code, title = btrim(p_post ->> 'title'), channel = p_post ->> 'channel',
    scheduled_at = nullif(p_post ->> 'scheduledAt', '')::timestamptz, caption = coalesce(p_post ->> 'caption', ''),
    target = p_post ->> 'target', animation_id = v_animation,
    posted_url = nullif(btrim(p_post ->> 'postedUrl'), ''), updated_at = now()
  WHERE id = v_id;
  RETURN v_id;
END;
$$;

-- Only a post nobody has visited: otherwise a published link would stop working.
CREATE FUNCTION public.admin_social_delete(p_id UUID)
RETURNS VOID
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $$
DECLARE
  v_code TEXT;
BEGIN
  IF auth.uid() IS NULL OR NOT public.admin_can(ARRAY[]::text[]) THEN
    RAISE EXCEPTION 'admin_access_denied' USING ERRCODE = '42501';
  END IF;
  IF EXISTS (SELECT 1 FROM public.social_hits h WHERE h.post_id = p_id)
     OR EXISTS (SELECT 1 FROM public.social_signups g WHERE g.post_id = p_id) THEN
    RAISE EXCEPTION 'code_in_use' USING ERRCODE = '55000';
  END IF;
  DELETE FROM public.social_posts WHERE id = p_id RETURNING code INTO v_code;
  IF v_code IS NOT NULL THEN
    INSERT INTO public.admin_audit_log (actor_id, action, target)
      VALUES (auth.uid(), 'social_post_removed', v_code);
  END IF;
END;
$$;

-- Server only, so visits cannot be added by calling the database directly.
CREATE FUNCTION public.social_hit(p_code TEXT, p_count BOOLEAN)
RETURNS TEXT
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $$
DECLARE
  v_post public.social_posts%ROWTYPE;
BEGIN
  SELECT * INTO v_post FROM public.social_posts s WHERE s.code = p_code;
  IF NOT FOUND THEN
    RETURN NULL;
  END IF;
  IF p_count THEN
    INSERT INTO public.social_hits AS h (post_id, day, hits) VALUES (v_post.id, current_date, 1)
    ON CONFLICT (post_id, day) DO UPDATE SET hits = h.hits + 1;
  END IF;
  RETURN v_post.target;
END;
$$;

-- What tmcstudio.app/ig shows: published posts with an animation that is still shared.
CREATE FUNCTION public.social_ig_list()
RETURNS JSONB
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = ''
AS $$
  SELECT coalesce(jsonb_agg(to_jsonb(p) - 'at' ORDER BY p.at DESC), '[]'::jsonb) FROM (
    SELECT s.title, s.code, s.animation_id AS "animationId", s.scheduled_at AS at
    FROM public.social_posts s
    JOIN public.shared_animations sa ON sa.id = s.animation_id AND sa.revoked_at IS NULL
    WHERE s.scheduled_at <= now()
    ORDER BY s.scheduled_at DESC LIMIT 12) p;
$$;

-- The link a new account came from: once per account, a click from the last 7 days.
-- SWITCHED OFF: nobody is granted EXECUTE until the legal basis is confirmed. Turning it on is
-- one migration (GRANT EXECUTE ... TO authenticated) and VITE_SOCIAL_SOURCE=true for the Studio.
CREATE FUNCTION public.claim_signup_source(p_code TEXT, p_clicked_at TIMESTAMPTZ)
RETURNS VOID
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $$
BEGIN
  IF auth.uid() IS NULL THEN
    RAISE EXCEPTION 'authentication_required' USING ERRCODE = '42501';
  END IF;
  IF p_clicked_at IS NULL OR p_clicked_at > now() + interval '1 hour' OR p_clicked_at < now() - interval '7 days' THEN
    RETURN;
  END IF;
  INSERT INTO public.social_signups (user_id, post_id, clicked_at)
  SELECT u.id, s.id, p_clicked_at
  FROM auth.users u, public.social_posts s
  -- A new account only: created after the click (an hour of clock drift allowed).
  WHERE u.id = auth.uid() AND s.code = p_code
    AND u.created_at >= p_clicked_at - interval '1 hour' AND u.created_at >= now() - interval '7 days'
  ON CONFLICT (user_id) DO NOTHING;
END;
$$;

REVOKE ALL ON FUNCTION public.admin_social_overview() FROM PUBLIC, anon, authenticated;
REVOKE ALL ON FUNCTION public.admin_social_save(JSONB) FROM PUBLIC, anon, authenticated;
REVOKE ALL ON FUNCTION public.admin_social_delete(UUID) FROM PUBLIC, anon, authenticated;
REVOKE ALL ON FUNCTION public.social_hit(TEXT, BOOLEAN) FROM PUBLIC, anon, authenticated;
REVOKE ALL ON FUNCTION public.social_ig_list() FROM PUBLIC, anon, authenticated;
REVOKE ALL ON FUNCTION public.claim_signup_source(TEXT, TIMESTAMPTZ) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.admin_social_overview() TO authenticated;
GRANT EXECUTE ON FUNCTION public.admin_social_save(JSONB) TO authenticated;
GRANT EXECUTE ON FUNCTION public.admin_social_delete(UUID) TO authenticated;
GRANT EXECUTE ON FUNCTION public.social_hit(TEXT, BOOLEAN) TO service_role;
GRANT EXECUTE ON FUNCTION public.social_ig_list() TO anon, authenticated;
