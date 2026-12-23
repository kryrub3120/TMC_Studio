-- TMC Admin: dashboard numbers, read-only user list and "last seen".
-- Owner only (admin_is_owner also enforces the code from the phone).
-- Numbers and dates only: no board titles, contents or player names.

-- A separate table, so tracking a visit touches nothing in profiles.
CREATE TABLE public.user_activity (
  user_id       UUID PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  first_seen_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  last_seen_at  TIMESTAMPTZ NOT NULL DEFAULT now()
);
ALTER TABLE public.user_activity ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON TABLE public.user_activity FROM PUBLIC, anon, authenticated;

-- TMC Studio calls this when a signed-in user opens it. At most one write a day.
CREATE FUNCTION public.touch_last_seen()
RETURNS VOID
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $$
BEGIN
  IF auth.uid() IS NULL THEN
    RAISE EXCEPTION 'not_signed_in' USING ERRCODE = '42501';
  END IF;
  INSERT INTO public.user_activity AS a (user_id) VALUES (auth.uid())
  ON CONFLICT (user_id) DO UPDATE SET last_seen_at = now()
  WHERE a.last_seen_at < now() - interval '20 hours';
END;
$$;

-- One row per real account, with the facts both screens need.
CREATE FUNCTION public.admin_accounts()
RETURNS TABLE (
  id UUID, email TEXT, name TEXT, plan TEXT, joined_at TIMESTAMPTZ,
  last_seen_at TIMESTAMPTZ, last_sign_in_at TIMESTAMPTZ, boards INTEGER, animated BOOLEAN
)
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = ''
AS $$
  SELECT p.id, p.email, coalesce(p.full_name, ''), coalesce(p.subscription_tier, 'free'),
    p.created_at, a.last_seen_at, u.last_sign_in_at,
    coalesce(b.boards, 0), coalesce(b.animated, false)
  FROM public.profiles p
  JOIN auth.users u ON u.id = p.id AND u.deleted_at IS NULL AND NOT u.is_anonymous
  LEFT JOIN public.user_activity a ON a.user_id = p.id
  LEFT JOIN (
    SELECT pr.user_id, count(*)::integer AS boards,
      bool_or(CASE WHEN jsonb_typeof(pr.document -> 'steps') = 'array'
                   THEN jsonb_array_length(pr.document -> 'steps') > 1 ELSE false END) AS animated
    FROM public.projects pr
    GROUP BY pr.user_id
  ) b ON b.user_id = p.id;
$$;

CREATE FUNCTION public.admin_dashboard(p_days INTEGER)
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
  IF NOT public.admin_is_owner() THEN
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

-- Server-side paging, 10 people a page.
CREATE FUNCTION public.admin_users(p_search TEXT, p_filter TEXT, p_page INTEGER)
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
  IF NOT public.admin_is_owner() THEN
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

CREATE FUNCTION public.admin_user(p_id UUID)
RETURNS JSONB
LANGUAGE plpgsql
STABLE
SECURITY DEFINER
SET search_path = ''
AS $$
DECLARE
  v_result JSONB;
BEGIN
  IF NOT public.admin_is_owner() THEN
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

REVOKE ALL ON FUNCTION public.touch_last_seen() FROM PUBLIC, anon, authenticated;
REVOKE ALL ON FUNCTION public.admin_accounts() FROM PUBLIC, anon, authenticated;
REVOKE ALL ON FUNCTION public.admin_dashboard(INTEGER) FROM PUBLIC, anon, authenticated;
REVOKE ALL ON FUNCTION public.admin_users(TEXT, TEXT, INTEGER) FROM PUBLIC, anon, authenticated;
REVOKE ALL ON FUNCTION public.admin_user(UUID) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.touch_last_seen() TO authenticated;
GRANT EXECUTE ON FUNCTION public.admin_dashboard(INTEGER) TO authenticated;
GRANT EXECUTE ON FUNCTION public.admin_users(TEXT, TEXT, INTEGER) TO authenticated;
GRANT EXECUTE ON FUNCTION public.admin_user(UUID) TO authenticated;
