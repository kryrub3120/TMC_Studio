-- TMC Admin "Statistics and SEO": what a nightly function copies from Google Search Console,
-- Google Analytics and Stripe. Numbers per day and page or phrase only, nothing about a person.
-- The panel reads these tables and never asks Google itself.

CREATE TABLE public.stats_daily (
  source      TEXT NOT NULL CHECK (source IN ('gsc', 'ga', 'stripe')),
  domain      TEXT NOT NULL,
  day         DATE NOT NULL,
  clicks      INTEGER NOT NULL DEFAULT 0,
  impressions INTEGER NOT NULL DEFAULT 0,
  position    NUMERIC NOT NULL DEFAULT 0,
  users       INTEGER NOT NULL DEFAULT 0,  -- ga: visitors of that day; stripe: new subscriptions
  views       INTEGER NOT NULL DEFAULT 0,
  PRIMARY KEY (source, domain, day)
);

-- Visitors of a whole period, as Google counts them: days cannot be added up.
CREATE TABLE public.stats_period (
  domain TEXT NOT NULL,          -- 'all' for every site together
  days   INTEGER NOT NULL CHECK (days IN (7, 28, 90)),
  users  INTEGER NOT NULL,
  views  INTEGER NOT NULL,
  PRIMARY KEY (domain, days)
);

CREATE TABLE public.stats_terms (
  kind        TEXT NOT NULL CHECK (kind IN ('query', 'page')),
  domain      TEXT NOT NULL,
  days        INTEGER NOT NULL CHECK (days IN (7, 28, 90)),
  term        TEXT NOT NULL,
  clicks      INTEGER NOT NULL,
  impressions INTEGER NOT NULL,
  position    NUMERIC NOT NULL,
  PRIMARY KEY (kind, domain, days, term)
);

-- How the last attempt went, so the screen can say what is missing instead of showing zeros.
CREATE TABLE public.stats_runs (
  source TEXT PRIMARY KEY,        -- 'ga', 'stripe' or 'gsc:<domain>'
  at     TIMESTAMPTZ NOT NULL DEFAULT now(),
  code   TEXT NOT NULL CHECK (code IN ('ok', 'not-configured', 'denied', 'failed')),
  -- The last time it worked: older numbers stay on screen with this date.
  ok_at  TIMESTAMPTZ
);

ALTER TABLE public.stats_daily ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.stats_period ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.stats_terms ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.stats_runs ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON TABLE public.stats_daily, public.stats_period, public.stats_terms, public.stats_runs
  FROM PUBLIC, anon, authenticated;
GRANT SELECT, INSERT, UPDATE, DELETE ON TABLE public.stats_daily, public.stats_period, public.stats_terms, public.stats_runs
  TO service_role;

CREATE FUNCTION public.admin_stats(p_days INTEGER)
RETURNS JSONB
LANGUAGE plpgsql
STABLE
SECURITY DEFINER
SET search_path = ''
AS $$
DECLARE
  v_from DATE;
BEGIN
  IF auth.uid() IS NULL OR NOT public.admin_can(ARRAY['viewer']) THEN
    RAISE EXCEPTION 'admin_access_denied' USING ERRCODE = '42501';
  END IF;
  IF p_days IS NULL OR p_days NOT IN (7, 28, 90) THEN
    RAISE EXCEPTION 'invalid_period' USING ERRCODE = '22023';
  END IF;
  v_from := current_date - p_days;
  RETURN jsonb_build_object(
    'runs', coalesce((SELECT jsonb_agg(jsonb_build_object('source', r.source, 'code', r.code, 'okAt', r.ok_at)
      ORDER BY r.source) FROM public.stats_runs r), '[]'::jsonb),
    'accounts', (SELECT count(*) FROM auth.users u
      WHERE u.created_at >= v_from AND u.deleted_at IS NULL AND NOT coalesce(u.is_anonymous, false)),
    'subscriptions', (SELECT sum(s.users) FROM public.stats_daily s WHERE s.source = 'stripe' AND s.day >= v_from),
    'search', coalesce((
      SELECT jsonb_agg(to_jsonb(x) ORDER BY x.clicks DESC, x.domain) FROM (
        SELECT s.domain, sum(s.clicks) AS clicks, sum(s.impressions) AS impressions,
          -- An average position counts each day as often as the site was seen.
          round(sum(s.position * s.impressions) / nullif(sum(s.impressions), 0), 1) AS position
        FROM public.stats_daily s WHERE s.source = 'gsc' AND s.day >= v_from GROUP BY s.domain) x), '[]'::jsonb),
    'days', coalesce((
      SELECT jsonb_agg(to_jsonb(x) ORDER BY x.day) FROM (
        SELECT s.day, sum(s.clicks) FILTER (WHERE s.source = 'gsc') AS clicks,
          sum(s.users) FILTER (WHERE s.source = 'ga') AS users
        FROM public.stats_daily s WHERE s.source IN ('gsc', 'ga') AND s.day >= v_from GROUP BY s.day) x), '[]'::jsonb),
    'traffic', coalesce((
      SELECT jsonb_agg(jsonb_build_object('domain', t.domain, 'users', t.users, 'views', t.views) ORDER BY t.users DESC, t.domain)
      FROM public.stats_period t WHERE t.days = p_days), '[]'::jsonb),
    'queries', coalesce((
      SELECT jsonb_agg(to_jsonb(x) ORDER BY x.clicks DESC, x.impressions DESC) FROM (
        SELECT t.term, t.domain, t.clicks, t.impressions, round(t.position, 1) AS position FROM public.stats_terms t
        WHERE t.kind = 'query' AND t.days = p_days ORDER BY t.clicks DESC, t.impressions DESC LIMIT 20) x), '[]'::jsonb),
    'pages', coalesce((
      SELECT jsonb_agg(to_jsonb(x) ORDER BY x.clicks DESC, x.impressions DESC) FROM (
        SELECT t.term, t.domain, t.clicks, t.impressions, round(t.position, 1) AS position FROM public.stats_terms t
        WHERE t.kind = 'page' AND t.days = p_days ORDER BY t.clicks DESC, t.impressions DESC LIMIT 20) x), '[]'::jsonb));
END;
$$;

REVOKE ALL ON FUNCTION public.admin_stats(INTEGER) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.admin_stats(INTEGER) TO authenticated;
