-- TMC Admin: data for the Payments and Services screens.
-- Amounts live in Stripe; the database only keeps the last read, for when Stripe does not answer.

-- Joins Stripe customers to accounts. Owner only (admin_is_owner also enforces the code from the phone).
-- Netlify calls it with the caller's own token, also with an empty list, to check who is asking.
CREATE FUNCTION public.admin_people_by_customer(p_customer_ids TEXT[])
RETURNS JSONB
LANGUAGE plpgsql
STABLE
SECURITY DEFINER
SET search_path = ''
AS $$
BEGIN
  IF NOT public.admin_is_owner() THEN
    RAISE EXCEPTION 'admin_access_denied' USING ERRCODE = '42501';
  END IF;
  RETURN coalesce((
    SELECT jsonb_object_agg(p.stripe_customer_id,
      jsonb_build_object('id', p.id, 'name', coalesce(p.full_name, ''), 'email', p.email))
    FROM public.profiles p
    WHERE p.stripe_customer_id = ANY (coalesce(p_customer_ids, '{}'))
  ), '{}'::jsonb);
END;
$$;

-- Last successful read from Stripe, without names or e-mail addresses. Server only.
CREATE TABLE public.admin_payment_snapshot (
  id      BOOLEAN PRIMARY KEY DEFAULT true CHECK (id),
  data    JSONB NOT NULL,
  read_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
ALTER TABLE public.admin_payment_snapshot ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON TABLE public.admin_payment_snapshot FROM PUBLIC, anon, authenticated;

-- Current state of each service, and one row per service and day for the last 90 days.
CREATE TABLE public.service_checks (
  service     TEXT PRIMARY KEY,
  state       TEXT NOT NULL CHECK (state IN ('ok', 'warn', 'down', 'unknown')),
  detail      JSONB NOT NULL DEFAULT '{}'::jsonb,
  checked_at  TIMESTAMPTZ NOT NULL DEFAULT now(),
  last_ok_at  TIMESTAMPTZ,
  fail_streak INTEGER NOT NULL DEFAULT 0
);
ALTER TABLE public.service_checks ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON TABLE public.service_checks FROM PUBLIC, anon, authenticated;

CREATE TABLE public.service_days (
  service  TEXT NOT NULL,
  day      DATE NOT NULL,
  checks   INTEGER NOT NULL DEFAULT 0,
  failures INTEGER NOT NULL DEFAULT 0,
  PRIMARY KEY (service, day)
);
ALTER TABLE public.service_days ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON TABLE public.service_days FROM PUBLIC, anon, authenticated;

-- Written by the scheduled Netlify function. 'unknown' (nothing to check with) does not count as a check.
CREATE FUNCTION public.record_service_checks(p_results JSONB)
RETURNS VOID
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $$
BEGIN
  INSERT INTO public.service_checks AS s (service, state, detail, last_ok_at, fail_streak)
  SELECT r.service, r.state, coalesce(r.detail, '{}'::jsonb),
    CASE WHEN r.state = 'ok' THEN now() END,
    CASE WHEN r.state = 'down' THEN 1 ELSE 0 END
  FROM jsonb_to_recordset(p_results) AS r(service TEXT, state TEXT, detail JSONB)
  ON CONFLICT (service) DO UPDATE SET
    state = excluded.state,
    detail = excluded.detail,
    checked_at = now(),
    last_ok_at = coalesce(excluded.last_ok_at, s.last_ok_at),
    fail_streak = CASE WHEN excluded.state = 'down' THEN s.fail_streak + 1 ELSE 0 END;

  INSERT INTO public.service_days AS d (service, day, checks, failures)
  SELECT r.service, (now() AT TIME ZONE 'UTC')::date, 1, CASE WHEN r.state = 'down' THEN 1 ELSE 0 END
  FROM jsonb_to_recordset(p_results) AS r(service TEXT, state TEXT)
  WHERE r.state <> 'unknown'
  ON CONFLICT (service, day) DO UPDATE SET
    checks = d.checks + 1,
    failures = d.failures + excluded.failures;

  DELETE FROM public.service_days WHERE day < (now() AT TIME ZONE 'UTC')::date - 89;
END;
$$;

CREATE FUNCTION public.admin_services()
RETURNS JSONB
LANGUAGE plpgsql
STABLE
SECURITY DEFINER
SET search_path = ''
AS $$
BEGIN
  IF NOT public.admin_is_owner() THEN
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

REVOKE ALL ON FUNCTION public.admin_people_by_customer(TEXT[]) FROM PUBLIC, anon, authenticated;
REVOKE ALL ON FUNCTION public.record_service_checks(JSONB) FROM PUBLIC, anon, authenticated;
REVOKE ALL ON FUNCTION public.admin_services() FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.admin_people_by_customer(TEXT[]) TO authenticated;
GRANT EXECUTE ON FUNCTION public.admin_services() TO authenticated;
GRANT EXECUTE ON FUNCTION public.record_service_checks(JSONB) TO service_role;
GRANT SELECT, INSERT, UPDATE ON TABLE public.admin_payment_snapshot TO service_role;
