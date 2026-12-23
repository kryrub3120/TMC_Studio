-- TMC Admin newsletter. Only addresses that confirmed and did not unsubscribe receive anything,
-- checked when the list is made and again at the moment of sending. One message per address.

CREATE TABLE public.newsletters (
  id         UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  subject    TEXT NOT NULL CHECK (char_length(subject) BETWEEN 1 AND 150),
  body       TEXT NOT NULL CHECK (char_length(body) BETWEEN 1 AND 20000),
  list       TEXT NOT NULL,
  locale     TEXT NOT NULL CHECK (locale IN ('pl', 'en', 'es')),
  created_by UUID REFERENCES auth.users(id) ON DELETE SET NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE public.newsletter_recipients (
  newsletter_id UUID NOT NULL REFERENCES public.newsletters(id) ON DELETE CASCADE,
  email         TEXT NOT NULL,
  status        TEXT NOT NULL DEFAULT 'pending'
                CHECK (status IN ('pending', 'sending', 'sent', 'failed', 'skipped')),
  updated_at    TIMESTAMPTZ NOT NULL DEFAULT now(),
  PRIMARY KEY (newsletter_id, email)
);

ALTER TABLE public.newsletters ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.newsletter_recipients ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON TABLE public.newsletters, public.newsletter_recipients FROM PUBLIC, anon, authenticated;

-- Counts only: no addresses leave the database for the panel.
CREATE FUNCTION public.admin_newsletter_overview()
RETURNS JSONB
LANGUAGE plpgsql
STABLE
SECURITY DEFINER
SET search_path = ''
AS $$
BEGIN
  IF NOT public.admin_can(ARRAY['viewer', 'newsletter']) THEN
    RAISE EXCEPTION 'admin_access_denied' USING ERRCODE = '42501';
  END IF;
  RETURN jsonb_build_object(
    'groups', coalesce((
      SELECT jsonb_agg(to_jsonb(g) ORDER BY g.list, g.locale) FROM (
        SELECT s.list, s.locale,
          count(*) FILTER (WHERE s.confirmed_at IS NOT NULL AND s.unsubscribed_at IS NULL) AS ok,
          count(*) FILTER (WHERE s.confirmed_at IS NULL OR s.unsubscribed_at IS NOT NULL) AS excluded
        FROM public.subscribers s GROUP BY s.list, s.locale) g), '[]'::jsonb),
    'sent', coalesce((
      SELECT jsonb_agg(to_jsonb(h) ORDER BY h."createdAt" DESC) FROM (
        SELECT n.id, n.subject, n.list, n.locale, n.created_at AS "createdAt",
          count(r.*) FILTER (WHERE r.status = 'sent') AS sent,
          count(r.*) FILTER (WHERE r.status IN ('pending', 'sending')) AS waiting,
          count(r.*) FILTER (WHERE r.status IN ('failed', 'skipped')) AS missed
        FROM public.newsletters n
        LEFT JOIN public.newsletter_recipients r ON r.newsletter_id = n.id
        GROUP BY n.id
        ORDER BY n.created_at DESC LIMIT 50) h), '[]'::jsonb));
END;
$$;

-- Stores the message and its recipients. Sending is done by the server.
CREATE FUNCTION public.admin_newsletter_create(p_subject TEXT, p_body TEXT, p_list TEXT, p_locale TEXT)
RETURNS UUID
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $$
DECLARE
  v_id UUID;
  v_count INTEGER;
BEGIN
  IF NOT public.admin_can(ARRAY['newsletter']) THEN
    RAISE EXCEPTION 'admin_access_denied' USING ERRCODE = '42501';
  END IF;
  IF btrim(coalesce(p_subject, '')) = '' OR btrim(coalesce(p_body, '')) = ''
     OR char_length(p_subject) > 150 OR char_length(p_body) > 20000
     OR coalesce(p_locale, '') NOT IN ('pl', 'en', 'es') THEN
    RAISE EXCEPTION 'invalid_newsletter' USING ERRCODE = '22023';
  END IF;
  -- The same message to the same group within a day is a repeated click, not a second newsletter.
  IF EXISTS (SELECT 1 FROM public.newsletters n WHERE n.subject = btrim(p_subject) AND n.body = p_body
             AND n.list = p_list AND n.locale = p_locale AND n.created_at > now() - interval '1 day') THEN
    RAISE EXCEPTION 'already_sent' USING ERRCODE = '23505';
  END IF;

  INSERT INTO public.newsletters (subject, body, list, locale, created_by)
    VALUES (btrim(p_subject), p_body, p_list, p_locale, auth.uid()) RETURNING id INTO v_id;
  INSERT INTO public.newsletter_recipients (newsletter_id, email)
    SELECT v_id, s.email FROM public.subscribers s
    WHERE s.list = p_list AND s.locale = p_locale AND s.confirmed_at IS NOT NULL AND s.unsubscribed_at IS NULL;
  GET DIAGNOSTICS v_count = ROW_COUNT;
  IF v_count = 0 THEN
    RAISE EXCEPTION 'nobody_to_send_to' USING ERRCODE = 'P0002';
  END IF;
  INSERT INTO public.admin_audit_log (actor_id, action, target, details)
    VALUES (auth.uid(), 'newsletter_sent', btrim(p_subject), jsonb_build_object('recipients', v_count));
  RETURN v_id;
END;
$$;

CREATE FUNCTION public.admin_newsletter_allowed()
RETURNS VOID
LANGUAGE plpgsql
STABLE
SECURITY DEFINER
SET search_path = ''
AS $$
BEGIN
  IF NOT public.admin_can(ARRAY['newsletter']) THEN
    RAISE EXCEPTION 'admin_access_denied' USING ERRCODE = '42501';
  END IF;
END;
$$;

-- Server only. A claimed address is never claimed again, so a crash cannot send twice.
CREATE FUNCTION public.newsletter_claim(p_id UUID, p_limit INTEGER)
RETURNS TEXT[]
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $$
DECLARE
  v_emails TEXT[];
BEGIN
  -- Consent may have been withdrawn since the list was made.
  UPDATE public.newsletter_recipients r SET status = 'skipped', updated_at = now()
    FROM public.newsletters n
    WHERE n.id = p_id AND r.newsletter_id = p_id AND r.status = 'pending'
      AND NOT EXISTS (SELECT 1 FROM public.subscribers s WHERE s.email = r.email AND s.list = n.list
                      AND s.confirmed_at IS NOT NULL AND s.unsubscribed_at IS NULL);
  WITH picked AS (
    SELECT email FROM public.newsletter_recipients
    WHERE newsletter_id = p_id AND status = 'pending'
    ORDER BY email LIMIT least(greatest(p_limit, 1), 500)
    FOR UPDATE SKIP LOCKED
  ), claimed AS (
    UPDATE public.newsletter_recipients r SET status = 'sending', updated_at = now()
    FROM picked WHERE r.newsletter_id = p_id AND r.email = picked.email
    RETURNING r.email
  )
  SELECT coalesce(array_agg(email), '{}') INTO v_emails FROM claimed;
  RETURN v_emails;
END;
$$;

-- Server only. p_unsubscribed: addresses Postmark refuses because they unsubscribed there.
CREATE FUNCTION public.newsletter_result(p_id UUID, p_sent TEXT[], p_failed TEXT[], p_unsubscribed TEXT[])
RETURNS INTEGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $$
BEGIN
  UPDATE public.newsletter_recipients SET status = 'sent', updated_at = now()
    WHERE newsletter_id = p_id AND email = ANY (p_sent);
  UPDATE public.newsletter_recipients SET status = 'failed', updated_at = now()
    WHERE newsletter_id = p_id AND email = ANY (p_failed);
  UPDATE public.newsletter_recipients SET status = 'skipped', updated_at = now()
    WHERE newsletter_id = p_id AND email = ANY (p_unsubscribed);
  UPDATE public.subscribers SET unsubscribed_at = now()
    WHERE email = ANY (p_unsubscribed) AND unsubscribed_at IS NULL;
  RETURN (SELECT count(*)::integer FROM public.newsletter_recipients WHERE newsletter_id = p_id AND status = 'pending');
END;
$$;

REVOKE ALL ON FUNCTION public.admin_newsletter_overview() FROM PUBLIC, anon, authenticated;
REVOKE ALL ON FUNCTION public.admin_newsletter_create(TEXT, TEXT, TEXT, TEXT) FROM PUBLIC, anon, authenticated;
REVOKE ALL ON FUNCTION public.admin_newsletter_allowed() FROM PUBLIC, anon, authenticated;
REVOKE ALL ON FUNCTION public.newsletter_claim(UUID, INTEGER) FROM PUBLIC, anon, authenticated;
REVOKE ALL ON FUNCTION public.newsletter_result(UUID, TEXT[], TEXT[], TEXT[]) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.admin_newsletter_overview() TO authenticated;
GRANT EXECUTE ON FUNCTION public.admin_newsletter_create(TEXT, TEXT, TEXT, TEXT) TO authenticated;
GRANT EXECUTE ON FUNCTION public.admin_newsletter_allowed() TO authenticated;
GRANT EXECUTE ON FUNCTION public.newsletter_claim(UUID, INTEGER) TO service_role;
GRANT EXECUTE ON FUNCTION public.newsletter_result(UUID, TEXT[], TEXT[], TEXT[]) TO service_role;
