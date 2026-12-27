-- TMC Admin "Social Media": the list of our accounts, posts per account made from a drill, three
-- languages, and the owner's approval of what the team prepared. Old posts and short links stay.

CREATE TABLE public.social_accounts (
  id         UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  network    TEXT NOT NULL CHECK (network IN ('instagram', 'facebook', 'x', 'tiktok', 'youtube')),
  handle     TEXT NOT NULL CHECK (handle ~ '^[A-Za-z0-9._-]{2,40}$'),
  brand      TEXT NOT NULL CHECK (brand IN ('tmc', 'rondo', 'throwin', 'defence')),
  enabled    BOOLEAN NOT NULL DEFAULT false,
  -- The channel in Buffer, once connected. Never a password or a token.
  buffer_id  TEXT CHECK (buffer_id IS NULL OR char_length(buffer_id) <= 100),
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE UNIQUE INDEX social_accounts_one ON public.social_accounts (network, lower(handle));
ALTER TABLE public.social_accounts ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON TABLE public.social_accounts FROM PUBLIC, anon, authenticated;
GRANT SELECT, UPDATE ON TABLE public.social_accounts TO service_role;

INSERT INTO public.social_accounts (network, handle, brand, enabled) VALUES
  ('instagram', 'tacticsmadeclear', 'tmc', true),
  ('instagram', 'rondopedia', 'rondo', false),
  ('instagram', 'throwinpedia', 'throwin', false),
  ('x', 'TMCstudio', 'tmc', true),
  ('tiktok', 'tacticsmadeclear', 'tmc', true);

ALTER TABLE public.social_posts
  DROP CONSTRAINT social_posts_channel_check,
  ADD CONSTRAINT social_posts_channel_check CHECK (channel IN ('instagram', 'tiktok', 'facebook', 'x', 'youtube', 'rondopedia', 'other')),
  ADD COLUMN account_id UUID REFERENCES public.social_accounts(id) ON DELETE SET NULL,
  -- Posts of one campaign (one drill on several accounts) share this number.
  ADD COLUMN campaign   UUID,
  ADD COLUMN draft_id   TEXT REFERENCES public.admin_drafts(id) ON DELETE SET NULL,
  ADD COLUMN lang       TEXT NOT NULL DEFAULT 'pl' CHECK (lang IN ('pl', 'en', 'es')),
  -- 'waiting': written by the team, not yet accepted by the owner.
  ADD COLUMN approval   TEXT NOT NULL DEFAULT 'ok' CHECK (approval IN ('ok', 'waiting'));

CREATE OR REPLACE FUNCTION public.admin_social_overview()
RETURNS JSONB
LANGUAGE plpgsql
STABLE
SECURITY DEFINER
SET search_path = ''
AS $$
DECLARE
  v_since TIMESTAMPTZ := now() - interval '30 days';
BEGIN
  IF auth.uid() IS NULL OR NOT public.admin_can(ARRAY['social']) THEN
    RAISE EXCEPTION 'admin_access_denied' USING ERRCODE = '42501';
  END IF;
  RETURN jsonb_build_object(
    'posts', coalesce((
      SELECT jsonb_agg(to_jsonb(p) ORDER BY p."scheduledAt" DESC NULLS LAST, p."createdAt" DESC) FROM (
        SELECT s.id, s.code, s.title, s.channel, s.scheduled_at AS "scheduledAt", s.caption, s.target,
          s.animation_id AS "animationId", s.posted_url AS "postedUrl", s.created_at AS "createdAt",
          s.account_id AS "accountId", s.campaign, s.draft_id AS "draftId", s.lang, s.approval,
          (SELECT coalesce(sum(h.hits), 0) FROM public.social_hits h WHERE h.post_id = s.id) AS hits,
          (SELECT count(*) FROM public.social_signups g WHERE g.post_id = s.id) AS signups,
          (SELECT count(*) FROM public.social_signups g WHERE g.post_id = s.id
             AND EXISTS (SELECT 1 FROM public.projects pr WHERE pr.user_id = g.user_id)) AS boards
        FROM public.social_posts s
        ORDER BY s.scheduled_at DESC NULLS LAST, s.created_at DESC
        LIMIT 200) p), '[]'::jsonb),
    'accounts_list', coalesce((
      SELECT jsonb_agg(jsonb_build_object('id', a.id, 'network', a.network, 'handle', a.handle,
        'brand', a.brand, 'enabled', a.enabled, 'connected', a.buffer_id IS NOT NULL)
        ORDER BY a.network, a.created_at, a.handle)
      FROM public.social_accounts a), '[]'::jsonb),
    -- Published drills a post can be made from. A Premium drill gives only what its public card shows.
    'drills', coalesce((
      SELECT jsonb_agg(to_jsonb(x) ORDER BY x."changedAt" DESC) FROM (
        SELECT d.id, d.kind, d.title, d.access, pub.code, pub.slug, pub.changed_at AS "changedAt",
          d.players, d.zone, d.goal,
          CASE WHEN d.access = 'free' THEN left(d.description, 1000) ELSE '' END AS description
        FROM public.admin_publications pub
        JOIN public.admin_drafts d ON d.id = pub.draft_id
        WHERE pub.status = 'published' AND pub.slug IS NOT NULL
        ORDER BY pub.changed_at DESC LIMIT 100) x), '[]'::jsonb),
    'animations', coalesce((
      SELECT jsonb_agg(to_jsonb(a) ORDER BY a."updatedAt" DESC) FROM (
        SELECT sa.id, sa.title, sa.updated_at AS "updatedAt" FROM public.shared_animations sa
        WHERE sa.user_id = auth.uid() AND sa.revoked_at IS NULL
        ORDER BY sa.updated_at DESC LIMIT 100) a), '[]'::jsonb),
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

-- The owner's posts are accepted at once; a team member's wait, and so does any change they make.
CREATE OR REPLACE FUNCTION public.admin_social_save(p_post JSONB)
RETURNS UUID
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $$
DECLARE
  v_id UUID := nullif(p_post ->> 'id', '')::uuid;
  v_code TEXT := p_post ->> 'code';
  v_animation TEXT := nullif(p_post ->> 'animationId', '');
  v_account UUID := nullif(p_post ->> 'accountId', '')::uuid;
  v_draft TEXT := nullif(p_post ->> 'draftId', '');
  v_channel TEXT;
  v_at TIMESTAMPTZ := nullif(p_post ->> 'scheduledAt', '')::timestamptz;
  v_caption TEXT := coalesce(p_post ->> 'caption', '');
  v_url TEXT := nullif(btrim(p_post ->> 'postedUrl'), '');
  v_owner BOOLEAN;
  v_old public.social_posts%ROWTYPE;
  v_changed BOOLEAN;
BEGIN
  IF auth.uid() IS NULL OR NOT public.admin_can(ARRAY['social']) THEN
    RAISE EXCEPTION 'admin_access_denied' USING ERRCODE = '42501';
  END IF;
  v_owner := public.admin_is_owner();
  -- With an account the network is the account's, so the two cannot disagree.
  IF v_account IS NOT NULL THEN
    SELECT a.network INTO v_channel FROM public.social_accounts a WHERE a.id = v_account;
    IF v_channel IS NULL THEN
      RAISE EXCEPTION 'invalid_post' USING ERRCODE = '22023';
    END IF;
  ELSE
    v_channel := p_post ->> 'channel';
  END IF;
  -- Only an own live animation can be picked; one already saved with the post may stay.
  IF v_animation IS NOT NULL AND NOT EXISTS (
       SELECT 1 FROM public.shared_animations sa
       WHERE sa.id = v_animation AND sa.user_id = auth.uid() AND sa.revoked_at IS NULL)
     AND NOT EXISTS (SELECT 1 FROM public.social_posts s WHERE s.id = v_id AND s.animation_id = v_animation) THEN
    RAISE EXCEPTION 'invalid_post' USING ERRCODE = '22023';
  END IF;
  -- A post is made from a published drill only, so private drafts stay private.
  IF v_draft IS NOT NULL AND NOT EXISTS (
       SELECT 1 FROM public.admin_publications p WHERE p.draft_id = v_draft AND p.status = 'published')
     AND NOT EXISTS (SELECT 1 FROM public.social_posts s WHERE s.id = v_id AND s.draft_id = v_draft) THEN
    RAISE EXCEPTION 'invalid_post' USING ERRCODE = '22023';
  END IF;

  IF v_id IS NULL THEN
    IF NOT v_owner AND v_url IS NOT NULL THEN
      RAISE EXCEPTION 'not_approved' USING ERRCODE = '55000';
    END IF;
    INSERT INTO public.social_posts (code, title, channel, scheduled_at, caption, target, animation_id, posted_url,
      account_id, campaign, draft_id, lang, approval)
    VALUES (v_code, btrim(p_post ->> 'title'), v_channel, v_at, v_caption, p_post ->> 'target', v_animation, v_url,
      v_account, nullif(p_post ->> 'campaign', '')::uuid, v_draft, coalesce(p_post ->> 'lang', 'pl'),
      CASE WHEN v_owner THEN 'ok' ELSE 'waiting' END)
    RETURNING id INTO v_id;
    INSERT INTO public.admin_audit_log (actor_id, action, target)
      VALUES (auth.uid(), 'social_post_added', v_code);
    RETURN v_id;
  END IF;

  SELECT * INTO v_old FROM public.social_posts s WHERE s.id = v_id FOR UPDATE;
  IF v_old.id IS NULL THEN
    RAISE EXCEPTION 'invalid_post' USING ERRCODE = '22023';
  END IF;
  -- A link somebody has used is already out in the world, so its code stays.
  IF v_old.code <> v_code AND EXISTS (SELECT 1 FROM public.social_hits h WHERE h.post_id = v_id) THEN
    RAISE EXCEPTION 'code_in_use' USING ERRCODE = '55000';
  END IF;
  v_changed := v_old.caption IS DISTINCT FROM v_caption OR v_old.target IS DISTINCT FROM (p_post ->> 'target')
    OR v_old.title IS DISTINCT FROM btrim(p_post ->> 'title') OR v_old.account_id IS DISTINCT FROM v_account
    OR v_old.channel IS DISTINCT FROM v_channel OR v_old.scheduled_at IS DISTINCT FROM v_at
    OR v_old.animation_id IS DISTINCT FROM v_animation OR v_old.code IS DISTINCT FROM v_code;
  -- A team member marks as published only what was accepted and has not changed since.
  IF NOT v_owner AND v_url IS DISTINCT FROM v_old.posted_url AND (v_old.approval <> 'ok' OR v_changed) THEN
    RAISE EXCEPTION 'not_approved' USING ERRCODE = '55000';
  END IF;
  UPDATE public.social_posts SET
    code = v_code, title = btrim(p_post ->> 'title'), channel = v_channel, scheduled_at = v_at, caption = v_caption,
    target = p_post ->> 'target', animation_id = v_animation, posted_url = v_url, account_id = v_account,
    lang = coalesce(p_post ->> 'lang', v_old.lang),
    approval = CASE WHEN v_owner THEN 'ok' WHEN v_changed THEN 'waiting' ELSE v_old.approval END,
    updated_at = now()
  WHERE id = v_id;
  RETURN v_id;
END;
$$;

CREATE FUNCTION public.admin_social_approve(p_id UUID, p_updated_caption TEXT)
RETURNS VOID
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $$
DECLARE
  v_code TEXT;
BEGIN
  PERFORM public.admin_require_owner();
  -- Accepts the text the owner was looking at; if it changed meanwhile, nothing is accepted.
  UPDATE public.social_posts SET approval = 'ok', updated_at = now()
    WHERE id = p_id AND caption IS NOT DISTINCT FROM p_updated_caption
    RETURNING code INTO v_code;
  IF v_code IS NULL THEN
    RAISE EXCEPTION 'conflict' USING ERRCODE = '40001';
  END IF;
  INSERT INTO public.admin_audit_log (actor_id, action, target) VALUES (auth.uid(), 'social_post_approved', v_code);
END;
$$;

CREATE OR REPLACE FUNCTION public.admin_social_delete(p_id UUID)
RETURNS VOID
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $$
DECLARE
  v_code TEXT;
BEGIN
  IF auth.uid() IS NULL OR NOT public.admin_can(ARRAY['social']) THEN
    RAISE EXCEPTION 'admin_access_denied' USING ERRCODE = '42501';
  END IF;
  IF EXISTS (SELECT 1 FROM public.social_hits h WHERE h.post_id = p_id)
     OR EXISTS (SELECT 1 FROM public.social_signups g WHERE g.post_id = p_id)
     OR (NOT public.admin_is_owner()
       AND EXISTS (SELECT 1 FROM public.social_posts s WHERE s.id = p_id AND s.approval = 'ok')) THEN
    RAISE EXCEPTION 'code_in_use' USING ERRCODE = '55000';
  END IF;
  DELETE FROM public.social_posts WHERE id = p_id RETURNING code INTO v_code;
  IF v_code IS NOT NULL THEN
    INSERT INTO public.admin_audit_log (actor_id, action, target)
      VALUES (auth.uid(), 'social_post_removed', v_code);
  END IF;
END;
$$;

CREATE OR REPLACE FUNCTION public.social_ig_list()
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
    WHERE s.scheduled_at <= now() AND s.approval = 'ok'
    ORDER BY s.scheduled_at DESC LIMIT 12) p;
$$;

-- Accounts are added and switched by the main admin only. Signing in happens in Buffer.
CREATE FUNCTION public.admin_social_account_save(p_account JSONB)
RETURNS UUID
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $$
DECLARE
  v_id UUID := nullif(p_account ->> 'id', '')::uuid;
  v_handle TEXT := ltrim(btrim(p_account ->> 'handle'), '@');
BEGIN
  PERFORM public.admin_require_owner();
  IF v_id IS NULL THEN
    INSERT INTO public.social_accounts (network, handle, brand, enabled)
    VALUES (p_account ->> 'network', v_handle, p_account ->> 'brand', coalesce((p_account ->> 'enabled')::boolean, false))
    RETURNING id INTO v_id;
  ELSE
    UPDATE public.social_accounts SET handle = v_handle, brand = p_account ->> 'brand',
      enabled = coalesce((p_account ->> 'enabled')::boolean, enabled)
    WHERE id = v_id;
    IF NOT FOUND THEN
      RAISE EXCEPTION 'invalid_account' USING ERRCODE = '22023';
    END IF;
  END IF;
  INSERT INTO public.admin_audit_log (actor_id, action, target)
    VALUES (auth.uid(), 'social_account_saved', v_handle);
  RETURN v_id;
END;
$$;

REVOKE ALL ON FUNCTION public.admin_social_approve(UUID, TEXT) FROM PUBLIC, anon, authenticated;
REVOKE ALL ON FUNCTION public.admin_social_account_save(JSONB) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.admin_social_approve(UUID, TEXT) TO authenticated;
GRANT EXECUTE ON FUNCTION public.admin_social_account_save(JSONB) TO authenticated;
